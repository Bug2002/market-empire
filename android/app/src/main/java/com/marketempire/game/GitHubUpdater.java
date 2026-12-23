package com.marketempire.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

/** Checks GitHub Releases for a newer signed APK and installs it in-place (preserving save data). */
public final class GitHubUpdater {
    private static final String REPO = "Bug2002/market-empire";
    private static final String LATEST_API = "https://api.github.com/repos/" + REPO + "/releases/latest";

    private GitHubUpdater() {}

    public static void checkAsync(Activity activity) {
        new Thread(() -> {
            try {
                String currentVersion = getInstalledVersionName(activity);
                JSONObject release = fetchJson(LATEST_API);
                if (release == null) return;

                String tag = release.optString("tag_name", "").trim();
                String latestVersion = tag.startsWith("v") || tag.startsWith("V") ? tag.substring(1) : tag;
                if (!isNewerVersion(latestVersion, currentVersion)) return;

                String apkUrl = findApkUrl(release.optJSONArray("assets"));
                if (apkUrl == null) return;

                String notes = release.optString("body", "").trim();
                activity.runOnUiThread(() -> {
                    if (activity.isFinishing() || activity.isDestroyed()) return;
                    String msg = "Market Empire v" + latestVersion + " is available (you have v" + currentVersion + ").\n\n"
                            + "Your saved game data will stay intact.";
                    if (!notes.isEmpty()) msg += "\n\nWhat's new:\n" + notes;
                    new AlertDialog.Builder(activity)
                            .setTitle("Update available")
                            .setMessage(msg)
                            .setPositiveButton("Update now", (d, w) -> startDownload(activity, apkUrl, latestVersion))
                            .setNegativeButton("Later", null)
                            .show();
                });
            } catch (Exception ignored) {
                // Offline or GitHub unreachable: keep playing silently.
            }
        }).start();
    }

    private static void startDownload(Activity activity, String apkUrl, String version) {
        if (Build.VERSION.SDK_INT >= 26 && !activity.getPackageManager().canRequestPackageInstalls()) {
            Toast.makeText(activity, "Allow installing updates from Market Empire, then tap Update again.", Toast.LENGTH_LONG).show();
            Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + activity.getPackageName()));
            activity.startActivity(settings);
            return;
        }

        ProgressDialog dialog = new ProgressDialog(activity);
        dialog.setTitle("Downloading v" + version);
        dialog.setMessage("Please wait...");
        dialog.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL);
        dialog.setMax(100);
        dialog.setCancelable(false);
        dialog.show();

        new Thread(() -> {
            try {
                File out = ApkFileProvider.getUpdateFile(activity);
                HttpURLConnection conn = openWithRedirects(apkUrl);
                int total = conn.getContentLength();
                try (InputStream in = conn.getInputStream();
                     FileOutputStream fos = new FileOutputStream(out)) {
                    byte[] buf = new byte[8192];
                    int n;
                    long read = 0;
                    while ((n = in.read(buf)) != -1) {
                        fos.write(buf, 0, n);
                        read += n;
                        if (total > 0) {
                            int pct = (int) ((read * 100) / total);
                            activity.runOnUiThread(() -> dialog.setProgress(pct));
                        }
                    }
                }
                activity.runOnUiThread(() -> {
                    dialog.dismiss();
                    launchInstaller(activity);
                });
            } catch (Exception e) {
                activity.runOnUiThread(() -> {
                    dialog.dismiss();
                    Toast.makeText(activity, "Update download failed. Try again later.", Toast.LENGTH_LONG).show();
                });
            }
        }).start();
    }

    private static void launchInstaller(Activity activity) {
        Uri uri = Uri.parse("content://" + ApkFileProvider.AUTHORITY + "/MarketEmpire.apk");
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        activity.startActivity(intent);
    }

    private static JSONObject fetchJson(String urlStr) throws Exception {
        HttpURLConnection conn = openWithRedirects(urlStr);
        conn.setRequestProperty("Accept", "application/vnd.github+json");
        if (conn.getResponseCode() != 200) return null;
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream()))) {
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
        }
        return new JSONObject(sb.toString());
    }

    private static HttpURLConnection openWithRedirects(String urlStr) throws Exception {
        String current = urlStr;
        for (int i = 0; i < 6; i++) {
            HttpURLConnection conn = (HttpURLConnection) new URL(current).openConnection();
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(15000);
            conn.setInstanceFollowRedirects(true);
            conn.setRequestProperty("User-Agent", "MarketEmpire-Android");
            int code = conn.getResponseCode();
            if (code == HttpURLConnection.HTTP_MOVED_TEMP || code == HttpURLConnection.HTTP_MOVED_PERM
                    || code == HttpURLConnection.HTTP_SEE_OTHER || code == 307 || code == 308) {
                String loc = conn.getHeaderField("Location");
                if (loc != null) {
                    current = loc;
                    continue;
                }
            }
            return conn;
        }
        throw new IllegalStateException("Too many redirects");
    }

    private static String findApkUrl(JSONArray assets) {
        if (assets == null) return null;
        for (int i = 0; i < assets.length(); i++) {
            JSONObject a = assets.optJSONObject(i);
            if (a == null) continue;
            String name = a.optString("name", "");
            if (name.endsWith(".apk")) return a.optString("browser_download_url", null);
        }
        return null;
    }

    private static String getInstalledVersionName(Activity activity) throws Exception {
        PackageInfo info = activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0);
        return info.versionName == null ? "0.0.0" : info.versionName;
    }

    private static boolean isNewerVersion(String latest, String current) {
        if (latest.isEmpty() || current.isEmpty()) return false;
        String[] a = latest.split("[^0-9]+");
        String[] b = current.split("[^0-9]+");
        int len = Math.max(a.length, b.length);
        for (int i = 0; i < len; i++) {
            int ai = i < a.length && !a[i].isEmpty() ? Integer.parseInt(a[i]) : 0;
            int bi = i < b.length && !b[i].isEmpty() ? Integer.parseInt(b[i]) : 0;
            if (ai != bi) return ai > bi;
        }
        return false;
    }
}
