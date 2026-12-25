package org.hindusaints.kiosk.scene

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PathMeasure
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Museum
import org.hindusaints.kiosk.content.Vitrine
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextRight
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Cover
import kotlin.math.min

/**
 * Where to find a saint, printed on the foot of the cover. The number of the vitrine ends the line of the dates,
 * and the rooms stand behind it in the cover's own colour, so faint that only the way from the tablet is seen.
 * It has no box, no colours of its own, and never touches the edge between cover and paper. Drawn from there: up is less than 0.
 */
class Finder(private val museum: Museum, private val vitrine: Vitrine, cover: Cover) {
    private val ground = cover.ground
    private val top = museum.vitrines.minOf { it.area.top }
    private val here = museum.landmarks.firstOrNull { it.here }?.area
    private val rows = (here?.let { it.top + it.high / 2 } ?: museum.rows) - top
    private val columns = museum.vitrines.maxOf { it.area.left + it.area.wide }

    /** A long name comes first: the plan stays below it. */
    private val high = min(HIGH, Cover.HIGH - FOOT - cover.nameFoot(Screen.WIDTH - Screen.EDGE - columns * HIGH / rows - 24f - (Screen.EDGE - Cover.SIDE)))
    private val cell = high / rows
    private val planTop = -FOOT - high
    private val planLeft = Screen.WIDTH - Screen.EDGE - columns * cell

    private val name = Words[R.string.vitrine, vitrine.number]
    private val nameEnd = planLeft - GAP - ARROW - 22f
    private val type = Type.serif(SIZE).fit(name, nameEnd - (cover.datesEnd + Screen.EDGE - Cover.SIDE) - 36f, SIZE)

    /** What can be touched. */
    val left = nameEnd - type.measureText(name) - 24f
    val above = planTop - 14f

    /** The plan alone. */
    val plan get() = planLeft - GAP - ARROW

    private val way = PathMeasure()
    private val walked = Path()
    private val going = Anim(0f)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
        strokeWidth = if (high < HIGH / 2) 2.8f else 3.4f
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
        val strong = if (ground.dark) Palette.CREAM else Palette.SUN
        canvas.drawTextRight(name, nameEnd, Cover.DATES - Cover.HIGH, type.apply { color = ground.words.withAlpha(alpha) })
        Cover.drawArrow(canvas, planLeft - GAP, Cover.DATES - Cover.HIGH - 15f, ARROW, ground.words.withAlpha(alpha), 3.2f)
        canvas.save()
        canvas.translate(planLeft, planTop)
        paint.color = ground.words.withAlpha(alpha * if (ground.dark) 0.17f else 0.11f)
        for (each in museum.vitrines) drawVitrine(canvas, each)
        paint.color = strong.withAlpha(alpha * ramp(gone, 0.75f, 1f))
        drawVitrine(canvas, vitrine)
        walked.rewind()
        way.getSegment(0f, way.length * ramp(gone, 0f, 0.85f), walked, true)
        canvas.drawPath(walked, line.apply { color = strong.withAlpha(alpha) })
        if (here != null) {
            paint.color = strong.withAlpha(alpha)
            canvas.drawCircle((here.left + Museum.HERE) * cell, rows * cell, line.strokeWidth * 2.1f, paint)
        }
        canvas.restore()
    }

    private fun drawVitrine(canvas: Canvas, each: Vitrine) {
        val x = each.area.left * cell
        val y = (each.area.top - top) * cell
        canvas.drawRect(x + SEAM, y + SEAM, x + each.area.wide * cell - SEAM, y + each.area.high * cell - SEAM, paint)
    }

    private companion object {
        const val HIGH = 350f

        /** The plan ends this far above the edge of the cover. */
        const val FOOT = 30f
        const val SIZE = 54f
        const val GAP = 32f
        const val ARROW = 52f
        const val SEAM = 0.9f
    }
}
