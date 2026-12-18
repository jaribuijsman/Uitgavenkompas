package nl.memento.personal;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Only explicit app PendingIntents and protected system lifecycle broadcasts. */
public class MementoNotificationReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent i){
        String action=i.getAction();
        try{
            if(MementoNotificationScheduler.ALARM.equals(action))MementoNotificationScheduler.dispatch(c);
            else if(MementoNotificationScheduler.COMPLETE.equals(action))MementoNotificationScheduler.completeAction(c,i);
            else if(MementoNotificationScheduler.STEP.equals(action))MementoNotificationScheduler.stepAction(c,i);
            else if(MementoNotificationScheduler.SKIP.equals(action))MementoNotificationScheduler.skipAction(c,i);
            else {MementoNotificationScheduler.reconcile(c);MementoWidgetProvider.refreshAll(c);MementoMaintenanceWorker.ensure(c);}
        }catch(Exception ignored){/* A stale or rejected command never touches app data. */}
    }
}
