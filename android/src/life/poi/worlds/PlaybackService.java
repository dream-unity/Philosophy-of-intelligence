package life.poi.worlds;

import android.app.*;
import android.content.*;
import android.media.*;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.*;
import java.lang.ref.WeakReference;
import java.util.concurrent.atomic.AtomicInteger;

/** A media service, independent of the Activity's visibility and the WebView's timers. */
public final class PlaybackService extends Service {
    private static final int RATE = 48000, ID = 5;
    private static final String CHANNEL = "worlds_audio";
    private static final Handler UI = new Handler(Looper.getMainLooper());
    private static final AtomicInteger serial = new AtomicInteger();
    private static volatile WeakReference<MainActivity> activity = new WeakReference<>(null);
    private static volatile Run current;
    private static PlaybackService instance;
    private final AudioAttributes attributes = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
    private PowerManager.WakeLock lock;
    private MediaSession session;
    private AudioManager audio;
    private AudioFocusRequest focus;
    private boolean requested, foreground;
    private volatile boolean destroyed;
    private volatile Run rendering;
    private long renewAt;
    private PendingIntent show;

    static final class Run {
        final int token = serial.incrementAndGet();
        final PcmQueue queue = new PcmQueue();
        final String title;
        volatile long played;
        volatile boolean paused, held, finished;
        volatile float volume;
        Run(String title, float volume) { this.title = title; this.volume = volume; }
    }

    static void attach(MainActivity target) { activity = new WeakReference<>(target); }
    static void detach(MainActivity target) {
        if (target == activity.get()) {
            activity.clear();
            close(token(), true);
        }
    }
    static Run find(int id) { Run r = current; return r != null && id == r.token ? r : null; }
    static long played() { Run r = current; return r == null ? 0 : r.played; }
    static int token() { Run r = current; return r == null ? 0 : r.token; }
    static boolean playing() {
        Run r = current;
        return r != null && !r.paused && !r.held && !r.finished;
    }
    static int open(MainActivity owner, String title, float volume) {
        if (owner != activity.get()) return -1;
        Run r = new Run(title, volume);
        current = r;
        UI.post(() -> {
            if (r != current) return;
            if (owner != activity.get()) { close(r.token, true); return; }
            // Subsequent rounds reuse the foreground service even while locked.
            if (instance != null && instance.foreground) {
                instance.begin(r);
                return;
            }
            try {
                owner.startForegroundService(new Intent(owner, PlaybackService.class));
            } catch (RuntimeException denied) {
                r.paused = true;
                send(r, "error");
            }
        });
        return r.token;
    }
    static void close(int id, boolean finish) {
        Run r = find(id);
        if (r == null) return;
        r.paused = true;
        if (finish) r.finished = true;
        UI.post(() -> {
            if (current != r) return;
            if (instance != null) instance.rest(r);
            if (r.finished) current = null;
        });
    }
    private static void send(Run r, String action) {
        MainActivity target = activity.get();
        if (r != null && r == current && target != null) target.dispatch(r.token, action);
    }

    private void command(String event) {
        Run r = current;
        if (r == null) return;
        if ("pause".equals(event) || "stop".equals(event)) {
            r.paused = true;
            rest(r);
        }
        send(r, event);
        if ("stop".equals(event)) UI.postDelayed(() -> close(r.token, true), 1500);
    }
    private final BroadcastReceiver noisy = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            if (AudioManager.ACTION_AUDIO_BECOMING_NOISY.equals(intent.getAction())) command("pause");
        }
    };
    private void focusChanged(int change) {
        Run r = current;
        if (!requested || r == null || r.paused) return;
        if (change == AudioManager.AUDIOFOCUS_LOSS) { command("pause"); return; }
        r.held = change != AudioManager.AUDIOFOCUS_GAIN;
        if (r.held) releaseLock(); else renewLock();
        update(r);
    }

    @Override public void onCreate() {
        super.onCreate();
        instance = this;
        audio = getSystemService(AudioManager.class);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(attributes).setWillPauseWhenDucked(true)
                .setOnAudioFocusChangeListener(this::focusChanged, UI).build();
        lock = getSystemService(PowerManager.class).newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK, "Worlds:LiveSpeech");
        lock.setReferenceCounted(false);
        NotificationChannel channel = new NotificationChannel(CHANNEL,
                "Training audio", NotificationManager.IMPORTANCE_LOW);
        channel.setShowBadge(false);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
        show = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE);
        session = new MediaSession(this, "Worlds");
        session.setSessionActivity(show);
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { command("play"); }
            @Override public void onPause() { command("pause"); }
            @Override public void onStop() { command("stop"); }
            @Override public void onSkipToNext() { command("nexttrack"); }
            @Override public void onSkipToPrevious() { command("previoustrack"); }
        }, UI);
        session.setActive(true);
        IntentFilter filter = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(noisy, filter, RECEIVER_NOT_EXPORTED);
        else registerReceiver(noisy, filter);
        Thread thread = new Thread(this::render, "Worlds speech");
        thread.start();
    }
    private PendingIntent action(String name) {
        return PendingIntent.getService(this, 0,
                new Intent(this, PlaybackService.class).setAction(name), PendingIntent.FLAG_IMMUTABLE);
    }
    private Notification notification(String title, boolean active) {
        return new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.notification).setContentTitle(title)
                .setContentText(active ? "Training in progress" : "Training paused")
                .setContentIntent(show).setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOngoing(active).setOnlyAlertOnce(true)
                .addAction(new Notification.Action.Builder(active ? android.R.drawable.ic_media_pause :
                        android.R.drawable.ic_media_play, active ? "Pause" : "Play",
                        action(active ? "pause" : "play")).build())
                .addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel,
                        "Stop", action("stop")).build())
                .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken())
                        .setShowActionsInCompactView(0,1)).build();
    }
    private void update(Run r) {
        if (r == null || r != current || destroyed) return;
        boolean play = playing();
        long actions = PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_PLAY |
                PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_STOP |
                PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS;
        session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE,
                r.title).putString(MediaMetadata.METADATA_KEY_ARTIST, "Emergent Imagination").build());
        session.setPlaybackState(new PlaybackState.Builder().setActions(actions)
                .setState(r.finished ? PlaybackState.STATE_STOPPED :
                        play ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                        r.played / 48, play ? 1f : 0f).build());
        if (foreground) getSystemService(NotificationManager.class).notify(ID, notification(r.title, play));
    }
    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        Run r = current;
        if (!foreground) {
            startForeground(ID, notification(r == null ? "Cross-domain Worlds" : r.title, playing()));
            foreground = true;
        }
        if (r == null) { stopSelf(startId); return START_NOT_STICKY; }
        String action = intent == null ? null : intent.getAction();
        if (action != null) command(action);
        else begin(r);
        return START_NOT_STICKY;
    }
    @Override public IBinder onBind(Intent intent) { return null; }
    private void begin(Run r) {
        UI.removeCallbacks(tick);
        UI.removeCallbacks(expire);
        if (r.paused) { rest(r); return; }
        if (!requested) {
            requested = audio.requestAudioFocus(focus) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
            if (!requested) { command("pause"); return; }
        }
        rendering = r;
        renewLock();
        update(r);
        UI.post(tick);
    }
    private void renewLock() {
        long now = SystemClock.elapsedRealtime();
        if (now >= renewAt || !lock.isHeld()) {
            lock.acquire(120000L);
            renewAt = now + 60000L;
        }
    }
    private void releaseLock() { if (lock.isHeld()) lock.release(); }
    private void releaseAudio() {
        rendering = null;
        if (requested) { requested = false; audio.abandonAudioFocusRequest(focus); }
        releaseLock();
    }
    private final Runnable expire = () -> {
        if (current == null || current.paused) {
            foreground = false;
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
        }
    };
    private void rest(Run r) {
        UI.removeCallbacks(tick);
        UI.removeCallbacks(expire);
        releaseAudio();
        update(r);
        // Briefly retain the service during a transition between game nodes.
        UI.postDelayed(expire, r.finished ? 2500L : 900000L);
    }
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            Run r = rendering;
            if (r == null || r != current || r.paused || destroyed) return;
            send(r, "tick");
            if (r.queue.finished() && r.played >= r.queue.buffered()) {
                // Allow the UI to finalise scores. If it is suspended, keep
                // the last frame available for reconciliation on return.
                UI.postDelayed(() -> {
                    if (!destroyed && rendering == r && current == r && !r.paused) {
                        r.finished = r.paused = true;
                        rest(r);
                        send(r, "tick");
                    }
                }, 1500);
                return;
            }
            if (!r.held) renewLock();
            UI.postDelayed(this, 400);
        }
    };

    private AudioTrack newTrack() {
        int min = AudioTrack.getMinBufferSize(RATE, AudioFormat.CHANNEL_OUT_STEREO,
                AudioFormat.ENCODING_PCM_16BIT);
        return new AudioTrack.Builder().setAudioAttributes(attributes)
                .setAudioFormat(new AudioFormat.Builder().setSampleRate(RATE)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_STEREO)
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
                .setBufferSizeInBytes(Math.max(min * 2, 9600 * 4))
                .setTransferMode(AudioTrack.MODE_STREAM).build();
    }
    private boolean active(Run r) {
        return !destroyed && r == current && r == rendering && !r.paused && !r.held;
    }
    private void render() {
        android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_AUDIO);
        short[] block = new short[1920];
        int failures = 0, generation = 0;
        while (!destroyed) {
            Run r = rendering;
            if (r == null || !active(r) || r.queue.buffered() <= r.played) {
                SystemClock.sleep(20);
                continue;
            }
            if (r.token != generation) { failures = 0; generation = r.token; }
            AudioTrack track = null;
            long written = r.played, head = 0, moved = SystemClock.elapsedRealtime();
            int padding = 0;
            try {
                track = newTrack();
                track.play();
                while (active(r)) {
                    long now = SystemClock.elapsedRealtime();
                    long position = Integer.toUnsignedLong(track.getPlaybackHeadPosition());
                    long delta = (position - head) & 0xffffffffL;
                    head = position;
                    if (delta > written - r.played + padding)
                        throw new IllegalStateException("Audio route reset");
                    if (delta > 0) {
                        r.played = Math.min(written, r.played + delta);
                        r.queue.prune(r.played);
                        moved = now;
                        failures = 0;
                    }
                    if (r.queue.finished() && r.played >= r.queue.buffered()) break;
                    int count = r.queue.mix(written, block, 960, r.volume);
                    boolean pad = count == 0 && r.queue.finished() && padding < track.getBufferSizeInFrames();
                    if (pad) { java.util.Arrays.fill(block, (short)0); count = 960; }
                    if (count > 0) {
                        int n = track.write(block, 0, count * 2, AudioTrack.WRITE_NON_BLOCKING);
                        if (n < 0) throw new IllegalStateException("AudioTrack write " + n);
                        if (pad) padding += n / 2; else written += n / 2;
                        if (n == count * 2) continue;
                    }
                    if (written == r.played && count == 0) moved = now;
                    if (now - moved > 3000L) throw new IllegalStateException("Audio clock stalled");
                    SystemClock.sleep(count == 0 ? 12 : 5);
                }
            } catch (RuntimeException problem) {
                // Retry from the last *heard* sample after route changes and media-server restarts.
                if (active(r) && ++failures >= 4) {
                    r.paused = true;
                    UI.post(() -> { if (r == current && !destroyed) { rest(r); send(r, "error"); } });
                    failures = 0;
                }
                SystemClock.sleep(100);
            } finally {
                if (track != null) {
                    try { track.pause(); track.flush(); } catch (RuntimeException ignored) {}
                    track.release();
                }
            }
        }
    }
    @Override public void onTaskRemoved(Intent rootIntent) {
        command("stop");
        close(token(), true);
        stopSelf();
    }
    @Override public void onDestroy() {
        destroyed = true;
        instance = null;
        UI.removeCallbacks(tick);
        UI.removeCallbacks(expire);
        releaseAudio();
        unregisterReceiver(noisy);
        session.release();
        foreground = false;
        super.onDestroy();
    }
}
