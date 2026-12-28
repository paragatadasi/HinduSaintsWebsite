package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.follow
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Origin
import org.hindusaints.kiosk.stage.Stage
import org.hindusaints.kiosk.stage.Stop
import org.hindusaints.kiosk.stage.View
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.sin

/**
 * All saints at once, laid out in one of several ways. Changing the way never cuts: the same stamps
 * travel to their new places, dealt from the hand of cards that is home and gathered into it again.
 */
class Gallery(val stage: Stage) {
    lateinit var archive: Archive
        private set
    private var atlas: Atlas? = null
    val ready get() = atlas != null

    /** 1 while nobody is there and one cover fills the screen. */
    val rest = Spring(1f, 9f, 0.0004f)

    private var spots = emptyArray<Spot>()
    private var left = emptyArray<Spot>()
    private var began = DoubleArray(0)
    private var lasts = FloatArray(0)
    private val goal = Spot()
    private var large = IntArray(64)

    private var arrangements = emptyMap<View, Arrangement>()
    var view = View.HOME
        private set
    private var current: Arrangement? = null
    private var previous: Arrangement? = null
    private lateinit var ways: Ways

    /** The pile the stamps are dealt from: the middle of the cards at home. */
    val pileX = Screen.WIDTH / 2
    val pileY get() = 640f * Screen.fit

    // The finger that slides over the stamps.
    private var fingerX = 0f
    private var fingerY = 0f
    private var fingerDown = false
    private var lens = 0f
    private var under = -1
    private val callout = Callout(this)

    fun show(archive: Archive, atlas: Atlas) {
        this.archive = archive
        this.atlas = atlas
        spots = Array(archive.saints.size) { Spot() }
        left = Array(archive.saints.size) { Spot() }
        began = DoubleArray(archive.saints.size)
        lasts = FloatArray(archive.saints.size)
        ways = Ways(this)
        arrangements = listOfNotNull(
            View.HOME to Wheel(this),
            View.TIME to Time(this),
            View.PLACES to Places(this),
            View.TRADITIONS to Traditions(this),
            archive.sky?.let { View.CONSTELLATION to Constellation(this, it) },
            archive.museum?.let { View.MUSEUM to Rooms(this, it) },
            View.FIND to Find(this)
        ).toMap()
        current = null
        previous = null
        arrange(View.HOME, instantly = true)
    }

    fun arrange(view: View, instantly: Boolean = false) {
        val next = arrangements[view] ?: return
        if (next === current) return
        this.view = view
        previous = current
        previous?.shown?.to(0f, 180f)
        current = next
        next.begin()
        next.shown.to(1f, if (instantly) 1f else 380f, if (instantly) 0f else 90f)
        for (saint in spots.indices) if (instantly) snap(saint) else move(saint, TRAVEL, next.delay(saint))
        lens = 0f
        under = -1
    }

    /** Fetches the first cover of the resting screen before it is needed. True when it is there. */
    fun expect() = home.expect()

    /** The resting screen, at once. */
    fun sleep() {
        arrange(View.HOME, instantly = true)
        previous = null
        home.sleep()
        rest.set(1f)
    }

    private val home get() = arrangements.getValue(View.HOME) as Wheel

    /** Shows whom somebody was looking for there. */
    fun point(stop: Stop.Gallery) {
        show(stop)
        stop.saint?.let { current?.point(it) }
        stop.guest?.let { current?.point(it) }
    }

    fun show(stop: Stop.Gallery) {
        current?.show(stop)
    }

    /** Everything stays where it is and says the same in another language. */
    fun speak() {
        arrangements.values.forEach { it.speak() }
        Frame.wake()
    }

    /** Throws the cards at home as a visitor would. */
    fun spin(by: Int) {
        (current as? Wheel)?.spin(by)
    }

    /** Sends a saint from where they are now to where they belong. */
    fun move(saint: Int, milliseconds: Float, delay: Float = 0f) {
        left[saint].copy(spots[saint])
        began[saint] = Frame.now + delay
        lasts[saint] = milliseconds
        Frame.wake()
    }

    /** Puts a saint where they belong without a flight, for when nobody can see it. */
    private fun snap(saint: Int) {
        lasts[saint] = 0f
    }

    fun spot(saint: Int) = spots[saint]

    /** Where a page for this saint can grow from, if they can be seen. */
    fun origin(saint: Saint): Origin? {
        current?.origin(saint)?.let { return it }
        val spot = spots.getOrNull(saint.index) ?: return null
        // On the way to a view that does not show them, there is nothing to go back to.
        current?.place(saint.index, goal)
        if (goal.alpha < 0.5f) return null
        if (spot.alpha < 0.5f || spot.wide < 14f || spot.y < 0f || spot.y > Screen.dockTop || spot.x < -20f || spot.x > Screen.WIDTH + 20f) return null
        return stamp(spot.x, spot.y, spot.wide)
    }

    fun step() {
        val arrangement = current ?: return
        arrangement.step()
        lens += ((if (fingerDown && arrangement.magnifies) 1f else 0f) - lens) * follow(if (fingerDown) 28f else 14f)
        if (lens > 0.004f && !(fingerDown && lens > 0.996f)) Frame.wake()

        for (saint in spots.indices) {
            val spot = spots[saint]
            arrangement.place(saint, goal)
            val duration = lasts[saint]
            val time = if (duration == 0f) 1f else ((Frame.now - began[saint]) / duration).toFloat()
            if (time >= 1f) spot.copy(goal) else {
                Frame.wake()
                val from = left[saint]
                val part = if (time <= 0f) 0f else Ease.out(time)
                // A slight bow in the path keeps a deal of 254 cards from looking like a machine.
                val bow = sin(part * PI.toFloat()) * (if (saint % 2 == 0) 0.07f else -0.07f)
                spot.set(
                    mix(from.x, goal.x, part) + (goal.y - from.y) * bow,
                    mix(from.y, goal.y, part) - (goal.x - from.x) * bow,
                    mix(from.wide, goal.wide, part),
                    mix(from.alpha, goal.alpha, min(1f, part * 1.6f))
                )
            }
            if (lens > 0.004f && spot.alpha > 0.5f) {
                val dx = spot.x - fingerX
                val dy = spot.y - fingerY
                val pull = exp(-(dx * dx + dy * dy) / (2f * LENS * LENS)) * lens
                spot.x += dx * pull * 0.6f
                spot.y += dy * pull * 0.6f
                spot.wide *= 1f + pull * 0.7f
            }
        }
        if (fingerDown) look()
        callout.step(under, fingerX, fingerY, lens)
        previous?.let { if (!it.shown.running && it.shown.target == 0f) previous = null }
    }

    /** Finds out who is under the finger. The lens moves everybody away from it, but nobody past anybody else. */
    private fun look() {
        var nearest = -1
        var closest = REACH
        for (saint in spots.indices) {
            val spot = spots[saint]
            if (spot.alpha < 0.5f) continue
            val distance = hypot(spot.x - fingerX, spot.y - fingerY)
            if (distance < closest) {
                closest = distance
                nearest = saint
            }
        }
        for (twin in current?.twins.orEmpty()) {
            val distance = hypot(twin.x - fingerX, twin.y - fingerY)
            if (distance < closest) {
                closest = distance
                nearest = twin.saint
            }
        }
        if (nearest >= 0) stage.tick(nearest)
        under = nearest
    }

    fun draw(canvas: Canvas) {
        if (!ready) return
        previous?.under(canvas)
        current?.under(canvas)
        drawStamps(canvas)
        previous?.over(canvas)
        current?.over(canvas)
        callout.draw(canvas)
        ways.draw(canvas, 1f - ramp(rest.value, 0f, 0.6f), current?.showsWays != false)
    }

    private fun drawStamps(canvas: Canvas) {
        val atlas = atlas ?: return
        current?.let { arrangement ->
            val alpha = arrangement.shown.value
            for (twin in arrangement.twins) {
                val near = if (lens > 0.004f) exp(-((twin.x - fingerX) * (twin.x - fingerX) + (twin.y - fingerY) * (twin.y - fingerY)) / (2f * LENS * LENS)) * lens else 0f
                atlas.add(canvas, twin.saint, twin.x + (twin.x - fingerX) * near * 0.6f, twin.y + (twin.y - fingerY) * near * 0.6f, twin.wide * (1f + near * 0.7f), alpha)
            }
        }
        var count = 0
        for (saint in spots.indices) {
            val spot = spots[saint]
            if (spot.alpha <= 0.01f || spot.wide < 1f) continue
            val met = stage.trail.met(archive.saints[saint])
            if (spot.wide <= SMALL && !met) atlas.add(canvas, saint, spot.x, spot.y, spot.wide, spot.alpha) else {
                // Larger ones, and those already met, are drawn by themselves above the crowd.
                if (count == large.size) large = large.copyOf(count * 2)
                var at = count
                while (at > 0 && spots[large[at - 1]].wide > spot.wide) {
                    large[at] = large[at - 1]
                    at -= 1
                }
                large[at] = saint
                count += 1
            }
        }
        atlas.flush(canvas)
        for (at in 0 until count) {
            val spot = spots[large[at]]
            drawSaint(canvas, archive.saints[large[at]], spot.x, spot.y, spot.wide, spot.alpha)
        }
    }

    /** A saint at any size: a stamp while small, a whole cover with its name when there is room for one. */
    fun drawSaint(canvas: Canvas, saint: Saint, x: Float, y: Float, wide: Float, alpha: Float) {
        val left = x - wide / 2
        val top = y - wide * Atlas.SHAPE / 2
        if (left > Screen.WIDTH || left + wide < 0f) return
        val whole = ramp(wide, SMALL, 170f)
        if (whole < 1f) stage.printer.stamp(canvas, saint, left, top, wide, alpha, stage.trail.met(saint))
        if (whole > 0f) stage.printer.card(canvas, saint, left, top, wide, if (wide > LARGE) Look.CARD else Look.SMALL, alpha * whole, whole)
    }

    fun grip(x: Float, y: Float): Grip? {
        if (!ready) return null
        if (current?.showsWays != false) ways.grip(x, y)?.let { return it }
        current?.grip(x, y)?.let { return it }
        return if (current?.magnifies == true && y < Screen.dockTop) Browse(x, y) else null
    }

    /** The touch that ends the resting screen. */
    fun awaken(x: Float, y: Float): Grip? = (current as? Wheel)?.awaken(x, y)

    fun open(saint: Saint, from: Origin?) {
        stage.images.get(Look.HERO, saint.portrait, urgent = true)
        stage.images.get(Look.WORDS, saint.id, urgent = true)
        stage.open(Stop.Person(saint), from)
    }

    /** Slide across the crowd to see who is there; lift to meet the one under the finger. */
    private inner class Browse(x: Float, y: Float) : Grip() {
        init {
            fingerX = x
            fingerY = y
            fingerDown = true
            lens = maxOf(lens, 0.35f)
            // At once and not with the next frame: a quick tap may be over before there is one.
            look()
            Frame.wake()
        }

        override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
            fingerX = x
            fingerY = y
            Frame.wake()
        }

        override fun tap(x: Float, y: Float) = choose()
        override fun release(vx: Float, vy: Float) = choose()

        private fun choose() {
            val saint = archive.saints.getOrNull(under) ?: return
            if (current?.choose(saint) != true) open(saint, callout.origin() ?: origin(saint))
            callout.vanish()
            fingerDown = false
            under = -1
        }

        override fun end() {
            fingerDown = false
            Frame.wake()
        }
    }

    companion object {
        /** Up to this width a saint is a stamp from the common picture. */
        const val SMALL = 112f
        private const val LARGE = 340f
        private const val LENS = 70f

        /** A finger this far from everybody points at nobody. */
        private const val REACH = 95f
        private const val TRAVEL = 620f

        fun stamp(x: Float, y: Float, wide: Float) = Origin(x - wide / 2, y - wide * Atlas.SHAPE / 2, x + wide / 2, y + wide * Atlas.SHAPE / 2, close = wide <= 170f)
    }
}

/** Whoever is under the finger rises above it as a whole cover, where the hand does not hide it. */
private class Callout(private val gallery: Gallery) {
    private var saint = -1
    private var x = 0f
    private var y = 0f
    private var grow = 0f

    fun step(under: Int, fingerX: Float, fingerY: Float, lens: Float) {
        val target = if (under >= 0 && lens > 0.02f) 1f else 0f
        if (under >= 0) saint = under
        val goalX = fingerX.coerceIn(WIDE / 2 + 24f, Screen.WIDTH - WIDE / 2 - 24f)
        val goalY = if (fingerY > HIGH + 150f) fingerY - HIGH / 2 - 96f else fingerY + HIGH / 2 + 110f
        if (grow < 0.05f) {
            x = goalX
            y = goalY
        }
        x += (goalX - x) * follow(26f)
        y += (goalY - y) * follow(26f)
        grow += (target - grow) * follow(if (target > grow) 30f else 16f)
        if (abs(target - grow) > 0.004f || hypot(goalX - x, goalY - y) > 0.5f && target > 0f) Frame.wake()
        val who = gallery.archive.saints.getOrNull(saint) ?: return
        if (target > 0f) gallery.stage.images.get(Look.HERO, who.portrait)
    }

    /** The page has taken its place. */
    fun vanish() {
        grow = 0f
    }

    fun origin(): Origin? = if (saint >= 0 && grow > 0.3f) Origin(x - WIDE / 2, y - HIGH / 2, x + WIDE / 2, y + HIGH / 2) else null

    fun draw(canvas: Canvas) {
        if (grow < 0.02f || saint < 0) return
        val wide = WIDE * mix(0.72f, 1f, grow)
        gallery.stage.printer.card(canvas, gallery.archive.saints[saint], x - wide / 2, y - wide * Atlas.SHAPE / 2 + (1f - grow) * 60f, wide, Look.SMALL, min(1f, grow * 1.5f))
    }

    private companion object {
        const val WIDE = 290f
        const val HIGH = WIDE * Atlas.SHAPE
    }
}
