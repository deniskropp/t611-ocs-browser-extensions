package io.github.deniskropp.ocsdisplay

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class OcsSettingsMergeTest {
    @Test
    fun defaultsEnableGenericAndFlagshipSites() {
        val defaults = OcsSettingsStore.defaults()
        val sites = defaults.getJSONObject("sites")
        assertTrue(defaults.getBoolean("enabled"))
        assertTrue(sites.getBoolean("generic"))
        assertTrue(sites.getBoolean("grok"))
        assertFalse(sites.getBoolean("deepseek"))
        assertEquals("ocs", defaults.getString("theme"))
    }

    @Test
    fun mergeKeepsNewAdapterAndRejectsBadTheme() {
        val stored = JSONObject()
            .put("theme", "neon")
            .put("enabled", "yes")
            .put("sites", JSONObject().put("grok", false))
        val merged = OcsSettingsStore.merge(OcsSettingsStore.defaults(), stored)
        assertEquals("ocs", merged.getString("theme"))
        assertTrue(merged.getBoolean("enabled"))
        assertFalse(merged.getJSONObject("sites").getBoolean("grok"))
        assertTrue(merged.getJSONObject("sites").getBoolean("generic"))
    }
}
