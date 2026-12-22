package com.lun.webviewshell

import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import androidx.appcompat.app.AppCompatActivity

/**
 * 第一步：输入局域网链接，点「确定」进入游戏。
 * 链接会保存在本地，下次自动带出。
 */
class LinkActivity : AppCompatActivity() {

    private val prefs by lazy { getSharedPreferences("nw_shell", MODE_PRIVATE) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_link)

        val urlInput = findViewById<EditText>(R.id.urlInput)
        val confirmBtn = findViewById<Button>(R.id.confirmBtn)

        urlInput.setText(prefs.getString("url", ""))

        confirmBtn.setOnClickListener {
            var url = urlInput.text.toString().trim()
            if (url.isEmpty()) {
                urlInput.error = getString(R.string.invalid_url)
                return@setOnClickListener
            }
            if (!url.startsWith("http://") && !url.startsWith("https://")) {
                url = "http://$url"
            }
            prefs.edit().putString("url", url).apply()
            startActivity(Intent(this, GameActivity::class.java).putExtra(GameActivity.EXTRA_URL, url))
        }
    }
}
