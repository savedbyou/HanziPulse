package com.hanzipulse.app

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.speech.tts.TextToSpeech
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.security.MessageDigest
import java.util.Locale
import java.util.concurrent.Executors

object MandarinAudioPlayer {
    private val executor = Executors.newSingleThreadExecutor()
    private var mediaPlayer: MediaPlayer? = null
    private var tts: TextToSpeech? = null
    @Volatile
    private var ttsReady = false

    private fun ensureTts(context: Context, onReady: () -> Unit) {
        if (tts != null && ttsReady) {
            onReady()
            return
        }
        val appCtx = context.applicationContext
        tts = TextToSpeech(appCtx) { status ->
            if (status == TextToSpeech.SUCCESS) {
                tts?.language = Locale.SIMPLIFIED_CHINESE
                ttsReady = true
                onReady()
            }
        }
    }

    fun stop() {
        try {
            mediaPlayer?.stop()
            mediaPlayer?.release()
        } catch (_: Exception) {
        } finally {
            mediaPlayer = null
        }
        try {
            tts?.stop()
        } catch (_: Exception) {
        }
    }

    fun speak(context: Context, text: String, slow: Boolean = false, mode: String = "hd") {
        val clean = text.trim()
        if (clean.isEmpty()) return
        val appCtx = context.applicationContext

        executor.execute {
            stop()
            if (mode != "device") {
                val cached = getOrFetchMp3(appCtx, clean)
                if (cached != null && playMp3File(cached, slow, clean)) {
                    return@execute
                }
            }
            speakWithDeviceTts(appCtx, clean, slow)
        }
    }

    private fun sha1(input: String): String {
        val digest = MessageDigest.getInstance("SHA-1").digest(input.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    private fun getOrFetchMp3(context: Context, text: String): File? {
        val dir = File(context.cacheDir, "tts")
        if (!dir.exists()) dir.mkdirs()
        val target = File(dir, "${sha1(text)}.mp3")
        if (target.exists() && target.length() > 300) {
            return target
        }

        val encoded = URLEncoder.encode(text, "UTF-8")
        val urls = listOf(
            "https://dict.youdao.com/dictvoice?le=zh&audio=$encoded",
            "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&q=$encoded"
        )

        for (urlStr in urls) {
            try {
                val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 5000
                    readTimeout = 6000
                    instanceFollowRedirects = true
                    setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36")
                }
                if (conn.responseCode == 200) {
                    val bytes = conn.inputStream.use { it.readBytes() }
                    conn.disconnect()
                    if (bytes.size > 300) {
                        target.writeBytes(bytes)
                        return target
                    }
                } else {
                    conn.disconnect()
                }
            } catch (_: Exception) {
                // try fallback URL
            }
        }
        return null
    }

    private fun playMp3File(file: File, slow: Boolean, text: String): Boolean {
        return try {
            val mp = MediaPlayer().apply {
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build()
                )
                setDataSource(file.absolutePath)
                prepare()
                val speed = when {
                    slow -> 0.72f
                    text.length == 1 -> 0.94f
                    else -> 1.0f
                }
                try {
                    playbackParams = playbackParams.setSpeed(speed)
                } catch (_: Exception) {
                }
                setOnCompletionListener { player ->
                    try {
                        player.release()
                    } catch (_: Exception) {
                    }
                    if (mediaPlayer === player) mediaPlayer = null
                }
                start()
            }
            mediaPlayer = mp
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun speakWithDeviceTts(context: Context, text: String, slow: Boolean) {
        ensureTts(context) {
            try {
                tts?.setSpeechRate(if (slow) 0.65f else if (text.length == 1) 0.80f else 0.92f)
                val spoken = if (text.length == 1) "$text。" else text
                tts?.speak(spoken, TextToSpeech.QUEUE_FLUSH, null, "hp_${System.currentTimeMillis()}")
            } catch (_: Exception) {
            }
        }
    }
}
