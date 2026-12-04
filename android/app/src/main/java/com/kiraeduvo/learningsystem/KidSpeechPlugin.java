package com.kiraeduvo.learningsystem;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;

/**
 * 听孩子说一句话（手机内建的语音识别，跟以前一样不用 API key）。
 *
 * 以前用的 @capacitor-community/speech-recognition 现在只用来问麦克风权限，因为它：
 * 不会说麦克风什么时候真的开始听（孩子太早开口，第一个字就不见了）、没有音量、
 * 一边听一边猜的时候出错会不见（JS 一直等）。这个插件：
 *
 * - ready：麦克风真的开始听了（画面这时候才变成"说吧"）
 * - speechStart / speechEnd：听到声音了 / 声音停了
 * - level {db}：音量（大约每 70ms 一次），画面跟着声音动，孩子知道手机有在听
 * - partial {matches}：一边听一边猜，JS 一听到对的字就可以马上停，不用等孩子停下来
 * - start() 一定会回答（不会丢出错误）：{status: heard|silent|denied|network|unavailable|error|cancelled, matches?, message?}
 *
 * 每一次都用新的 SpeechRecognizer（用完就关掉），旧的回呼不会跑进新的一次里。
 * 所有跟 SpeechRecognizer 有关的事都在主执行绪做。
 */
@CapacitorPlugin(name = "KidSpeech")
public class KidSpeechPlugin extends Plugin {

    private final Handler main = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    private PluginCall active;
    private Intent intent;
    /** 每一次听加一；回呼带着自己的号码，不是现在这一次就不理 */
    private int session = 0;
    private ArrayList<String> lastPartial;
    private long lastLevelAt = 0;
    private boolean ready = false;
    private boolean stopping = false;
    private boolean retried = false;
    private Runnable safety;
    private Runnable giveUp;

    @PluginMethod
    public void start(PluginCall call) {
        final String language = call.getString("language", "en-US");
        final int maxResults = call.getInt("maxResults", 5);
        final int maxMs = Math.max(1000, call.getInt("maxMs", 10000));
        final int silenceMs = call.getInt("silenceMs", 0);
        final ArrayList<String> hints = new ArrayList<>();
        JSArray arr = call.getArray("hints", new JSArray());
        if (arr != null) {
            for (int i = 0; i < arr.length(); i++) {
                String s = arr.optString(i, "").trim();
                if (!s.isEmpty()) hints.add(s);
            }
        }
        main.post(() -> begin(call, language, maxResults, maxMs, silenceMs, hints));
    }

    /** 说完了：停下来，把听到的给 JS（孩子没说完也一样） */
    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> {
            if (active != null) softStop(session);
            call.resolve();
        });
    }

    /** 不要了（JS 已经听到对的字、换题、离开）：马上关掉 */
    @PluginMethod
    public void cancel(PluginCall call) {
        main.post(() -> {
            if (active != null) finish("cancelled", null, null);
            else closeRecognizer();
            call.resolve();
        });
    }

    @Override
    protected void handleOnPause() {
        // app 到背景：不要一直开着麦克风
        main.post(() -> {
            if (active != null) finish("cancelled", null, null);
        });
    }

    @Override
    protected void handleOnDestroy() {
        main.post(() -> {
            if (active != null) finish("cancelled", null, null);
            closeRecognizer();
        });
    }

    // ---------- 以下都在主执行绪 ----------

    private void begin(PluginCall call, String language, int maxResults, int maxMs, int silenceMs, ArrayList<String> hints) {
        if (active != null) finish("cancelled", null, null);
        closeRecognizer();
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            JSObject r = new JSObject();
            r.put("status", "unavailable");
            call.resolve(r);
            return;
        }
        active = call;
        final int my = ++session;
        lastPartial = null;
        ready = false;
        stopping = false;
        retried = false;
        intent = buildIntent(language, maxResults, silenceMs, hints);
        launch(my);
        safety = () -> softStop(my);
        main.postDelayed(safety, maxMs);
    }

    private Intent buildIntent(String language, int maxResults, int silenceMs, ArrayList<String> hints) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, language);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, maxResults);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
        if (silenceMs > 0) {
            // 停多久算说完（一定要用 long；有些手机不理这个设定）
            i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, (long) silenceMs);
            i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, (long) silenceMs);
        }
        if (Build.VERSION.SDK_INT >= 33 && !hints.isEmpty()) {
            // Android 13 以上：告诉语音识别大概会听到哪些字（比较容易猜对短短的 cat、two）
            i.putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, hints);
        }
        return i;
    }

    private void launch(int my) {
        if (my != session || active == null) return;
        try {
            recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            recognizer.setRecognitionListener(new Listener(my));
            recognizer.startListening(intent);
        } catch (Exception e) {
            finish("error", null, e.getMessage());
        }
    }

    /** 请语音识别停下来，给最后的结果；2 秒还没有回答就用一边听一边猜的结果 */
    private void softStop(int my) {
        if (my != session || active == null || stopping) return;
        stopping = true;
        try {
            if (recognizer != null) recognizer.stopListening();
        } catch (Exception ignored) {
            // 下面的 giveUp 会结束
        }
        giveUp = () -> {
            if (my == session && active != null) endWithPartial("silent", null);
        };
        main.postDelayed(giveUp, 2000);
    }

    private void endWithPartial(String otherwise, String message) {
        if (lastPartial != null) finish("heard", lastPartial, message);
        else finish(otherwise, null, message);
    }

    private void finish(String status, List<String> matches, String message) {
        PluginCall call = active;
        active = null;
        session++;
        if (safety != null) {
            main.removeCallbacks(safety);
            safety = null;
        }
        if (giveUp != null) {
            main.removeCallbacks(giveUp);
            giveUp = null;
        }
        // 在回呼里面不要马上关（等这个回呼跑完）
        final SpeechRecognizer old = recognizer;
        recognizer = null;
        if (old != null) main.post(() -> destroyQuietly(old));
        if (call == null) return;
        JSObject r = new JSObject();
        r.put("status", status);
        if (matches != null) r.put("matches", new JSArray(matches));
        if (message != null) r.put("message", message);
        call.resolve(r);
    }

    private void closeRecognizer() {
        final SpeechRecognizer old = recognizer;
        recognizer = null;
        if (old != null) destroyQuietly(old);
    }

    private static void destroyQuietly(SpeechRecognizer r) {
        try {
            r.cancel();
        } catch (Exception ignored) {
            // 已经停了
        }
        try {
            r.destroy();
        } catch (Exception ignored) {
            // 已经关了
        }
    }

    private static boolean hasText(List<String> m) {
        if (m == null) return false;
        for (String s : m) {
            if (s != null && !s.trim().isEmpty()) return true;
        }
        return false;
    }

    private void handleError(int my, int error) {
        String message = "error " + error;
        if (stopping) {
            // 是我们请它停的：有猜到什么就用，没有就是没听到
            endWithPartial("silent", null);
            return;
        }
        switch (error) {
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                endWithPartial("silent", null);
                return;
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                finish("denied", null, message);
                return;
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
            case SpeechRecognizer.ERROR_SERVER:
                endWithPartial("network", message);
                return;
            case 12: // ERROR_LANGUAGE_NOT_SUPPORTED（Android 12）
            case 13: // ERROR_LANGUAGE_UNAVAILABLE（Android 12）
                finish("unavailable", null, message);
                return;
            default:
                // 忙、上一次还没关好、麦克风被别的 app 用着……：还没开始听的话，关掉重新开一次
                if (!ready && !retried && lastPartial == null) {
                    retried = true;
                    closeRecognizer();
                    main.postDelayed(() -> launch(my), 250);
                    return;
                }
                endWithPartial("error", message);
        }
    }

    private class Listener implements RecognitionListener {

        private final int my;

        Listener(int my) {
            this.my = my;
        }

        private boolean current() {
            return my == session && active != null;
        }

        @Override
        public void onReadyForSpeech(Bundle params) {
            if (!current()) return;
            ready = true;
            notifyListeners("ready", new JSObject());
        }

        @Override
        public void onBeginningOfSpeech() {
            if (!current()) return;
            notifyListeners("speechStart", new JSObject());
        }

        @Override
        public void onRmsChanged(float rmsdB) {
            if (!current()) return;
            long now = SystemClock.uptimeMillis();
            if (now - lastLevelAt < 70) return;
            lastLevelAt = now;
            JSObject o = new JSObject();
            o.put("db", (double) rmsdB);
            notifyListeners("level", o);
        }

        @Override
        public void onBufferReceived(byte[] buffer) {}

        @Override
        public void onEndOfSpeech() {
            if (!current()) return;
            notifyListeners("speechEnd", new JSObject());
        }

        @Override
        public void onError(int error) {
            if (!current()) return;
            handleError(my, error);
        }

        @Override
        public void onResults(Bundle results) {
            if (!current()) return;
            ArrayList<String> m = results == null ? null : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (hasText(m)) finish("heard", m, null);
            else endWithPartial("silent", null);
        }

        @Override
        public void onPartialResults(Bundle partial) {
            if (!current()) return;
            ArrayList<String> m = partial == null ? null : partial.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (!hasText(m)) return;
            lastPartial = m;
            JSObject o = new JSObject();
            o.put("matches", new JSArray(m));
            notifyListeners("partial", o);
        }

        @Override
        public void onEvent(int eventType, Bundle params) {}
    }
}
