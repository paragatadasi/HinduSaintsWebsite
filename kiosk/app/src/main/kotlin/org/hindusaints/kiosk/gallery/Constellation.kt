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
import org.hindusaints.kiosk.core.Align
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.stage.Stop
import org.hindusaints.kiosk.stage.View
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * All lives and the threads between them. First everybody at once, gathered around the circles they belong to. Whoever
 * is touched comes into the middle as a cover before the sun, those connected with them stand around it, and below it
 * says what connects the two, or which way leads from one to the other over somebody else. A circle is a focus: whoever
 * its people are connected with waits at the edge, pale, and comes forward under a finger. Everybody has a direction of their own, as on the website, whose sky this is.
 */
class Constellation(gallery: Gallery, private val sky: Sky) : Arrangement(gallery) {
    /** What is seen: all lives, one circle, or those around one saint. */
    private var circle: Circle? = null
    private var middle: Saint? = null

    /** A circle was just entered, and nobody in it chosen. */
    private var entered = false

    /** From whoever stood in the middle before to whoever does now, and the threads along it. */
    private var way = emptyList<Saint>()
    private var trace = emptyList<Strand>()
    private val scenery: Scenery? get() = middle?.let { circle?.around?.get(it) ?: sky.lives[it] }

    /** Who waits at the edge, and how clearly. */
    private val pale = FloatArray(saints.size)

    /** Whoever is under the finger, and how far they and their threads have come forward. */
    private var pointed: Star? = null
    private val press = Anim(0f)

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
    private var passage: Passage? = null

    /**
     * Units on the screen for a place in the sky. When the dock is raised, everything moves closer together, and a
     * little also above a way over several lives, which needs more room.
     */
    private val unit get() = Screen.WIDTH / 100f * Screen.fit * if (trace.size > 1) GIVE else 1f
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
        pale.fill(1f)
        val scenery = scenery
        if (scenery == null) {
            sky.stars.forEach { put(it.saint, it.x, it.y, SMALL) }
            sky.doors.forEach { put(it.circle.heart, it.x, it.y, it.high) }
            web.rewind()
            sky.threads.forEach { web.hang(x[it.one.index], y[it.one.index], x[it.other.index], y[it.other.index]) }
        } else for (star in scenery.stars) {
            put(star.saint, star.x, star.y, star.high)
            if (star.outside) pale[star.saint.index] = if (middle?.let { sky.between(it, star.saint) } != null) NEAR else FAR
        }
        threads = sky.threads.filter { wide[it.one.index] > 0f && wide[it.other.index] > 0f }
    }

    /** Goes where the visitor went, or back. */
    override fun show(stop: Stop.Gallery) {
        val next = sky.circles.firstOrNull { it.id == stop.circle }
        val who = stop.saint?.takeIf { if (next == null) it in sky.lives else it in next.around } ?: next?.heart
        val led = if (who != null) stop.from?.let { sky.way(it, who) }.orEmpty() else emptyList()
        val fresh = next != null && stop.saint == null
        if (next === circle && who === middle && led == way && fresh == entered) return
        circle = next
        middle = who
        entered = fresh
        way = led
        trace = led.zipWithNext { one, other -> sky.between(one, other) }.filterNotNull()
        pointed = null
        press.set(0f)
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
        name = (circle?.title?.takeIf { entered } ?: who?.name)?.let { fittingText(it, COLUMN - 90f, 50f, 32f, 1) { size -> Type.serif(size) } }
        words = (if (entered) circle?.note else trace.singleOrNull()?.account)?.let { TextBlock(it, Type.serif(31f), COLUMN, 5, lineSpacing = 1.3f) }
        passage = if (trace.size > 1) Passage(way, trace) else null
    }

    override fun place(saint: Int, spot: Spot) {
        if (wide[saint] > 0f) spot.set(x[saint], y[saint], wide[saint], clear(saint)) else if (middle == null) rest(spot) else {
            // Whoever does not belong here fades where they stand.
            val from = gallery.spot(saint)
            spot.set(from.x, from.y, from.wide, 0f)
        }
    }

    private fun clear(saint: Int): Float {
        val star = pointed ?: return pale[saint]
        if (pale[saint] == 1f || press.value == 0f) return pale[saint]
        return if (star.saint.index == saint || sky.between(star.saint, saints[saint]) != null) mix(pale[saint], 1f, press.value) else pale[saint]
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
        // No thread shines through whoever is pale.
        paint.color = Palette.PAPER.withAlpha(alpha)
        for (star in scenery.stars) if (star.outside) {
            val spot = gallery.spot(star.saint.index)
            val (across, down) = spot.wide / 2 to spot.wide * Atlas.SHAPE / 2
            canvas.drawRect(spot.x - across, spot.y - down, spot.x + across, spot.y + down, paint)
        }
        drawWords(canvas, still)
    }

    /** Whoever carries no name says it under the finger. */
    override fun over(canvas: Canvas) {
        val star = pointed ?: return
        val scenery = scenery ?: return
        val alpha = shown.value * press.value
        if (alpha <= 0.004f || star.name.isNotEmpty() || star.saint === middle) return
        upright.color = Palette.INK.withAlpha(alpha)
        upright.fit(sky.nameOf(star.saint), 420f, max(27f, scenery.type * unit))
        val half = upright.measureText(sky.nameOf(star.saint)) / 2
        val x = across(star.x).coerceIn(24f + half, Screen.WIDTH - 24f - half)
        val above = down(star.y - star.high / 2) > TOP + 60f
        write(canvas, listOf(sky.nameOf(star.saint)), x, down(star.y + star.high / (if (above) -2 else 2)), above)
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
            for (one in threads) if (one.bond == bond && one !in trace && !leaves(one)) {
                lines.between(one)
                any = true
            }
            if (any) canvas.drawPath(lines, inks.getValue(bond).apply { color = Palette.CLAY.withAlpha(alpha * 0.62f) })
            // Those that lead out of the circle are as pale as whoever they lead to. Two at the edge keep theirs to themselves.
            lines.rewind()
            any = false
            for (one in threads) if (one.bond == bond && one !in trace && leaves(one) && !(isPale(one.one) && isPale(one.other))) {
                lines.between(one)
                any = true
            }
            if (any) canvas.drawPath(lines, inks.getValue(bond).apply { color = Palette.CLAY.withAlpha(alpha * 0.24f) })
        }
        for (one in trace) if (wide[one.one.index] > 0f && wide[one.other.index] > 0f) light(canvas, one, alpha)
        val star = pointed ?: return
        if (press.value > 0f) for (one in sky.tiesOf(star.saint)) if (one !in trace && wide[one.beyond(star.saint).index] > 0f) light(canvas, one, alpha * press.value)
    }

    private fun light(canvas: Canvas, thread: Strand, alpha: Float) {
        lines.rewind()
        lines.between(thread)
        canvas.drawPath(lines, inks.getValue(thread.bond).apply { color = Palette.SUN.withAlpha(alpha) })
    }

    private fun isPale(saint: Saint) = pale[saint.index] < 1f
    private fun leaves(thread: Strand) = isPale(thread.one) || isPale(thread.other)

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
        if (!entered) Cover.drawArrow(canvas, Screen.WIDTH - Screen.EDGE, top + 52f, 52f, Palette.CLAY.withAlpha(alpha), 2.8f)
        var y = top + 26f + (name?.height ?: 0f)
        passage?.let { return it.draw(canvas, y, alpha) }
        val thread = trace.singleOrNull()
        if (thread != null) {
            val bond = Words[KINDS.getValue(thread.bond)]
            val other = if (thread.one === middle) thread.other else thread.one
            val text = "$bond  ·  ${other.name}"
            // The thread itself, so that whoever wonders about dots and dashes learns what they mean.
            sample(canvas, Screen.EDGE + 2f, Screen.EDGE + 74f, y + 24f, inks.getValue(thread.bond).apply { color = Palette.SUN.withAlpha(alpha) })
            canvas.drawText(text, Screen.EDGE + 92f, y + 34f, said.fit(text, COLUMN - 92f, 31f).apply { color = Palette.CLAY.withAlpha(alpha) })
            y += 54f
        } else y += 8f
        words?.draw(canvas, Screen.EDGE, y, alpha)
        if (words == null) middle?.let { who ->
            val facts = listOfNotNull(who.dates?.let { Words.dates(it) }, who.places.firstOrNull()?.name).joinToString("  ·  ")
            canvas.drawText(facts, Screen.EDGE, y + 32f, said.fit(facts, COLUMN, 31f).apply { color = Palette.CLAY.withAlpha(alpha) })
        }
    }

    /** Before Android 9 only paths can have dots and dashes. */
    private fun sample(canvas: Canvas, from: Float, to: Float, y: Float, ink: Paint) {
        lines.rewind()
        lines.moveTo(from, y)
        lines.lineTo(to, y)
        canvas.drawPath(lines, ink)
    }

    private val panel get() = down(HIGH) + 14f

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.waysTop || y < TOP - 10f) return null
        val scenery = scenery
        if (scenery == null) {
            // A name takes more room than its letters. Whoever stands beside it is still touched as themselves.
            if (sky.stars.any { abs(x - across(it.x)) < SMALL * unit / Atlas.SHAPE / 2 && abs(y - down(it.y)) < SMALL * unit / 2 }) return null
            val door = sky.doors.firstOrNull { door ->
                val half = max(door.high / 2, door.lines.maxOf { it.length } * sky.type * 0.27f) * unit
                area.set(across(door.x) - half - 8f, down(door.y - door.high / 2) - 6f, across(door.x) + half + 8f, down(door.y + door.high / 2 + sky.type * (0.5f + 1.13f * door.lines.size)) + 4f)
                area.contains(x, y)
            } ?: return null
            return touch(x, y) { walk(circle = door.circle) }
        }
        val who = middle ?: return null
        if (y > panel) {
            if (entered) return null
            passage?.stopAt(x, y)?.let { index ->
                return touch(x, y) { gallery.stage.open(Stop.Gallery(View.CONSTELLATION, way[index], circle = circleWith(way[index]), from = way.getOrNull(index - 1))) }
            }
            passage?.stepAt(x, y)?.let { step -> return touch(x, y) { passage?.hold(step) } }
            area.set(0f, panel, Screen.WIDTH, passage?.head ?: Screen.waysTop)
            return touch(x, y) { read(who) }
        }
        val star = nearest(x, y) ?: return Grip()
        pointed = star
        press.to(1f, 140f)
        return object : Grip() {
            override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
                val next = nearest(x, y)
                if (next == null || next === pointed) return
                pointed = next
                press.set(0f)
                press.to(1f, 140f)
                gallery.stage.tick(next.saint.index)
            }

            override fun tap(x: Float, y: Float) = choose()
            override fun release(vx: Float, vy: Float) = choose()
            override fun end() = press.to(0f, 220f)

            private fun choose() {
                val star = pointed ?: return
                if (star.saint === who && !entered) read(who) else if (star.saint !== who || entered) walk(star.saint)
            }
        }
    }

    /** The nearest one, with the name counted in. */
    private fun nearest(x: Float, y: Float): Star? {
        val scenery = scenery ?: return null
        val who = middle
        fun far(star: Star): Float {
            val (low, high) = (if (star.above) star.name.size * scenery.type else 0f) to (if (star.above) 0f else star.name.size * scenery.type)
            // The sun belongs to the one in the middle, as long as nobody else stands there.
            if (star.saint === who && hypot(x - across(star.x), y - down(star.y)) < star.high * unit * 0.75f) return 1f
            val dx = max(0f, abs(x - across(star.x)) - star.high * unit / Atlas.SHAPE / 2)
            val dy = max(0f, max(down(star.y - star.high / 2 - low * 1.2f) - y, y - down(star.y + star.high / 2 + high * 1.2f)))
            return hypot(dx, dy)
        }
        return scenery.stars.minByOrNull(::far)?.takeIf { far(it) < REACH }
    }

    private inline fun touch(x: Float, y: Float, crossinline then: () -> Unit) = gallery.stage.ripples.on(area, x, y, grip = object : Grip() {
        override fun tap(x: Float, y: Float) = then()
    })

    private fun read(saint: Saint) = gallery.open(saint, gallery.origin(saint))

    private fun walk(to: Saint? = null, circle: Circle? = null) {
        val from = middle?.takeIf { to != null && it !== to }
        gallery.stage.open(Stop.Gallery(View.CONSTELLATION, to, circle = circle?.id ?: to?.let(::circleWith), from = from))
    }

    /** Only among its own people a circle stays in focus. */
    private fun circleWith(saint: Saint) = circle?.takeIf { saint in it.around }?.id

    /** Among all lives a finger that lifts from a face brings it into the middle. */
    override fun choose(saint: Saint): Boolean {
        if (saint !in sky.lives) return false
        walk(saint)
        return true
    }

    /**
     * The way between two lives that nothing connects directly: a stamp for everybody on it, and one step at a time in
     * words. The light goes along the way by itself, until a finger chooses a step.
     */
    private inner class Passage(private val way: List<Saint>, private val trace: List<Strand>) {
        private val fit = Screen.fit
        private val high = (if (trace.size > 3) 88f else 108f) * fit
        private val half = high / Atlas.SHAPE / 2
        private val first = Screen.EDGE + if (trace.size > 3) 76f else 104f
        private val pitch = (Screen.WIDTH - 2 * first) / trace.size
        private val names = named(23f)

        /** All in one size, the largest that breaks no word and leaves nobody more than two lines. */
        private fun named(size: Float): List<TextBlock> {
            val type = Type.serif(size * fit)
            val room = min(pitch - 10f, 220f)
            val all = way.map { TextBlock(sky.nameOf(it), type, room, 3, Align.CENTRE) }
            val broken = way.any { one -> sky.nameOf(one).split(' ').any { type.measureText(it) > room - 2f } }
            return if (size > 15f && (broken || all.any { it.lines > 2 })) named(size - 1f) else all
        }
        private val steps = trace.map { one ->
            fittingText(one.brief ?: Words[KINDS.getValue(one.bond)], COLUMN, 36f * fit, 28f * fit, 2, Align.CENTRE, 1.2f) { size -> Type.italic(size, Palette.CLAY) }
        }
        private val below = names.maxOf { it.height }
        private var top = 0f

        /** The step in the light, the one before it, and how far the light has gone over. */
        private var now = 0
        private var before = 0
        private val gone = Anim(1f)
        private var begun = false
        private var held = false

        /** Where the way begins, below the name. */
        val head get() = top - AIR * fit / 2
        private val said get() = top + high + 10f + below + AIR * fit

        private fun x(index: Int) = first + index * pitch
        private fun lit(step: Int) = if (step == now) (if (now == before) 1f else gone.value) else if (step == before) 1f - gone.value else 0f

        fun draw(canvas: Canvas, under: Float, alpha: Float) {
            top = under + AIR * fit
            if (!begun) {
                begun = true
                gallery.stage.postDelayed(::next, READING)
            }
            trace.forEachIndexed { index, one ->
                val lit = lit(index)
                val ink = inks.getValue(one.bond)
                val weight = ink.strokeWidth
                ink.color = Palette.SUN.withAlpha(alpha * mix(0.34f, 1f, lit))
                ink.strokeWidth = weight * mix(1f, 1.7f, lit)
                sample(canvas, x(index) + half + 16f, x(index + 1) - half - 16f, top + high / 2, ink)
                ink.strokeWidth = weight
            }
            way.forEachIndexed { index, saint ->
                val clear = alpha * mix(0.5f, 1f, max(lit(index - 1), lit(index)))
                gallery.stage.printer.stamp(canvas, saint, x(index) - half, top, 2 * half, clear, gallery.stage.trail.met(saint))
                names[index].draw(canvas, x(index) - names[index].width / 2, top + high + 10f, clear)
            }
            // The words before are gone when the next ones come.
            val spoken = lit(now)
            val (step, clear) = if (spoken < 0.4f) before to 1f - spoken / 0.4f else now to (spoken - 0.4f) / 0.6f
            steps[step].draw(canvas, Screen.WIDTH / 2 - steps[step].width / 2, said, alpha * clear)
        }

        private fun next() {
            if (held || passage !== this || gallery.view != View.CONSTELLATION) return
            go((now + 1) % trace.size)
            gallery.stage.postDelayed(::next, READING)
        }

        private fun go(step: Int) {
            if (step == now) return
            before = now
            now = step
            gone.set(0f)
            gone.to(1f, 900f, ease = Ease.inOut)
        }

        /** Stays with this step. */
        fun hold(step: Int) {
            held = true
            go(step)
        }

        /** The thread under the finger, or the next step for whoever touches the words. */
        fun stepAt(x: Float, y: Float): Int? {
            if (y < head) return null
            if (y > said - AIR * fit / 2) {
                area.set(0f, said - AIR * fit / 2, Screen.WIDTH, Screen.waysTop)
                return (now + 1) % trace.size
            }
            val step = ((x - first) / pitch).toInt().coerceIn(trace.indices)
            area.set(x(step) + half, head, x(step + 1) - half, said - AIR * fit / 2)
            return step
        }

        /** Whoever on the way is touched. The last one stands in the middle already. */
        fun stopAt(x: Float, y: Float): Int? {
            if (y < head || y > said - AIR * fit / 2) return null
            val index = ((x - first) / pitch).roundToInt().coerceIn(way.indices)
            if (index == way.lastIndex || abs(x - x(index)) > half + 14f) return null
            area.set(x(index) - half - 14f, head, x(index) + half + 14f, said - AIR * fit / 2)
            return index
        }
    }

    private companion object {
        /** How clearly somebody at the edge is seen, who is connected with the middle or only with somebody else in the circle. */
        const val NEAR = 0.62f
        const val FAR = 0.4f
        const val TOP = 222f

        /** How high the stage above the words is, as in build-constellation.mts. */
        const val HIGH = 83f

        /** The height of a stamp that is one of many. */
        const val SMALL = 4.4f
        const val HANG = 0.07f
        const val REACH = 46f

        /** How much smaller the sky is above a way, and the room around each part of the way. */
        const val GIVE = 0.9f
        const val AIR = 42f

        /** Milliseconds for the words of one step. */
        const val READING = 4200L
        const val COLUMN = Screen.WIDTH - 2 * Screen.EDGE
        const val BLACK = 0xFF000000.toInt()
        val KINDS = mapOf(
            Bond.MEETING to R.string.bond_meeting, Bond.TEACHER to R.string.bond_teacher, Bond.FAMILY to R.string.family,
            Bond.LINEAGE to R.string.lineage, Bond.IDENTIFICATION to R.string.bond_one, Bond.ASSOCIATION to R.string.bond_other
        )
    }
}
