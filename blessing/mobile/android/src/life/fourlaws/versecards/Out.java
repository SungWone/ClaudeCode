package life.fourlaws.versecards;
import android.content.*; import android.database.*; import android.net.Uri; import android.os.ParcelFileDescriptor; import android.provider.OpenableColumns;
import java.io.*;
/** 카드 나누기: 방금 만든 카드 그림 한 장(cache/card.png)만 고른 앱에 읽기 전용으로 건넨다. 이름은 주소의 마지막 조각에서 가져온다. */
public class Out extends ContentProvider {
  static File file(Context c) { return new File(c.getCacheDir(), "card.png"); }
  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri u) { return "image/png"; }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { if (!"r".equals(mode)) throw new FileNotFoundException(); return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.MODE_READ_ONLY); }
  @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
    String[] cols = p == null ? new String[]{ OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE } : p; Object[] row = new Object[cols.length];
    for (int i = 0; i < cols.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(cols[i]) ? u.getLastPathSegment() : OpenableColumns.SIZE.equals(cols[i]) ? (Object) file(getContext()).length() : null;
    MatrixCursor c = new MatrixCursor(cols, 1); c.addRow(row); return c;
  }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
