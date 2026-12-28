# OCS Display Browser keeps the JavascriptInterface bridge methods.
-keepclassmembers class io.github.deniskropp.ocsdisplay.OcsAndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
