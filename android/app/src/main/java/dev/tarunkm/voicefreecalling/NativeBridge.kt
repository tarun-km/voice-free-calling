package dev.tarunkm.voicefreecalling

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.media.AudioAttributes
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale

/**
 * `window.VFCNative`: the page calls these methods; results come back as events through
 * `window.vfcNativeEvent(json)`:
 *   { kind: "tts", id, state: "start" | "done" | "error" | "stopped" }
 *   { kind: "asr", type: "ready" | "partial" | "final" | "error", text?, error? }
 *
 * Speech output uses Android's text-to-speech engine (Google, Samsung, or an open engine such as
 * the sherpa-onnx or eSpeak NG TTS apps), so every Indian-language voice the phone has works here.
 * Captions use Android's SpeechRecognizer, preferring on-device recognition.
 */
class NativeBridge(private val activity: MainActivity, private val web: WebView) : TextToSpeech.OnInitListener {

    private val main = Handler(Looper.getMainLooper())
    private var tts: TextToSpeech? = TextToSpeech(activity, this)
    private var ttsReady = false
    private val pendingSpeech = mutableListOf<() -> Unit>()

    private var recognizer: SpeechRecognizer? = null
    private var listening = false
    private var asrLang = "en-IN"
    private var pendingCall: String? = null

    // ------------------------------------------------------------------ events to the page
    private fun emit(event: JSONObject) {
        main.post {
            web.evaluateJavascript("window.vfcNativeEvent && window.vfcNativeEvent(${JSONObject.quote(event.toString())})", null)
        }
    }

    private fun event(kind: String, vararg pairs: Pair<String, Any?>) = JSONObject().apply {
        put("kind", kind)
        for ((k, v) in pairs) put(k, v)
    }

    // ------------------------------------------------------------------ text to speech
    override fun onInit(status: Int) {
        ttsReady = status == TextToSpeech.SUCCESS
        val t = tts ?: return
        t.setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ASSISTANCE_ACCESSIBILITY)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
        )
        t.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String) = emit(event("tts", "id" to id, "state" to "start"))
            override fun onDone(id: String) = emit(event("tts", "id" to id, "state" to "done"))
            @Deprecated("Deprecated in Java")
            override fun onError(id: String) = emit(event("tts", "id" to id, "state" to "error"))
            override fun onError(id: String, errorCode: Int) = emit(event("tts", "id" to id, "state" to "error"))
            override fun onStop(id: String, interrupted: Boolean) = emit(event("tts", "id" to id, "state" to "stopped"))
        })
        pendingSpeech.forEach { it() }
        pendingSpeech.clear()
    }

    @JavascriptInterface
    fun speak(id: String, text: String, lang: String, voice: String, rate: Float, pitch: Float): Boolean {
        val job = job@{
            val t = tts ?: return@job
            if (!ttsReady) {
                emit(event("tts", "id" to id, "state" to "error"))
                return@job
            }
            val locale = Locale.forLanguageTag(lang)
            if (t.isLanguageAvailable(locale) >= TextToSpeech.LANG_AVAILABLE) t.language = locale
            if (voice.isNotEmpty()) t.voices?.firstOrNull { it.name == voice }?.let { t.voice = it }
            t.setSpeechRate(rate.coerceIn(0.3f, 2.5f))
            t.setPitch(pitch.coerceIn(0.5f, 2f))
            t.speak(text, TextToSpeech.QUEUE_FLUSH, Bundle(), id)
        }
        main.post { if (tts != null && !ttsReady && pendingSpeech.size < 5) pendingSpeech.add(job) else job() }
        return true
    }

    @JavascriptInterface
    fun stopSpeaking() {
        main.post { tts?.stop() }
    }

    @JavascriptInterface
    fun hasLanguage(lang: String): Boolean {
        val t = tts ?: return false
        return ttsReady && t.isLanguageAvailable(Locale.forLanguageTag(lang)) >= TextToSpeech.LANG_AVAILABLE
    }

    @JavascriptInterface
    fun voices(): String {
        val out = JSONArray()
        val t = tts ?: return out.toString()
        if (!ttsReady) return out.toString()
        t.voices?.sortedBy { it.name }?.forEach { v ->
            out.put(JSONObject().apply {
                put("name", v.name)
                put("lang", v.locale.toLanguageTag())
                put("network", v.isNetworkConnectionRequired)
            })
        }
        return out.toString()
    }

    // ------------------------------------------------------------------ captions
    @JavascriptInterface
    fun asrAvailable(): Boolean = SpeechRecognizer.isRecognitionAvailable(activity)

    @JavascriptInterface
    fun startListening(lang: String) {
        main.post {
            asrLang = lang
            listening = true
            if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                activity.requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQ_MIC)
                return@post
            }
            startRecognizer()
        }
    }

    @JavascriptInterface
    fun stopListening() {
        main.post {
            listening = false
            recognizer?.cancel()
            recognizer?.destroy()
            recognizer = null
        }
    }

    private fun startRecognizer() {
        if (!listening) return
        recognizer?.destroy()
        val r = SpeechRecognizer.createSpeechRecognizer(activity)
        recognizer = r
        r.setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) = emit(event("asr", "type" to "ready"))
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(rmsdB: Float) {}
            override fun onBufferReceived(buffer: ByteArray?) {}
            override fun onEndOfSpeech() {}
            override fun onEvent(eventType: Int, params: Bundle?) {}

            override fun onPartialResults(partial: Bundle?) {
                val text = partial?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
                if (!text.isNullOrBlank()) emit(event("asr", "type" to "partial", "text" to text))
            }

            override fun onResults(results: Bundle?) {
                val text = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
                if (!text.isNullOrBlank()) emit(event("asr", "type" to "final", "text" to text))
                restartSoon(150)
            }

            override fun onError(error: Int) {
                when (error) {
                    SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> restartSoon(150)
                    SpeechRecognizer.ERROR_RECOGNIZER_BUSY, SpeechRecognizer.ERROR_CLIENT -> restartSoon(600)
                    SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> {
                        listening = false
                        emit(event("asr", "type" to "error", "error" to "Captions need the microphone. Allow it in this app's settings, then turn captions on again."))
                    }
                    else -> {
                        emit(event("asr", "type" to "error", "error" to errorText(error)))
                        restartSoon(1500)
                    }
                }
            }
        })
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, asrLang)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, activity.packageName)
        }
        r.startListening(intent)
    }

    private fun restartSoon(ms: Long) {
        if (listening) main.postDelayed({ startRecognizer() }, ms)
    }

    private fun errorText(code: Int) = when (code) {
        SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "Your phone needs the internet, or a downloaded speech pack, to write captions in this language."
        SpeechRecognizer.ERROR_AUDIO -> "The microphone is in use. During a phone call, Android does not let apps listen."
        SpeechRecognizer.ERROR_SERVER -> "Your phone's speech service had a problem. Trying again."
        else -> "Captions stopped for a moment. Trying again."
    }

    // ------------------------------------------------------------------ calls, sharing, haptics
    /** number may carry menu keys after pauses, e.g. "18001234,,1,2". */
    @JavascriptInterface
    fun placeCall(number: String) {
        main.post {
            if (number.isBlank()) {
                startSafely(Intent(Intent.ACTION_DIAL))
                return@post
            }
            if (activity.checkSelfPermission(Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED) {
                startSafely(Intent(Intent.ACTION_CALL, Uri.parse("tel:" + Uri.encode(number))))
            } else {
                pendingCall = number
                activity.requestPermissions(arrayOf(Manifest.permission.CALL_PHONE), REQ_CALL)
            }
        }
    }

    @Suppress("DEPRECATION")
    @JavascriptInterface
    fun setSpeakerphone(on: Boolean) {
        // Android 12+ gives third-party apps no reliable switch for the call's speaker; the page asks the user instead.
        if (Build.VERSION.SDK_INT < 31) {
            main.post { (activity.getSystemService(Activity.AUDIO_SERVICE) as AudioManager).isSpeakerphoneOn = on }
        }
    }

    /** Keep the screen on while a conversation is open. */
    @JavascriptInterface
    fun keepAwake(on: Boolean) {
        main.post {
            if (on) activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    @JavascriptInterface
    fun setChrome(color: String, light: Boolean) {
        val c = runCatching { Color.parseColor(color) }.getOrNull() ?: return
        main.post { activity.setChrome(c, light) }
    }

    @JavascriptInterface
    fun vibrate(ms: Int) {
        val v = activity.getSystemService(Vibrator::class.java) ?: return
        v.vibrate(VibrationEffect.createOneShot(ms.toLong().coerceIn(20, 2000), VibrationEffect.DEFAULT_AMPLITUDE))
    }

    @JavascriptInterface
    fun share(text: String, title: String) {
        main.post {
            val send = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, text)
                putExtra(Intent.EXTRA_SUBJECT, title)
            }
            startSafely(Intent.createChooser(send, title))
        }
    }

    @JavascriptInterface
    fun openUrl(url: String) {
        main.post {
            val uri = Uri.parse(url)
            val intent = when (uri.scheme) {
                "tel" -> Intent(Intent.ACTION_DIAL, uri)
                "sms", "smsto" -> Intent(Intent.ACTION_SENDTO, uri)
                "https", "http", "mailto" -> Intent(Intent.ACTION_VIEW, uri)
                else -> null
            }
            intent?.let { startSafely(it) }
        }
    }

    @JavascriptInterface
    fun version(): String = activity.packageManager.getPackageInfo(activity.packageName, 0).versionName ?: ""

    private fun startSafely(intent: Intent) {
        try {
            activity.startActivity(intent)
        } catch (e: ActivityNotFoundException) {
            // nothing on this device can handle it; the page offers copy instead
        }
    }

    fun onPermissionResult(requestCode: Int, granted: Boolean) {
        when (requestCode) {
            REQ_MIC -> if (granted) startRecognizer() else {
                listening = false
                emit(event("asr", "type" to "error", "error" to "Captions need the microphone. Allow it in this app's settings, then turn captions on again."))
            }
            REQ_CALL -> pendingCall?.let { n ->
                pendingCall = null
                startSafely(Intent(if (granted) Intent.ACTION_CALL else Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(n))))
            }
        }
    }

    fun shutdown() {
        listening = false
        recognizer?.destroy()
        tts?.shutdown()
        tts = null
    }

    companion object {
        private const val REQ_MIC = 41
        private const val REQ_CALL = 42
    }
}
