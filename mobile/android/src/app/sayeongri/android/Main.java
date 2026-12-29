package app.sayeongri.android;
import android.app.Activity; import android.content.*; import android.graphics.Color; import android.net.Uri; import android.os.*; import android.provider.MediaStore; import android.view.*; import android.webkit.*; import android.widget.FrameLayout;
import java.io.*; import java.util.*;
/** 4영리에 대해서 들어보셨습니까?: 앱에 담은 화면(assets/web)을 띄운다. 카드 저장, 바탕색, 뒤로가기만 이 프로그램이 맡는다. */
public class Main extends Activity {
  static final String HOST = "app.sayeongri", ORIGIN = "https://" + HOST;
  private WebView web; private FrameLayout root; private byte[] card;
  private static final Map<String, String> TYPES = new HashMap<>();
  static { String[] t = {"html","text/html","js","text/javascript","css","text/css","txt","text/plain","ttf","font/ttf","mp3","audio/mpeg","webp","image/webp"}; for (int i = 0; i < t.length; i += 2) TYPES.put(t[i], t[i + 1]); }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
    web = new WebView(this); web.setBackgroundColor(Color.TRANSPARENT); root = new FrameLayout(this); root.addView(web, new FrameLayout.LayoutParams(-1, -1)); setContentView(root); tint("#1b0c05");
    // 안드로이드 15 이상은 화면을 상태 표시줄 밑까지 그리므로, 시스템 막대와 키보드만큼 띄운다
    if (Build.VERSION.SDK_INT >= 30) root.setOnApplyWindowInsetsListener((v, in) -> { android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout()); v.setPadding(i.left, i.top, i.right, i.bottom); return WindowInsets.CONSUMED; });
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setTextZoom(100);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return HOST.equals(r.getUrl().getHost()) ? serve(r) : null; }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (HOST.equals(r.getUrl().getHost())) return false;
        String c = r.getUrl().getScheme(); if (r.hasGesture() && ("https".equals(c) || "tel".equals(c))) try { startActivity(new Intent("tel".equals(c) ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { } // 상담 안내
        return true;
      }
    });
    web.addJavascriptInterface(new Object() {
      @JavascriptInterface public void save(String b64) { byte[] d = android.util.Base64.decode(b64, android.util.Base64.DEFAULT); runOnUiThread(() -> Main.this.save(d)); }
      @JavascriptInterface public void tint(String hex) { runOnUiThread(() -> Main.this.tint(hex)); }
      /** 통신사가 알려 주는 나라. 없으면 유심, 그것도 없으면 기기에 설정된 나라. 권한이 필요 없다 */
      @JavascriptInterface public String country() {
        android.telephony.TelephonyManager t = (android.telephony.TelephonyManager) getSystemService(TELEPHONY_SERVICE); String c = t == null ? "" : t.getNetworkCountryIso();
        if (t != null && (c == null || c.isEmpty())) c = t.getSimCountryIso(); return (c == null || c.isEmpty() ? Locale.getDefault().getCountry() : c).toUpperCase(Locale.ROOT);
      }
    }, "SandNative");
    web.loadUrl(ORIGIN + "/index.html");
  }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { root.removeAllViews(); web.destroy(); super.onDestroy(); }

  /** 그림 방식에 맞춰 화면 둘레 색과 상태 표시줄 글자색을 바꾼다 */
  private void tint(String hex) {
    int c; try { c = Color.parseColor(hex); } catch (RuntimeException e) { return; }
    boolean light = Color.luminance(c) > .4; root.setBackgroundColor(c); Window w = getWindow(); w.setStatusBarColor(c); w.setNavigationBarColor(c); View d = w.getDecorView();
    int f = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR; d.setSystemUiVisibility(light ? d.getSystemUiVisibility() | f : d.getSystemUiVisibility() & ~f);
  }

  // 뒤로가기: 메뉴가 열려 있으면 닫고, 아니면 앞 장면으로, 첫 화면이면 앱을 닫는다. 안드로이드 13 이상(target 36)은 onBackPressed 를 부르지 않는다.
  static final String BACK = "(function(){var m=document.getElementById('menu'),b=document.getElementById('back');if(m&&!m.hidden){document.getElementById('menuBtn').click();return 1}if(b&&!b.disabled){b.click();return 1}return 0})()";
  private void back() { web.evaluateJavascript(BACK, v -> { if (!"1".equals(v)) finish(); }); }
  @Override public void onBackPressed() { back(); }
  @Override protected void onPostCreate(Bundle b) { super.onPostCreate(b); if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back); }

  /** 기념 카드: 안드로이드 10 이상은 사진첩에 바로, 그 아래는 저장할 곳을 물어서 넣는다 */
  private void save(byte[] d) {
    String name = "sayeongri-card-" + System.currentTimeMillis() + ".png";
    if (Build.VERSION.SDK_INT < 29) { card = d; Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("image/png"); i.putExtra(Intent.EXTRA_TITLE, name); try { startActivityForResult(i, 3); } catch (ActivityNotFoundException e) { saved(false); } return; }
    ContentValues v = new ContentValues(); v.put(MediaStore.Images.Media.DISPLAY_NAME, name); v.put(MediaStore.Images.Media.MIME_TYPE, "image/png"); v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/4영리"); v.put(MediaStore.Images.Media.IS_PENDING, 1);
    Uri u = null; try { u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v); write(u, d); v.clear(); v.put(MediaStore.Images.Media.IS_PENDING, 0); getContentResolver().update(u, v, null, null); saved(true); }
    catch (Exception e) { if (u != null) getContentResolver().delete(u, null, null); saved(false); }
  }
  private void write(Uri u, byte[] d) throws IOException { try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(d); } }
  @Override protected void onActivityResult(int q, int r, Intent i) { if (q != 3) return; boolean ok = false; if (r == RESULT_OK && i != null && card != null) try { write(i.getData(), card); ok = true; } catch (Exception e) { } card = null; saved(ok); }
  private void saved(boolean ok) { web.evaluateJavascript("window.sandSaved && sandSaved(" + ok + ")", null); }

  private WebResourceResponse serve(WebResourceRequest r) {
    String p = r.getUrl().getPath(); if (p == null || p.equals("/")) p = "/index.html";
    String type = TYPES.getOrDefault(p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT), "application/octet-stream"), enc = type.startsWith("text/") ? "utf-8" : null;
    Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache"); h.put("Accept-Ranges", "bytes");
    try (InputStream in = getAssets().open("web" + p)) {
      ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] buf = new byte[65536]; for (int n; (n = in.read(buf)) > 0; ) o.write(buf, 0, n); byte[] d = o.toByteArray();
      String g = r.getRequestHeaders().get("Range"); int from = 0;
      if (g != null && g.matches("bytes=\\d+-\\d*")) { // 녹음은 구간으로 나눠 달라고 할 때가 있다
        String[] a = g.substring(6).split("-"); from = Integer.parseInt(a[0]); int to = a.length > 1 ? Math.min(Integer.parseInt(a[1]), d.length - 1) : d.length - 1;
        if (from <= to) { h.put("Content-Range", "bytes " + from + "-" + to + "/" + d.length); h.put("Content-Length", "" + (to - from + 1)); return new WebResourceResponse(type, enc, 206, "Partial Content", h, new ByteArrayInputStream(d, from, to - from + 1)); }
      }
      h.put("Content-Length", "" + d.length); return new WebResourceResponse(type, enc, 200, "OK", h, new ByteArrayInputStream(d));
    } catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0])); }
  }
}
