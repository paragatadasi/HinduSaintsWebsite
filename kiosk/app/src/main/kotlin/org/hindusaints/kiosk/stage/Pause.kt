package org.hindusaints.kiosk.stage

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import kotlin.math.hypot
import kotlin.math.pow

/**
 * Asks before starting over, so nobody loses their place while reading slowly. The sun goes down while the question stands.
 * When nobody answers it rises again, grows, and opens into the first cover of the resting screen. So the way there looks
 * the same wherever the last visitor left.
 */
class Pause(private val stage: Stage) {
    private val shown = Anim(0f)
    private val left = Anim(1f)

    /** Seconds since the sun began to rise again. It is there while less than all of them have passed. */
    private var dawn = OPEN
    private var held = 0f
    private var pace = 1f
    private var asked = 0f
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val area = RectF()
    private val title by spoken { Words.heading(R.string.pause_title, 104f) }
    private val hint by lazy { Type.serif(36f, Palette.SOFT) }

    /** The question as it was asked. The screen goes back to its own language while these words still fade. */
    private var said = title to ""
    private val middle get() = Screen.height * 0.42f

    val asking get() = shown.target == 1f

    /** Returns true when it was not there before. */
    fun show(passed: Float): Boolean {
        if (shown.target == 1f) return false
        dawn = OPEN
        said = title to Words[R.string.pause_hint]
        shown.to(1f, 420f)
        left.set(1f - passed / SECONDS)
        left.to(0f, (SECONDS - passed) * 1000f, ease = Ease.linear)
        return true
    }

    /** Returns true when it was showing, so the touch that dismisses it does nothing else. */
    fun hide(): Boolean {
        if (shown.target == 0f) return false
        shown.to(0f, 240f)
        return true
    }

    /** Nobody answered. Whatever is behind it can change now, because only paper shows. */
    fun open() {
        asked = shown.value
        shown.set(0f)
        dawn = 0f
        held = 0f
        pace = 1f
    }

    /** Nothing but paper, the sun and the words can be seen. */
    val covers get() = dawn < RISEN || shown.value >= 1f && left.value <= 0f

    /** At night it stays until the screen is black. */
    fun fade(after: Float) = shown.to(0f, 1f, after)

    /** Somebody is there again, so what is left of the way goes quickly. */
    fun hurry() {
        if (shown.value > 0f) shown.to(0f, 240f)
        pace = 6f
    }

    fun draw(canvas: Canvas) {
        if (dawn < OPEN) {
            Frame.wake()
            // The sun waits above the line until the picture is there, but not for ever.
            val next = dawn + Frame.step * pace
            if (next >= RISEN && dawn < RISEN && held < PATIENCE && !stage.gallery.expect()) held += Frame.step else dawn = next
            if (dawn < OPEN) return drawDawn(canvas, dawn)
        }
        val alpha = shown.value
        if (alpha <= 0.004f) return
        // A trace of the page behind says that nothing is lost. It is gone when the sun is.
        paint.color = Palette.PAPER.withAlpha(alpha * (1f - 0.04f * ramp(left.value, 0f, 0.12f)))
        canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.height, paint)
        drawSun(canvas, 1f - left.value, alpha)
        drawWords(canvas, alpha, alpha)
    }

    /** [sunk] is 0 above the line and 1 below it. */
    private fun drawSun(canvas: Canvas, sunk: Float, alpha: Float) {
        val y = middle + sunk * RADIUS * 2f
        canvas.save()
        canvas.clipRect(0f, 0f, Screen.WIDTH, middle + RADIUS)
        drawDisc(canvas, y, RADIUS, alpha)
        canvas.restore()
    }

    private fun drawDisc(canvas: Canvas, y: Float, radius: Float, alpha: Float) {
        area.set(540f - radius, y - radius, 540f + radius, y + radius)
        paint.color = Palette.SUN.withAlpha(alpha)
        val disc = stage.art.sun
        if (disc == null) canvas.drawOval(area, paint) else canvas.drawBitmap(disc, null, area, paint)
    }

    private fun drawWords(canvas: Canvas, alpha: Float, line: Float) {
        val low = middle + RADIUS
        paint.color = Palette.LINE.withAlpha(line)
        canvas.drawRect(540f - 250f, low, 540f + 250f, low + 1.6f, paint)
        if (alpha <= 0.004f) return
        val (question, how) = said
        question.draw(canvas, 540f - question.width / 2, low + 150f, alpha)
        canvas.drawTextCentred(how, 540f, low + 218f, hint.fit(how, 940f, 36f).apply { color = Palette.SOFT.withAlpha(alpha) })
    }

    private fun drawDawn(canvas: Canvas, time: Float) {
        val part = Ease.inOut(((time - RISEN) / (OPEN - RISEN)).coerceIn(0f, 1f))
        if (part <= 0f) {
            paint.color = Palette.PAPER
            canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.height, paint)
            drawSun(canvas, 1f - Ease.out((time / RISEN).coerceIn(0f, 1f)), 1f)
            drawWords(canvas, asked * (1f - ramp(time, 0f, 0.45f)), 1f - ramp(time, RISEN * 0.6f, RISEN))
            return
        }
        // The paper has a round hole in it, as wide as the sun. To the eye it grows evenly, and it goes on rising towards the face.
        val y = mix(middle, Screen.height * 0.34f, part)
        val far = hypot(540f, Screen.height * 0.66f) + 30f
        val radius = RADIUS * (far / RADIUS).pow(part)
        val hole = radius * 0.97f
        ring.color = Palette.PAPER
        ring.strokeWidth = far * 1.2f - hole
        canvas.drawCircle(540f, y, (far * 1.2f + hole) / 2, ring)
        // The red clears while the sun grows, and the picture is behind it.
        val red = 1f - ramp(part, 0.12f, 0.72f)
        if (red > 0.004f) drawDisc(canvas, y, radius, red)
    }

    companion object {
        const val SECONDS = 12f
        private const val RADIUS = 118f

        /** In seconds: the sun is above the line again, and the cover fills the screen. */
        private const val RISEN = 0.9f
        private const val OPEN = 2.4f

        /** The longest the sun waits for a picture. */
        private const val PATIENCE = 2f
    }
}
