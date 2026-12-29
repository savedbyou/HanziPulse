package com.hanzipulse.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class WordActionReceiver : BroadcastReceiver() {
    companion object {
        const val ACTION_NOTIF_SPEAK = "com.hanzipulse.app.ACTION_NOTIF_SPEAK"
        const val ACTION_NOTIF_NEXT = "com.hanzipulse.app.ACTION_NOTIF_NEXT"
    }

    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            ACTION_NOTIF_SPEAK -> {
                val word = WidgetDataStore.getCurrentWord(context)
                val full = if (word.sentenceZh.isNotEmpty()) "${word.hanzi}。${word.sentenceZh}" else word.hanzi
                MandarinAudioPlayer.speak(context, full, slow = false, mode = "hd")
            }
            ACTION_NOTIF_NEXT -> {
                WidgetDataStore.advanceWord(context)
                LockscreenWordNotifier.show(context)
                HanziWidgetProvider.updateAllWidgets(context)
            }
        }
    }
}
