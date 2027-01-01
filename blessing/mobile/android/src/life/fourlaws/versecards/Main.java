package life.fourlaws.versecards;
import android.app.Activity; import android.content.*; import android.graphics.Color; import android.media.AudioManager; import android.net.Uri; import android.os.Build; import android.os.Bundle;
import android.webkit.*; import java.io.*; import java.util.*;
/** 말씀 카드: 앱에 담은 화면(assets/web)을 https://app.versecards/ 주소로 띄운다. 그림·글꼴·목소리·음악이 모두 앱 안에 있어 인터넷 없이 열린다. 인터넷은 영문 글꼴을 받을 때만 쓴다. */
public class Main extends Activity {
  static final String HOST = "app.versecards"; static final int BG = Color.rgb(17, 19, 18);
  private WebView web; private static final Map<String, String> TYPES = new HashMap<>();
  static { String[] t = {"html","text/html","js","text/javascript","css","text/css","png","image/png","mp3","audio/mpeg","ttf","font/ttf"}; for (int i = 0; i < t.length; i += 2) TYPES.put(t[i], t[i + 1]); }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); setVolumeControlStream(AudioManager.STREAM_MUSIC); WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
    web = new WebView(this); web.setBackgroundColor(BG); web.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER);
    android.widget.FrameLayout root = new android.widget.FrameLayout(this); root.setBackgroundColor(BG); root.addView(web, new android.widget.FrameLayout.LayoutParams(-1, -1)); setContentView(root);
    // 안드로이드 15 이상은 화면을 상태 표시줄 밑까지 그리므로, 시스템 막대·키보드·카메라 구멍만큼 띄운다
    if (Build.VERSION.SDK_INT >= 30) root.setOnApplyWindowInsetsListener((v, in) -> { android.graphics.Insets i = in.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.ime() | android.view.WindowInsets.Type.displayCutout()); v.setPadding(i.left, i.top, i.right, i.bottom); return android.view.WindowInsets.CONSUMED; });
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setTextZoom(100);
    web.addJavascriptInterface(new Object() {
      @JavascriptInterface public boolean save(String b64, String name) { return keep(b64, clean(name)); }
      @JavascriptInterface public boolean share(String b64, String name, String text) { return give(b64, clean(name), text); }
      @JavascriptInterface public void send(String text) { runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null))); }
      @JavascriptInterface public void copy(String text) { runOnUiThread(() -> ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("", text))); }
    }, "WordNative");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return HOST.equals(r.getUrl().getHost()) ? serve(r.getUrl()) : null; }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { if (HOST.equals(r.getUrl().getHost())) return false; outside(r.getUrl()); return true; }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    web.loadUrl("https://" + HOST + "/index.html");
    if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
  }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { ((android.view.ViewGroup) web.getParent()).removeView(web); web.destroy(); super.onDestroy(); }
  // 뒤로 가기: 분위기 창 닫기 → 맨 위로 → 앱 닫기
  private void back() { web.evaluateJavascript("window.appBack?appBack():0", v -> { if (!"1".equals(v)) finish(); }); }
  @Override public void onBackPressed() { back(); }
  private static String clean(String n) { return n.replaceAll("[\\\\/:*?\"<>|]", "_"); }
  private static byte[] bytes(String b64) { return android.util.Base64.decode(b64, android.util.Base64.DEFAULT); }
  // 카드 그림을 갤러리(Pictures/말씀 카드)에 담는다. 안드로이드 9 이하는 권한 없이 쓸 수 있는 앱 폴더에 담는다
  private boolean keep(String b64, String n) {
    Uri u = null; ContentResolver r = getContentResolver();
    try {
      byte[] d = bytes(b64);
      if (Build.VERSION.SDK_INT < 29) { try (OutputStream o = new FileOutputStream(new File(getExternalFilesDir(android.os.Environment.DIRECTORY_PICTURES), n))) { o.write(d); } return true; }
      ContentValues v = new ContentValues(); v.put("_display_name", n); v.put("mime_type", "image/png"); v.put("relative_path", "Pictures/" + getString(R.string.app_name)); v.put("is_pending", 1);
      u = r.insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v); if (u == null) return false; try (OutputStream o = r.openOutputStream(u)) { o.write(d); }
      v.clear(); v.put("is_pending", 0); r.update(u, v, null, null); return true;
    } catch (Exception e) { if (u != null) r.delete(u, null, null); return false; }
  }
  // 카드 그림과 말씀을 카카오톡·문자 같은 다른 앱으로 보낸다
  private boolean give(String b64, String n, String text) {
    try (OutputStream o = new FileOutputStream(Out.file(this))) { o.write(bytes(b64)); } catch (Exception e) { return false; }
    Uri u = new Uri.Builder().scheme("content").authority("life.fourlaws.versecards.out").appendPath(n).build();
    Intent i = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newRawUri("", u));
    runOnUiThread(() -> startActivity(Intent.createChooser(i, null))); return true;
  }
  private void outside(Uri u) { if (!"https".equals(u.getScheme())) return; try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { } }
  private WebResourceResponse serve(Uri u) {
    String p = u.getPath(); if (p == null || p.equals("/")) p = "/index.html"; Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache");
    String type = TYPES.getOrDefault(p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT), "application/octet-stream");
    try { if (p.contains("..")) throw new IOException(); return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, 200, "OK", h, getAssets().open("web" + p)); }
    catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0])); }
  }
}
