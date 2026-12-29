package io.github.deniskropp.ocsdisplay

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

class OcsSettingsStore(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private val session = linkedMapOf<String, Any?>()
    private val index = mutableListOf<JSONObject>()

    fun localJson(): String = mergedLocal().toString()

    fun setLocalJson(json: String) {
        val incoming = parseObject(json)
        val merged = merge(defaults(), incoming)
        prefs.edit().putString(KEY_LOCAL, merged.toString()).apply()
    }

    fun sessionJson(): String = JSONObject(session as Map<*, *>).toString()

    fun setSessionJson(json: String) {
        val incoming = parseObject(json)
        incoming.keys().forEach { key ->
            session[key] = incoming.opt(key)
        }
    }

    fun recordIndex(record: JSONObject) {
        val id = record.optString("id")
        index.removeAll { it.optString("id") == id }
        index.add(0, record)
        while (index.size > 200) index.removeAt(index.lastIndex)
        val array = JSONArray()
        index.forEach { array.put(it) }
        prefs.edit().putString(KEY_INDEX, array.toString()).apply()
    }

    fun mergedLocal(): JSONObject = merge(defaults(), parseObject(prefs.getString(KEY_LOCAL, "{}") ?: "{}"))

    companion object {
        const val PREFS = "ocs-display"
        private const val KEY_LOCAL = "local"
        private const val KEY_INDEX = "index"

        val SITE_IDS = listOf(
            "generic", "grok", "chatgpt", "claude", "gemini",
            "deepseek", "openwebui", "librechat", "perplexity", "mistral", "typingmind"
        )

        val THEMES = listOf("ocs", "mono", "high-contrast", "host")

        fun defaults(): JSONObject {
            val sites = JSONObject()
            val siteCss = JSONObject()
            SITE_IDS.forEach { id ->
                sites.put(id, id == "generic" || id in setOf("grok", "chatgpt", "claude", "gemini"))
                siteCss.put(id, "")
            }
            return JSONObject()
                .put("enabled", true)
                .put("outlineOpen", true)
                .put("collapseByDefault", false)
                .put("normalizeLegacy", false)
                .put("showUnknown", false)
                .put("theme", "ocs")
                .put("overlayEnabled", false)
                .put("sites", sites)
                .put("siteCss", siteCss)
        }

        fun merge(defaults: JSONObject, stored: JSONObject): JSONObject {
            val next = JSONObject(defaults.toString())
            stored.keys().forEach { key ->
                if (!next.has(key)) return@forEach
                when (key) {
                    "sites", "siteCss" -> {
                        val base = JSONObject(next.getJSONObject(key).toString())
                        val extra = stored.optJSONObject(key) ?: JSONObject()
                        extra.keys().forEach { id -> base.put(id, extra.opt(id)) }
                        next.put(key, base)
                    }
                    "enabled", "outlineOpen", "collapseByDefault", "normalizeLegacy",
                    "showUnknown", "overlayEnabled" -> {
                        if (stored.opt(key) is Boolean) next.put(key, stored.getBoolean(key))
                    }
                    "theme" -> {
                        val theme = stored.optString("theme", "ocs")
                        next.put("theme", if (theme in THEMES) theme else "ocs")
                    }
                    else -> next.put(key, stored.opt(key))
                }
            }
            return next
        }

        fun parseObject(json: String): JSONObject {
            return try {
                JSONObject(json)
            } catch (_: Exception) {
                JSONObject()
            }
        }
    }
}
