package life.poi.worlds;

import java.util.Arrays;
import java.util.concurrent.atomic.AtomicReference;

/** Standalone JVM tests. Run life.poi.worlds.PcmQueueTest. */
public final class PcmQueueTest {
    private static void check(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }

    private static void rejects(Runnable action) {
        try {
            action.run();
        } catch (IllegalStateException | IllegalArgumentException expected) {
            return;
        }
        throw new AssertionError("Invalid input accepted");
    }

    private static void stereo() {
        PcmQueue q = new PcmQueue();
        q.addWord(1, 16000, new short[]{300, 600}, true);
        q.addWord(2, 48000, new short[]{1000, 1000, 1000}, false);
        q.addWord(3, 24000, new short[]{-800, -1200}, true);
        // Out-of-order cues and a centre reading shorter than both sides.
        q.addCue(3, 2, .5f, 2, false);
        q.addCue(2, 2, 1, 1, false);
        q.addCue(1, 2, 1, 0, false);
        q.addCue(1, 9, 1, 1, false);
        short[] block = new short[32];
        check(q.mix(0, block, 16, 1) == 0, "No playback before commit");
        q.commit(5, false);
        check(q.buffered() == 5 && !q.finished(), "First interval");
        check(q.mix(0, block, 16, 1) == 5, "No premature playback");
        check(q.mix(5, block, 1, 1) == 0, "No uncommitted silence");
        q.commit(16, true);
        check(q.finished() && q.buffered() == 16, "Committed final boundary");
        check(q.mix(0, block, 16, 1) == 16, "Complete block");
        short[] expected = {0,0, 0,0, 1300,600, 1400,500, 1500,400,
                600,-600, 600,0, 600,0, 0,0, 300,300, 400,400,
                500,500, 600,600, 600,600, 600,600, 0,0};
        check(Arrays.equals(expected, block), "Lane timing or interpolation " + Arrays.toString(block));
        check(q.transientBytes() == 6, "Writing is not playing");
        q.prune(4);
        check(q.transientBytes() == 6, "Word discarded before final sample");
        q.prune(5);
        check(q.transientBytes() == 0, "Retained a completed short centre voice");
        check(q.mix(4, block, 1, 1) == 0, "Pruned sample replayed");
        check(q.mix(5, block, 1, .5f) == 1 && block[0] == 300 && block[1] == -300,
                "Volume or overlap after prune");
        check(q.mix(13, block, 16, 0) == 3 && block[0] == 0 && block[1] == 0, "Mute and tail");
        check(q.mix(16, block, 1, 1) == 0, "Extra tail added");
    }

    private static void replay() {
        PcmQueue q = new PcmQueue();
        short[] word = new short[22050];
        for (int i = 0; i < word.length; ++i) word[i] = (short) ((i * 9157) % 24000 - 12000);
        long origin = (1L << 32) + 899;
        q.addWord(9, 22050, word, false);
        q.addCue(9, origin, 1, 1, false);
        q.commit(origin + 48000, true);
        short[] all = new short[96000];
        check(q.mix(origin, all, 48000, 1) == 48000, "Long frame positions");
        check(all[0] == -12000 && all[95999] == word[word.length-1], "Source endpoints");
        q.prune(origin + 731);
        short[] partial = new short[3400];
        for (int start : new int[]{3000, 31017, 731, 46100}) {
            check(q.mix(origin + start, partial, 1700, 1) == 1700, "Short remix");
            check(Arrays.equals(partial, Arrays.copyOfRange(all, start * 2, start * 2 + 3400)),
                    "A route change changed PCM phase");
        }
        q.prune(origin + 48000);
        check(q.transientBytes() == 0, "One-shot not released");
    }

    private static void gainAndCutoff() {
        PcmQueue q = new PcmQueue();
        q.addWord(1, 48000, new short[]{32000,-32000}, false);
        q.addCue(1, 0, 2, 1, false);
        q.addWord(1, 48000, new short[]{32000,-32000}, false);
        q.addCue(1, 0, 2, 0, false);
        q.addWord(2, 48000, new short[]{32000,-32000,32000}, false);
        q.addCue(2, 2, 10, 1, true);
        q.addWord(3, 48000, new short[]{1,2}, false);
        q.addCue(3, 50, 1, 0, false);
        q.commit(4, true);
        check(q.transientBytes() == 14, "Unused audio at session cutoff");
        short[] out = new short[8];
        check(q.mix(0, out, 4, 1) == 4, "Clipped duration");
        check(out[0] > 30000 && out[2] < -30000 && Math.abs(out[0] - 2*out[1]) <= 1 &&
                Math.abs(out[2] - 2*out[3]) <= 1, "Linked limiter lost stereo balance");
        check(out[4] > 29000 && out[6] < -29000 && out[4] == out[5] && out[6] == out[7],
                "Speech limiter or centre balance");
        q.prune(4);
        check(q.transientBytes() == 0, "Clipped one-shot retained");
    }

    private static void liveMaster() {
        PcmQueue q = new PcmQueue();
        q.addWord(1, 48000, new short[]{1000, -1000}, true);
        q.addCue(1, 0, .5f, 1, true);  // Mono palace with its own number trim.
        q.addCue(1, 2, .5f, 0, true);
        q.addCue(1, 2, .25f, 1, true);
        q.addCue(1, 2, 1, 2, true);
        q.addCue(1, 4, 1, 2, false); // Right-hand stereo premise.
        q.commit(6, true);
        short[] out = new short[12];
        for (float master : new float[]{0, .5f, 1, 1.5f, 2, 0, 1}) {
            check(q.mix(0, out, 6, 1, master) == 6, "Master changed playback time");
            double g = master <= 1 ? master : Math.pow(10, master - 1);
            double stereo = master <= 1 ? master : 1 + .36 * (master - 1);
            check(out[0] == Math.round(500*g) && out[0] == out[1] && out[2] == Math.round(-500*g),
                    "Mono palace did not follow master");
            check(out[4] == Math.round(750*g) && out[5] == Math.round(1250*g),
                    "Triadic palace lost master or per-lane balance");
            check(out[8] == 0 && out[9] == Math.round(1000*stereo), "Stereo premise headroom");
        }
        rejects(() -> q.mix(0, out, 6, 1, Float.NaN));
        rejects(() -> q.mix(0, out, 6, 1, 2.1f));
    }

    private static void lifecycle() {
        PcmQueue q = new PcmQueue();
        short[] out = new short[2];
        rejects(() -> q.addWord(5, 0, out, true));
        rejects(() -> q.addWord(5, 48000, new short[0], true));
        rejects(() -> q.addCue(1, 0, 1, 1, false));
        q.addWord(5, 48000, new short[]{100,200}, true);
        rejects(() -> q.addWord(5, 48000, out, true));
        rejects(() -> q.addCue(5, 0, 1, 3, false));
        rejects(() -> q.addCue(5, 0, Float.NaN, 0, true));
        rejects(() -> q.addCue(5, Long.MAX_VALUE, 1, 0, true));
        long gap = 30 * 60 * 48000L;
        q.commit(gap, false);
        check(q.mix(gap - 1, out, 1, 1) == 1 && out[0] == 0 && out[1] == 0,
                "Silence between rounds");
        q.prune(gap);
        rejects(() -> q.addCue(5, gap - 1, 1, 1, false));
        rejects(() -> q.commit(gap - 1, true));
        q.addCue(5, gap, 1, 0, false);
        q.commit(gap + 2, true);
        check(q.mix(gap, out, 1, 1) == 1 && out[0] == 100 && out[1] == 0, "Post-palace cue");
        rejects(() -> q.addCue(5, gap + 2, 1, 0, false));
        rejects(() -> q.commit(gap + 3, true));
    }

    private static void concurrentPlayback() throws InterruptedException {
        final PcmQueue q = new PcmQueue();
        final int trials = 12000;
        final AtomicReference<Throwable> failure = new AtomicReference<>();
        q.addWord(1, 16000, new short[]{80}, true);
        Thread producer = new Thread(() -> {
            try {
                for (int i = 0; i < trials; ++i) {
                    q.addWord(2, 16000, new short[]{(short) i}, false);
                    q.addCue(1, 4L * i, 1, 0, false);
                    q.addCue(2, 4L * i, 1, 1, false);
                    q.commit(4L * (i + 1), i + 1 == trials);
                }
            } catch (Throwable t) { failure.set(t); }
        });
        producer.start();
        short[] out = new short[8];
        for (int i = 0; i < trials; ++i) {
            int count;
            while ((count = q.mix(4L * i, out, 4, 1)) == 0) {
                if (failure.get() != null) throw new AssertionError(failure.get());
                check(producer.isAlive() || q.buffered() >= 4L * (i + 1), "Producer ended early");
                Thread.yield();
            }
            check(count == 4 && out[0] == 80 + i && out[1] == i &&
                    out[4] == 80 + i && out[5] == i && out[6] == 0 && out[7] == 0,
                    "Skipped or reordered simultaneous cue " + i);
            q.prune(4L * (i + 1));
        }
        producer.join();
        check(q.finished() && failure.get() == null && q.transientBytes() == 0, "Lifecycle leak");
    }

    public static void main(String[] args) throws InterruptedException {
        stereo();
        replay();
        gainAndCutoff();
        liveMaster();
        lifecycle();
        concurrentPlayback();
        System.out.println("PcmQueue: all 6 test groups passed.");
    }
}
