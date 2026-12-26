package org.hindusaints.kiosk.stage

import android.graphics.Canvas
import android.graphics.Path
import android.graphics.RectF
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.ramp

/**
 * The shape a page grows out of, and shrinks back into. [close] says that it shows only the face,
 * as a stamp does, instead of the whole cover. The page takes the place of something in the colour [tint].
 */
class Origin(val left: Float, val top: Float, val right: Float, val bottom: Float, val corner: Float = 0f, val close: Boolean = false, val tint: Int = 0) {
    val wide get() = right - left
    val high get() = bottom - top

    /** At least half of it can be seen between the top of the screen and the dock. */
    val inSight get() = (top + bottom) / 2 in 0f..Screen.dockTop && (left + right) / 2 in 0f..Screen.WIDTH

    companion object {
        /** A shape between two others. */
        fun between(from: Origin, to: Origin, part: Float) =
            Origin(mix(from.left, to.left, part), mix(from.top, to.top, part), mix(from.right, to.right, part), mix(from.bottom, to.bottom, part), mix(from.corner, to.corner, part))
    }
}

/** A page in front of the gallery: a saint, a post or the shelf of posts. */
abstract class Scene(protected val stage: Stage, val stop: Stop, var origin: Origin?) {
    /** 0 is the shape it came from, 1 fills the screen. A spring, so a page can be turned around halfway. */
    val open = Spring(0f, 15f, 0.0006f)
    var closing = false
        private set

    /** How far the page has taken the whole screen, the dock included. Every touch is then its own. */
    open val full get() = 0f

    /** Hides everything beneath, which then need not be drawn. */
    val covers get() = !closing && open.still && open.value >= 1f
    val gone get() = closing && open.still

    /** Where the page is while it is being pulled away. Otherwise it fills the screen. */
    var whole: Origin? = null
    protected val moving get() = whole != null || !open.still || open.value < 1f

    /** Where the page is right now. Without a place to grow from it comes a small step closer instead. */
    protected fun window(): Origin {
        val full = whole ?: Origin(0f, 0f, Screen.WIDTH, Screen.height)
        val part = open.value
        if (part >= 1f) return full
        val from = origin ?: Origin(full.left + full.wide * 0.04f, full.top + full.high * 0.04f, full.right - full.wide * 0.04f, full.bottom - full.high * 0.04f, 0f)
        return Origin.between(from, full, part)
    }

    private val outline = Path()
    private val bounds = RectF()

    /** Draws the page into its [window], as large as that allows. [content] is told how much of its height shows. */
    protected fun within(canvas: Canvas, window: Origin, content: (Float) -> Unit) {
        enter(canvas, window)
        content(window.high * Screen.WIDTH / window.wide)
        canvas.restore()
    }

    private fun enter(canvas: Canvas, window: Origin) {
        bounds.set(window.left, window.top, window.right, window.bottom)
        // Paper on paper: the shadow is what tells the page from what it lies on.
        stage.printer.shadow(canvas, window.left, window.top, window.wide, window.high, if (whole != null) 1f else ramp(open.value, 0f, 0.2f) * (1f - ramp(open.value, 0.8f, 1f)))
        if (origin == null && open.value < 1f) canvas.saveLayerAlpha(bounds, (255 * open.value).toInt()) else canvas.save()
        if (window.corner > 0.5f) {
            outline.rewind()
            outline.addRoundRect(bounds, window.corner, window.corner, Path.Direction.CW)
            canvas.clipPath(outline)
        } else canvas.clipRect(bounds)
        canvas.translate(window.left, window.top)
        canvas.scale(window.wide / Screen.WIDTH, window.wide / Screen.WIDTH)
    }

    fun appear() = open.to(1f)

    fun appearAtOnce() = open.set(1f)

    fun leave(to: Origin?) {
        closing = true
        origin = to
        open.to(0f)
        left()
    }

    protected open fun left() {}

    /** Where in this scene [stop] was opened from, so it can go back there. Null when it is not in sight. */
    open fun place(stop: Stop): Origin? = null

    open fun step() {}
    abstract fun draw(canvas: Canvas)
    abstract fun grip(x: Float, y: Float): Grip?
}
