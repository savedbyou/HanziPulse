package com.hanzipulse.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader

class MainActivity : Activity() {

    private lateinit var webView: WebView

    companion object {
        private const val REQ_NOTIF_PERM = 9001
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            overScrollMode = WebView.OVER_SCROLL_NEVER

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }
            }

            addJavascriptInterface(AndroidBridge(), "AndroidBridge")
            loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
        }

        setContentView(webView)

        if (WidgetDataStore.isLockscreenEnabled(this)) {
            LockscreenWordNotifier.show(this)
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (this::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        MandarinAudioPlayer.stop()
        super.onDestroy()
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_NOTIF_PERM && grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            WidgetDataStore.setLockscreenEnabled(this, true)
            LockscreenWordNotifier.show(this)
        }
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun speak(text: String, slow: Boolean, mode: String) {
            MandarinAudioPlayer.speak(applicationContext, text, slow, mode)
        }

        @JavascriptInterface
        fun stopAudio() {
            MandarinAudioPlayer.stop()
        }

        @JavascriptInterface
        fun syncWidgetData(feedJson: String) {
            WidgetDataStore.saveFeedJson(applicationContext, feedJson)
            HanziWidgetProvider.updateAllWidgets(applicationContext)
            if (WidgetDataStore.isLockscreenEnabled(applicationContext)) {
                LockscreenWordNotifier.show(applicationContext)
            }
        }

        @JavascriptInterface
        fun saveAppState(stateJson: String) {
            WidgetDataStore.saveAppState(applicationContext, stateJson)
        }

        @JavascriptInterface
        fun loadAppState(): String {
            return WidgetDataStore.loadAppState(applicationContext) ?: ""
        }

        @JavascriptInterface
        fun isLockscreenEnabled(): Boolean {
            return WidgetDataStore.isLockscreenEnabled(applicationContext)
        }

        @JavascriptInterface
        fun setLockscreenEnabled(enabled: Boolean) {
            runOnUiThread {
                if (!enabled) {
                    WidgetDataStore.setLockscreenEnabled(this@MainActivity, false)
                    LockscreenWordNotifier.hide(this@MainActivity)
                    return@runOnUiThread
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    val granted = ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.POST_NOTIFICATIONS
                    ) == PackageManager.PERMISSION_GRANTED
                    if (!granted) {
                        ActivityCompat.requestPermissions(
                            this@MainActivity,
                            arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                            REQ_NOTIF_PERM
                        )
                        return@runOnUiThread
                    }
                }
                WidgetDataStore.setLockscreenEnabled(this@MainActivity, true)
                LockscreenWordNotifier.show(this@MainActivity)
            }
        }

        @JavascriptInterface
        fun setStatusBarTheme(lightIcons: Boolean, colorHex: String) {
            runOnUiThread {
                try {
                    window.statusBarColor = Color.parseColor(colorHex)
                    WindowInsetsControllerCompat(window, window.decorView)
                        .isAppearanceLightStatusBars = lightIcons
                } catch (_: Exception) {
                }
            }
        }
    }
}
