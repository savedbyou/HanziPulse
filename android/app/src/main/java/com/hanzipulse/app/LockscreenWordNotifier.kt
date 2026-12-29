package com.hanzipulse.app

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

object LockscreenWordNotifier {
    private const val CHANNEL_ID = "hanzipulse_lockscreen_word"
    private const val NOTIFICATION_ID = 7001

    private fun ensureChannel(context: Context) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (manager.getNotificationChannel(CHANNEL_ID) == null) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Kartu Kata Lockscreen HSK 3.0",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Menampilkan kata Mandarin HSK 3.0 lengkap dengan tombol Dengar di layar kunci."
                lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
                setShowBadge(false)
            }
            manager.createNotificationChannel(channel)
        }
    }

    fun show(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) return
        }

        ensureChannel(context)
        val word = WidgetDataStore.getCurrentWord(context)
        val wPrefs = WidgetDataStore.loadWidgetPrefs(context)

        val title = if (wPrefs.showPinyin) "${word.hanzi}  ·  ${word.pinyin}" else word.hanzi
        val shortText = "${word.meaningId} (${word.meaningEn})"
        val expandedText = buildString {
            append(shortText)
            if (wPrefs.showSentence && word.sentenceZh.isNotEmpty()) {
                append("\n")
                append(word.sentenceZh)
                if (wPrefs.showPinyin && word.sentencePy.isNotEmpty()) {
                    append("\n")
                    append(word.sentencePy)
                }
                if (word.sentenceId.isNotEmpty()) {
                    append("\n")
                    append(word.sentenceId)
                }
            }
        }

        val openPi = PendingIntent.getActivity(
            context,
            200,
            Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val speakPi = PendingIntent.getBroadcast(
            context,
            201,
            Intent(context, WordActionReceiver::class.java).apply {
                action = WordActionReceiver.ACTION_NOTIF_SPEAK
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val nextPi = PendingIntent.getBroadcast(
            context,
            202,
            Intent(context, WordActionReceiver::class.java).apply {
                action = WordActionReceiver.ACTION_NOTIF_NEXT
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notif_han)
            .setContentTitle(title)
            .setContentText(shortText)
            .setStyle(NotificationCompat.BigTextStyle().bigText(expandedText))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(openPi)
            .addAction(0, "Dengar", speakPi)
            .addAction(0, "Berikutnya", nextPi)
            .build()

        NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, notification)
    }

    fun hide(context: Context) {
        NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
    }
}
