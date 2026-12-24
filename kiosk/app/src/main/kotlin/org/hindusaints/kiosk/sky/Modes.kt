package org.hindusaints.kiosk.sky

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.follow
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.stage.Icon
import org.hindusaints.kiosk.stage.Stop
import org.hindusaints.kiosk.stage.View

/** The ways to explore, in one row at hand height. */
class Modes(private val sky: Sky) {
    private class Mode(val label: String, val icon: Icon, val view: View?) {
        var held = false
        var lit = 0f
    }

    private val modes = listOf(
        Mode("Time", Icon.TIME, View.TIME),
        Mode("Places", Icon.PLACE, View.PLACES),
        Mode("Traditions", Icon.TRADITION, View.TRADITIONS),
        Mode("Stories", Icon.STORY, null),
        Mode("Find", Icon.FIND, View.FIND)
    )
    private val back = Paint(Paint.ANTI_ALIAS_FLAG)
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 1.5f
    }
    private val area = RectF()
    private val label by lazy { Type.label(27f) }
    private var shown = 0f

    private val top get() = Screen.contentBottom - HEIGHT

    fun draw(canvas: Canvas, look: Float, wanted: Boolean) {
        val target = if (wanted) 1f else 0f
        shown += (target - shown) * follow(14f)
        if (kotlin.math.abs(target - shown) > 0.004f) Frame.wake() else shown = target
        val alpha = shown * ((look - 0.55f) / 0.45f).coerceIn(0f, 1f)
        if (alpha <= 0.01f) return
        val y = top + (1f - alpha) * 40f
        modes.forEachIndexed { index, mode ->
            val on = if (mode.held || mode.view == sky.view) 1f else 0f
            mode.lit += (on - mode.lit) * follow(if (on > mode.lit) 40f else 10f)
            if (kotlin.math.abs(on - mode.lit) > 0.004f) Frame.wake() else mode.lit = on
            area.set(LEFT + index * WIDE + 6f, y, LEFT + (index + 1) * WIDE - 6f, y + HEIGHT)
            back.color = Palette.SURFACE.withAlpha(alpha * 0.86f)
            canvas.drawRoundRect(area, 26f, 26f, back)
            if (mode.lit > 0f) {
                back.color = Palette.AMBER.withAlpha(alpha * mode.lit * 0.24f)
                canvas.drawRoundRect(area, 26f, 26f, back)
            }
            edge.color = Palette.GOLD.withAlpha(alpha * (0.24f + 0.6f * mode.lit))
            canvas.drawRoundRect(area, 26f, 26f, edge)
            mode.icon.draw(canvas, area.centerX(), y + 40f, 46f, Palette.BRIGHT, alpha)
            canvas.drawTextCentred(mode.label, area.centerX(), y + 92f, label.apply { color = Palette.TEXT.withAlpha(alpha) })
        }
    }

    fun grip(x: Float, y: Float): Grip? {
        if (y < top - 8f || y > Screen.contentBottom + 8f) return null
        val mode = modes.getOrNull(((x - LEFT) / WIDE).toInt().coerceIn(0, modes.size - 1)) ?: return null
        mode.held = true
        Frame.wake()
        return object : Grip() {
            override fun tap(x: Float, y: Float) = sky.stage.open(if (mode.view == null) Stop.Shelf() else Stop.Sky(mode.view))
            override fun end() {
                mode.held = false
                Frame.wake()
            }
        }
    }

    private companion object {
        const val HEIGHT = 110f
        const val LEFT = 20f
        const val WIDE = 208f
    }
}
