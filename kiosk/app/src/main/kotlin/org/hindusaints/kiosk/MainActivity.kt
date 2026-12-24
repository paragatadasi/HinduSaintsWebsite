package org.hindusaints.kiosk

import android.app.Activity
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.WindowManager
import org.hindusaints.kiosk.stage.Stage
import org.hindusaints.kiosk.stage.Stop

class MainActivity : Activity() {
    private val app get() = application as KioskApp
    private lateinit var stage: Stage
    private val clock = Handler(Looper.getMainLooper())

    private val tick = object : Runnable {
        override fun run() {
            stage.tick()
            clock.postDelayed(this, 1000)
        }
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS)
        if (Build.VERSION.SDK_INT >= 28) {
            window.attributes = window.attributes.apply { layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }
        }
        stage = Stage(this, app.images, app.art)
        setContentView(stage)
        app.load { loaded -> if (loaded != null) stage.show(loaded.archive, loaded.atlas, loaded.names, loaded.faces) }
        drive(intent)
    }

    override fun onResume() {
        super.onResume()
        clock.post(tick)
    }

    override fun onPause() {
        clock.removeCallbacks(tick)
        super.onPause()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        drive(intent)
    }

    override fun onWindowFocusChanged(focused: Boolean) {
        super.onWindowFocusChanged(focused)
        if (focused) fillScreen()
    }

    @Suppress("DEPRECATION")
    private fun fillScreen() {
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
            View.SYSTEM_UI_FLAG_FULLSCREEN or
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
    }

    /** Debug builds can be sent straight to a saint or story: am start -n … --es saint sri-kabir-devji */
    private fun drive(intent: Intent?) {
        if (!BuildConfig.DEBUG || intent == null) return
        val archive = stage.archive ?: return
        intent.getStringExtra("saint")?.let(archive::saint)?.let { stage.open(Stop.Person(it)) }
        intent.getStringExtra("story")?.let(archive::story)?.let { stage.open(Stop.Reading(it)) }
        if (intent.hasExtra("rest")) stage.rest()
    }
}
