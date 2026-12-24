package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import org.hindusaints.kiosk.core.Heading
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min

/** Every dated saint in the century they lived in: a few at first, then a wall of them. */
class Time(gallery: Gallery) : Arrangement(gallery) {
    override val magnifies = true

    private class Century(val number: Int, val members: List<Int>)
    private class Label(val number: String, val rest: String, val x: Float, val y: Float)

    private val x = FloatArray(saints.size)
    private val y = FloatArray(saints.size) { -1f }
    private var wide = 40f
    private var air = 0f
    private var rows = 1
    private val labels = ArrayList<Label>()
    private val rules = ArrayList<Float>()

    private val title = Heading("Through", "the centuries")
    private val hint = Type.serif(29f)
    private val number = Type.serif(35f)
    private val rest = Type.italic(27f)
    private val line = Paint()

    init {
        val centuries = saints.filter { it.century != null && it.portrait != null }.sortedBy { it.year }.groupBy { it.century!! }.toSortedMap()
            .map { (century, members) -> Century(century, members.map { it.index }) }
        // The largest stamps with which every century still fits.
        var pitch = 96f
        while (pitch > 30f && lay(centuries, pitch, dry = true) > Screen.waysTop - 26f) pitch -= 0.5f
        wide = pitch - GAP
        // What is left over gives the centuries some air.
        val left = Screen.waysTop - 26f - lay(centuries, pitch, dry = true)
        air = min(26f, left / rows)
        lay(centuries, pitch, dry = false)
    }

    /** Centuries with few saints share a row. Returns how far down the last one reaches. */
    private fun lay(centuries: List<Century>, pitch: Float, dry: Boolean): Float {
        val columns = ((Screen.WIDTH - 2 * SIDE + GAP) / pitch).toInt()
        val left = (Screen.WIDTH - columns * pitch + GAP) / 2
        val row = (pitch - GAP) * Atlas.SHAPE + GAP
        var top = TOP
        var index = 0
        rows = 0
        while (index < centuries.size) {
            val together = ArrayList<Century>()
            var used = 0
            while (index < centuries.size) {
                val needed = max(centuries[index].members.size, ceil(130f / pitch).toInt()) + if (together.isEmpty()) 0 else 1
                if (together.isNotEmpty() && used + needed > columns) break
                together.add(centuries[index++])
                used += needed
            }
            if (!dry) rules.add(top)
            rows += 1
            var column = 0
            for (century in together) {
                if (!dry) {
                    val early = century.number < 0
                    val word = if (together.size > 1) (if (early) " BCE" else "") else " century" + if (early) " BCE" else ""
                    labels.add(Label("${abs(century.number)}", ordinal(abs(century.number)) + word, left + column * pitch, top + 47f))
                    century.members.forEachIndexed { at, saint ->
                        x[saint] = left + (column + at % columns) * pitch + (pitch - GAP) / 2
                        y[saint] = top + LABEL + at / columns * row + (row - GAP) / 2
                    }
                }
                column += max(century.members.size, ceil(130f / pitch).toInt()) + 1
            }
            top += LABEL + ceil(together.maxOf { it.members.size } / columns.toFloat()).toInt() * row + SPACE + air
        }
        return top - SPACE - air
    }

    override fun place(saint: Int, spot: Spot) {
        if (y[saint] < 0f) rest(spot) else spot.set(x[saint], y[saint], wide)
    }

    /** The centuries fill from the oldest down. */
    override fun delay(saint: Int) = if (y[saint] < 0f) 0f else min(300f, (y[saint] - TOP) * 0.24f)

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        title.draw(canvas, Screen.EDGE, 142f, alpha)
        canvas.drawText("Slide a finger across the faces", Screen.EDGE + 2f, 190f, hint.apply { color = Palette.SOFT.withAlpha(alpha) })
        line.color = Palette.LINE.withAlpha(alpha)
        for (rule in rules) canvas.drawRect(SIDE, rule, Screen.WIDTH - SIDE, rule + 1.6f, line)
        for (label in labels) {
            canvas.drawText(label.number, label.x, label.y, number.apply { color = Palette.CLAY.withAlpha(alpha) })
            canvas.drawText(label.rest, label.x + number.measureText(label.number) + 1f, label.y, rest.apply { color = Palette.CLAY.withAlpha(alpha) })
        }
    }

    companion object {
        private const val TOP = 226f
        private const val SIDE = Screen.EDGE
        private const val GAP = 4f
        private const val LABEL = 62f
        private const val SPACE = 20f

        fun ordinal(number: Int) = if (number % 100 in 11..13) "th" else when (number % 10) {
            1 -> "st"
            2 -> "nd"
            3 -> "rd"
            else -> "th"
        }
    }
}
