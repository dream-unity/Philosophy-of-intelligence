package life.poi.worlds.smoke;

import android.app.*;
import android.content.Intent;
import android.media.*;
import android.os.IBinder;

import java.io.FileDescriptor;
import java.io.PrintWriter;

/** A separate UID in the test APK. Simulate a focus-owning music player without any music files. */
public final class MixProbe extends Service {
    private AudioManager audio;
    private AudioFocusRequest focus;
    private AudioTrack track;
    private volatile boolean lost;

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        if (track != null) return START_NOT_STICKY;
        getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel("probe", "Test playback", NotificationManager.IMPORTANCE_LOW));
        startForeground(1, new Notification.Builder(this, "probe")
                .setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("Mix test").build());
        audio = getSystemService(AudioManager.class);
        AudioAttributes attributes = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(attributes).setWillPauseWhenDucked(true)
                .setOnAudioFocusChangeListener(change -> {
                    if (change < 0) {
                        lost = true;
                        if (track != null) track.pause();
                    }
                }).build();
        if (audio.requestAudioFocus(focus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            lost = true;
            return START_NOT_STICKY;
        }
        short[] samples = new short[48000];
        for (int i = 0; i < samples.length; i++) samples[i] = (short)(128 * Math.sin(i * Math.PI / 60));
        track = new AudioTrack.Builder().setAudioAttributes(attributes)
                .setAudioFormat(new AudioFormat.Builder().setSampleRate(48000)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
                .setBufferSizeInBytes(samples.length * 2).setTransferMode(AudioTrack.MODE_STATIC).build();
        track.write(samples, 0, samples.length);
        track.setLoopPoints(0, samples.length, -1);
        track.play();
        return START_NOT_STICKY;
    }

    @Override protected void dump(FileDescriptor fd, PrintWriter out, String[] args) {
        out.println("mixFrames=" + (lost || track == null ? -1 : track.getPlaybackHeadPosition()));
    }

    @Override public void onDestroy() {
        if (focus != null) audio.abandonAudioFocusRequest(focus);
        if (track != null) track.release();
        track = null;
        super.onDestroy();
    }
}
