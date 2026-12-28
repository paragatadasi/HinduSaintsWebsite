package org.hindusaints.kiosk

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.DisplayMetrics
import android.util.Log
import android.view.WindowManager
import android.widget.FrameLayout
import org.hindusaints.kiosk.content.Sync
import org.hindusaints.kiosk.core.Language
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.staff.StaffActivity
import org.hindusaints.kiosk.stage.Cinema
import org.hindusaints.kiosk.stage.Stage
import org.hindusaints.kiosk.stage.Stop
import org.hindusaints.kiosk.system.BackGesture
import org.hindusaints.kiosk.system.Kiosk
import org.hindusaints.kiosk.system.Night
import org.hindusaints.kiosk.system.Settings
import org.hindusaints.kiosk.system.Speed
import org.hindusaints.kiosk.system.clearBars
import org.hindusaints.kiosk.system.fillScreen
import kotlin.math.max
import kotlin.math.min

class MainActivity : Activity() {
    private val app get() = application as KioskApp
    private lateinit var stage: Stage

    /** New content is on the tablet and waits for the screen to rest. */
    private var fresh = false

    /** Read already, for the moment when the screen comes to rest. */
    private var waiting: KioskApp.Loaded? = null
    private val clock = Handler(Looper.getMainLooper())

    private val tick = object : Runnable {
        override fun run() {
            stage.watch()
            keepNight()
            window.clearBars()
            clock.postDelayed(this, 1000)
        }
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS)
        if (Build.VERSION.SDK_INT >= 28) {
            window.attributes = window.attributes.apply { layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }
        }
        window.fillScreen()
        measure()
        val cinema = Cinema(this, app.library)
        stage = Stage(this, app.images, app.art, cinema)
        setContentView(FrameLayout(this).apply {
            addView(stage)
            addView(cinema)
        })
        BackGesture.listen(this, stage)
        stage.onVisitor = { here ->
            app.sync.visitor = here
            val loaded = waiting
            if (!here) if (loaded != null) put(loaded) else if (fresh) refresh()
        }
        // New data is read while the question stands, so it is there when the screen comes to rest.
        stage.onQuestion = { asked ->
            if (asked && fresh) refresh()
            if (!asked && waiting != null) {
                waiting = null
                fresh = true
            }
        }
        stage.onStaff = { startActivityForResult(Intent(this, StaffActivity::class.java), STAFF) }
        app.sync.onImport = {
            fresh = true
            // Whoever has just come out of the sun is not taken away again: the first picture may unfold.
            if (stage.archive == null) refresh() else if (stage.resting) stage.postDelayed({ if (fresh && stage.resting) refresh() }, UNFOLDED)
        }
        app.sync.onFilm = {
            cinema.look()
            stage.invalidate()
        }
        refresh()
        app.sync.start()
        drive(intent)
    }

    /** Pictures are prepared before the first layout, in the size this screen needs. */
    @Suppress("DEPRECATION")
    private fun measure() {
        val display = DisplayMetrics().also { windowManager.defaultDisplay.getRealMetrics(it) }
        Screen.measure(min(display.widthPixels, display.heightPixels), max(display.widthPixels, display.heightPixels))
    }

    /** Shows what is on the tablet now. Reading it takes a moment; if somebody arrives meanwhile, it waits for the next rest. */
    private fun refresh() {
        fresh = false
        app.load { loaded ->
            when {
                loaded == null -> explain(app.sync.state)
                stage.archive != null && !stage.resting -> if (stage.asking) waiting = loaded else fresh = true
                else -> put(loaded)
            }
        }
    }

    private fun put(loaded: KioskApp.Loaded) {
        waiting = null
        app.shown = loaded.archive
        val first = stage.archive == null
        stage.show(loaded.archive, loaded.atlas, loaded.covers, loaded.site)
        app.sync.tidy(loaded.archive)
        // kiosk/dev.mjs waits for this line.
        if (BuildConfig.DEBUG) Log.i("Kiosk", "showing ${loaded.archive.saints.size} saints")
        if (BuildConfig.DEBUG && first) visit(intent)
    }

    /** Only a tablet without any content has something to explain. */
    private fun explain(state: Sync.State) {
        if (stage.archive != null) return
        stage.notice = when (state.step) {
            Sync.Step.FETCHING -> "Preparing the archive\n${state.done} of ${state.total} pictures"
            Sync.Step.FAILED -> "${state.problem}\nTrying again in a moment."
            else -> "Preparing the archive"
        }
    }

    override fun onResume() {
        super.onResume()
        stage.patience = app.settings.patience
        stage.native = app.settings.language
        stage.cinema.sound = app.settings.sound
        Screen.lift = app.settings.lift.toFloat()
        stage.invalidate()
        app.sync.onState = ::explain
        explain(app.sync.state)
        Kiosk.lock(this)
        clock.post(tick)
    }

    /** Coming back from the settings starts fresh, so staff see at once what they changed or imported. */
    @Deprecated("Deprecated in Java")
    override fun onActivityResult(request: Int, result: Int, data: Intent?) {
        if (request != STAFF) return
        stage.rest()
        if (fresh) refresh()
        if (result == StaffActivity.MEASURE) {
            Speed(stage) { report ->
                app.settings.speed = report
                stage.onStaff()
            }.start()
        }
    }

    private fun keepNight() {
        val settings = app.settings
        stage.night = settings.night && Settings.isNight(Night.minute(), settings.darkFrom, settings.darkTo)
        if (stage.dark) Night.begin(this, settings.darkTo) else if (!stage.night || !stage.resting) Night.end(this)
        val brightness = if (stage.night && stage.resting) WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_OFF else WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
        if (window.attributes.screenBrightness != brightness) window.attributes = window.attributes.apply { screenBrightness = brightness }
    }

    override fun onPause() {
        clock.removeCallbacks(tick)
        stage.cinema.stop()
        super.onPause()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        drive(intent)
    }

    override fun onWindowFocusChanged(focused: Boolean) {
        super.onWindowFocusChanged(focused)
        if (focused) window.fillScreen()
    }

    /** Back before Android 13. Later versions tell [BackGesture]. */
    @SuppressLint("GestureBackNavigation")
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() = stage.back()

    /**
     * Debug builds can be sent straight to a saint or post, in any language, and to another website:
     * am start -n … --es saint sri-kabir-devji --es language hi, or --es server http://10.0.2.2:3000
     */
    private fun drive(intent: Intent?) {
        if (!BuildConfig.DEBUG || intent == null) return
        intent.getStringExtra("server")?.let {
            app.settings.server = it
            app.sync.now()
        }
        visit(intent)
    }

    private fun visit(intent: Intent) {
        val archive = stage.archive ?: return
        if (stage.resting && (intent.hasExtra("language") || intent.hasExtra("saint") || intent.hasExtra("post"))) stage.begin()
        intent.getStringExtra("language")?.let { stage.speak(Language.of(it)) }
        intent.getStringExtra("saint")?.let(archive::saint)?.let { stage.open(Stop.Person(it)) }
        intent.getStringExtra("post")?.let(archive::post)?.let { stage.open(Stop.Reading(it)) }
        if (intent.hasExtra("rest")) stage.rest()
    }

    private companion object {
        const val STAFF = 1

        /** Milliseconds from the sunrise until the first picture has come and gone. */
        const val UNFOLDED = 36_000L
    }
}
