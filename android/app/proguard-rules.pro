# Keep WebView @JavascriptInterface methods intact under R8 shrinking
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keep class com.hanzipulse.app.MainActivity$AndroidBridge { *; }
