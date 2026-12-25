package org.hindusaints.kiosk.scene

import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Museum
import org.hindusaints.kiosk.content.Vitrine
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.image.Ground
import kotlin.math.min

/**
 * Where to find a saint, at a glance: the rooms as a small plan with the way from the tablet, and the number of
 * the vitrine. It lies like tinted glass over the lower edge of the cover, which shows through without its
 * sharpness. That edge is straight, so a gradient is all the blur it takes. [seam] is where it runs.
 */
class Finder(private val museum: Museum, private val vitrine: Vitrine, private val ground: Ground, seam: Float) {
    private val top = museum.vitrines.minOf { it.area.top }
    private val cell = min(PLAN / museum.vitrines.maxOf { it.area.left + it.area.wide }, (HIGH - 2 * RIM) / (museum.rows - top))
    private val way = Path()
    private val here = museum.landmarks.firstOrNull { it.here }?.area
    private val number = vitrine.number
    private val word = Words[R.string.vitrine, ""].trim()
    private val start = Words[R.string.you_are_here]
    private val large = Type.serif(96f)
    private val leaning = Type.italic(32f)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val glass = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        val over = blend(ground.color, ground.words, if (ground.dark) 0.1f else 0.04f)
        shader = LinearGradient(0f, seam - SOFT, 0f, seam + SOFT, over, blend(Palette.PAPER, ground.color, if (ground.dark) 0.8f else 0.62f), Shader.TileMode.CLAMP)
    }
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

    fun draw(canvas: Canvas, left: Float, above: Float, alpha: Float) {
        if (alpha <= 0.004f) return
        val words = ground.words
        val bright = if (ground.dark) Palette.CREAM else Palette.SUN
        canvas.save()
        canvas.translate(left, above)
        area.set(0f, 0f, WIDE, HIGH)
        glass.alpha = (255 * alpha).toInt()
        canvas.drawRoundRect(area, ROUND, ROUND, glass)
        area.inset(0.8f, 0.8f)
        canvas.drawRoundRect(area, ROUND, ROUND, line.apply { strokeWidth = 1.6f; color = words.withAlpha(alpha * 0.16f) })
        canvas.translate(RIM + 4f, RIM)
        for (each in museum.vitrines) {
            val on = each === vitrine
            area.set(each.area.left * cell, (each.area.top - top) * cell, (each.area.left + each.area.wide) * cell, (each.area.top + each.area.high - top) * cell)
            area.inset(if (on) -4f else 1.2f, if (on) -4f else 1.2f)
            paint.color = (if (on) bright else tints[each.index]).withAlpha(alpha * if (on) 1f else if (ground.dark) 0.5f else 0.42f)
            canvas.drawRoundRect(area, 3f, 3f, paint)
            if (!on || !ground.dark) continue
            area.inset(4f, 4f)
            paint.color = Palette.SUN.withAlpha(alpha)
            canvas.drawRoundRect(area, 2f, 2f, paint)
        }
        canvas.drawPath(way, line.apply { strokeWidth = 4f; color = bright.withAlpha(alpha) })
        val end = WIDE - 2 * RIM - 4f
        if (here != null) {
            val x = (here.left + Museum.HERE) * cell
            val y = (here.top + here.high / 2 - top) * cell
            paint.color = bright.withAlpha(alpha)
            canvas.drawCircle(x, y, 8f, paint)
            canvas.drawText(start, x + 18f, y + 8f, leaning.fit(start, end - x - 18f, 26f).apply { color = words.withAlpha(alpha * 0.86f) })
        }
        val room = end - TEXT
        canvas.drawText(word, TEXT, 26f, leaning.fit(word, room, 32f).apply { color = words.withAlpha(alpha * 0.86f) })
        canvas.drawText(number, TEXT - 3f, 112f, large.apply { color = words.withAlpha(alpha) })
        Cover.drawArrow(canvas, TEXT + 44f, 166f, 44f, words.withAlpha(alpha), 2.8f)
        canvas.restore()
    }

    companion object {
        const val WIDE = 388f
        const val HIGH = 334f
        private const val RIM = 26f
        private const val ROUND = 30f
        private const val PLAN = 178f
        private const val TEXT = 184f

        /** How far the lower edge of the cover is blurred, to both sides. */
        private const val SOFT = 46f

        private fun blend(one: Int, other: Int, part: Float): Int {
            fun channel(at: Int) = ((one ushr at and 0xFF) * (1f - part) + (other ushr at and 0xFF) * part).toInt() shl at
            return 0xFF shl 24 or channel(16) or channel(8) or channel(0)
        }
    }
}
