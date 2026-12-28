package org.hindusaints.kiosk.staff

import android.app.Activity
import android.app.ActivityManager
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings.ACTION_SETTINGS
import android.text.InputType
import android.text.format.DateFormat
import android.text.format.DateUtils
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import org.hindusaints.kiosk.BuildConfig
import org.hindusaints.kiosk.KioskApp
import org.hindusaints.kiosk.content.Sync
import org.hindusaints.kiosk.core.Language
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.system.Kiosk
import org.hindusaints.kiosk.system.Settings
import org.hindusaints.kiosk.system.fillScreen
import java.util.Date
import kotlin.math.roundToInt

/** Settings for the people who look after the screen. Opens after holding the lower left corner, behind a PIN. */
class StaffActivity : Activity() {
    private val app get() = application as KioskApp
    private val settings get() = app.settings
    private val clock = Handler(Looper.getMainLooper())
    private val leave = Runnable { finish() }

    private lateinit var root: FrameLayout
    private var content: TextView? = null
    private var open = false

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        root = FrameLayout(this).apply {
            setBackgroundColor(Palette.PAPER)
            // Keeps the cursor and the keyboard away until somebody touches the address.
            isFocusableInTouchMode = true
        }
        setContentView(root)
        app.sync.onState = { showContent() }
        askPin()
    }

    override fun onWindowFocusChanged(focused: Boolean) {
        super.onWindowFocusChanged(focused)
        if (focused) window.fillScreen()
    }

    /** Left open by accident, it closes by itself. */
    override fun onUserInteraction() {
        clock.removeCallbacks(leave)
        clock.postDelayed(leave, IDLE)
    }

    override fun onResume() {
        super.onResume()
        onUserInteraction()
    }

    override fun onPause() {
        clock.removeCallbacks(leave)
        super.onPause()
    }

    // ---- PIN ----

    private fun askPin() {
        val pad = PinPad(this, if (settings.hasPin) "Enter the PIN" else "Choose a PIN of 4 to 8 digits") { pin, pad ->
            when {
                !settings.hasPin -> confirmPin(pin)
                settings.isPin(pin) -> showSettings()
                else -> pad.refuse("That is not the PIN")
            }
        }
        put(pad)
    }

    private fun confirmPin(pin: String) {
        put(PinPad(this, "Enter it once more") { again, _ ->
            if (again == pin) {
                settings.choosePin(pin)
                showSettings()
            } else {
                askNewPin("They were not the same. Choose a PIN")
            }
        })
    }

    private fun askNewPin(title: String = "Choose a new PIN of 4 to 8 digits") {
        put(PinPad(this, title) { pin, _ -> confirmPin(pin) })
    }

    private fun put(view: View) {
        open = false
        root.removeAllViews()
        root.addView(view, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT, Gravity.BOTTOM).apply { bottomMargin = 220.units })
    }

    // ---- Settings ----

    private fun showSettings() {
        open = true
        val list = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.BOTTOM
            setPadding(70.units, 80.units, 70.units, 110.units)
        }
        list.section("Content")
        list.addView(text("", 34f, Palette.INK).also {
            content = it
            it.setPadding(0, 0, 0, 14.units)
        })
        list.addView(button("Import new data now", strong = true) { app.sync.now() })
        list.addView(switch("Import new data automatically", settings.automatic) { settings.automatic = it })
        list.addView(address())
        list.addView(museumKey())

        list.section("Screen")
        list.addView(stepper("Start over after", { "${settings.patience} seconds" }) { settings.patience = (settings.patience + it * 15).coerceIn(30, 600) })
        list.addView(stepper("Language at the start", { settings.language.title }) { settings.language = Language.offered[(Language.offered.indexOf(settings.language) + it).mod(Language.offered.size)] })
        list.addView(stepper("Height of the lower panel", { "${(settings.lift / LIFT_STEP)}" }) { settings.lift = (settings.lift + it * LIFT_STEP).coerceIn(LIFT_STEP, 480) })
        list.addView(switch("Sound of reels", settings.sound) { settings.sound = it })
        list.addView(switch("Off at night", settings.night) {
            settings.night = it
            showSettings()
        })
        if (settings.night) {
            list.addView(stepper("Off from", { clock(settings.darkFrom) }) { settings.darkFrom = (settings.darkFrom + it * 30).mod(DAY) })
            list.addView(stepper("On again at", { clock(settings.darkTo) }) { settings.darkTo = (settings.darkTo + it * 30).mod(DAY) })
        }

        list.section("Tablet")
        list.addView(text(describeTablet(), 30f, Palette.SOFT))
        if (Kiosk.isOwner(this)) list.addView(unlock()) else {
            list.addView(switch("Open by itself after a restart", settings.home) {
                settings.home = it
                Kiosk.setHome(this, it)
            })
        }
        list.addView(row(
            button("Measure speed") {
                setResult(MEASURE)
                finish()
            },
            button("Change PIN") { askNewPin() }
        ))
        list.addView(row(
            button("Android settings") {
                Kiosk.release(this)
                startActivity(Intent(ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            },
            button("Back to the screen", strong = true) { finish() }
        ))

        val scroll = ScrollView(this).apply {
            isFillViewport = true
            isVerticalScrollBarEnabled = false
            addView(list, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
        }
        root.removeAllViews()
        root.requestFocus()
        root.addView(scroll, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        scroll.post { scroll.scrollTo(0, list.height) }
        showContent()
    }

    private fun showContent() {
        if (!open) return
        val state = app.sync.state
        val archive = app.sync.latest ?: app.shown
        val here = if (archive == null) "Nothing on this tablet yet." else "${archive.saints.size} saints and ${archive.posts.size} posts on this tablet."
        content?.text = here + "\n" + when (state.step) {
            Sync.Step.ASKING -> "Asking the website…"
            Sync.Step.FETCHING -> "Fetching picture ${state.done + 1} of ${state.total}."
            Sync.Step.FILMING -> "Fetching reel ${state.done + 1} of ${state.total}."
            Sync.Step.FAILED -> "${state.problem}"
            Sync.Step.IMPORTED -> when (val pictures = state.total - state.skipped) {
                0 -> "New data imported."
                1 -> "New data and 1 picture imported."
                else -> "New data and $pictures pictures imported."
            } + skipped(state)
            Sync.Step.CURRENT -> "Up to date, checked ${moment(settings.checkedAt)}." + skipped(state)
            Sync.Step.IDLE -> if (settings.checkedAt == 0L) "Not checked yet." else "Last checked ${moment(settings.checkedAt)}."
        } + when {
            !app.library.hasPlan() -> "\nThis app was built without the museum plan, so it shows no vitrines."
            app.sync.refused -> "\nThe website does not say who moved to another vitrine: the museum key is ${if (settings.museumKey.isEmpty()) "missing" else "wrong"}."
            else -> ""
        }
    }

    private fun skipped(state: Sync.State) = when (state.skipped) {
        0 -> ""
        1 -> "\n1 picture could not be used and is left out."
        else -> "\n${state.skipped} pictures could not be used and are left out."
    }

    private fun moment(time: Long): String {
        val clock = DateFormat.format("HH:mm", Date(time))
        return if (DateUtils.isToday(time)) "at $clock" else "on ${DateFormat.format("d MMMM", Date(time))} at $clock"
    }

    /** German time, whatever the tablet is set to. */
    private fun clock(minute: Int) = "%02d:%02d".format(minute / 60, minute % 60)

    private fun address(): View {
        val field = EditText(this).apply {
            setText(settings.server)
            typeface = plain
            setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, 32f.units)
            setTextColor(Palette.INK)
            background = shape(Palette.SHADE, Palette.LINE)
            setPadding(30.units, 24.units, 30.units, 24.units)
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            isSingleLine = true
        }
        return LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, 8.units, 0, 8.units)
            addView(text("Website", 34f, Palette.INK), LinearLayout.LayoutParams(190.units, WRAP_CONTENT))
            addView(field, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
            addView(button("Save") {
                val typed = field.text.toString()
                if (Settings.isServer(typed)) {
                    settings.server = typed
                    field.setText(settings.server)
                    app.sync.now()
                } else {
                    content?.text = "The address has to start with https://"
                }
                window.fillScreen()
            }, LinearLayout.LayoutParams(190.units, WRAP_CONTENT).apply { leftMargin = 18.units })
        }
    }

    private fun museumKey(): View {
        val field = EditText(this).apply {
            hint = if (settings.museumKey.isEmpty()) "Not set" else "Set. Type a new one to replace it"
            typeface = plain
            setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, 32f.units)
            setTextColor(Palette.INK)
            setHintTextColor(Palette.SOFT)
            background = shape(Palette.SHADE, Palette.LINE)
            setPadding(30.units, 24.units, 30.units, 24.units)
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            isSingleLine = true
        }
        return LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, 8.units, 0, 8.units)
            addView(text("Museum key", 34f, Palette.INK), LinearLayout.LayoutParams(190.units, WRAP_CONTENT))
            addView(field, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
            addView(button("Save") {
                if (field.text.isNotBlank()) {
                    settings.museumKey = field.text.toString()
                    field.text.clear()
                    field.hint = "Set. Type a new one to replace it"
                    app.sync.now()
                }
                window.fillScreen()
            }, LinearLayout.LayoutParams(190.units, WRAP_CONTENT).apply { leftMargin = 18.units })
        }
    }

    /** Locking again needs the installation script, so this asks twice. */
    private fun unlock(): View {
        var sure = false
        lateinit var button: TextView
        button = button("Unlock this tablet for other uses") {
            if (sure) {
                Kiosk.giveUp(this)
                showSettings()
            } else {
                sure = true
                button.text = "Visitors can then leave the app. Unlock?"
            }
        }
        return button
    }

    private fun describeTablet(): String {
        val memory = ActivityManager.MemoryInfo().also { (getSystemService(ACTIVITY_SERVICE) as ActivityManager).getMemoryInfo(it) }
        val screen = resources.displayMetrics
        @Suppress("DEPRECATION") val rate = windowManager.defaultDisplay.refreshRate.roundToInt()
        return listOf(
            "${Build.MANUFACTURER} ${Build.MODEL}, Android ${Build.VERSION.RELEASE}",
            "${"%.1f".format(memory.totalMem / 1e9)} GB memory, ${Runtime.getRuntime().availableProcessors()} cores, ${root.width} × ${root.height} at $rate Hz (${screen.densityDpi} dpi)",
            settings.speed ?: "Speed not measured yet",
            if (Kiosk.isOwner(this)) "Locked to this app" else "Not locked to this app. The installation guide explains how.",
            "App version ${BuildConfig.VERSION_NAME}"
        ).joinToString("\n")
    }

    // ---- Building blocks, in the units of the screen ----

    private val Int.units get() = (this * resources.displayMetrics.widthPixels / 1080f).roundToInt()
    private val Float.units get() = this * resources.displayMetrics.widthPixels / 1080f
    private val plain: Typeface get() = Type.serif(1f).typeface

    private fun shape(fill: Int, line: Int) = GradientDrawable().apply {
        setColor(fill)
        cornerRadius = 8f.units
        setStroke(2.units.coerceAtLeast(1), line)
    }

    private fun LinearLayout.section(name: String) = addView(TextView(this@StaffActivity).apply {
        text = name
        typeface = Type.serif(1f).typeface
        letterSpacing = -0.02f
        setTextColor(Palette.INK)
        setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, 50f.units)
        setPadding(0, 44.units, 0, 12.units)
    })

    internal fun text(words: String, size: Float, color: Int) = TextView(this).apply {
        text = words
        typeface = plain
        fontFeatureSettings = EVEN_DIGITS
        setTextColor(color)
        setLineSpacing(0f, 1.2f)
        setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, size.units)
    }

    internal fun button(words: String, strong: Boolean = false, tap: () -> Unit) = TextView(this).apply {
        text = words
        typeface = Type.sans(1f).typeface
        fontFeatureSettings = EVEN_DIGITS
        gravity = Gravity.CENTER
        setTextColor(if (strong) Palette.PAPER else Palette.INK)
        setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, 34f.units)
        minHeight = 100.units
        setPadding(26.units, 0, 26.units, 0)
        background = RippleDrawable(ColorStateList.valueOf((if (strong) Palette.CREAM else Palette.INK).withAlpha(0.18f)), shape(if (strong) Palette.CLAY else Palette.SHADE, if (strong) Palette.CLAY else Palette.LINE), null)
        setOnClickListener { tap() }
        layoutParams = LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply {
            topMargin = 12.units
            bottomMargin = 12.units
        }
    }

    private fun row(vararg views: View) = LinearLayout(this).apply {
        views.forEachIndexed { index, view -> addView(view, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { setMargins(if (index == 0) 0 else 18.units, 12.units, 0, 12.units) }) }
    }

    private fun switch(words: String, on: Boolean, change: (Boolean) -> Unit) = LinearLayout(this).apply {
        var now = on
        gravity = Gravity.CENTER_VERTICAL
        setPadding(0, 8.units, 0, 8.units)
        addView(text(words, 34f, Palette.INK), LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
        fun name() = if (now) "On" else "Off"
        lateinit var state: TextView
        state = button(name()) {
            now = !now
            state.text = name()
            state.setTextColor(if (now) Palette.CLAY else Palette.SOFT)
            change(now)
        }
        state.setTextColor(if (now) Palette.CLAY else Palette.SOFT)
        addView(state, LinearLayout.LayoutParams(190.units, WRAP_CONTENT))
    }

    private fun stepper(words: String, value: () -> String, change: (Int) -> Unit) = LinearLayout(this).apply {
        gravity = Gravity.CENTER_VERTICAL
        setPadding(0, 8.units, 0, 8.units)
        val shown = text(value(), 34f, Palette.CLAY).apply { gravity = Gravity.CENTER }
        fun step(by: Int) = button(if (by < 0) "−" else "+") {
            change(by)
            shown.text = value()
        }
        addView(text(words, 34f, Palette.INK), LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
        addView(step(-1), LinearLayout.LayoutParams(100.units, WRAP_CONTENT))
        addView(shown, LinearLayout.LayoutParams(220.units, WRAP_CONTENT))
        addView(step(1), LinearLayout.LayoutParams(100.units, WRAP_CONTENT))
    }

    companion object {
        /** The result that asks the screen to measure itself. */
        const val MEASURE = 7
        private const val IDLE = 180_000L
        private const val LIFT_STEP = 40
        private const val DAY = 24 * 60

        /** Digits of one height, which are easier to read in settings than the old-style ones of the posts. */
        private const val EVEN_DIGITS = "lnum"
    }
}

/** Large keys for a PIN of 4 to 8 digits. */
private class PinPad(private val home: StaffActivity, title: String, private val done: (String, PinPad) -> Unit) : LinearLayout(home) {
    private val unit = resources.displayMetrics.widthPixels / 1080f
    private var typed = ""
    private var wrong = 0
    private var closedUntil = 0L
    private val words = home.text(title, 42f, Palette.INK).apply { gravity = Gravity.CENTER }
    private val dots = home.text(" ", 60f, Palette.CLAY).apply { gravity = Gravity.CENTER }

    init {
        orientation = VERTICAL
        gravity = Gravity.CENTER_HORIZONTAL
        addView(words, LayoutParams(MATCH_PARENT, WRAP_CONTENT))
        addView(dots, LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { setMargins(0, px(16), 0, px(24)) })
        for (keys in listOf(listOf("1", "2", "3"), listOf("4", "5", "6"), listOf("7", "8", "9"), listOf("Clear", "0", "OK"))) {
            addView(LinearLayout(home).apply {
                gravity = Gravity.CENTER
                keys.forEach { key -> addView(home.button(key, strong = key == "OK") { press(key) }, LayoutParams(px(200), px(130)).apply { setMargins(px(9), px(9), px(9), px(9)) }) }
            }, LayoutParams(MATCH_PARENT, WRAP_CONTENT))
        }
        addView(home.button("Back to the screen") { home.finish() }, LayoutParams(px(636), WRAP_CONTENT).apply { topMargin = px(30) })
    }

    private fun press(key: String) {
        if (System.currentTimeMillis() < closedUntil) return
        when (key) {
            "Clear" -> typed = ""
            "OK" -> if (typed.length >= 4) done(typed, this)
            else -> if (typed.length < 8) typed += key
        }
        dots.text = if (typed.isEmpty()) " " else "•".repeat(typed.length)
    }

    fun refuse(reason: String) {
        typed = ""
        wrong += 1
        words.text = reason
        if (wrong % 5 == 0) {
            closedUntil = System.currentTimeMillis() + 30_000
            words.text = "Too many tries. Wait half a minute."
        }
    }

    private fun px(units: Int) = (units * unit).roundToInt()
}
