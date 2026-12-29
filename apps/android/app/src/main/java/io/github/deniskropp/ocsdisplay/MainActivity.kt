package io.github.deniskropp.ocsdisplay

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Bitmap
import android.os.Bundle
import android.view.inputmethod.EditorInfo
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import io.github.deniskropp.ocsdisplay.databinding.ActivityMainBinding

class MainActivity : AppCompatActivity() {
    private lateinit var binding: ActivityMainBinding
    private lateinit var store: OcsSettingsStore
    private lateinit var injector: OcsInjector
    private lateinit var assetLoader: WebViewAssetLoader

    private val settingsLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        injector.notifySettings(binding.webView, store.localJson())
        injector.inject(binding.webView)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        store = OcsSettingsStore(this)
        injector = OcsInjector(this)
        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        val webView = binding.webView
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.loadsImagesAutomatically = true
        webView.settings.useWideViewPort = true
        webView.settings.loadWithOverviewMode = true
        webView.settings.setSupportZoom(true)
        webView.settings.builtInZoomControls = true
        webView.settings.displayZoomControls = false
        webView.settings.userAgentString = webView.settings.userAgentString + " OCSDisplay/0.1.0"
        webView.addJavascriptInterface(OcsAndroidBridge(this, store), "OcsAndroid")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val scheme = request.url.scheme ?: return true
                return scheme != "http" && scheme != "https"
            }

            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                updateChrome(url)
            }

            override fun onPageFinished(view: WebView, url: String?) {
                updateChrome(url)
                injector.inject(view)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                binding.progressBar.progress = newProgress
                binding.progressBar.visibility =
                    if (newProgress in 1..99) android.view.View.VISIBLE else android.view.View.GONE
            }
        }

        binding.goButton.setOnClickListener { navigateFromBar() }
        binding.urlBar.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_GO) {
                navigateFromBar()
                true
            } else {
                false
            }
        }
        binding.backButton.setOnClickListener {
            if (webView.canGoBack()) webView.goBack()
        }
        binding.forwardButton.setOnClickListener {
            if (webView.canGoForward()) webView.goForward()
        }
        binding.reloadButton.setOnClickListener { webView.reload() }
        binding.homeButton.setOnClickListener { openUrl(UrlNormalizer.HOME_URL) }
        binding.outlineButton.setOnClickListener {
            injector.command(webView, "toggle-outline")
        }
        binding.settingsButton.setOnClickListener {
            settingsLauncher.launch(Intent(this, SettingsActivity::class.java))
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                injector.command(binding.webView, "overlay-open") { open ->
                    if (open == "true") {
                        injector.command(binding.webView, "close-overlay")
                    } else if (binding.webView.canGoBack()) {
                        binding.webView.goBack()
                    } else {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            }
        })

        val start = intent?.data?.toString() ?: UrlNormalizer.HOME_URL
        openUrl(start)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        intent.data?.toString()?.let { openUrl(it) }
    }

    override fun onResume() {
        super.onResume()
        if (::binding.isInitialized) {
            injector.notifySettings(binding.webView, store.localJson())
        }
    }

    private fun navigateFromBar() {
        openUrl(UrlNormalizer.normalize(binding.urlBar.text?.toString()))
    }

    private fun openUrl(url: String) {
        binding.webView.loadUrl(url)
        updateChrome(url)
    }

    private fun updateChrome(url: String?) {
        val shown = if (UrlNormalizer.isHome(url)) "" else url.orEmpty()
        if (binding.urlBar.text?.toString() != shown && !binding.urlBar.isFocused) {
            binding.urlBar.setText(shown)
        }
        binding.backButton.isEnabled = binding.webView.canGoBack()
        binding.forwardButton.isEnabled = binding.webView.canGoForward()
    }
}
