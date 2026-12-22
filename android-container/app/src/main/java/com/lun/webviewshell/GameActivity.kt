package com.lun.webviewshell

import android.graphics.Bitmap
import android.os.Bundle
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

/**
 * 第二步：全屏 WebView 加载游戏。
 * - 全屏沉浸（隐藏状态栏/导航栏）
 * - 防误触：返回键需双击才退出
 * - 左边缘向右滑 → 返回链接输入页
 */
class GameActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_URL = "url"
    }

    private lateinit var webView: WebView
    private lateinit var progress: ProgressBar
    private lateinit var errorView: View
    private lateinit var errorText: TextView
    private lateinit var retryBtn: Button
    private var url: String = ""

    // 侧滑返回
    private var trackingSwipe = false
    private var swipeStartX = 0f
    private var swipeStartY = 0f
    private val edgeWidth get() = 56 * resources.displayMetrics.density
    private val swipeThreshold get() = 130 * resources.displayMetrics.density

    private var lastBackPress = 0L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_game)

        url = intent.getStringExtra(EXTRA_URL) ?: ""

        webView = findViewById(R.id.webView)
        progress = findViewById(R.id.progress)
        errorView = findViewById(R.id.errorView)
        errorText = findViewById(R.id.errorText)
        retryBtn = findViewById(R.id.retryBtn)

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true                       // localStorage：学习记录需要
            mediaPlaybackRequiresUserGesture = false       // 允许语音自动播放
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        webView.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                progress.visibility = View.VISIBLE
                errorView.visibility = View.GONE
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                progress.visibility = View.GONE
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                if (request?.isForMainFrame == true) {
                    errorText.text = getString(R.string.load_failed)
                    errorView.visibility = View.VISIBLE
                }
            }
        }

        retryBtn.setOnClickListener { webView.loadUrl(url) }
        webView.loadUrl(url)

        // 防误触：返回键需双击退出（间隔 2 秒）
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val now = System.currentTimeMillis()
                if (now - lastBackPress < 2000) {
                    finish() // 返回链接输入页
                } else {
                    lastBackPress = now
                    Toast.makeText(this@GameActivity, getString(R.string.back_twice), Toast.LENGTH_SHORT).show()
                }
            }
        })

        enterFullscreen()
    }

    private fun enterFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enterFullscreen()
    }

    // 左边缘向右滑动 → 返回链接输入页（不消费其它触摸事件）
    override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
        when (ev.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                if (ev.x < edgeWidth) {
                    trackingSwipe = true
                    swipeStartX = ev.x
                    swipeStartY = ev.y
                } else {
                    trackingSwipe = false
                }
            }
            MotionEvent.ACTION_MOVE -> {
                if (trackingSwipe) {
                    val dx = ev.x - swipeStartX
                    val dy = ev.y - swipeStartY
                    if (dx > swipeThreshold && Math.abs(dy) < dx) {
                        trackingSwipe = false
                        finish()
                        return true
                    }
                }
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> trackingSwipe = false
        }
        return super.dispatchTouchEvent(ev)
    }
}
