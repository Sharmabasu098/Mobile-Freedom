package in.mobilefreedom.toolkit;

import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;

/**
 * Minimal launchable Phase 1 shell. No storage access or ASM behavior is implemented.
 */
public final class MainActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        TextView label = new TextView(this);
        label.setText(R.string.app_name);
        label.setTextSize(20);
        setContentView(label);
    }
}
