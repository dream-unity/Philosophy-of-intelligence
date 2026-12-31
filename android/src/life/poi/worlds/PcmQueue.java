package life.poi.worlds;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.PriorityQueue;

/**
 * Live stereo speech on an absolute 48 kHz frame clock. The producer can post
 * the voices in any order, then commit the next interval. Only prune after the
 * device has played it. A route change can therefore remix any unheard frames.
 * All public operations are synchronized and perform no I/O or callbacks.
 */
public final class PcmQueue {
    private static final int RATE = 48000;
    private static final int BLOCK = 960;
    private final double[] scratch = new double[BLOCK * 2];
    private final HashMap<Integer, Word> words = new HashMap<>();
    private final PriorityQueue<Cue> pending = new PriorityQueue<>();
    private final ArrayList<Cue> cues = new ArrayList<>();
    private int head;
    private long through, discarded, bytes;
    private boolean last;

    private static final class Word {
        final int hz;
        final short[] pcm;
        final boolean reusable;
        final long length;

        Word(int hz, short[] pcm, boolean reusable) {
            this.hz = hz;
            this.pcm = pcm;
            this.reusable = reusable;
            length = Math.max(1L, Math.round(pcm.length * (double) RATE / hz));
        }
    }

    private static final class Cue implements Comparable<Cue> {
        final long start, end;
        final double gain;
        final int lane;
        final boolean limit;
        Word word;
        long furthestEnd;

        Cue(Word word, long start, float gain, int lane, boolean limit) {
            this.word = word;
            this.start = start;
            this.end = start + word.length;
            this.gain = gain;
            this.lane = lane;
            this.limit = limit;
        }

        @Override public int compareTo(Cue other) {
            int order = Long.compare(start, other.start);
            return order != 0 ? order : Integer.compare(lane, other.lane);
        }
    }

    /** Transfers ownership of the samples. A one-shot ID is consumed by addCue. */
    public synchronized void addWord(int id, int hz, short[] pcm, boolean reusable) {
        if (last) throw new IllegalStateException("Already finished");
        if (hz <= 0 || pcm == null || pcm.length == 0 || words.containsKey(id))
            throw new IllegalArgumentException("Invalid or duplicate word");
        words.put(id, new Word(hz, pcm, reusable));
        if (!reusable) bytes += pcm.length * 2L;
    }

    /** Lane 0 is left, 1 centre (both), 2 right. */
    public synchronized void addCue(int id, long start, float gain, int lane, boolean limit) {
        if (last) throw new IllegalStateException("Already finished");
        Word word = words.get(id);
        if (word == null || start < through || start > Long.MAX_VALUE - word.length ||
                lane < 0 || lane > 2 || !Float.isFinite(gain) || gain < 0)
            throw new IllegalArgumentException("Invalid or late cue");
        pending.add(new Cue(word, start, gain, lane, limit));
        if (!word.reusable) words.remove(id);
    }

    /** Silence between cues is playable, but only up to this exclusive boundary. */
    public synchronized void commit(long until, boolean last) {
        if (this.last || until < through) throw new IllegalStateException("Invalid commit");
        while (!pending.isEmpty() && pending.peek().start < until) {
            Cue cue = pending.remove();
            long previous = cues.isEmpty() ? 0 : cues.get(cues.size() - 1).furthestEnd;
            cue.furthestEnd = Math.max(cue.end, previous);
            cues.add(cue);
        }
        through = until;
        this.last = last;
        if (last) {
            // A timed cutoff may cancel queued future cues or truncate a word.
            while (!pending.isEmpty()) release(pending.remove());
            for (Word word : words.values()) if (!word.reusable) bytes -= word.pcm.length * 2L;
            words.clear();
        }
    }

    public synchronized long buffered() { return through; }
    public synchronized boolean finished() { return last; }
    public synchronized long transientBytes() { return bytes; }

    private void release(Cue cue) {
        if (!cue.word.reusable) bytes -= cue.word.pcm.length * 2L;
        cue.word = null;
    }

    public synchronized void prune(long played) {
        played = Math.min(through, played);
        if (played <= discarded) return;
        discarded = played;
        for (int i = head; i < cues.size(); i++) {
            Cue cue = cues.get(i);
            if (cue.start >= played) break;
            if (cue.word != null && (cue.end <= played || (last && played == through)))
                release(cue);
        }
        while (head < cues.size() && cues.get(head).word == null) head++;
        if (head == cues.size() || (head >= 512 && head >= cues.size() / 2)) {
            cues.subList(0, head).clear();
            head = 0;
        }
    }

    // A long centre reading may span several shorter side readings. A binary
    // search on the maximum end so far finds every overlapping voice, even
    // when the requested block starts in the middle of a word.
    private int firstOverlap(long start) {
        int low = head, high = cues.size();
        while (low < high) {
            int middle = (low + high) >>> 1;
            if (cues.get(middle).furthestEnd <= start) low = middle + 1;
            else high = middle;
        }
        return low;
    }

    /** Returns the number of interleaved stereo frames available, without consuming them. */
    public int mix(long start, short[] output, int frames, float volume) {
        return mix(start, output, frames, volume, 1);
    }

    public synchronized int mix(long start, short[] output, int frames, float volume, float master) {
        if (start < 0 || frames < 0 || frames > output.length / 2 ||
                !Float.isFinite(master) || master < 0 || master > 2 ||
                !Float.isFinite(volume) || volume < 0) throw new IllegalArgumentException("Invalid mix");
        if (start < discarded || start >= through) return 0;
        // Same curves as speech.js. Limited cues include the guide and
        // all number lanes. Stereo premises reserve their own clean headroom.
        double boosted = master <= 1 ? master : Math.pow(10, master - 1);
        double stereo = master <= 1 ? master : 1 + .36 * (master - 1);
        int available = (int) Math.min(frames, through - start);
        int offset = 0;
        while (offset < available) {
            int count = Math.min(BLOCK, available - offset);
            long from = start + offset, until = from + count;
            Arrays.fill(scratch, 0, 2 * count, 0.0);
            for (int i = firstOverlap(from); i < cues.size(); i++) {
                Cue cue = cues.get(i);
                if (cue.start >= until) break;
                if (cue.word == null || cue.end <= from) continue;
                addSamples(cue, from, until, cue.gain * (cue.limit ? boosted : stereo));
            }
            for (int i = 0; i < 2 * count; i += 2) {
                double left = scratch[i] * volume, right = scratch[i + 1] * volume;
                double peak = Math.max(Math.abs(left), Math.abs(right));
                // Link the final limiter across ears to retain the stereo image.
                if (peak > 30000) {
                    double scale = (30000 + 2767 * Math.tanh((peak - 30000) / 2767)) / peak;
                    left *= scale;
                    right *= scale;
                }
                output[2 * offset + i] = (short) Math.round(left);
                output[2 * offset + i + 1] = (short) Math.round(right);
            }
            offset += count;
        }
        return available;
    }

    private void addSamples(Cue cue, long from, long until, double gain) {
        Word word = cue.word;
        short[] pcm = word.pcm;
        long stop = Math.min(cue.end, until);
        for (long f = Math.max(from, cue.start); f < stop; f++) {
            // Absolute phase makes a restarted block bit-identical to the original.
            double phase = (f - cue.start) * (double) word.hz / RATE;
            int index = Math.min(pcm.length - 1, (int) phase);
            int next = Math.min(pcm.length - 1, index + 1);
            double value = (pcm[index] + (pcm[next] - pcm[index]) * (phase - index)) * gain;
            if (cue.limit && Math.abs(value) > .8 * 32768) {
                double soft = .8 + .18 * Math.tanh((Math.abs(value) / 32768 - .8) / .18);
                value = Math.copySign(soft * 32768, value);
            }
            int out = 2 * (int) (f - from);
            if (cue.lane != 2) scratch[out] += value;
            if (cue.lane != 0) scratch[out + 1] += value;
        }
    }
}
