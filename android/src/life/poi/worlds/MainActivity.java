package life.poi.worlds;

import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Insets;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Hosts only the packaged game. The native service owns the playback clock. */
public final class MainActivity extends Activity {
    private static final String GAME = "https://appassets.androidplatform.net/index.html";
    private static final int BACKGROUND = 0xff080e1b;
    private FrameLayout root;
    private WebView web;
    private boolean attached;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        root = new FrameLayout(this);
        root.setBackgroundColor(BACKGROUND);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        try {
            web = new WebView(this);
            web.setBackgroundColor(BACKGROUND);
            // Keep the game alive through screen-off. Never pause WebView timers
            // in Activity.onPause/onStop or reload the page on notification taps.
            web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
            WebSettings settings = web.getSettings();
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setAllowFileAccessFromFileURLs(false);
            settings.setAllowUniversalAccessFromFileURLs(false);
            settings.setBlockNetworkLoads(true);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            settings.setGeolocationEnabled(false);
            settings.setDomStorageEnabled(true);
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setJavaScriptEnabled(true);
            web.setWebViewClient(new GameClient());
            web.setWebChromeClient(new WebChromeClient());
            web.addJavascriptInterface(new WorldsBridge(this), "WorldsAndroid");
            root.addView(web);
            PlaybackService.attach(this);
            attached = true;
            web.loadUrl(GAME);
        } catch (RuntimeException unavailable) {
            showError("Could not open the game. Check that Android System WebView is enabled and up to date.");
        }
    }

    private static boolean gameUrl(String url) {
        return GAME.equals(url) || url.startsWith(GAME + "#");
    }

    private static boolean localFrame(WebResourceRequest request) {
        if (request.isForMainFrame()) return false;
        String url = request.getUrl().toString();
        return "about:srcdoc".equals(url) || "about:blank".equals(url);
    }

    private final class GameClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return request.isForMainFrame() ? !gameUrl(request.getUrl().toString()) : !localFrame(request);
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            if (request.isForMainFrame() && "GET".equals(request.getMethod()) && gameUrl(url)) {
                Map<String, String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-store");
                headers.put("X-Content-Type-Options", "nosniff");
                headers.put("Content-Security-Policy", "default-src 'none'; base-uri 'none'; form-action 'none'; "
                        + "script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'unsafe-inline'; "
                        + "img-src data:; media-src blob: data:; worker-src blob:; frame-src 'self' about:");
                try {
                    return new WebResourceResponse("text/html", "UTF-8", 200, "OK", headers,
                            getAssets().open("index.html", AssetManager.ACCESS_STREAMING));
                } catch (IOException missing) {
                    return failure(500, "Game unavailable");
                }
            }
            if (localFrame(request) || (!request.isForMainFrame() && url.startsWith("data:image/"))) {
                return null;
            }
            return failure(403, "Forbidden");
        }

        private WebResourceResponse failure(int code, String message) {
            return new WebResourceResponse("text/plain", "UTF-8", code, message, null,
                    new ByteArrayInputStream(new byte[0]));
        }

        @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame() && view == web) showError("Could not load the offline game.");
        }

        @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
            if (request.isForMainFrame() && view == web) showError("The offline game files could not be read.");
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view == web) showError("Android closed the game window. Reopen the game to start a new session.");
            return true;
        }
    }

    /** Receives service events on the UI thread, including headset and notification controls. */
    public void dispatch(int token, String event) {
        if (web == null || isFinishing() || isDestroyed()) return;
        web.evaluateJavascript("window.WorldsPhone && window.WorldsPhone.receive("
                + token + "," + JSONObject.quote(event) + ")", null);
    }

    private void back() {
        if (web != null && web.canGoBack()) web.goBack();
        else moveTaskToBack(true);
    }

    @Override public void onBackPressed() {
        back();
    }

    private void showError(String message) {
        release();
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        TextView text = new TextView(this);
        text.setGravity(Gravity.CENTER);
        text.setText(message);
        text.setTextSize(18);
        text.setPadding(36, 36, 36, 36);
        panel.addView(text);
        Button retry = new Button(this);
        retry.setText("Reopen game");
        retry.setOnClickListener(v -> recreate());
        panel.addView(retry);
        root.addView(panel);
    }

    private void release() {
        if (attached) {
            attached = false;
            PlaybackService.detach(this);
        }
        if (web != null) {
            WebView old = web;
            web = null;
            root.removeView(old);
            old.destroy();
        }
    }

    @Override protected void onDestroy() {
        release();
        super.onDestroy();
    }
}
