package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.text.TextPaint
import android.text.TextUtils
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Guest
import org.hindusaints.kiosk.content.find
import org.hindusaints.kiosk.content.guests
import org.hindusaints.kiosk.content.nextLetters
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Scroll
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.drawTextRight
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Stop
import org.hindusaints.kiosk.stage.View
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.hypot
import kotlin.math.min

/**
 * Type a name and the crowd thins out: whoever matches comes forward, everybody else goes back into the pile. Those who
 * are in the museum without a page follow below as a list of names, each with the vitrine where they can be found.
 */
class Find(gallery: Gallery) : Arrangement(gallery) {
    override val showsWays = false
    private var few = false
    override val magnifies get() = !few

    private class Key(val label: String, val area: RectF)

    private var typed = ""
    private var found = emptyList<Int>()
    private var possible = emptySet<Char>()

    /** Names without a page, and the part of the screen they scroll in. */
    private var guests = emptyList<Guest>()
    private val names = Scroll(gallery.stage.context)
    private var listTop = 0f
    private val listEnd get() = keyTop - 26f
    private val area = RectF()
    private val name = TextPaint(Type.serif(34f))
    private val where = Type.italic(31f)
    private val seat = IntArray(saints.size) { -1 }
    private var columns = 1
    private var wide = 60f
    private var gap = 4f
    private var top = 0f

    private val keys = ArrayList<Key>()
    private val keyTop get() = Screen.dockTop - 4 * KEY - 24f
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val title by spoken { Words.heading(R.string.find_title) }
    private val letters = Type.serif(45f, spacing = 0f)
    private val words = Type.serif(31f)
    private val query = Type.serif(88f)
    private val quiet = Type.italic(60f)
    private val note = Type.serif(31f)

    init {
        val rows = listOf("QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM")
        rows.forEachIndexed { row, line ->
            val wide = (Screen.WIDTH - 2 * SIDE + 8f) / 10
            val left = (Screen.WIDTH - line.length * wide) / 2
            line.forEachIndexed { index, letter -> keys.add(Key(letter.toString(), slot(left + index * wide, row, wide))) }
        }
        keys.add(Key(CLEAR, slot(SIDE - 4f, 3, 216f)))
        keys.add(Key(SPACE, slot(SIDE + 212f, 3, 540f)))
        keys.add(Key(DELETE, slot(SIDE + 752f, 3, 216f)))
        search()
    }

    private fun slot(left: Float, row: Int, wide: Float) = RectF(left + 4f, keyTop + row * KEY + 4f, left + wide - 4f, keyTop + (row + 1) * KEY - 4f)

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
        for (saint in saints.indices) gallery.move(saint, 340f, if (seat[saint] in 0..40) seat[saint] * 4f else 0f)
    }

    private fun search() {
        found = archive.find(typed).filter { it.portrait != null }.map { it.index }
        seat.fill(-1)
        found.forEachIndexed { index, saint -> seat[saint] = index }
        possible = archive.nextLetters(typed)
        guests = archive.guests(typed)
        // The list takes what the covers leave, but always enough to see that it goes on.
        val listed = if (guests.isEmpty()) 0f else HEAD + min(guests.size.toFloat(), if (found.isEmpty()) 99f else 5.5f) * ROW
        val room = keyTop - 34f - RESULTS - if (listed == 0f) 0f else listed + 24f
        // The largest covers with which everybody found still fits.
        val across = Screen.WIDTH - 2 * SIDE
        columns = 1
        while (true) {
            gap = if (columns > 7) 4f else 18f
            wide = min(LARGEST, (across + gap) / columns - gap)
            val rows = ceil(found.size / columns.toFloat())
            if (rows * (wide * Atlas.SHAPE + gap) - gap <= room || wide < 30f) break
            columns += 1
        }
        few = wide >= 112f
        top = RESULTS
        val rows = ceil(found.size / columns.toFloat())
        listTop = if (found.isEmpty()) RESULTS - 30f else top + rows * (wide * Atlas.SHAPE + gap) + 10f
        names.max = (guests.size * ROW - (listEnd - listTop - HEAD)).coerceAtLeast(0f)
        names.jumpTo(0f)
        if (few) found.forEach { gallery.stage.images.get(Look.SMALL, saints[it].id) }
        Frame.wake()
    }

    override fun place(saint: Int, spot: Spot) {
        val index = seat[saint]
        if (index < 0) return rest(spot)
        val inRow = min(columns, found.size)
        val left = if (few) SIDE else (Screen.WIDTH - inRow * (wide + gap) + gap) / 2
        spot.set(left + index % columns * (wide + gap) + wide / 2, top + index / columns * (wide * Atlas.SHAPE + gap) + wide * Atlas.SHAPE / 2, wide)
    }

    override fun delay(saint: Int) = chance(saint, 3) * 120f

    override fun step() = names.step()

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        if (typed.isEmpty()) title.draw(canvas, Screen.EDGE, 142f, alpha)
        else {
            canvas.drawText(shownText(), Screen.EDGE, 142f, query.apply { color = Palette.INK.withAlpha(alpha) })
            val end = Screen.EDGE + query.measureText(shownText()) + 10f
            paint.color = Palette.SUN.withAlpha(alpha)
            canvas.drawRect(end, 66f, end + 3.4f, 154f, paint)
        }
        paint.color = Palette.LINE.withAlpha(alpha)
        canvas.drawRect(Screen.EDGE, 176f, Screen.WIDTH - Screen.EDGE, 177.6f, paint)
        val said = when {
            typed.isEmpty() -> Words[R.string.find_hint]
            found.isEmpty() && guests.isEmpty() -> Words[R.string.find_none]
            else -> Words.count(R.plurals.saints, found.size + guests.size)
        }
        canvas.drawText(said, Screen.EDGE + 2f, 222f, note.fit(said, Screen.WIDTH - 2 * Screen.EDGE, 31f).apply { color = Palette.SOFT.withAlpha(alpha) })
        drawNames(canvas, alpha)
        drawKeys(canvas, alpha)
    }

    private fun drawNames(canvas: Canvas, alpha: Float) {
        if (guests.isEmpty()) return
        val right = Screen.WIDTH - Screen.EDGE
        if (found.isNotEmpty()) {
            val also = Words[R.string.find_museum]
            canvas.drawText(also, Screen.EDGE + 2f, listTop + 36f, where.apply { color = Palette.CLAY.withAlpha(alpha) })
        }
        names.draw(canvas, 0f, listTop + HEAD, Screen.WIDTH, listEnd - listTop - HEAD) { own ->
            guests.forEachIndexed { index, guest ->
                val y = listTop + HEAD + index * ROW - names.position
                if (y > listEnd || y < listTop + HEAD - ROW) return@forEachIndexed
                paint.color = Palette.LINE.withAlpha(alpha)
                own.drawRect(Screen.EDGE, y, right, y + 1.6f, paint)
                val place = Words[R.string.vitrine, guest.vitrine.number]
                own.drawTextRight(place, right - 52f, y + 46f, where.apply { color = Palette.CLAY.withAlpha(alpha) })
                Cover.drawArrow(own, right, y + 36f, 34f, Palette.CLAY.withAlpha(alpha), 2.4f)
                val shown = TextUtils.ellipsize(guest.name, name, right - Screen.EDGE - where.measureText(place) - 90f, TextUtils.TruncateAt.END).toString()
                own.drawText(shown, Screen.EDGE, y + 47f, name.apply { color = Palette.INK.withAlpha(alpha) })
            }
        }
    }

    /** The list can be pushed, and a touch on a name leads to its vitrine. */
    private fun gripNames(x: Float, y: Float): Grip {
        val still = !names.moving
        val guest = if (still) guests.getOrNull(((y - listTop - HEAD + names.position) / ROW).toInt()) else null
        names.hold()
        val push = object : Grip() {
            private var thrown = false
            override fun drag(x: Float, y: Float, dx: Float, dy: Float) = names.drag(-dy, x / Screen.WIDTH)

            override fun release(vx: Float, vy: Float) {
                thrown = true
                names.release(-vy)
            }

            override fun tap(x: Float, y: Float) {
                if (guest != null) gallery.stage.open(Stop.Gallery(View.MUSEUM, guest = guest))
            }

            override fun end() {
                if (!thrown) names.letGo()
                Frame.wake()
            }
        }
        if (guest == null) return push
        val row = listTop + HEAD + guests.indexOf(guest) * ROW - names.position
        area.set(Screen.EDGE - 14f, maxOf(row, listTop + HEAD), Screen.WIDTH - Screen.EDGE + 14f, minOf(row + ROW, listEnd))
        return gallery.stage.ripples.on(area, x, y, grip = push)
    }

    private fun shownText() = typed.split(' ').joinToString(" ") { word -> word.replaceFirstChar { it.uppercase() } }

    private fun drawKeys(canvas: Canvas, alpha: Float) {
        for (key in keys) {
            val letter = key.label.length == 1
            // A letter that leads to nobody steps back, but can still be pressed.
            val leads = !letter || key.label[0].lowercaseChar() in possible
            paint.color = Palette.SHADE.withAlpha(alpha * if (leads) 1f else 0.4f)
            canvas.drawRoundRect(key.area, 6f, 6f, paint)
            val type = if (letter) letters else words
            val label = labels[key.label]?.let { Words[it] } ?: key.label
            if (!letter) type.fit(label, key.area.width() - 24f, 31f)
            canvas.drawTextCentred(label, key.area.centerX(), key.area.centerY() + type.textSize * 0.33f, type.apply { color = Palette.INK.withAlpha(alpha * if (leads) 1f else 0.24f) })
        }
    }

    override fun grip(x: Float, y: Float): Grip? {
        if (y > keyTop - 6f && y < Screen.dockTop) {
            val key = keys.minBy { hypot((it.area.centerX() - x).outside(it.area.width() / 2), (it.area.centerY() - y).outside(it.area.height() / 2)) }
            // A key answers when it is touched, not when the finger leaves.
            type(key)
            return gallery.stage.ripples.on(key.area, x, y, grip = Grip())
        }
        if (guests.isNotEmpty() && y > listTop + HEAD && y < listEnd) return gripNames(x, y)
        if (!few) return null
        val touched = found.map { saints[it] }.firstOrNull { saint ->
            val spot = gallery.spot(saint.index)
            abs(spot.x - x) < wide / 2 + gap / 2 && abs(spot.y - y) < wide * Atlas.SHAPE / 2 + gap / 2
        } ?: return null
        gallery.stage.images.get(Look.HERO, touched.portrait, urgent = true)
        return object : Grip() {
            override fun tap(x: Float, y: Float) = gallery.open(touched, gallery.origin(touched))
        }
    }

    /** Distance outside a half-width, zero inside. */
    private fun Float.outside(half: Float) = (abs(this) - half).coerceAtLeast(0f)

    private companion object {
        const val KEY = 106f
        const val SIDE = Screen.EDGE
        const val RESULTS = 260f
        const val LARGEST = 310f

        /** A name in the list, and the line above it. */
        const val ROW = 72f
        const val HEAD = 58f
        const val CLEAR = "clear"
        const val SPACE = "space"
        const val DELETE = "delete"
        val labels = mapOf(CLEAR to R.string.clear, SPACE to R.string.space, DELETE to R.string.delete)
    }
}
