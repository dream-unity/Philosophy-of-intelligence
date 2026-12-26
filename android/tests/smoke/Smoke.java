package life.poi.worlds.smoke;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.media.AudioManager;
import android.view.KeyEvent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.os.PowerManager;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;

import org.json.JSONArray;

import java.io.InputStream;
import java.lang.reflect.Method;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

/** Separate signed instrumentation APK. Use an emulator without lock credentials. */
public final class Smoke extends Instrumentation {
    private static final String APP = "life.poi.worlds";
    private static final long HZ = 48000;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Activity activity;
    private PowerManager power;
    private Method played, token, playing;
    private String stage = "launch";
    private boolean sentience;

    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        start();
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        int code = Activity.RESULT_CANCELED;
        try {
            power = getTargetContext().getSystemService(PowerManager.class);
            wake();
            activity = startActivitySync(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
                    .setClassName(APP, APP + ".MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            Class<?> service = getTargetContext().getClassLoader().loadClass(APP + ".PlaybackService");
            played = measurement(service, "played");
            token = measurement(service, "token");
            playing = measurement(service, "playing");
            crossDomain(result);
            standalone(result);
            result.putString("worlds", "PASS");
            code = Activity.RESULT_OK;
        } catch (Throwable failure) {
            result.putString("worlds", "FAIL");
            result.putString("stage", stage);
            result.putString("error", Log.getStackTraceString(failure));
            try {
                wake();
                if (activity != null) {
                    result.putString("audio", js("return ['lock-progress','trial','feedback','explanation',"
                            + "'palace-load','number-status'].map(k=>$(k)?.innerText).join(' ').slice(0,800)"));
                }
            } catch (Throwable ignored) {}
        } finally {
            finish(code, result);
        }
    }

    private static Method measurement(Class<?> service, String name) throws Exception {
        Method method = service.getDeclaredMethod(name);
        method.setAccessible(true);
        return method;
    }

    private void crossDomain(Bundle result) throws Exception {
        stage = "load packaged Worlds";
        waitFor(35000, () -> yes("document.readyState==='complete' && window.WorldsPhone"
                + " && window.WorldsLive?.native && $('start') && $('count')?.options.length===3"));
        stage = "configure three voices and one-minute palaces";
        js("check('stereo'); set('count',3); set('n',2); set('trialsPerRound',3);"
                + "set('duration',10); set('loci',1); set('interval',0); check('palaceNumbers')");
        waitFor(17000, () -> yes("!$('palace-options').disabled && $('pal-trios').options.length>0"));
        js("check('pal-listening'); check('pal-stereo'); set('pal-trios',1); set('pal-seconds',2);"
                + "if(!$('options').checkValidity() || $('start').disabled) throw Error('Invalid settings');"
                + "$('start').click()");
        stage = "Worlds playback";
        result.putLong("worldsLockedFrames", lockedRun(305));
        stage = "Worlds pause";
        waitFor(10000, () -> yes("!document.hidden && d.querySelector('#trial [data-do=pause]')"));
        js("d.querySelector('#trial [data-do=pause]').click()");
        waitFor(5000, () -> !running() && yes("d.querySelector('#trial [data-do=pause]').innerText==='Resume'"));
        long paused = frames();
        SystemClock.sleep(1100);
        require(!running() && frames() == paused, "Playback advanced while paused");
        stage = "Worlds results";
        js("d.querySelector('#trial [data-do=end]').click()");
        waitFor(5000, () -> yes("!$('done').hidden") && !running());
        String summary = js("const log=JSON.parse(localStorage.getItem('poi.emergent-imagination.cross.v1')).log[0];"
                + "if(!log.stereo || log.trialsPerRound!==3 || log.rounds<3 || log.total<9 || log.seconds<300"
                + " || !(log.numbers?.heard>=60)) throw Error($('done').innerText.slice(0,300));"
                + "return log.rounds+' palaces, '+log.total+' trials, '+log.numbers.heard+' number trials'");
        result.putString("summary", summary);
        js("d.querySelector('#done [data-do=back]').click()");
        waitFor(5000, () -> yes("!$('setup').hidden && !history.state?.crossPlaying"));
    }

    private void standalone(Bundle result) throws Exception {
        stage = "load standalone Sentience";
        js("$('open-training').click()");
        waitFor(15000, () -> yes("$('sentience-frame') && !$('sentience-frame').hidden"
                + " && $('sentience-frame').contentWindow.WorldsLive?.native"));
        sentience = true;
        js("check('stereo'); check('number-listening'); set('trios',1); set('number-seconds',2);"
                + "set('session',5); $('start').click()");
        stage = "Sentience playback";
        result.putLong("sentienceLockedFrames", lockedRun(14));
        stage = "Sentience pause and stop";
        waitFor(8000, () -> yes("!d.hidden && +$('number-heard').textContent>=5"));
        js("$('pause').click()");
        waitFor(5000, () -> !running() && yes("$('pause').textContent==='Resume'"));
        js("$('stop').click()");
        waitFor(5000, () -> !running() && yes("!$('start').disabled && $('stop').disabled"));
    }

    private void mediaKey(int key) {
        AudioManager audio = getTargetContext().getSystemService(AudioManager.class);
        audio.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, key));
        audio.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, key));
    }

    private long frames() throws Exception { return (Long) played.invoke(null); }
    private boolean running() throws Exception { return (Boolean) playing.invoke(null); }

    private long lockedRun(int seconds) throws Exception {
        waitFor(20000, () -> running() && frames() >= HZ);
        int generation = (Integer) token.invoke(null);
        command("input keyevent KEYCODE_SLEEP");
        waitFor(5000, () -> !power.isInteractive());
        // Avoid waking the renderer with evaluateJavascript or polling its
        // timers. Observe only frames actually consumed by the device.
        long origin = frames(), previous = origin, start = SystemClock.elapsedRealtime();
        long last = start, nextReport = 60000;
        do {
            SystemClock.sleep(5000);
            long now = SystemClock.elapsedRealtime(), current = frames();
            long progress = current - origin;
            String detail = stage + " after " + (now - start) + " ms and " + progress + " frames";
            require(!power.isInteractive(), "Display woke during " + detail);
            require(running() && (Integer) token.invoke(null) == generation, "Playback interrupted in " + detail);
            require(current - previous >= (now - last) * 24, "Audio clock stalled in " + detail);
            require(now - start < seconds * 1000L + 20000, "Audio clock too slow in " + detail);
            if (now - start >= nextReport) {
                Bundle status = new Bundle();
                status.putString("progress", detail);
                sendStatus(1, status);
                nextReport += 60000;
            }
            last = now;
            previous = current;
        } while (last - start < seconds * 1000L || previous - origin < seconds * HZ);
        if (sentience) {
            stage = "headset pause with display off";
            mediaKey(KeyEvent.KEYCODE_MEDIA_PAUSE);
            waitFor(5000, () -> !running());
            SystemClock.sleep(650);
            long atPause = frames();
            SystemClock.sleep(1250);
            require(!running() && frames() == atPause && !power.isInteractive(), "Unexpected restart");
            stage = "headset play with display off";
            mediaKey(KeyEvent.KEYCODE_MEDIA_PLAY);
            waitFor(10000, () -> running() && (Integer) token.invoke(null) != generation && frames() >= HZ);
            require(!power.isInteractive(), "Display woke on headset resume");
        }
        wake();
        return previous - origin;
    }

    private void command(String text) throws Exception {
        try (InputStream stream = new ParcelFileDescriptor.AutoCloseInputStream(
                getUiAutomation().executeShellCommand(text))) {
            while (stream.read() != -1) {} // Wait for the shell command to finish.
        }
    }

    private void wake() throws Exception {
        command("input keyevent KEYCODE_WAKEUP");
        command("wm dismiss-keyguard");
        waitFor(5000, () -> power.isInteractive());
    }

    private static WebView findWeb(View view) {
        if (view instanceof WebView) return (WebView) view;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                WebView child = findWeb(group.getChildAt(i));
                if (child != null) return child;
            }
        }
        return null;
    }

    private boolean yes(String expression) throws Exception {
        return "true".equals(js("return !!(" + expression + ")"));
    }

    private String js(String script) throws Exception {
        String document = sentience ? "document.getElementById('sentience-frame').contentDocument" : "document";
        String program = "(()=>{try{const d=" + document + ", $=id=>d.getElementById(id);"
                + "const check=id=>{let el=$(id); if(!el.checked)el.click(); if(!el.checked)throw Error(id)};"
                + "const set=(id,v)=>{let el=$(id);el.value=v;if(el.value!==String(v))throw Error(id);"
                + "for(const e of ['input','change'])el.dispatchEvent(new d.defaultView.Event(e,{bubbles:true}))};"
                + script + ";return 'ok'}catch(e){return 'ERROR '+e.message}})()";
        CompletableFuture<String> answer = new CompletableFuture<>();
        main.post(() -> {
            try {
                WebView web = findWeb(activity.getWindow().getDecorView());
                require(web != null, "No game WebView");
                web.evaluateJavascript(program, answer::complete);
            } catch (Throwable failure) {
                answer.completeExceptionally(failure);
            }
        });
        String raw = answer.get(12, TimeUnit.SECONDS);
        String value = new JSONArray("[" + raw + "]").optString(0);
        require(!value.startsWith("ERROR ") && !"null".equals(raw), "WebView " + value);
        return value;
    }

    private interface Condition { boolean satisfied() throws Exception; }
    private void waitFor(long timeout, Condition ready) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + timeout;
        while (!ready.satisfied()) {
            require(SystemClock.elapsedRealtime() < deadline, "Timed out during " + stage);
            SystemClock.sleep(150);
        }
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }
}
