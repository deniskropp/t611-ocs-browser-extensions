package io.github.deniskropp.ocsdisplay

import android.os.Bundle
import android.widget.ArrayAdapter
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.materialswitch.MaterialSwitch
import io.github.deniskropp.ocsdisplay.databinding.ActivitySettingsBinding
import org.json.JSONObject

class SettingsActivity : AppCompatActivity() {
    private lateinit var binding: ActivitySettingsBinding
    private lateinit var store: OcsSettingsStore
    private val siteSwitches = linkedMapOf<String, MaterialSwitch>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivitySettingsBinding.inflate(layoutInflater)
        setContentView(binding.root)
        store = OcsSettingsStore(this)

        binding.themeSpinner.adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_dropdown_item,
            OcsSettingsStore.THEMES
        )

        OcsSettingsStore.SITE_IDS.forEach { id ->
            val toggle = MaterialSwitch(this).apply {
                text = id.replaceFirstChar { it.uppercase() }
                setTextColor(getColor(R.color.ocs_fg))
            }
            siteSwitches[id] = toggle
            binding.sitesContainer.addView(toggle)
        }

        bind(store.mergedLocal())
        val persist = { save() }
        binding.enabledSwitch.setOnCheckedChangeListener { _, _ -> persist() }
        binding.outlineSwitch.setOnCheckedChangeListener { _, _ -> persist() }
        binding.collapseSwitch.setOnCheckedChangeListener { _, _ -> persist() }
        binding.legacySwitch.setOnCheckedChangeListener { _, _ -> persist() }
        binding.unknownSwitch.setOnCheckedChangeListener { _, _ -> persist() }
        binding.overlaySwitch.setOnCheckedChangeListener { _, _ -> persist() }
        siteSwitches.values.forEach { switch ->
            switch.setOnCheckedChangeListener { _, _ -> persist() }
        }
        binding.themeSpinner.setOnItemSelectedListener(SimpleItemSelected { persist() })
    }

    override fun finish() {
        save()
        setResult(RESULT_OK)
        super.finish()
    }

    private fun bind(settings: JSONObject) {
        binding.enabledSwitch.isChecked = settings.optBoolean("enabled", true)
        binding.outlineSwitch.isChecked = settings.optBoolean("outlineOpen", true)
        binding.collapseSwitch.isChecked = settings.optBoolean("collapseByDefault", false)
        binding.legacySwitch.isChecked = settings.optBoolean("normalizeLegacy", false)
        binding.unknownSwitch.isChecked = settings.optBoolean("showUnknown", false)
        binding.overlaySwitch.isChecked = settings.optBoolean("overlayEnabled", false)
        val theme = settings.optString("theme", "ocs")
        binding.themeSpinner.setSelection(OcsSettingsStore.THEMES.indexOf(theme).coerceAtLeast(0))
        val sites = settings.optJSONObject("sites") ?: JSONObject()
        siteSwitches.forEach { (id, switch) ->
            switch.isChecked = sites.optBoolean(id, true)
        }
    }

    private fun save() {
        val current = store.mergedLocal()
        current.put("enabled", binding.enabledSwitch.isChecked)
        current.put("outlineOpen", binding.outlineSwitch.isChecked)
        current.put("collapseByDefault", binding.collapseSwitch.isChecked)
        current.put("normalizeLegacy", binding.legacySwitch.isChecked)
        current.put("showUnknown", binding.unknownSwitch.isChecked)
        current.put("overlayEnabled", binding.overlaySwitch.isChecked)
        current.put("theme", OcsSettingsStore.THEMES[binding.themeSpinner.selectedItemPosition])
        val sites = current.optJSONObject("sites") ?: JSONObject()
        siteSwitches.forEach { (id, switch) -> sites.put(id, switch.isChecked) }
        current.put("sites", sites)
        store.setLocalJson(current.toString())
    }
}

private class SimpleItemSelected(
    private val onSelected: () -> Unit
) : android.widget.AdapterView.OnItemSelectedListener {
    private var ready = false
    override fun onItemSelected(
        parent: android.widget.AdapterView<*>?,
        view: android.view.View?,
        position: Int,
        id: Long
    ) {
        if (!ready) {
            ready = true
            return
        }
        onSelected()
    }

    override fun onNothingSelected(parent: android.widget.AdapterView<*>?) = Unit
}
