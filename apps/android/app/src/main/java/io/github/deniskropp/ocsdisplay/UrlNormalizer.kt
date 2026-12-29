package io.github.deniskropp.ocsdisplay

import java.net.URLEncoder
import java.nio.charset.StandardCharsets

object UrlNormalizer {
    const val HOME_URL = "https://appassets.androidplatform.net/assets/home.html"

    fun normalize(raw: String?): String {
        val input = raw?.trim().orEmpty()
        if (input.isEmpty() || input.equals("home", ignoreCase = true) || input == "ocs://home") {
            return HOME_URL
        }
        val lower = input.lowercase()
        if (lower.startsWith("https://") || lower.startsWith("http://") || lower.startsWith("file:")) {
            return input
        }
        if (input.contains(' ') || !input.contains('.')) {
            val query = URLEncoder.encode(input, StandardCharsets.UTF_8)
            return "https://duckduckgo.com/?q=$query"
        }
        return "https://$input"
    }

    fun isHome(url: String?): Boolean {
        if (url.isNullOrBlank()) return true
        return url == HOME_URL || url.startsWith("https://appassets.androidplatform.net/")
    }
}
