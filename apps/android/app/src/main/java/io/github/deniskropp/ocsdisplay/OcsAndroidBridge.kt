package io.github.deniskropp.ocsdisplay

import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.widget.Toast
import org.json.JSONObject
import java.io.File

class OcsAndroidBridge(
    private val activity: MainActivity,
    private val store: OcsSettingsStore
) {
    private val main = Handler(Looper.getMainLooper())

    @JavascriptInterface
    fun getLocalJson(): String = store.localJson()

    @JavascriptInterface
    fun setLocalJson(json: String) {
        store.setLocalJson(json)
    }

    @JavascriptInterface
    fun getSessionJson(): String = store.sessionJson()

    @JavascriptInterface
    fun setSessionJson(json: String) {
        store.setSessionJson(json)
    }

    @JavascriptInterface
    fun onRuntimeMessage(json: String): String? {
        val message = OcsSettingsStore.parseObject(json)
        if (message.optString("type") == "ocs-index") {
            val record = message.optJSONObject("record")
            if (record != null) store.recordIndex(record)
        }
        return null
    }

    @JavascriptInterface
    fun saveDownload(filename: String, text: String, mime: String) {
        main.post {
            try {
                val safe = filename.replace(Regex("[^A-Za-z0-9._-]"), "_").ifBlank { "ocs-export.txt" }
                val dir = File(activity.filesDir, "exports").apply { mkdirs() }
                File(dir, safe).writeText(text)
                Toast.makeText(
                    activity,
                    activity.getString(R.string.download_saved, safe),
                    Toast.LENGTH_SHORT
                ).show()
            } catch (_: Exception) {
                Toast.makeText(activity, R.string.download_failed, Toast.LENGTH_SHORT).show()
            }
        }
    }
}
