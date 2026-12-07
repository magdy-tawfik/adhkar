package com.tawfik.adhkar;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

public class MainActivity extends Activity {

    private static final String CHROME_LIGHT = "#EEF6F0";
    private static final String CHROME_LIGHT_NAV = "#F3F7F4";
    private static final String CHROME_DARK = "#0B1913";
    private static final String CHROME_DARK_NAV = "#0C1B15";
    private static final String PREFS = "adhkar";
    private static final String STATE_KEY = "state_v1";
    private static final String PAGE = "file:///android_asset/index.html";

    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            Window w = getWindow();
            w.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        }
        applyChrome(false);

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor(CHROME_LIGHT));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(true);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setDefaultTextEncodingName("utf-8");
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        }

        web.addJavascriptInterface(new Bridge(), "App");
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.setOnLongClickListener(new View.OnLongClickListener() {
            @Override
            public boolean onLongClick(View v) {
                return true;
            }
        });

        setContentView(web);
        web.loadUrl(pageUrl(getIntent()));
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (web != null) {
            web.loadUrl(pageUrl(intent));
        }
    }

    /** The page accepts ?tab=, ?t= and ?open= for quick navigation. */
    private String pageUrl(Intent intent) {
        if (intent == null) {
            return PAGE;
        }
        StringBuilder q = new StringBuilder();
        String open = intent.getStringExtra("open");
        if (open != null && open.length() > 0) {
            q.append("open=").append(open);
        }
        int tab = intent.getIntExtra("tab", 0);
        if (tab == 1 || tab == 2) {
            if (q.length() > 0) q.append('&');
            q.append("tab=").append(tab == 1 ? "morning" : "evening");
        }
        int theme = intent.getIntExtra("theme", 0);
        if (theme == 1 || theme == 2) {
            if (q.length() > 0) q.append('&');
            q.append("t=").append(theme == 1 ? "light" : "dark");
        }
        int variant = intent.getIntExtra("variant", 0);
        if (variant == 1 || variant == 2) {
            if (q.length() > 0) q.append('&');
            q.append("v=").append(variant == 1 ? "a" : "b");
        }
        Uri data = intent.getData();
        String query = data == null ? null : data.getQuery();
        if (query != null && query.length() > 0) {
            if (q.length() > 0) q.append('&');
            q.append(query);
        }
        return q.length() == 0 ? PAGE : PAGE + "?" + q;
    }

    /** Keeps the system bars in step with the page theme. */
    private void applyChrome(boolean dark) {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            w.setStatusBarColor(Color.parseColor(dark ? CHROME_DARK : CHROME_LIGHT));
            w.setNavigationBarColor(Color.parseColor(dark ? CHROME_DARK_NAV : CHROME_LIGHT_NAV));
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            View dv = w.getDecorView();
            int flags = dv.getSystemUiVisibility();
            if (dark) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            } else {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (dark) {
                    flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                } else {
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
            }
            dv.setSystemUiVisibility(flags);
        }
    }

    private class Bridge {
        @JavascriptInterface
        public String loadState() {
            return getSharedPreferences(PREFS, MODE_PRIVATE).getString(STATE_KEY, "");
        }

        @JavascriptInterface
        public void saveState(String json) {
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString(STATE_KEY, json).apply();
        }

        @JavascriptInterface
        public void setTheme(final String theme) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    applyChrome("dark".equals(theme));
                }
            });
        }

        @JavascriptInterface
        public void haptic() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    web.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY,
                            HapticFeedbackConstants.FLAG_IGNORE_GLOBAL_SETTING);
                }
            });
        }

        @JavascriptInterface
        public void copy(final String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) {
                cm.setPrimaryClip(ClipData.newPlainText("ذكر", text));
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Toast.makeText(MainActivity.this, "تم نسخ الذكر", Toast.LENGTH_SHORT).show();
                }
            });
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript(
                "(function(){try{return (window.__handleBack && window.__handleBack())?'1':'0';}catch(e){return '0';}})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (value == null || value.indexOf('1') < 0) {
                            finish();
                        }
                    }
                });
    }
}
