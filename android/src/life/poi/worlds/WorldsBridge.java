package life.poi.worlds;

import android.util.Base64;
import android.webkit.JavascriptInterface;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/** Only available inside the offline WebView. No file or network interface. */
public final class WorldsBridge {
    private final MainActivity owner;
    WorldsBridge(MainActivity owner) { this.owner = owner; }

    private static float clamp(double level) {
        return Double.isFinite(level) ? (float)Math.max(0, Math.min(level, 1)) : 0;
    }

    @JavascriptInterface public int open(String title, double volume) {
        return PlaybackService.open(owner, "Sentience".equals(title) ? "Sentience n-back" :
                "Cross-domain Worlds", clamp(volume));
    }
    @JavascriptInterface public double frames(int token) {
        PlaybackService.Run r = PlaybackService.find(token);
        return r == null ? -1 : r.played;
    }
    @JavascriptInterface public double bytes(int token) {
        PlaybackService.Run r = PlaybackService.find(token);
        return r == null ? 0 : r.queue.transientBytes();
    }
    @JavascriptInterface public void level(int token, double volume) {
        PlaybackService.Run r = PlaybackService.find(token);
        if (r != null) r.volume = clamp(volume);
    }
    @JavascriptInterface public void master(int token, double value) {
        PlaybackService.Run r = PlaybackService.find(token);
        if (r != null && Double.isFinite(value)) r.master = (float)Math.max(0, Math.min(value, 2));
    }
    @JavascriptInterface public void close(int token) { PlaybackService.close(token, false); }
    @JavascriptInterface public void finish(int token) { PlaybackService.close(token, true); }

    @JavascriptInterface public boolean submit(int token, String data) {
        PlaybackService.Run run = PlaybackService.find(token);
        if (run == null || data == null || data.length() > 2097152) return false;
        if (run.paused) return true; // A Pause or Stop is already on its way to the game.
        PcmQueue q = run.queue;
        try {
            JSONObject batch = new JSONObject(data);
            JSONArray words = batch.getJSONArray("words"), cues = batch.getJSONArray("cues");
            for (int i = 0; i < words.length(); i++) {
                JSONArray word = words.getJSONArray(i);
                byte[] raw = Base64.decode(word.getString(2), Base64.NO_WRAP);
                if (raw.length % 2 != 0) return false;
                short[] samples = new short[raw.length/2];
                ByteBuffer.wrap(raw).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(samples);
                q.addWord(word.getInt(0), word.getInt(1), samples, word.getBoolean(3));
            }
            for (int i = 0; i < cues.length(); i++) {
                JSONArray cue = cues.getJSONArray(i);
                q.addCue(cue.getInt(0), cue.getLong(1), (float)cue.getDouble(2),
                        cue.getInt(3), cue.getBoolean(4));
            }
            q.commit(batch.getLong("until"), batch.getBoolean("last"));
            return run == PlaybackService.find(token);
        } catch (JSONException | RuntimeException invalid) {
            return false;
        }
    }
}
