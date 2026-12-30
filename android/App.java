package dev.carla.ui;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** An app of carla-ui: the page that `carla build -t wasm64-web` makes, in the WebView of the system. */
public class App extends Activity {
    private WebView page;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        page = new WebView(this);
        page.setBackgroundColor(Color.TRANSPARENT);
        page.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = page.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);            // the files of the app
        settings.setAllowFileAccess(false);             // the ones of assets don't need it
        settings.setAllowContentAccess(false);
        settings.setTextZoom(100);
        page.setWebChromeClient(new WebChromeClient());   // the dialogs of `Message` and `Ask`
        page.setWebViewClient(new WebViewClient() {
            // The page of the app never goes away: a link opens where it belongs
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return false;
                Uri to = request.getUrl();
                String kind = to.getScheme() == null ? "" : to.getScheme();
                if (kind.equals("http") || kind.equals("https") || kind.equals("mailto") || kind.equals("tel")) {
                    try { startActivity(new Intent(kind.equals("tel") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, to)); }
                    catch (ActivityNotFoundException nobody) { /* no program for it */ }
                }
                return true;
            }
        });

        // Under the bars of the system there is only the color of the app, and the keyboard makes the page smaller
        final FrameLayout room = new FrameLayout(this);
        room.addView(page, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        room.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View view, WindowInsets around) {
                view.setPadding(around.getSystemWindowInsetLeft(), around.getSystemWindowInsetTop(), around.getSystemWindowInsetRight(), around.getSystemWindowInsetBottom());
                return around.consumeSystemWindowInsets();
            }
        });
        setContentView(room);
        page.addJavascriptInterface(new Object() {
            @android.webkit.JavascriptInterface
            public void colors(final int back, final boolean dark) {
                runOnUiThread(new Runnable() { @Override public void run() { paint(room, back | 0xFF000000, dark); } });
            }
        }, "carla_android");
        page.loadUrl("file:///android_asset/index.html");
    }

    @SuppressWarnings("deprecation")
    private void paint(View room, int back, boolean dark) {
        room.setBackgroundColor(back);
        getWindow().setStatusBarColor(back);
        int flags = dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) {
            getWindow().setNavigationBarColor(back);
            if (!dark) flags |= 0x10;                   // SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        }
        room.setSystemUiVisibility(flags);
    }

    /** First what is open over the page, and then the app goes to the back, as it is */
    @Override
    public void onBackPressed() {
        page.evaluateJavascript("!!(window.carla_back && carla_back())", new android.webkit.ValueCallback<String>() {
            @Override public void onReceiveValue(String done) { if (!"true".equals(done)) moveTaskToBack(true); }
        });
    }

    @Override protected void onPause() { super.onPause(); page.onPause(); }
    @Override protected void onResume() { super.onResume(); page.onResume(); }
    @Override protected void onDestroy() { page.destroy(); super.onDestroy(); }
}
