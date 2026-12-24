package org.hindusaints.kiosk.stage

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.withAlpha

/** Asks before starting over, so nobody loses their place while reading slowly. */
class Pause(private val stage: Stage) {
    private val shown = Anim(0f)
    private val left = Anim(1f)
    private val shade = Paint()
    private val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 7f
        strokeCap = Paint.Cap.ROUND
    }
    private val area = RectF()
    private val title by lazy { Type.display(92f) }
    private val hint by lazy { Type.body(34f, Palette.MUTED) }

    fun show(passed: Float) {
        if (shown.target == 1f) return
        shown.to(1f, 420f)
        left.set(1f - passed / SECONDS)
        left.to(0f, (SECONDS - passed) * 1000f) { it }
    }

    private fun Anim.to(target: Float, milliseconds: Float, ease: (Float) -> Float) = to(target, milliseconds, 0f, ease)

    /** Returns true when it was showing, so the touch that dismisses it does nothing else. */
    fun hide(): Boolean {
        if (shown.target == 0f) return false
        shown.to(0f, 240f)
        return true
    }

    fun draw(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        shade.color = Palette.NIGHT.withAlpha(0.84f * alpha)
        canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.height, shade)
        val y = Screen.height * 0.46f
        area.set(540f - 90f, y - 90f, 540f + 90f, y + 90f)
        ring.color = Palette.GOLD.withAlpha(alpha * 0.2f)
        canvas.drawOval(area, ring)
        ring.color = Palette.BRIGHT.withAlpha(alpha)
        canvas.drawArc(area, -90f, 360f * left.value, false, ring)
        canvas.drawTextCentred("Still looking?", 540f, y + 220f, title.apply { color = Palette.CREAM.withAlpha(alpha) })
        canvas.drawTextCentred("Touch the screen to stay here", 540f, y + 282f, hint.apply { color = Palette.MUTED.withAlpha(alpha) })
        stage.art.emblem?.let {
            shade.color = 0
            shade.alpha = (255 * alpha).toInt()
            shade.isFilterBitmap = true
            area.set(540f - 52f, y - 52f, 540f + 52f, y + 52f)
            canvas.drawBitmap(it, null, area, shade)
        }
    }

    companion object {
        const val SECONDS = 12f
    }
}
