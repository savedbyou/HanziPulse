package com.hanzipulse.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.view.View
import android.widget.RemoteViews

class HanziWidgetProvider : AppWidgetProvider() {

    companion object {
        const val ACTION_WIDGET_SPEAK = "com.hanzipulse.app.ACTION_WIDGET_SPEAK"
        const val ACTION_WIDGET_NEXT = "com.hanzipulse.app.ACTION_WIDGET_NEXT"

        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(ComponentName(context, HanziWidgetProvider::class.java))
            if (ids.isEmpty()) return
            for (id in ids) {
                updateSingleWidget(context, manager, id)
            }
        }

        private fun updateSingleWidget(context: Context, manager: AppWidgetManager, widgetId: Int) {
            val word = WidgetDataStore.getCurrentWord(context)
            val wPrefs = WidgetDataStore.loadWidgetPrefs(context)
            val views = RemoteViews(context.packageName, R.layout.widget_hanzi)

            // Apply widget theme (paper / dark / accent)
            when (wPrefs.theme) {
                "dark" -> {
                    views.setInt(R.id.widget_root, "setBackgroundResource", R.drawable.widget_bg_dark)
                    views.setTextColor(R.id.widget_brand, Color.parseColor("#9A9FA8"))
                    views.setTextColor(R.id.widget_index, Color.parseColor("#9A9FA8"))
                    views.setTextColor(R.id.widget_hanzi, Color.parseColor("#FAF8F5"))
                    views.setTextColor(R.id.widget_pinyin, Color.parseColor("#F59EA7"))
                    views.setTextColor(R.id.widget_meaning, Color.parseColor("#E5E7EB"))
                    views.setTextColor(R.id.widget_sentence, Color.parseColor("#A5ABB6"))
                    views.setTextColor(R.id.widget_btn_speak, Color.parseColor("#FAF8F5"))
                    views.setTextColor(R.id.widget_btn_next, Color.parseColor("#FAF8F5"))
                }
                "accent" -> {
                    views.setInt(R.id.widget_root, "setBackgroundResource", R.drawable.widget_bg_accent)
                    views.setTextColor(R.id.widget_brand, Color.parseColor("#FFE4E6"))
                    views.setTextColor(R.id.widget_index, Color.parseColor("#FFE4E6"))
                    views.setTextColor(R.id.widget_hanzi, Color.WHITE)
                    views.setTextColor(R.id.widget_pinyin, Color.parseColor("#FEF08A"))
                    views.setTextColor(R.id.widget_meaning, Color.WHITE)
                    views.setTextColor(R.id.widget_sentence, Color.parseColor("#FFF1F2"))
                    views.setTextColor(R.id.widget_btn_speak, Color.WHITE)
                    views.setTextColor(R.id.widget_btn_next, Color.WHITE)
                }
                else -> {
                    views.setInt(R.id.widget_root, "setBackgroundResource", R.drawable.widget_bg_paper)
                    views.setTextColor(R.id.widget_brand, Color.parseColor("#888078"))
                    views.setTextColor(R.id.widget_index, Color.parseColor("#888078"))
                    views.setTextColor(R.id.widget_hanzi, Color.parseColor("#1C1917"))
                    views.setTextColor(R.id.widget_pinyin, Color.parseColor("#D94D5C"))
                    views.setTextColor(R.id.widget_meaning, Color.parseColor("#3E3A36"))
                    views.setTextColor(R.id.widget_sentence, Color.parseColor("#6B655E"))
                    views.setTextColor(R.id.widget_btn_speak, Color.parseColor("#1C1917"))
                    views.setTextColor(R.id.widget_btn_next, Color.parseColor("#1C1917"))
                }
            }

            views.setTextViewText(R.id.widget_index, "#${word.id.toString().padStart(3, '0')}")
            views.setTextViewText(R.id.widget_hanzi, word.hanzi)
            views.setTextViewText(R.id.widget_pinyin, word.pinyin)
            views.setViewVisibility(R.id.widget_pinyin, if (wPrefs.showPinyin) View.VISIBLE else View.GONE)
            views.setTextViewText(R.id.widget_meaning, word.meaningId)

            val showSent = wPrefs.showSentence && word.sentenceZh.isNotEmpty()
            views.setViewVisibility(R.id.widget_sentence, if (showSent) View.VISIBLE else View.GONE)
            if (showSent) {
                views.setTextViewText(R.id.widget_sentence, "${word.sentenceZh} — ${word.sentenceId}")
            }

            // Open app when tapping the card body
            val openIntent = Intent(context, MainActivity::class.java)
            val openPi = PendingIntent.getActivity(
                context,
                100,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, openPi)

            // Play HD Mandarin audio directly from Home Screen!
            val speakIntent = Intent(context, HanziWidgetProvider::class.java).apply {
                action = ACTION_WIDGET_SPEAK
            }
            val speakPi = PendingIntent.getBroadcast(
                context,
                101,
                speakIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_btn_speak, speakPi)

            // Advance to next review word directly from Home Screen!
            val nextIntent = Intent(context, HanziWidgetProvider::class.java).apply {
                action = ACTION_WIDGET_NEXT
            }
            val nextPi = PendingIntent.getBroadcast(
                context,
                102,
                nextIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_btn_next, nextPi)

            manager.updateAppWidget(widgetId, views)
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, id)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        when (intent.action) {
            ACTION_WIDGET_SPEAK -> {
                val word = WidgetDataStore.getCurrentWord(context)
                MandarinAudioPlayer.speak(context, word.hanzi, slow = false, mode = "hd")
            }
            ACTION_WIDGET_NEXT -> {
                WidgetDataStore.advanceWord(context)
                updateAllWidgets(context)
                if (WidgetDataStore.isLockscreenEnabled(context)) {
                    LockscreenWordNotifier.show(context)
                }
            }
        }
    }
}
