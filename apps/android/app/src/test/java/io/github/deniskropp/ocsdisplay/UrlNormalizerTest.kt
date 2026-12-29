package io.github.deniskropp.ocsdisplay

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class UrlNormalizerTest {
    @Test
    fun emptyOpensHome() {
        assertEquals(UrlNormalizer.HOME_URL, UrlNormalizer.normalize("  "))
        assertEquals(UrlNormalizer.HOME_URL, UrlNormalizer.normalize("home"))
    }

    @Test
    fun keepsHttpUrls() {
        assertEquals("https://grok.com", UrlNormalizer.normalize("https://grok.com"))
        assertEquals("http://localhost:3000", UrlNormalizer.normalize("http://localhost:3000"))
    }

    @Test
    fun addsHttpsToHosts() {
        assertEquals("https://claude.ai", UrlNormalizer.normalize("claude.ai"))
    }

    @Test
    fun searchesBareWords() {
        val url = UrlNormalizer.normalize("space format")
        assertTrue(url.startsWith("https://duckduckgo.com/?q="))
        assertTrue(url.contains("space"))
    }

    @Test
    fun detectsHome() {
        assertTrue(UrlNormalizer.isHome(UrlNormalizer.HOME_URL))
        assertTrue(UrlNormalizer.isHome(null))
    }
}
