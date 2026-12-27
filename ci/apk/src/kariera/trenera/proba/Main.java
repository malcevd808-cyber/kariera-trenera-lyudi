package kariera.trenera.proba;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/** Окно с игрой. Всё лежит внутри приложения, в сеть оно не ходит. */
public class Main extends Activity {
  private static final String HOST = "appassets.androidplatform.net";
  private WebView w;
  private ValueCallback<Uri[]> pick;
  private byte[] save;

  @Override
  protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
    w = new WebView(this);
    w.setBackgroundColor(0xFF000000);
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(true);
    s.setTextZoom(100);
    w.addJavascriptInterface(new Bridge(), "Native");
    w.setWebViewClient(new WebViewClient() {
      @Override
      public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!HOST.equals(u.getHost())) return "blob".equals(u.getScheme()) || "data".equals(u.getScheme()) ? null : none();
        return file(u.getPath());
      }

      @Override
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        return !HOST.equals(r.getUrl().getHost());
      }
    });
    w.setWebChromeClient(new WebChromeClient() {
      @Override
      public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (pick != null) pick.onReceiveValue(null);
        pick = cb;
        try {
          Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE);
          String[] a = p.getAcceptTypes();
          i.setType(a != null && a.length == 1 && a[0].indexOf('/') > 0 ? a[0] : "*/*");
          i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
          startActivityForResult(i, 1);
          return true;
        } catch (RuntimeException e) {
          pick = null;
          return false;
        }
      }
    });
    setContentView(w);
    full();
    if (b == null || w.restoreState(b) == null) w.loadUrl("https://" + HOST + "/index.html");
  }

  private WebResourceResponse none() {
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
  }

  private WebResourceResponse file(String p) {
    String f = "www" + (p == null || p.equals("/") ? "/index.html" : p), m = mime(f);
    if (f.contains("..")) return none();
    try {
      Map<String, String> h = new HashMap<String, String>();
      h.put("Cache-Control", "no-cache");
      return new WebResourceResponse(m, m.startsWith("text/") || m.endsWith("json") ? "utf-8" : null, 200, "OK", h, getAssets().open(f, AssetManager.ACCESS_STREAMING));
    } catch (IOException e) {
      return none();
    }
  }

  private static String mime(String f) {
    String e = f.substring(f.lastIndexOf('.') + 1);
    switch (e) {
      case "html": return "text/html";
      case "js": return "text/javascript";
      case "css": return "text/css";
      case "json": return "application/json";
      case "webp": return "image/webp";
      case "png": return "image/png";
      case "jpg": return "image/jpeg";
      case "svg": return "image/svg+xml";
      case "woff2": return "font/woff2";
      case "mp3": return "audio/mpeg";
      case "glb": return "model/gltf-binary";
      default: return "application/octet-stream";
    }
  }

  private void full() {
    w.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }

  @Override
  public void onWindowFocusChanged(boolean f) {
    super.onWindowFocusChanged(f);
    if (f) full();
  }

  @Override
  protected void onActivityResult(int c, int r, Intent d) {
    if (c == 1 && pick != null) {
      Uri[] u = null;
      if (r == RESULT_OK && d != null) {
        if (d.getClipData() != null) {
          u = new Uri[d.getClipData().getItemCount()];
          for (int i = 0; i < u.length; i++) u[i] = d.getClipData().getItemAt(i).getUri();
        } else if (d.getData() != null) u = new Uri[] {d.getData()};
      }
      pick.onReceiveValue(u);
      pick = null;
    } else if (c == 2) {
      boolean ok = false;
      if (r == RESULT_OK && d != null && d.getData() != null && save != null) {
        try {
          OutputStream o = getContentResolver().openOutputStream(d.getData());
          o.write(save);
          o.close();
          ok = true;
        } catch (IOException e) {
          ok = false;
        }
      }
      save = null;
      js("window.onSaved&&onSaved(" + ok + ")");
    }
  }

  private void js(String s) {
    w.evaluateJavascript(s, null);
  }

  @Override
  public void onBackPressed() {
    js("window.onBack?onBack():Native.exit()");
  }

  @Override
  protected void onPause() {
    js("window.onHide&&onHide()");
    super.onPause();
    w.onPause();
  }

  @Override
  protected void onResume() {
    super.onResume();
    w.onResume();
    js("window.onShow&&onShow()");
  }

  /** То, что игра просит у приложения: сохранить файл и закрыться. */
  private class Bridge {
    @JavascriptInterface
    public void save(final String name, final String type, final String text) {
      runOnUiThread(new Runnable() {
        @Override
        public void run() {
          save = text.getBytes(StandardCharsets.UTF_8);
          try {
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name), 2);
          } catch (RuntimeException e) {
            save = null;
            js("window.onSaved&&onSaved(false)");
          }
        }
      });
    }

    @JavascriptInterface
    public void exit() {
      runOnUiThread(new Runnable() {
        @Override
        public void run() {
          finish();
        }
      });
    }
  }
}
