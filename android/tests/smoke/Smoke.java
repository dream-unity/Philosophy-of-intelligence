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
import java.io.ByteArrayOutputStream;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.lang.reflect.Method;
import java.lang.reflect.Field;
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
            pentagon(result);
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
            try { stopPlayer(); } catch (Throwable ignored) {}
            finish(code, result);
        }
    }

    private static Method measurement(Class<?> service, String name) throws Exception {
        Method method = service.getDeclaredMethod(name);
        method.setAccessible(true);
        return method;
    }

    private void pentagon(Bundle result) throws Exception {
        stage = "load Pentagon Advanced";
        waitFor(35000, () -> yes("document.readyState==='complete' && window.WorldsLive?.native"
                + " && window.Pentagon && $('n')?.options.length===20"));
        js("check('pentagon'); if(+$('n').value!==1 || +$('trialsPerRound').value!==10"
                + " || !$('stereo').disabled) throw Error('Incorrect Pentagon setup');"
                + "set('pentagonVersion','classic'); set('probability',100); set('premise-rate',1.4); $('start').click()");
        stage = "locked Pentagon speech";
        waitFor(20000, () -> running() && yes("d.querySelectorAll('.ring-words b').length===5"));
        result.putLong("pentagonLockedFrames", lockedRun(15));
        waitFor(9000, () -> yes("!document.hidden && d.querySelector('#trial [data-do=end]')"));
        js("d.querySelector('#trial [data-do=end]').click()");
        waitFor(5000, () -> yes("!$('done').hidden") && !running());
        js("const log=JSON.parse(localStorage.getItem('poi.emergent-imagination.cross.v1')).log[0];"
                + "if(!log.pentagon || log.n!==1 || log.total<2 || log.stereo"
                + " || log.directions!==16 || !log.recent.slice(1).every(r=>r.reseed ? r.match===undefined :"
                + " r.match && r.direction.length===2 && r.deductions.length===2"
                + " && r.deductions.every(d=>d.paths.reduce((n,p)=>n+p.letters.length-1,0)===5)))"
                + " throw Error('Invalid Pentagon history');"
                + "d.querySelector('#done [data-do=back]').click()");
        waitFor(5000, () -> yes("!$('setup').hidden && !history.state?.crossPlaying"));
        js("set('premise-rate',1); $('pentagon').click();"
                + "if(+$('n').value!==2 || $('stereo').disabled) throw Error('Standard options lost')");
        result.putString("pentagon", "PASS");
    }

    private void crossDomain(Bundle result) throws Exception {
        stage = "load packaged Worlds";
        waitFor(35000, () -> yes("document.readyState==='complete' && window.WorldsPhone"
                + " && window.WorldsLive?.native && $('start') && $('count')?.options.length===3"));
        stage = "start a separate music player before Worlds";
        long first = startPlayer();
        stage = "check premise speed and narration modes";
        js("set('voice','off'); if(!$('premise-rate').disabled) throw Error('Text-only speed is active');"
                + "set('voice','recorded'); check('stereo');"
                + "if($('premise-rate').disabled || !$('premise-rate').getClientRects().length)"
                + " throw Error('Missing headphone speed control');"
                + "const cue=$('rate').value; set('premise-rate',0.5);"
                + "if(+$('premise-rate').value!==0.5) throw Error('Half speed unavailable');"
                + "set('premise-rate',0.65);"
                + "if($('rate').value!==cue) throw Error('Premise speed also changed cue speed')");
        stage = "configure three voices and one-minute palaces";
        js("set('count',3); set('n',2); set('trialsPerRound',3);"
                + "set('duration',10); set('loci',1); set('interval',0); check('palaceNumbers')");
        waitFor(17000, () -> yes("!$('palace-options').disabled && $('pal-trios').options.length>0"));
        js("check('pal-listening'); check('pal-stereo'); set('pal-trios',1); set('pal-seconds',2);"
                + "if(+$('premise-rate').value!==0.65) throw Error('Premise speed reset');"
                + "if(!$('options').checkValidity() || $('start').disabled) throw Error('Invalid settings');"
                + "$('start').click()");
        checkSpeechDuration(result);
        stage = "music first, then Worlds";
        require(playerFrames() > first + HZ, "Worlds interrupted the music player");
        result.putString("musicFirst", "PASS");
        stopPlayer();
        stage = "Worlds first, then music";
        long before = frames();
        long second = startPlayer();
        SystemClock.sleep(1600);
        require(running() && frames() > before + HZ && playerFrames() > second + HZ,
                "Starting the music player interrupted Worlds");
        result.putString("gameFirst", "PASS");
        checkPalaceVolume(result);
        stage = "Worlds playback at 0.65x";
        result.putLong("worldsLockedFrames", lockedRun(305));
        require(playerFrames() > second + 290 * HZ, "Player stopped while locked");
        result.putString("musicLocked", "PASS");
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
                + "if(!log.stereo || log.count!==3 || log.trialsPerRound!==3 || log.rounds<3 || log.total<9"
                + " || log.seconds<300 || !(log.numbers?.heard>=80)) throw Error($('done').innerText.slice(0,300));"
                + "return log.rounds+' palaces, '+log.total+' trials, '+log.numbers.heard+' number trials'");
        result.putString("summary", summary);
        js("d.querySelector('#done [data-do=back]').click()");
        waitFor(5000, () -> yes("!$('setup').hidden && !history.state?.crossPlaying"));
        require(yes("$('stereo').checked && +$('premise-rate').value===0.65"),
                "Returning to setup lost the headphone speed");
    }

    private void checkSpeechDuration(Bundle result) throws Exception {
        stage = "measure first three spoken trios";
        waitFor(20000, () -> running() && frames() >= HZ / 2
                && yes("d.querySelector('#trial .timer-line .status')?.textContent==='Trial 1'"));
        // Derive the normal duration from the actual nine statements. The
        // three voices overlap, so each row lasts as long as its longest lane.
        String normal = js("const rows=[...d.querySelectorAll('#trial .sound-channels')];"
                + "if(rows.length!==3) throw Error('Missing three premises');"
                + "return rows.reduce((sum,row)=>{"
                + "if(row.children.length!==3) throw Error('Missing headphone channel');"
                + "return sum+Math.max(...[...row.children].map((cell,lane)=>{"
                + "const [a,,dir,,b]=cell.lastChild.textContent.trim().split(' ');"
                + "const code=window.__relationalPremiseCore.DIRECTIONS.find(v=>v.name===dir).code;"
                + "return ['s'+a,'d'+code,'o'+b].reduce((n,k)=>n+atob(window.EI_CAST[lane][k]).length/2,0);"
                + "}));},0)/22050");
        double expected = Double.parseDouble(normal) / 0.65;
        waitFor(15000, () -> yes("d.querySelector('#trial .timer-line .status')?.textContent==='Trial 2'"));
        double actual = frames() / (double)HZ;
        // Start lead, display refresh, and polling add a short delay.
        result.putDouble("normalSpeechSeconds", Double.parseDouble(normal));
        result.putDouble("expectedSlowSpeechSeconds", expected);
        result.putDouble("secondTrialAtSeconds", actual);
        require(actual >= expected - 0.15 && actual <= expected + 1.5,
                "Incorrect headphone duration at 0.65x, expected " + expected + " s and observed " + actual + " s");
    }

    private static Object field(Object target, String name) throws Exception {
        Field f = target.getClass().getDeclaredField(name);
        f.setAccessible(true);
        return f.get(target);
    }

    private void checkPalaceVolume(Bundle result) throws Exception {
        stage = "master during triadic Imagi Loci";
        waitFor(55000, () -> yes("$('palace-board')?.querySelector('.palace-caption') && !$('master').hidden"));
        int id = (Integer) token.invoke(null);
        Method find = token.getDeclaringClass().getDeclaredMethod("find", int.class);
        find.setAccessible(true);
        Object session = find.invoke(null, id);
        Object queue = field(session, "queue");
        // Re-mix the same four seconds of real, already queued numbers
        // non-destructively. Production playback continues on its own clock.
        Method mix = queue.getClass().getMethod("mix", long.class, short[].class, int.class, float.class, float.class);
        Method buffered = queue.getClass().getMethod("buffered");
        long from = frames() + 10 * HZ;
        int size = (int)(4 * HZ);
        waitFor(6000, () -> (Long)buffered.invoke(queue) >= from + size);
        short[] pcm = new short[2 * size];
        double normal = 0;
        for (int pct : new int[]{100, 0, 150, 80}) {
            js("set('volume'," + pct + ")");
            float master = (Float)field(session, "master");
            require((Integer)token.invoke(null) == id && Math.abs(master - pct / 100f) < .001f,
                    "Slider did not update the active queue");
            int count = (Integer)mix.invoke(queue, from, pcm, size, field(session, "volume"), master);
            require(count == size, "Missing number samples");
            double energy = 0;
            for (short sample : pcm) energy += (double)sample * sample;
            double rms = Math.sqrt(energy / pcm.length);
            result.putDouble("lociRms" + pct, rms);
            if (pct == 100) normal = rms;
            if (pct == 0) require(rms == 0, "Muted Loci still audible");
            if (pct == 150) require(normal > 0 && rms > 1.5 * normal, "Loci boost too quiet");
            if (pct == 80) require(Math.abs(rms / normal - .8) < .02, "Incorrect restored Loci gain");
        }
        result.putString("palaceVolume", "PASS");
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
        long before = playerFrames();
        result.putLong("sentienceLockedFrames", lockedRun(14));
        require(playerFrames() > before + 10 * HZ, "Sentience interrupted the music player");
        result.putString("sentienceMix", "PASS");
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

    private static final String PROBE = "life.poi.worlds.smoke/.MixProbe";
    private long playerFrames() throws Exception {
        String dump = command("dumpsys activity service " + PROBE);
        Matcher frames = Pattern.compile("mixFrames=(-?[0-9]+)").matcher(dump);
        if (!frames.find()) return -2;
        long value = Long.parseLong(frames.group(1));
        require(value >= 0, "Player lost or could not obtain focus");
        return value;
    }

    private long startPlayer() throws Exception {
        command("am start-foreground-service -n " + PROBE);
        waitFor(10000, () -> playerFrames() > 0);
        return playerFrames();
    }

    private void stopPlayer() throws Exception {
        command("am stopservice -n " + PROBE);
        waitFor(6000, () -> playerFrames() == -2);
    }

    private String command(String text) throws Exception {
        try (InputStream stream = new ParcelFileDescriptor.AutoCloseInputStream(
                getUiAutomation().executeShellCommand(text))) {
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            byte[] block = new byte[2048];
            int n;
            while ((n = stream.read(block)) != -1) output.write(block, 0, n);
            return output.toString("UTF-8");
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
