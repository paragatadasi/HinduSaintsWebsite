package org.hindusaints.kiosk.scene

import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PathMeasure
import android.graphics.Shader
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Museum
import org.hindusaints.kiosk.content.Vitrine
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Cover

/**
 * Where to find a saint: a panel of tinted glass that comes in from the right side of the screen, over the edge between
 * cover and paper. It holds the rooms as a small plan with the way from the tablet, and the number of the vitrine.
 * Everything is measured from the edge between cover and paper, so up is less than 0.
 */
class Finder(private val museum: Museum, private val vitrine: Vitrine, cover: Cover) {
    private val ground = cover.ground
    private val top = museum.vitrines.minOf { it.area.top }
    private val here = museum.landmarks.firstOrNull { it.here }?.area
    private val rows = (here?.let { it.top + it.high / 2 } ?: museum.rows) - top
    private val columns = museum.vitrines.maxOf { it.area.left + it.area.wide }
    private val cell = (HIGH - 2 * RIM) / rows
    private val number = vitrine.number
    private val word = Words[R.string.vitrine, ""].trim()
    private val start = Words[R.string.you_are_here]
    private val large = Type.serif(84f)
    private val leaning = Type.italic(30f)
    private val text = RIM + 6f + columns * cell + 30f

    val left = Screen.WIDTH - Screen.EDGE - COLUMN - text

    /** Long dates keep their line to themselves. */
    val above = (if (cover.datesEnd - Cover.SIDE + Screen.EDGE > left - 24f) Cover.DATES + 30f else Cover.TITLE + 46f) - Cover.HIGH
    val below = above + HIGH

    private val way = PathMeasure()
    private val walked = Path()
    private val goal = FloatArray(2)
    private val going = Anim(0f)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)

    /** Tinted glass. The lower edge of the cover is straight, so a gradient is all the blur it takes. */
    private val pane = Paint(Paint.DITHER_FLAG).apply {
        val over = blend(ground.color, ground.words, if (ground.dark) 0.09f else 0.05f)
        val under = blend(Palette.PAPER, ground.color, if (ground.dark) 0.84f else 0.66f)
        shader = LinearGradient(0f, -SOFT, 0f, SOFT, over, under, Shader.TileMode.CLAMP)
    }
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
        strokeWidth = 3.2f
    }
    init {
        val path = Path()
        museum.way(vitrine).chunked(2).forEachIndexed { index, (x, y) -> if (index == 0) path.moveTo(x * cell, (y - top) * cell) else path.lineTo(x * cell, (y - top) * cell) }
        way.setPath(path, false)
    }

    fun draw(canvas: Canvas, alpha: Float) {
        if (alpha <= 0.004f) return
        // The way is walked once, when the page has opened.
        if (alpha >= 1f && going.target == 0f) going.to(1f, 900f)
        val gone = going.value
        val words = ground.words
        val strong = if (ground.dark) Palette.CREAM else Palette.SUN
        pane.alpha = (255 * alpha).toInt()
        canvas.drawRect(left, above, Screen.WIDTH, below, pane)
        canvas.save()
        canvas.translate(left + RIM + 6f, above + RIM)
        paint.color = words.withAlpha(alpha * if (ground.dark) 0.18f else 0.12f)
        for (each in museum.vitrines) drawVitrine(canvas, each)
        paint.color = strong.withAlpha(alpha * ramp(gone, 0.75f, 1f))
        drawVitrine(canvas, vitrine)
        walked.rewind()
        way.getSegment(0f, way.length * ramp(gone, 0f, 0.85f), walked, true)
        canvas.drawPath(walked, line.apply { color = strong.withAlpha(alpha) })
        if (way.length > 0f) {
            // Where the way ends is as clear as where it begins.
            way.getPosTan(way.length, goal, null)
            paint.color = strong.withAlpha(alpha)
            canvas.drawCircle(goal[0], goal[1], 7f * ramp(gone, 0.75f, 1f), paint)
        }
        if (here != null) {
            val x = (here.left + Museum.HERE) * cell
            paint.color = strong.withAlpha(alpha)
            canvas.drawCircle(x, rows * cell, 7f, paint)
            canvas.drawText(start, x + 18f, rows * cell + 8f, leaning.fit(start, Screen.WIDTH - Screen.EDGE - left - RIM - 6f - x - 18f, 26f).apply { color = words.withAlpha(alpha * QUIET) })
        }
        canvas.restore()
        canvas.drawText(word, left + text, above + RIM + 23f, leaning.fit(word, COLUMN, 30f).apply { color = words.withAlpha(alpha * QUIET) })
        canvas.drawText(number, left + text - 3f, above + RIM + 100f, large.apply { color = words.withAlpha(alpha) })
    }

    private fun drawVitrine(canvas: Canvas, each: Vitrine) {
        val x = each.area.left * cell
        val y = (each.area.top - top) * cell
        canvas.drawRect(x + SEAM, y + SEAM, x + each.area.wide * cell - SEAM, y + each.area.high * cell - SEAM, paint)
    }

    private companion object {
        const val HIGH = 324f
        const val RIM = 28f

        /** Room for the number. */
        const val COLUMN = 130f
        const val QUIET = 0.8f
        const val SEAM = 0.9f

        /** The edge of the cover is seen through the panel without its sharpness. */
        const val SOFT = 46f

        fun blend(one: Int, other: Int, part: Float): Int {
            fun channel(at: Int) = ((one ushr at and 0xFF) * (1f - part) + (other ushr at and 0xFF) * part).toInt() shl at
            return 0xFF shl 24 or channel(16) or channel(8) or channel(0)
        }
    }
}
