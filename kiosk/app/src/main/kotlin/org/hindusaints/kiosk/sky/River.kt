package org.hindusaints.kiosk.sky

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import org.hindusaints.kiosk.core.Align
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** The resting screen: a seeker by the river at night, with lamps that breathe and an invitation to touch. */
class River(private val sky: Sky) {
    private val light = Paint(Paint.FILTER_BITMAP_FLAG).apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.ADD) }
    private val area = RectF()
    private val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val eyebrow by lazy { Type.caps(38f, Palette.GOLD, 0.16f) }
    private val invite by lazy { Type.display(58f, Palette.CREAM) }
    private val title by lazy { TextBlock("Step into the world of the saints", Type.display(116f), 960f, 2, Align.CENTRE, 0.86f) }
    private var time = 0.0

    /** Lights in the painting: x, y, size, strength. */
    private val lamps = floatArrayOf(
        144f, 904f, 560f, 0.30f,
        62f, 1716f, 230f, 0.62f,
        298f, 1640f, 210f, 0.62f,
        1042f, 1556f, 150f, 0.5f,
        640f, 978f, 120f, 0.34f,
        940f, 1016f, 130f, 0.34f,
        452f, 1120f, 110f, 0.3f,
        964f, 632f, 100f, 0.28f,
        330f, 1246f, 110f, 0.3f
    )

    fun draw(canvas: Canvas, top: Float, shown: Float) {
        if (shown <= 0f) return
        time += Frame.step
        val glow = sky.stage.art.glow
        var at = 0
        while (at < lamps.size) {
            val index = at / 4
            val flicker = if (index == 0) 0.9f + 0.1f * sin(time * 0.7).toFloat() else 0.72f + 0.16f * sin(time * (3.1 + index * 0.37) + index).toFloat() + 0.12f * sin(time * (7.3 + index) + index * 2).toFloat()
            val half = lamps[at + 2] / 2f * (0.94f + 0.06f * flicker)
            area.set(lamps[at] - half, top + lamps[at + 1] - half, lamps[at] + half, top + lamps[at + 1] + half)
            light.alpha = (255 * lamps[at + 3] * flicker).toInt()
            canvas.drawBitmap(glow, null, area, light)
            at += 4
        }
    }

    fun drawTitle(canvas: Canvas, top: Float, shown: Float) {
        // Gone before the camera has tilted far, so the words never slide past the visitor.
        val alpha = ramp(shown, 0.55f, 1f)
        if (alpha <= 0f) return
        canvas.drawTextCentred("Hindu Saints", 540f, top + 168f, eyebrow.apply { color = Palette.GOLD.withAlpha(alpha) })
        title.draw(canvas, 60f, top + 206f, alpha)

        // Rings spreading on the water, where a hand can reach them.
        val x = 236f
        val y = top + 1318f
        for (index in 0 until 3) {
            val part = ((time * 0.36 + index / 3.0) % 1.0).toFloat()
            ring.strokeWidth = 5f * (1f - part) + 1f
            ring.color = Palette.BRIGHT.withAlpha(alpha * (1f - part) * 0.9f)
            canvas.drawCircle(x, y, 44f + part * 120f, ring)
        }
        light.alpha = (255 * alpha * (0.75f + 0.25f * cos(time * 2 * PI * 0.36).toFloat())).toInt()
        area.set(x - 80f, y - 80f, x + 80f, y + 80f)
        canvas.drawBitmap(sky.stage.art.glow, null, area, light)
        canvas.drawTextCentred("Touch", x, y + 198f, invite.apply { color = Palette.CREAM.withAlpha(alpha) })
        canvas.drawTextCentred("to begin", x, y + 252f, invite)
    }
}
