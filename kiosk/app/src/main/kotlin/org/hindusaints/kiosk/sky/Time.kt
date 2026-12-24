package org.hindusaints.kiosk.sky

import android.graphics.Canvas
import android.graphics.Paint
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.withAlpha
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.min

/** Every dated saint in the century they lived in: a few lights at first, then a sky full. */
class Time(sky: Sky) : Arrangement(sky) {
    override val magnifies = true

    private class Century(val number: Int, val top: Float, val bottom: Float) {
        val label = "${abs(number)}"
    }

    private val x = FloatArray(saints.size)
    private val y = FloatArray(saints.size) { -1f }
    private val centuries = ArrayList<Century>()
    private var radius = 26f
    private val number by lazy { Type.display(50f, Palette.BRIGHT) }
    private val suffix by lazy { Type.body(24f, Palette.MUTED) }
    private val era by lazy { Type.body(20f, Palette.MUTED) }
    private val line = Paint().apply { strokeWidth = 1.5f }

    init {
        val groups = saints.filter { it.century != null && it.portrait != null }.sortedBy { it.year }.groupBy { it.century!! }.toSortedMap()
        val room = Screen.contentBottom - 118f - TOP
        // The largest faces with which every century still fits.
        var pitch = 90f
        while (pitch > 34f && groups.values.sumOf { ceil(it.size / columns(pitch)).toInt() } * pitch + groups.size * GAP > room) pitch -= 0.5f
        radius = pitch * 0.47f
        var at = TOP
        for ((century, members) in groups) {
            val columns = columns(pitch).toInt()
            members.forEachIndexed { index, saint ->
                x[saint.index] = LEFT + pitch / 2 + index % columns * pitch
                y[saint.index] = at + pitch / 2 + index / columns * pitch
            }
            val height = ceil(members.size / columns.toFloat()) * pitch
            centuries.add(Century(century, at, at + height))
            at += height + GAP
        }
    }

    private fun columns(pitch: Float) = ((1080f - LEFT - 30f) / pitch).toInt().toFloat()

    override fun place(saint: Int, spot: Spot) {
        if (y[saint] < 0f) rest(saint, spot, 0.5f) else spot.set(x[saint], y[saint], radius)
    }

    /** The centuries fill from the oldest down. */
    override fun delay(saint: Int) = if (y[saint] < 0f) 0f else min(620f, (y[saint] - TOP) * 0.5f)

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        Sky.title(canvas, "Through the centuries", "Slide a finger across the faces to see who they are", alpha)
        for (century in centuries) {
            val middle = (century.top + century.bottom) / 2
            val base = if (century.bottom - century.top > 90f) century.top + 50f else middle + 16f
            val early = century.number < 0
            // Before the common era the label makes room for a second line.
            val first = if (early) base - 9f else base
            canvas.drawText(century.label, 36f, first, number.apply { color = Palette.BRIGHT.withAlpha(alpha) })
            canvas.drawText(ordinal(abs(century.number)), 38f + number.measureText(century.label), first, suffix.apply { color = Palette.MUTED.withAlpha(alpha) })
            if (early) canvas.drawText("BCE", 37f, first + 21f, era.apply { color = Palette.MUTED.withAlpha(alpha) })
            line.color = Palette.GOLD.withAlpha(0.16f * alpha)
            canvas.drawLine(36f, century.bottom + GAP / 2, 1044f, century.bottom + GAP / 2, line)
        }
    }

    companion object {
        private const val TOP = 238f
        private const val LEFT = 128f
        private const val GAP = 9f

        fun ordinal(number: Int) = if (number % 100 in 11..13) "th" else when (number % 10) {
            1 -> "st"
            2 -> "nd"
            3 -> "rd"
            else -> "th"
        }
    }
}
