package nl.memento.personal;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class MementoHealthPrivacyActivity extends Activity {
  @Override
  public void onCreate(Bundle b) {
    super.onCreate(b);
    LinearLayout l = new LinearLayout(this);
    l.setOrientation(LinearLayout.VERTICAL);
    int p = (int) (24 * getResources().getDisplayMetrics().density);
    l.setPadding(p, p, p, p);
    l.setBackgroundColor(Color.rgb(16, 25, 19));
    TextView t = new TextView(this);
    t.setTextColor(Color.WHITE);
    t.setTextSize(17);
    t.setText(
        "Memento · Gezondheidsgegevens\n\n"
            + "Met jouw toestemming leest Memento slaap, stappen, rusthartslag, trainingen en"
            + " gewicht via Health Connect. Memento schrijft niets terug. De gegevens blijven in je"
            + " eigen Memento-opslag en kunnen deel uitmaken van je zelfgekozen back-ups."
            + " Achtergrondimport is optioneel. Je kunt toegang intrekken in de"
            + " Android-instellingen. Eerder geïmporteerde waarden blijven in je dagboek tot je ze"
            + " verwijdert. Memento stelt geen diagnoses en deelt geen gezondheidsgegevens"
            + " automatisch.");
    l.addView(t, new LinearLayout.LayoutParams(-1, -2));
    Button done = new Button(this);
    done.setText("Sluiten");
    done.setOnClickListener(v -> finish());
    l.addView(done);
    setContentView(l);
  }
}
