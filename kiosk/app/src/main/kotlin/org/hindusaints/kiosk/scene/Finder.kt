package org.hindusaints.kiosk.scene

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Museum
import org.hindusaints.kiosk.content.Vitrine
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Ground
import kotlin.math.min

/**
 * Where to find a saint, at a glance: the rooms as a small plan with the way from the tablet, and the number of
 * the vitrine. It lies on the portrait like tinted glass, small enough to leave the face alone. That was counted:
 * a map twice as wide would cover nearly every face.
 */
class Finder(private val museum: Museum, private val vitrine: Vitrine, private val ground: Ground) {
    private val top = museum.vitrines.minOf { it.area.top }
    private val cell = min(PLAN / museum.vitrines.maxOf { it.area.left + it.area.wide }, (HIGH - 2 * RIM - NAME) / (museum.rows - top))
    private val way = Path()
    private val here = museum.landmarks.firstOrNull { it.here }?.area
    private val name = Words[R.string.vitrine, vitrine.number]
    private val leaning = Type.italic(SIZE)
    private val edge = Path().apply { addRoundRect(RectF(0f, 0f, WIDE, HIGH), ROUND, ROUND, Path.Direction.CW) }
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val area = RectF()
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }

    /** The colours of the regions, light enough for a dark cover. */
    private val tints = museum.vitrines.map { each ->
        val own = each.region?.let { Palette.REGIONS[it.index % Palette.REGIONS.size] } ?: Palette.SOFT
        if (ground.dark) blend(own, Palette.CREAM, 0.5f) else own
    }

    init {
        museum.way(vitrine).chunked(2).forEachIndexed { index, (x, y) -> if (index == 0) way.moveTo(x * cell, (y - top) * cell) else way.lineTo(x * cell, (y - top) * cell) }
    }

    /** [behind] draws what the glass lies on, without its sharpness. */
    fun draw(canvas: Canvas, left: Float, above: Float, alpha: Float, behind: (Canvas) -> Unit) {
        if (alpha <= 0.004f) return
        val words = ground.words
        val bright = if (ground.dark) Palette.CREAM else Palette.SUN
        canvas.save()
        canvas.translate(left, above)
        canvas.save()
        canvas.clipPath(edge)
        canvas.save()
        canvas.translate(-left, -above)
        behind(canvas)
        canvas.restore()
        canvas.drawColor(ground.color.withAlpha(alpha * if (ground.dark) 0.5f else 0.56f))
        canvas.restore()
        canvas.drawPath(edge, line.apply { strokeWidth = 2f; color = words.withAlpha(alpha * 0.22f) })
        canvas.translate(RIM, RIM)
        for (each in museum.vitrines) {
            val on = each === vitrine
            area.set(each.area.left * cell, (each.area.top - top) * cell, (each.area.left + each.area.wide) * cell, (each.area.top + each.area.high - top) * cell)
            area.inset(if (on) -4f else 1f, if (on) -4f else 1f)
            paint.color = (if (on) bright else tints[each.index]).withAlpha(alpha * if (on) 1f else 0.62f)
            canvas.drawRoundRect(area, 3f, 3f, paint)
            if (!on || !ground.dark) continue
            area.inset(4f, 4f)
            paint.color = Palette.SUN.withAlpha(alpha)
            canvas.drawRoundRect(area, 2f, 2f, paint)
        }
        canvas.drawPath(way, line.apply { strokeWidth = 3.6f; color = bright.withAlpha(alpha) })
        if (here != null) {
            paint.color = bright.withAlpha(alpha)
            canvas.drawCircle((here.left + Museum.HERE) * cell, (here.top + here.high / 2 - top) * cell, 7f, paint)
        }
        canvas.drawTextCentred(name, WIDE / 2 - RIM, HIGH - 2 * RIM + 2f, leaning.fit(name, WIDE - 24f, SIZE).apply { color = words.withAlpha(alpha) })
        canvas.restore()
    }

    companion object {
        const val WIDE = 164f
        const val HIGH = 306f
        private const val RIM = 19f
        private const val ROUND = 26f
        private const val PLAN = 128f
        private const val NAME = 36f
        private const val SIZE = 29f

        private fun blend(one: Int, other: Int, part: Float): Int {
            fun channel(at: Int) = ((one ushr at and 0xFF) * (1f - part) + (other ushr at and 0xFF) * part).toInt() shl at
            return 0xFF shl 24 or channel(16) or channel(8) or channel(0)
        }
    }
}
