package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Bond
import org.hindusaints.kiosk.content.Circle
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.content.Scenery
import org.hindusaints.kiosk.content.Sky
import org.hindusaints.kiosk.content.Star
import org.hindusaints.kiosk.content.Strand
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.stage.Stop
import org.hindusaints.kiosk.stage.View
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max

/**
 * All lives and the threads between them. First everybody at once, gathered around the circles they belong to. Whoever
 * is touched comes into the middle as a cover before the sun, those connected with them stand around it, and below it
 * says what connects the two. Everybody has a direction of their own, as on the website, whose sky this is.
 */
class Constellation(gallery: Gallery, private val sky: Sky) : Arrangement(gallery) {
    /** What is seen: all lives, one circle, or those around one saint. */
    private var circle: Circle? = null
    private var middle: Saint? = null
    private var thread: Strand? = null
    private val scenery: Scenery? get() = circle ?: middle?.let { sky.lives[it] }

    override val magnifies get() = middle == null

    private val x = FloatArray(saints.size)
    private val y = FloatArray(saints.size)
    private val wide = FloatArray(saints.size)

    /** The threads among those who are seen. */
    private var threads = sky.threads

    /** Names, words and whatever else stands still arrive after the faces. */
    private val settled = Anim(0f)
    private val lines = Path()
    private val inks = Bond.entries.associateWith { bond ->
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeCap = Paint.Cap.ROUND
            strokeWidth = if (bond == Bond.IDENTIFICATION) 4.4f else if (bond == Bond.FAMILY) 3.6f else 2.2f
            pathEffect = when (bond) {
                Bond.MEETING -> DashPathEffect(floatArrayOf(15f, 10f), 0f)
                Bond.LINEAGE -> DashPathEffect(floatArrayOf(14f, 9f, 1f, 9f), 0f)
                Bond.IDENTIFICATION -> DashPathEffect(floatArrayOf(0.5f, 9f), 0f)
                Bond.ASSOCIATION -> DashPathEffect(floatArrayOf(4f, 8f), 0f)
                else -> null
            }
        }
    }
    private val faint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 1.4f
    }

    /** All threads at once, made when the stamps have arrived. */
    private val web = Path()

    private val title by spoken { Words.heading(R.string.constellation_title) }
    private val hint = Type.serif(29f)
    private val upright = Type.serif(26f)
    private val halo = Type.serif(26f, Palette.PAPER).apply {
        style = Paint.Style.STROKE
        strokeWidth = 7f
        strokeJoin = Paint.Join.ROUND
    }
    private val said = Type.italic(31f, Palette.CLAY)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val area = RectF()
    private var name: TextBlock? = null
    private var words: TextBlock? = null

    /** Units on the screen for a place in the sky. When the dock is raised, everything moves closer together. */
    private val unit = Screen.WIDTH / 100f * Screen.fit
    private fun across(x: Float) = Screen.WIDTH / 2 + (x - 50f) * unit
    private fun down(y: Float) = TOP + y * unit

    init {
        place()
    }

    private fun put(saint: Saint, atX: Float, atY: Float, high: Float) {
        x[saint.index] = across(atX)
        y[saint.index] = down(atY)
        wide[saint.index] = high * unit / Atlas.SHAPE
    }

    private fun place() {
        wide.fill(0f)
        val scenery = scenery
        if (scenery == null) {
            sky.stars.forEach { put(it.saint, it.x, it.y, SMALL) }
            sky.doors.forEach { put(it.circle.heart, it.x, it.y, it.high) }
            web.rewind()
            sky.threads.forEach { web.hang(x[it.one.index], y[it.one.index], x[it.other.index], y[it.other.index]) }
        } else scenery.stars.forEach { put(it.saint, it.x, it.y, it.high) }
        threads = sky.threads.filter { wide[it.one.index] > 0f && wide[it.other.index] > 0f }
    }

    /** Goes where the visitor went, or back. */
    override fun show(stop: Stop.Gallery) {
        val next = sky.circles.firstOrNull { it.id == stop.circle }
        val who = next?.heart ?: stop.saint?.takeIf { it in sky.lives }
        val way = if (next == null && who != null) stop.from?.let { sky.between(it, who) } else null
        if (next === circle && who === middle && way === thread) return
        circle = next
        middle = who
        thread = way
        place()
        speak()
        settled.set(0f)
        settled.to(1f, 420f, 380f)
        for (saint in saints) if (wide[saint.index] > 0f || gallery.spot(saint.index).alpha > 0f) gallery.move(saint.index, 640f, if (saint === who) 0f else chance(saint.index, 5) * 90f)
        gallery.stage.ripples.clear(Screen.waysTop)
    }

    override fun begin() {
        settled.set(0f)
        settled.to(1f, 460f, 620f)
    }

    override fun speak() {
        val who = middle
        name = (circle?.title ?: who?.name)?.let { fittingText(it, COLUMN - 90f, 50f, 32f, 1) { size -> Type.serif(size) } }
        words = (if (circle != null) circle?.note else thread?.account)?.let { TextBlock(it, Type.serif(31f), COLUMN, 5, lineSpacing = 1.3f) }
    }

    override fun place(saint: Int, spot: Spot) {
        if (wide[saint] > 0f) spot.set(x[saint], y[saint], wide[saint]) else if (middle == null) rest(spot) else {
            // Whoever does not belong here fades where they stand.
            val from = gallery.spot(saint)
            spot.set(from.x, from.y, from.wide, 0f)
        }
    }

    override fun delay(saint: Int) = chance(saint, 3) * 220f

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        val still = settled.value * alpha
        title.draw(canvas, Screen.EDGE, 142f, alpha)
        val how = Words[R.string.constellation_hint]
        canvas.drawText(how, Screen.EDGE + 2f, 190f, hint.fit(how, Screen.WIDTH - 2 * Screen.EDGE, 29f).apply { color = Palette.SOFT.withAlpha(alpha) })
        val scenery = scenery
        if (scenery == null) {
            faint.color = Palette.CLAY.withAlpha(still * 0.34f)
            if (still > 0.004f) canvas.drawPath(web, faint)
            upright.textSize = sky.type * unit
            upright.color = Palette.INK.withAlpha(still)
            for (door in sky.doors) write(canvas, door.lines, across(door.x), down(door.y + door.high / 2), false)
            return
        }
        drawThreads(canvas, alpha)
        val focus = middle ?: return
        drawSun(canvas, gallery.spot(focus.index), alpha)
        upright.textSize = scenery.type * unit
        upright.color = Palette.INK.withAlpha(still)
        for (star in scenery.stars) if (star.name.isNotEmpty()) write(canvas, star.name, across(star.x), down(star.y + star.high / (if (star.above) -2 else 2)), star.above)
        drawWords(canvas, still)
    }

    /** Lines of a name above or below the edge of a stamp. */
    private fun write(canvas: Canvas, lines: List<String>, x: Float, edge: Float, above: Boolean) {
        val step = upright.textSize * 1.13f
        val first = if (above) edge - upright.textSize * 0.42f - (lines.size - 1) * step else edge + upright.textSize * 1.08f
        // A little paper around the letters keeps the threads away from them.
        halo.textSize = upright.textSize
        halo.alpha = upright.alpha
        lines.forEachIndexed { index, line -> canvas.drawTextCentred(line, x, first + index * step, halo) }
        lines.forEachIndexed { index, line -> canvas.drawTextCentred(line, x, first + index * step, upright) }
    }

    /** They hold on to the stamps while these fly. */
    private fun drawThreads(canvas: Canvas, alpha: Float) {
        for (bond in Bond.entries) {
            lines.rewind()
            var any = false
            for (one in threads) if (one.bond == bond && one !== thread) {
                lines.between(one)
                any = true
            }
            if (any) canvas.drawPath(lines, inks.getValue(bond).apply { color = Palette.CLAY.withAlpha(alpha * 0.62f) })
        }
        thread?.let {
            lines.rewind()
            lines.between(it)
            canvas.drawPath(lines, inks.getValue(it.bond).apply { color = Palette.SUN.withAlpha(alpha) })
        }
    }

    private fun Path.between(thread: Strand) {
        val (from, to) = gallery.spot(thread.one.index) to gallery.spot(thread.other.index)
        // From left to right by the places they end at, so that no thread turns over on the way.
        if (x[thread.one.index] <= x[thread.other.index]) hang(from.x, from.y, to.x, to.y) else hang(to.x, to.y, from.x, from.y)
    }

    /** Every thread hangs a little, as much as the website's. */
    private fun Path.hang(fromX: Float, fromY: Float, toX: Float, toY: Float) {
        if (toX < fromX) return hang(toX, toY, fromX, fromY)
        moveTo(fromX, fromY)
        quadTo((fromX + toX) / 2 - HANG * (toY - fromY), (fromY + toY) / 2 + HANG * (toX - fromX), toX, toY)
    }

    private fun drawSun(canvas: Canvas, spot: Spot, alpha: Float) {
        val half = spot.wide * Atlas.SHAPE * 0.75f
        area.set(spot.x - half, spot.y - half, spot.x + half, spot.y + half)
        val sun = gallery.stage.art.sun
        paint.color = if (sun == null) Palette.SUN.withAlpha(alpha) else BLACK.withAlpha(alpha)
        if (sun == null) canvas.drawCircle(spot.x, spot.y, half, paint) else canvas.drawBitmap(sun, null, area, paint)
    }

    /** Whom this is about, and what connects them with whoever stood in the middle before. */
    private fun drawWords(canvas: Canvas, alpha: Float) {
        if (alpha <= 0.004f) return
        val top = panel
        paint.color = Palette.LINE.withAlpha(alpha)
        canvas.drawRect(Screen.EDGE, top, Screen.WIDTH - Screen.EDGE, top + 1.6f, paint)
        name?.draw(canvas, Screen.EDGE, top + 20f, alpha)
        if (circle == null) Cover.drawArrow(canvas, Screen.WIDTH - Screen.EDGE, top + 52f, 52f, Palette.CLAY.withAlpha(alpha), 2.8f)
        var y = top + 26f + (name?.height ?: 0f)
        val thread = thread
        if (thread != null) {
            val bond = Words[KINDS.getValue(thread.bond)]
            val other = if (thread.one === middle) thread.other else thread.one
            val text = "$bond  ·  ${other.name}"
            // The thread itself, so that whoever wonders about dots and dashes learns what they mean.
            canvas.drawLine(Screen.EDGE + 2f, y + 24f, Screen.EDGE + 74f, y + 24f, inks.getValue(thread.bond).apply { color = Palette.SUN.withAlpha(alpha) })
            canvas.drawText(text, Screen.EDGE + 92f, y + 34f, said.fit(text, COLUMN - 92f, 31f).apply { color = Palette.CLAY.withAlpha(alpha) })
            y += 54f
        } else y += 8f
        words?.draw(canvas, Screen.EDGE, y, alpha)
        if (words == null) middle?.let { who ->
            val facts = listOfNotNull(who.dates?.let { Words.dates(it) }, who.places.firstOrNull()?.name).joinToString("  ·  ")
            canvas.drawText(facts, Screen.EDGE, y + 32f, said.fit(facts, COLUMN, 31f).apply { color = Palette.CLAY.withAlpha(alpha) })
        }
    }

    private val panel get() = down(HIGH) + 14f

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.waysTop || y < TOP - 10f) return null
        val scenery = scenery
        if (scenery == null) {
            val door = sky.doors.firstOrNull { door ->
                val half = max(door.high / 2, door.lines.maxOf { it.length } * sky.type * 0.27f) * unit
                area.set(across(door.x) - half - 8f, down(door.y - door.high / 2) - 6f, across(door.x) + half + 8f, down(door.y + door.high / 2 + sky.type * (0.5f + 1.13f * door.lines.size)) + 4f)
                area.contains(x, y)
            } ?: return null
            return touch(x, y) { walk(circle = door.circle) }
        }
        val who = middle ?: return null
        if (y > panel) {
            if (circle != null) return null
            area.set(0f, panel, Screen.WIDTH, Screen.waysTop)
            return touch(x, y) { read(who) }
        }
        // The nearest one, with the name counted in.
        fun far(star: Star): Float {
            val (low, high) = (if (star.above) star.name.size * scenery.type else 0f) to (if (star.above) 0f else star.name.size * scenery.type)
            // The sun belongs to the one in the middle, as long as nobody else stands there.
            if (star.saint === who && hypot(x - across(star.x), y - down(star.y)) < star.high * unit * 0.75f) return 1f
            val dx = max(0f, abs(x - across(star.x)) - star.high * unit / Atlas.SHAPE / 2)
            val dy = max(0f, max(down(star.y - star.high / 2 - low * 1.2f) - y, y - down(star.y + star.high / 2 + high * 1.2f)))
            return hypot(dx, dy)
        }
        val star = scenery.stars.minByOrNull(::far)?.takeIf { far(it) < REACH } ?: return Grip()
        val half = star.high * unit / 2
        area.set(across(star.x) - half / Atlas.SHAPE, down(star.y) - half, across(star.x) + half / Atlas.SHAPE, down(star.y) + half)
        return touch(x, y) { if (star.saint === who && circle == null) read(who) else walk(star.saint) }
    }

    private inline fun touch(x: Float, y: Float, crossinline then: () -> Unit) = gallery.stage.ripples.on(area, x, y, grip = object : Grip() {
        override fun tap(x: Float, y: Float) = then()
    })

    private fun read(saint: Saint) = gallery.open(saint, gallery.origin(saint))

    private fun walk(to: Saint? = null, circle: Circle? = null) {
        val from = middle?.takeIf { to != null && sky.between(it, to) != null }
        gallery.stage.open(Stop.Gallery(View.CONSTELLATION, to, circle = circle?.id, from = from))
    }

    /** Among all lives a finger that lifts from a face brings it into the middle. */
    override fun choose(saint: Saint): Boolean {
        if (saint !in sky.lives) return false
        walk(saint)
        return true
    }

    private companion object {
        const val TOP = 222f

        /** How high the stage above the words is, as in build-constellation.mts. */
        const val HIGH = 83f

        /** The height of a stamp that is one of many. */
        const val SMALL = 4.4f
        const val HANG = 0.07f
        const val REACH = 46f
        const val COLUMN = Screen.WIDTH - 2 * Screen.EDGE
        const val BLACK = 0xFF000000.toInt()
        val KINDS = mapOf(
            Bond.MEETING to R.string.bond_meeting, Bond.TEACHER to R.string.bond_teacher, Bond.FAMILY to R.string.family,
            Bond.LINEAGE to R.string.lineage, Bond.IDENTIFICATION to R.string.bond_one, Bond.ASSOCIATION to R.string.bond_other
        )
    }
}
