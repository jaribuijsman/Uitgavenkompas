package nl.memento.personal;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.AggregateRecordsResponse;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.RestingHeartRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.WeightRecord;
import android.health.connect.datatypes.units.Mass;
import android.os.Build;
import android.os.OutcomeReceiver;
import androidx.annotation.NonNull;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

@CapacitorPlugin(name = "MementoHealth")
public class MementoHealth extends Plugin {
  private static final String PREFIX = "android.permission.health.",
      WORK = "memento-health-sync-v1",
      PREF = "memento_health_v1";
  private static final String[] TYPES = {
    "READ_SLEEP", "READ_STEPS", "READ_RESTING_HEART_RATE", "READ_EXERCISE", "READ_WEIGHT"
  };
  private static final ExecutorService IO = Executors.newSingleThreadExecutor();
  private static final ZoneId ZONE = ZoneId.of("Europe/Amsterdam");

  private static boolean granted(Context c, String p) {
    return c.checkSelfPermission(PREFIX + p) == PackageManager.PERMISSION_GRANTED;
  }

  private static boolean background(Context c) {
    return Build.VERSION.SDK_INT >= 35 && granted(c, "READ_HEALTH_DATA_IN_BACKGROUND");
  }

  private static boolean available(Context c) {
    return Build.VERSION.SDK_INT >= 34 && Api34.manager(c) != null;
  }

  private static boolean any(Context c) {
    for (String p : TYPES) if (granted(c, p)) return true;
    return false;
  }

  private static String mask(Context c) {
    StringBuilder b = new StringBuilder();
    for (String p : TYPES) b.append(granted(c, p) ? "1" : "0");
    return b.toString();
  }

  private static android.content.SharedPreferences prefs(Context c) {
    return c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
  }

  private static JSObject status(Context c) {
    JSObject r = new JSObject();
    r.put("available", available(c));
    r.put("enabled", prefs(c).getBoolean("enabled", false));
    JSObject permissions = new JSObject();
    for (String p : TYPES) permissions.put(p, granted(c, p));
    permissions.put("background", background(c));
    r.put("permissions", permissions);
    return r;
  }

  private static void schedule(Context c) {
    WorkManager wm = WorkManager.getInstance(c);
    if (prefs(c).getBoolean("enabled", false) && available(c) && background(c) && any(c))
      wm.enqueueUniquePeriodicWork(
          WORK,
          ExistingPeriodicWorkPolicy.KEEP,
          new PeriodicWorkRequest.Builder(SyncWorker.class, 6, TimeUnit.HOURS).build());
    else wm.cancelUniqueWork(WORK);
  }

  @PluginMethod
  public void getState(PluginCall call) {
    call.resolve(status(getContext()));
  }

  @PluginMethod
  public void openSettings(PluginCall call) {
    if (!available(getContext())) {
      call.reject("Health Connect vereist Android 14 of hoger.");
      return;
    }
    try {
      // MANAGE_HEALTH_PERMISSIONS requires a privileged Android caller.
      getActivity().startActivity(new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS"));
      call.resolve();
    } catch (Exception e) {
      call.reject("Open Health Connect via Android-instellingen.");
    }
  }

  @PluginMethod
  public void setEnabled(PluginCall call) {
    Context c = getContext();
    boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
    String generation = call.getString("generation", "");
    if (enabled && (!available(c) || generation.isEmpty())) {
      call.reject("Health Connect is niet beschikbaar.");
      return;
    }
    prefs(c).edit().putBoolean("enabled", enabled).putString("generation", generation).apply();
    if (!enabled) clearCache(c);
    schedule(c);
    call.resolve(status(c));
  }

  @PluginMethod
  public void read(PluginCall call) {
    Context c = getContext();
    String generation = call.getString("generation", "");
    int days = Math.max(1, Math.min(30, call.getInt("days", 3)));
    if (!available(c) || !prefs(c).getBoolean("enabled", false) || !any(c)) {
      JSObject r = status(c);
      r.put("rows", new JSArray());
      call.resolve(r);
      return;
    }
    if (generation.isEmpty()) {
      call.reject("Opslag niet gereed.");
      return;
    }
    prefs(c).edit().putString("generation", generation).apply();
    schedule(c);
    IO.execute(
        () -> {
          try {
            String before = mask(c);
            JSArray rows = Api34.read(c, days);
            if (!prefs(c).getBoolean("enabled", false)
                || !generation.equals(prefs(c).getString("generation", ""))
                || !before.equals(mask(c))) {
              call.reject("Toestemming is gewijzigd.");
              return;
            }
            JSObject r = status(c);
            r.put("rows", rows);
            r.put("cached", false);
            call.resolve(r);
          } catch (Exception e) {
            JSObject r = status(c);
            JSArray cached = readCache(c, generation);
            if (cached != null) {
              r.put("rows", cached);
              r.put("cached", true);
              call.resolve(r);
            } else
              call.reject(
                  "Gezondheidsgegevens konden niet worden gelezen. Controleer Health Connect.");
          }
        });
  }

  private static android.util.AtomicFile cache(Context c) {
    return new android.util.AtomicFile(
        new java.io.File(c.getNoBackupFilesDir(), "memento-health-cache.json"));
  }

  private static synchronized void clearCache(Context c) {
    cache(c).delete();
  }

  private static synchronized void writeCache(
      Context c, String generation, String permissionMask, JSArray rows) throws Exception {
    if (!prefs(c).getBoolean("enabled", false)
        || !background(c)
        || !generation.equals(prefs(c).getString("generation", ""))
        || !permissionMask.equals(mask(c))) return;
    JSONObject o = new JSONObject();
    o.put("generation", generation);
    o.put("mask", permissionMask);
    o.put("at", System.currentTimeMillis());
    o.put("rows", rows);
    android.util.AtomicFile f = cache(c);
    java.io.FileOutputStream out = f.startWrite();
    try {
      out.write(o.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
      f.finishWrite(out);
    } catch (Exception e) {
      f.failWrite(out);
      throw e;
    }
  }

  private static synchronized JSArray readCache(Context c, String generation) {
    try {
      JSONObject o =
          new JSONObject(new String(cache(c).readFully(), java.nio.charset.StandardCharsets.UTF_8));
      if (!prefs(c).getBoolean("enabled", false)
          || !background(c)
          || !generation.equals(o.getString("generation"))
          || !mask(c).equals(o.getString("mask"))
          || System.currentTimeMillis() - o.getLong("at") > 24 * 3600000L) return null;
      return new JSArray(o.getJSONArray("rows").toString());
    } catch (Exception e) {
      return null;
    }
  }

  public static class SyncWorker extends Worker {
    public SyncWorker(@NonNull Context c, @NonNull WorkerParameters p) {
      super(c, p);
    }

    @NonNull
    @Override
    public Result doWork() {
      Context c = getApplicationContext();
      if (!available(c) || !background(c) || !any(c) || !prefs(c).getBoolean("enabled", false)) {
        clearCache(c);
        return Result.success();
      }
      String generation = prefs(c).getString("generation", ""), permissionMask = mask(c);
      if (generation.isEmpty()) return Result.success();
      try {
        writeCache(c, generation, permissionMask, Api34.read(c, 3));
        return Result.success();
      } catch (Exception e) {
        return Result.retry();
      }
    }
  }

  @android.annotation.TargetApi(34)
  private static class Api34 {
    static HealthConnectManager manager(Context c) {
      return c.getSystemService(HealthConnectManager.class);
    }

    static TimeInstantRangeFilter range(Instant a, Instant b) {
      return new TimeInstantRangeFilter.Builder().setStartTime(a).setEndTime(b).build();
    }

    static <T> OutcomeReceiver<T, HealthConnectException> receiver(CompletableFuture<T> f) {
      return new OutcomeReceiver<T, HealthConnectException>() {
        public void onResult(T value) {
          f.complete(value);
        }

        public void onError(HealthConnectException e) {
          f.completeExceptionally(e);
        }
      };
    }

    static <T> AggregateRecordsResponse<T> aggregate(
        HealthConnectManager m, AggregateRecordsRequest<T> req) throws Exception {
      CompletableFuture<AggregateRecordsResponse<T>> f = new CompletableFuture<>();
      m.aggregate(req, Runnable::run, receiver(f));
      return f.get(8, TimeUnit.SECONDS);
    }

    static List<SleepSessionRecord> sleeps(HealthConnectManager m, Instant start, Instant end)
        throws Exception {
      List<SleepSessionRecord> rows = new ArrayList<>();
      long page = -1;
      do {
        ReadRecordsRequestUsingFilters.Builder<SleepSessionRecord> b =
            new ReadRecordsRequestUsingFilters.Builder<>(SleepSessionRecord.class)
                .setTimeRangeFilter(range(start, end))
                .setPageSize(1000);
        if (page != -1) b.setPageToken(page);
        CompletableFuture<ReadRecordsResponse<SleepSessionRecord>> f = new CompletableFuture<>();
        m.readRecords(b.build(), Runnable::run, receiver(f));
        ReadRecordsResponse<SleepSessionRecord> r = f.get(8, TimeUnit.SECONDS);
        rows.addAll(r.getRecords());
        page = r.getNextPageToken();
      } while (page != -1 && rows.size() < 10000);
      return rows;
    }

    static long union(List<long[]> intervals) {
      intervals.sort(Comparator.comparingLong(x -> x[0]));
      long sum = 0, start = 0, end = 0;
      boolean first = true;
      for (long[] x : intervals) {
        if (x[1] <= x[0]) continue;
        if (first) {
          start = x[0];
          end = x[1];
          first = false;
        } else if (x[0] <= end) end = Math.max(end, x[1]);
        else {
          sum += end - start;
          start = x[0];
          end = x[1];
        }
      }
      return first ? 0 : sum + end - start;
    }

    static boolean samsung(SleepSessionRecord s) {
      return "com.sec.android.app.shealth".equals(s.getMetadata().getDataOrigin().getPackageName());
    }

    static void putLong(JSObject row, String key, Long value, long min, long max) {
      if (value != null && value >= min && value <= max) row.put(key, value);
    }

    static void sleepDay(
        JSObject row, List<SleepSessionRecord> records, LocalDate date, Instant now) {
      List<SleepSessionRecord> day = new ArrayList<>();
      for (SleepSessionRecord s : records)
        if (!s.getEndTime().isAfter(now) && s.getEndTime().atZone(ZONE).toLocalDate().equals(date))
          day.add(s);
      if (day.isEmpty()) return;
      boolean samsungOnly = day.stream().anyMatch(Api34::samsung);
      List<long[]> asleep = new ArrayList<>(), deep = new ArrayList<>(), rem = new ArrayList<>();
      boolean stages = false;
      SleepSessionRecord main = null;
      for (SleepSessionRecord s : day) {
        if (samsungOnly && !samsung(s)) continue;
        if (main == null || Duration.between(s.getStartTime(),s.getEndTime()).compareTo(Duration.between(main.getStartTime(),main.getEndTime()))>0) main=s;
        List<SleepSessionRecord.Stage> ss = s.getStages();
        if (ss.isEmpty()) {
          asleep.add(new long[] {s.getStartTime().toEpochMilli(), s.getEndTime().toEpochMilli()});
          continue;
        }
        for (SleepSessionRecord.Stage st : ss) {
          int type = st.getType();
          long[] x = {st.getStartTime().toEpochMilli(), st.getEndTime().toEpochMilli()};
          if (type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING
              || type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_LIGHT
              || type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_DEEP
              || type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_REM) {
            asleep.add(x);
            stages = true;
          }
          if (type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_DEEP) deep.add(x);
          if (type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_REM) rem.add(x);
        }
      }
      if (!asleep.isEmpty())
        putLong(row, "sleepMinutes", Math.round(union(asleep) / 60000.0), 0, 2160);
      if (row.has("sleepMinutes") && main != null) {
        row.put("sleepSource","health-connect");
        row.put("sleepStartMs",main.getStartTime().toEpochMilli());
        row.put("sleepEndMs",main.getEndTime().toEpochMilli());
      }
      if (stages && !deep.isEmpty())
        putLong(row, "deepSleepMinutes", Math.round(union(deep) / 60000.0), 0, 2160);
      if (stages && !rem.isEmpty())
        putLong(row, "remSleepMinutes", Math.round(union(rem) / 60000.0), 0, 2160);
    }

    static JSArray read(Context c, int days) throws Exception {
      HealthConnectManager m = manager(c);
      if (m == null) throw new IllegalStateException();
      Instant now = Instant.now();
      LocalDate today = now.atZone(ZONE).toLocalDate(), first = today.minusDays(days - 1);
      List<SleepSessionRecord> sleep =
          granted(c, "READ_SLEEP")
              ? sleeps(m, first.minusDays(1).atStartOfDay(ZONE).toInstant(), now)
              : Collections.emptyList();
      JSArray rows = new JSArray();
      boolean longMetrics =
          granted(c, "READ_STEPS")
              || granted(c, "READ_RESTING_HEART_RATE")
              || granted(c, "READ_EXERCISE");
      for (LocalDate date = first; !date.isAfter(today); date = date.plusDays(1)) {
        Instant start = date.atStartOfDay(ZONE).toInstant(),
            end = date.equals(today) ? now : date.plusDays(1).atStartOfDay(ZONE).toInstant();
        if (!end.isAfter(start)) continue;
        JSObject row = new JSObject();
        row.put("measuredDate", date.toString());
        sleepDay(row, sleep, date, now);
        if (longMetrics) {
          AggregateRecordsRequest.Builder<Long> b =
              new AggregateRecordsRequest.Builder<>(range(start, end));
          if (granted(c, "READ_STEPS")) b.addAggregationType(StepsRecord.STEPS_COUNT_TOTAL);
          if (granted(c, "READ_RESTING_HEART_RATE"))
            b.addAggregationType(RestingHeartRateRecord.BPM_AVG);
          if (granted(c, "READ_EXERCISE"))
            b.addAggregationType(ExerciseSessionRecord.EXERCISE_DURATION_TOTAL);
          AggregateRecordsResponse<Long> a = aggregate(m, b.build());
          if (granted(c, "READ_STEPS"))
            putLong(row, "steps", a.get(StepsRecord.STEPS_COUNT_TOTAL), 0, 200000);
          if (granted(c, "READ_RESTING_HEART_RATE"))
            putLong(row, "restingHeartRateBpm", a.get(RestingHeartRateRecord.BPM_AVG), 20, 250);
          if (granted(c, "READ_EXERCISE")) {
            Long ms = a.get(ExerciseSessionRecord.EXERCISE_DURATION_TOTAL);
            if (ms != null) putLong(row, "exerciseMinutes", Math.round(ms / 60000.0), 0, 1440);
          }
        }
        if (granted(c, "READ_WEIGHT")) {
          Mass weight =
              aggregate(
                      m,
                      new AggregateRecordsRequest.Builder<Mass>(range(start, end))
                          .addAggregationType(WeightRecord.WEIGHT_AVG)
                          .build())
                  .get(WeightRecord.WEIGHT_AVG);
          if (weight != null)
            putLong(row, "weightGrams", Math.round(weight.getInGrams()), 1000, 500000);
        }
        if (row.length() > 1) rows.put(row);
      }
      return rows;
    }
  }
}
