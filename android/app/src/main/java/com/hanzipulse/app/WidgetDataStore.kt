package com.hanzipulse.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class WordCard(
    val id: Int,
    val hanzi: String,
    val pinyin: String,
    val meaningId: String,
    val meaningEn: String,
    val sentenceZh: String,
    val sentencePy: String,
    val sentenceId: String
)

data class WidgetPrefs(
    val showPinyin: Boolean = true,
    val showSentence: Boolean = true,
    val theme: String = "paper", // "paper" | "dark" | "accent"
    val palette: String = "soda"
)

object WidgetDataStore {
    private const val PREF_NAME = "hanzipulse_native_store"
    private const val KEY_FEED_JSON = "feed_json"
    private const val KEY_APP_STATE_JSON = "app_state_json"
    private const val KEY_CURRENT_INDEX = "current_index"
    private const val KEY_LOCKSCREEN_ENABLED = "lockscreen_enabled"

    private val FALLBACK_WORDS = listOf(
        WordCard(57, "打车", "dǎchē", "naik taksi / ojol", "take a taxi", "下雨了，我们打车回家吧。", "Xiàyǔ le, wǒmen dǎchē huíjiā ba.", "Hujan nih, kita naik taksi pulang yuk."),
        WordCard(139, "好吃", "hǎochī", "enak (makanan)", "delicious", "这里的面条儿真好吃！", "Zhèlǐ de miàntiáor zhēn hǎochī!", "Mi di sini enak banget!"),
        WordCard(157, "回家", "huíjiā", "pulang ke rumah", "go home", "太晚了，我要回家了。", "Tài wǎn le, wǒ yào huíjiā le.", "Sudah kemalaman, aku mau pulang."),
        WordCard(187, "觉得", "juéde", "merasa; menurutku", "think; feel", "我觉得汉语越来越有意思。", "Wǒ juéde Hànyǔ yuèláiyuè yǒuyìsi.", "Menurutku Mandarin makin seru."),
        WordCard(321, "上网", "shàngwǎng", "internet-an; online", "surf the internet", "我喜欢上网看中文视频。", "Wǒ xǐhuan shàngwǎng kàn Zhōngwén shìpín.", "Aku suka online nonton video Mandarin."),
        WordCard(340, "手机", "shǒujī", "HP; ponsel", "mobile phone", "我用手机学汉语。", "Wǒ yòng shǒujī xué Hànyǔ.", "Aku belajar Mandarin pakai HP."),
        WordCard(400, "想", "xiǎng", "ingin; berpikir; kangen", "want to; think", "我想听懂中文播客。", "Wǒ xiǎng tīngdǒng Zhōngwén bōkè.", "Aku ingin bisa paham podcast Mandarin."),
        WordCard(486, "准备", "zhǔnbèi", "bersiap; berencana", "prepare; plan to", "我准备一个月学完HSK一级。", "Wǒ zhǔnbèi yí ge yuè xuéwán HSK yī jí.", "Aku rencana tuntaskan HSK 1 sebulan.")
    )

    private fun prefs(context: Context) =
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)

    fun saveFeedJson(context: Context, json: String) {
        prefs(context).edit().putString(KEY_FEED_JSON, json).apply()
    }

    fun saveAppState(context: Context, json: String) {
        prefs(context).edit().putString(KEY_APP_STATE_JSON, json).apply()
    }

    fun loadAppState(context: Context): String? =
        prefs(context).getString(KEY_APP_STATE_JSON, null)

    fun isLockscreenEnabled(context: Context): Boolean =
        prefs(context).getBoolean(KEY_LOCKSCREEN_ENABLED, false)

    fun setLockscreenEnabled(context: Context, enabled: Boolean) {
        prefs(context).edit().putBoolean(KEY_LOCKSCREEN_ENABLED, enabled).apply()
    }

    fun loadWords(context: Context): List<WordCard> {
        val raw = prefs(context).getString(KEY_FEED_JSON, null) ?: return FALLBACK_WORDS
        return try {
            val root = JSONObject(raw)
            val arr: JSONArray = root.optJSONArray("words") ?: return FALLBACK_WORDS
            if (arr.length() == 0) return FALLBACK_WORDS
            val list = ArrayList<WordCard>(arr.length())
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                list.add(
                    WordCard(
                        id = o.optInt("id", i + 1),
                        hanzi = o.optString("hanzi", "你好"),
                        pinyin = o.optString("pinyin", "nǐhǎo"),
                        meaningId = o.optString("meaning_id", "halo"),
                        meaningEn = o.optString("meaning_en", "hello"),
                        sentenceZh = o.optString("sentence_zh", ""),
                        sentencePy = o.optString("sentence_py", ""),
                        sentenceId = o.optString("sentence_id", "")
                    )
                )
            }
            if (list.isEmpty()) FALLBACK_WORDS else list
        } catch (_: Exception) {
            FALLBACK_WORDS
        }
    }

    fun loadWidgetPrefs(context: Context): WidgetPrefs {
        val raw = prefs(context).getString(KEY_FEED_JSON, null) ?: return WidgetPrefs()
        return try {
            val root = JSONObject(raw)
            val cfg = root.optJSONObject("widgetConfig")
            val themeRaw = cfg?.optString("theme", "paper") ?: "paper"
            WidgetPrefs(
                showPinyin = cfg?.optBoolean("showPinyin", true) ?: true,
                showSentence = cfg?.optBoolean("showSentence", true) ?: true,
                theme = if (themeRaw == "vermilion") "accent" else themeRaw,
                palette = root.optString("palette", "soda")
            )
        } catch (_: Exception) {
            WidgetPrefs()
        }
    }

    fun getCurrentWord(context: Context): WordCard {
        val words = loadWords(context)
        val idx = prefs(context).getInt(KEY_CURRENT_INDEX, 0).coerceAtLeast(0) % words.size
        return words[idx]
    }

    fun advanceWord(context: Context): WordCard {
        val words = loadWords(context)
        val next = (prefs(context).getInt(KEY_CURRENT_INDEX, 0) + 1) % words.size
        prefs(context).edit().putInt(KEY_CURRENT_INDEX, next).apply()
        return words[next]
    }
}
