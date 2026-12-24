package org.hindusaints.kiosk.stage

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha

/** Asks before starting over, so nobody loses their place while reading slowly. */
class Pause(private val stage: Stage) {
    private val shown = Anim(0f)
    private val left = Anim(1f)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val area = RectF()
    private val title by spoken { Words.heading(R.string.pause_title, 104f) }
    private val hint by lazy { Type.serif(36f, Palette.SOFT) }

    fun show(passed: Float) {
        if (shown.target == 1f) return
        shown.to(1f, 420f)
        left.set(1f - passed / SECONDS)
        left.to(0f, (SECONDS - passed) * 1000f, ease = Ease.linear)
    }

    /** Returns true when it was showing, so the touch that dismisses it does nothing else. */
    fun hide(): Boolean {
        if (shown.target == 0f) return false
        shown.to(0f, 240f)
        return true
    }

    fun draw(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        paint.color = Palette.PAPER.withAlpha(0.96f * alpha)
        canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.height, paint)
        val y = Screen.height * 0.42f
        // The sun goes down while the question stands.
        val radius = 118f
        val low = y + radius
        canvas.save()
        canvas.clipRect(0f, 0f, Screen.WIDTH, low)
        val sink = (1f - left.value) * radius * 2f
        area.set(540f - radius, y - radius + sink, 540f + radius, y + radius + sink)
        paint.color = Palette.SUN.withAlpha(alpha)
        val disc = stage.art.sun
        if (disc == null) canvas.drawOval(area, paint) else canvas.drawBitmap(disc, null, area, paint)
        canvas.restore()
        paint.color = Palette.LINE.withAlpha(alpha)
        canvas.drawRect(540f - 250f, low, 540f + 250f, low + 1.6f, paint)
        title.draw(canvas, 540f - title.width / 2, low + 150f, alpha)
        val how = Words[R.string.pause_hint]
        canvas.drawTextCentred(how, 540f, low + 218f, hint.fit(how, 940f, 36f).apply { color = Palette.SOFT.withAlpha(alpha) })
    }

    companion object {
        const val SECONDS = 12f
    }
}
