package org.hindusaints.kiosk.sky

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.content.find
import org.hindusaints.kiosk.content.nextLetters
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.follow
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Look
import kotlin.math.ceil
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.sin

/** Type a name and the crowd thins out: whoever matches comes forward, everybody else becomes a light. */
class Find(sky: Sky) : Arrangement(sky) {
    override val showsModes = false
    private var few = false
    override val magnifies get() = !few

    private class Key(val label: String, val area: RectF) {
        var pressed = 0f
        var held = false
    }

    private var typed = ""
    private var found = emptyList<Int>()
    private var possible = emptySet<Char>()
    private val seat = IntArray(saints.size) { -1 }
    private var columns = 1
    private var pitchX = 60f
    private var pitchY = 60f
    private var radius = 27f
    private var top = 0f

    private val keys = ArrayList<Key>()
    private val keyTop get() = Screen.contentBottom - 4 * KEY - 12f
    private val back = Paint(Paint.ANTI_ALIAS_FLAG)
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 1.5f
    }
    private val field = RectF()
    private val letters by lazy { Type.label(44f) }
    private val words by lazy { Type.label(31f) }
    private val query by lazy { Type.display(74f) }
    private val quiet by lazy { Type.display(58f, Palette.MUTED) }
    private val note by lazy { Type.body(29f, Palette.MUTED) }

    init {
        val rows = listOf("QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM")
        rows.forEachIndexed { row, line ->
            val wide = 103f
            val left = (1080f - line.length * wide) / 2
            line.forEachIndexed { index, letter -> keys.add(Key(letter.toString(), slot(left + index * wide, row, wide))) }
        }
        keys.add(Key(CLEAR, slot(26f, 3, 220f)))
        keys.add(Key(SPACE, slot(246f, 3, 560f)))
        keys.add(Key(DELETE, slot(806f, 3, 248f)))
        search()
    }

    private fun slot(left: Float, row: Int, wide: Float) = RectF(left + 5f, keyTop + row * KEY + 5f, left + wide - 5f, keyTop + (row + 1) * KEY - 5f)

    override fun begin() {
        typed = ""
        search()
    }

    private fun type(key: Key) {
        val next = when (key.label) {
            CLEAR -> ""
            DELETE -> typed.dropLast(1)
            SPACE -> if (typed.isEmpty() || typed.endsWith(" ")) typed else "$typed "
            else -> if (typed.length < 22) typed + key.label.lowercase() else typed
        }
        if (next == typed) return
        typed = next
        search()
        for (saint in saints.indices) sky.move(saint, 430f, if (seat[saint] in 0..40) seat[saint] * 5f else 0f)
    }

    private fun search() {
        found = archive.find(typed).filter { it.portrait != null }.map { it.index }
        seat.fill(-1)
        found.forEachIndexed { index, saint -> seat[saint] = index }
        possible = archive.nextLetters(typed)
        few = found.size <= 36
        val roomTop = 316f
        val room = keyTop - 26f - roomTop
        if (few) {
            columns = when {
                found.size <= 3 -> maxOf(1, found.size)
                found.size <= 8 -> 4
                found.size <= 15 -> 5
                found.size <= 24 -> 6
                else -> 7
            }
            val rows = ceil(found.size / columns.toFloat()).coerceAtLeast(1f)
            pitchX = min(1044f / columns, 300f)
            pitchY = min(room / rows, pitchX + 70f)
            radius = min(pitchX * 0.44f, (pitchY - 58f) / 2f).coerceAtMost(120f)
        } else {
            var pitch = 130f
            while (pitch > 40f && ceil(found.size / (1040f / pitch).toInt().toFloat()) * pitch > room) pitch -= 1f
            columns = (1040f / pitch).toInt()
            pitchX = pitch
            pitchY = pitch
            radius = pitch * 0.46f
        }
        val rows = ceil(found.size / columns.toFloat())
        top = roomTop + (room - rows * pitchY) / 2 * (if (few) 0.7f else 1f)
        if (few) found.forEach { sky.stage.images.get(Look.SILVER, saints[it].portrait) }
        Frame.wake()
    }

    override fun place(saint: Int, spot: Spot) {
        val index = seat[saint]
        if (index < 0) return rest(saint, spot, 0.6f)
        val row = index / columns
        val inRow = min(columns, found.size - row * columns)
        spot.set(
            540f + (index % columns - (if (few) inRow - 1 else columns - 1) / 2f) * pitchX,
            top + row * pitchY + (if (few) radius + 4f else pitchY / 2),
            radius, 1f, if (few) 1f else 0f
        )
    }

    override fun delay(saint: Int) = chance(saint, 3) * 180f

    override fun step() {
        for (key in keys) {
            val target = if (key.held) 1f else 0f
            if (key.pressed != target) {
                key.pressed += (target - key.pressed) * follow(if (key.held) 60f else 11f)
                if (kotlin.math.abs(key.pressed - target) < 0.01f) key.pressed = target
                Frame.wake()
            }
        }
    }

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        field.set(90f, 96f, 990f, 218f)
        back.color = Palette.DEEP.withAlpha(0.9f * alpha)
        edge.color = Palette.GOLD.withAlpha(0.6f * alpha)
        canvas.drawRoundRect(field, 61f, 61f, back)
        canvas.drawRoundRect(field, 61f, 61f, edge)
        if (typed.isEmpty()) canvas.drawTextCentred("Type a name or a place", 540f, 176f, quiet.apply { color = Palette.MUTED.withAlpha(alpha) })
        else {
            canvas.drawTextCentred(shownText(), 540f, 181f, query.apply { color = Palette.CREAM.withAlpha(alpha) })
            val end = 540f + query.measureText(shownText()) / 2 + 8f
            back.color = Palette.BRIGHT.withAlpha(alpha * (if (sin(sky.breath * 6f) > -0.2f) 1f else 0f))
            canvas.drawRect(end, 126f, end + 3f, 190f, back)
            Frame.wake()
        }
        val said = when (found.size) {
            0 -> "Nobody by that name yet. Try fewer letters."
            1 -> "1 saint"
            else -> "${found.size} saints"
        }
        canvas.drawTextCentred(said, 540f, 270f, note.apply { color = Palette.MUTED.withAlpha(alpha) })
        drawKeys(canvas, alpha)
    }

    private fun shownText() = typed.split(' ').joinToString(" ") { word -> word.replaceFirstChar { it.uppercase() } }

    private fun drawKeys(canvas: Canvas, alpha: Float) {
        for (key in keys) {
            back.color = blend(Palette.SURFACE, Palette.AMBER, key.pressed).withAlpha(alpha * 0.96f)
            canvas.drawRoundRect(key.area, 20f, 20f, back)
            edge.color = Palette.LINE.withAlpha(alpha)
            canvas.drawRoundRect(key.area, 20f, 20f, edge)
            val letter = key.label.length == 1
            val paint = if (letter) letters else words
            // A letter that leads to nobody steps back, but can still be pressed.
            val leads = !letter || key.label[0].lowercaseChar() in possible
            paint.color = blend(Palette.TEXT, Palette.INK, key.pressed).withAlpha(alpha * if (leads) 1f else 0.26f)
            canvas.drawTextCentred(key.label, key.area.centerX(), key.area.centerY() + paint.textSize * 0.33f, paint)
        }
    }

    override fun grip(x: Float, y: Float): Grip? {
        if (y > keyTop - 4f && y < Screen.contentBottom + 8f) {
            val key = keys.minBy { hypot((it.area.centerX() - x).coerceNear(it.area.width() / 2), (it.area.centerY() - y).coerceNear(it.area.height() / 2)) }
            // A key answers when it is touched, not when the finger leaves.
            key.held = true
            key.pressed = maxOf(key.pressed, 0.7f)
            type(key)
            Frame.wake()
            return object : Grip() {
                override fun end() {
                    key.held = false
                    Frame.wake()
                }
            }
        }
        if (!few) return null
        val touched = found.minByOrNull { hypot(sky.spot(it).x - x, sky.spot(it).y + 20f - y) } ?: return null
        if (hypot(sky.spot(touched).x - x, sky.spot(touched).y + 20f - y) > radius + 50f) return null
        sky.stage.images.get(Look.HERO, saints[touched].portrait, urgent = true)
        return object : Grip() {
            override fun tap(x: Float, y: Float) = sky.open(touched, sky.origin(touched))
        }
    }

    /** Distance outside a half-width, zero inside. */
    private fun Float.coerceNear(half: Float) = (kotlin.math.abs(this) - half).coerceAtLeast(0f)

    private companion object {
        const val KEY = 108f
        const val CLEAR = "Clear"
        const val SPACE = "Space"
        const val DELETE = "Delete"

        fun blend(from: Int, to: Int, part: Float): Int {
            fun channel(shift: Int) = ((from ushr shift and 0xFF) + ((to ushr shift and 0xFF) - (from ushr shift and 0xFF)) * part).toInt() shl shift
            return (0xFF shl 24) or channel(16) or channel(8) or channel(0)
        }
    }
}
