package io.github.deniskropp.ocsdisplay

import android.content.Context
import android.webkit.WebView
import org.json.JSONObject

class OcsInjector(private val context: Context) {
    private val scripts = listOf(
        "chrome-shim.js",
        "ocs/defaults.js",
        "android-defaults.js",
        "ocs/parser.js",
        "ocs/export.js",
        "ocs/adapters.js",
        "android-adapter.js",
        "ocs/highlighter.js",
        "ocs/overlay.js",
        "ocs/content.js",
        "android-host.js"
    )

    fun inject(webView: WebView, onDone: (() -> Unit)? = null) {
        webView.evaluateJavascript("Boolean(window.__ocsDisplayInjected)") { already ->
            injectCss(webView) {
                if (already == "true") {
                    onDone?.invoke()
                } else {
                    injectNext(webView, 0, onDone)
                }
            }
        }
    }

    fun notifySettings(webView: WebView, settingsJson: String) {
        val quoted = JSONObject.quote(settingsJson)
        webView.evaluateJavascript(
            "window.__ocsAndroidNotifySettings && window.__ocsAndroidNotifySettings($quoted)",
            null
        )
    }

    fun command(webView: WebView, command: String, onResult: ((String?) -> Unit)? = null) {
        val quoted = JSONObject.quote(command)
        webView.evaluateJavascript(
            "window.__ocsAndroidCommand ? window.__ocsAndroidCommand($quoted) : false",
            onResult
        )
    }

    private fun injectCss(webView: WebView, onDone: () -> Unit) {
        val css = readAsset("ocs/styles.css")
        val quoted = JSONObject.quote(css)
        val script = """
            (function(){
              var style = document.getElementById('ocs-android-css');
              if (!style) {
                style = document.createElement('style');
                style.id = 'ocs-android-css';
                document.documentElement.appendChild(style);
              }
              style.textContent = $quoted;
            })();
        """.trimIndent()
        webView.evaluateJavascript(script) { onDone() }
    }

    private fun injectNext(webView: WebView, index: Int, onDone: (() -> Unit)?) {
        if (index >= scripts.size) {
            onDone?.invoke()
            return
        }
        val source = readAsset(scripts[index])
        webView.evaluateJavascript(source) {
            injectNext(webView, index + 1, onDone)
        }
    }

    private fun readAsset(path: String): String {
        return context.assets.open(path).bufferedReader().use { it.readText() }
    }
}
