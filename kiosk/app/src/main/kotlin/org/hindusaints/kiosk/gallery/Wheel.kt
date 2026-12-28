package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Origin
import kotlin.math.hypot

/**
 * Home. Everybody's cover in one hand of cards, and a sun that introduces somebody by chance. When
 * nobody is there the front card fills the whole screen, becomes one of many in a [Mosaic], and the next one takes its place.
 */
class Wheel(gallery: Gallery) : Arrangement(gallery) {
    private val fan = Fan(gallery.stage)
    private val title by spoken { Words.heading(R.string.title, room = Screen.WIDTH - 2 * Screen.EDGE - 220f) }
    private val encounter by spoken { Words.pair(R.string.encounter) }
    private val number = Type.serif(40f)
    private val label = Type.serif(37f, Palette.CREAM, -0.01f)
    private val leaning = Type.italic(37f, Palette.CREAM, -0.01f)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val area = RectF()
    private val press = Spring(0f, 26f)
    private var since = 0f

    /** How many cards further on the one lies whom the sun introduces next. Chosen early, so the covers on the way are ready. */
    private var way = 0
    private var chosenAt = -1

    /** On the way to somebody, and since when the hand has come to rest there. */
    private var bound = false
    private var arrived = 0.0

    private val sunY get() = Screen.waysTop - 204f * Screen.fit
    private val sun get() = SUN * Screen.fit

    private val poster = Poster(gallery.stage)
    private val mosaic = Mosaic(gallery.stage, poster)

    init {
        fan.poster = { canvas, saint, left, top, wide, high, stays -> poster.draw(canvas, saint, left, top, wide, high, gallery.rest.value, if (stays) since / STAY else 1f) }
        fan.show(shuffled(saints.filter { it.portrait != null }.ifEmpty { saints }))
        measure()
    }

    private fun measure() {
        fan.wide = 700f * Screen.fit
        fan.y = 226f + fan.wide * Atlas.SHAPE / 2
    }

    override fun begin() {
        measure()
        bound = false
        chosenAt = -1
    }

    /** Two covers of the same colour never lie next to each other, as long as there are others. */
    private fun shuffled(all: List<Saint>): List<Saint> {
        val covers = gallery.stage.images.covers ?: return all.shuffled()
        val piles = all.shuffled().groupBy { covers[it].ground }.values.map { ArrayDeque(it) }
        val order = ArrayList<Saint>(all.size)
        var last: ArrayDeque<Saint>? = null
        while (order.size < all.size) {
            val open = piles.filter { it.isNotEmpty() && it !== last }.ifEmpty { piles.filter { it.isNotEmpty() } }
            // Larger piles are drawn from more often, so none is left over at the end.
            var ticket = (Math.random() * open.sumOf { it.size * it.size }).toInt()
            val pile = open.firstOrNull { ticket -= it.size * it.size; ticket < 0 } ?: open.last()
            order.add(pile.removeFirst())
            last = pile
        }
        return order
    }

    /** The hand was shuffled, so whoever lies a few cards on is there by chance. Saints already met are passed by. */
    private fun choose() {
        chosenAt = fan.front
        val last = fan.members.size - 1
        val near = (NEAREST..FARTHEST).filter { it <= last }.shuffled()
        way = (near + (FARTHEST + 1..last)).firstOrNull { step -> fan.ahead(step)?.let { !gallery.stage.trail.met(it) } == true } ?: near.firstOrNull() ?: last
        val images = gallery.stage.images
        for (step in 1 until way.coerceAtMost(FARTHEST)) images.get(Look.SMALL, fan.ahead(step)?.id)
        fan.ahead(way)?.let {
            images.get(Look.HERO, it.portrait)
            images.get(Look.WORDS, it.id)
        }
    }

    fun spin(by: Int) = fan.spin(by)

    fun expect(): Boolean = fan.members.getOrNull(fan.front)?.let(poster::prepare) != false

    /**
     * The resting screen begins with the card in front, whatever was going on, or with the next one that can turn into
     * a picture. So whoever comes out of the sun is also the one who becomes one of many.
     */
    fun sleep() {
        fan.arrive()
        (0 until fan.members.size).firstOrNull { step -> fan.ahead(step)?.let(mosaic::has) == true }?.takeIf { it > 0 }?.let {
            fan.step(it)
            fan.arrive()
        }
        since = 0f
        bound = false
        mosaic.end()
    }

    override fun place(saint: Int, spot: Spot) = rest(spot)
    override fun delay(saint: Int) = 0f
    override fun origin(saint: Saint) = fan.origin(saint)

    override fun step() {
        fan.update()
        // The picture keeps the size it has when somebody touches the screen, and forgets it on the way to the card.
        if (gallery.rest.target < 1f) {
            if (gallery.rest.still) {
                since = 0f
                mosaic.end()
            }
            if (bound) meet() else if (!fan.moving && fan.front != chosenAt) choose()
            return
        }
        bound = false
        if (mosaic.running) {
            // The next cover takes its place where nobody sees it.
            if (mosaic.step()) {
                since = 0f
                fan.step(1)
                fan.arrive()
            }
            return
        }
        since += Frame.step
        Frame.drift()
        val saint = fan.members.getOrNull(fan.front)
        if (since > 1f) {
            fan.following?.let { poster.prepare(it) }
            if (!fan.moving) saint?.let(mosaic::prepare)
        }
        if (since > STAY && !(saint != null && mosaic.begin(saint))) {
            since = 0f
            fan.drift(1500f)
        }
    }

    override fun under(canvas: Canvas) {
        val alpha = shown.value * (1f - ramp(gallery.rest.value, 0f, 0.5f))
        if (alpha <= 0.004f) return
        title.draw(canvas, Screen.EDGE, 142f, alpha)
        drawCount(canvas, alpha)
        drawSun(canvas, alpha)
        for (side in intArrayOf(-1, 1)) Cover.drawArrow(canvas, 540f + side * (ARROW + 38f), sunY, 76f * side, Palette.CLAY.withAlpha(alpha), 3.2f)
    }

    override fun over(canvas: Canvas) {
        val rest = gallery.rest.value
        if (!mosaic.covers || rest < 1f) fan.draw(canvas, shown.value, rest)
        mosaic.draw(canvas, shown.value * ramp(rest, 0.5f, 1f))
    }

    /** "12 / 254", the place in the row in ink. */
    private fun drawCount(canvas: Canvas, alpha: Float) {
        val here = (fan.showing + 1).toString().padStart(2, '0')
        val all = " / ${fan.members.size}"
        val right = Screen.WIDTH - Screen.EDGE
        val wide = number.measureText(all)
        canvas.drawText(all, right - wide, 142f, number.apply { color = Palette.CLAY.withAlpha(alpha) })
        canvas.drawText(here, right - wide - number.measureText(here), 142f, number.apply { color = Palette.INK.withAlpha(alpha) })
    }

    private fun drawSun(canvas: Canvas, alpha: Float) {
        val radius = sun * (1f - 0.05f * press.value)
        area.set(540f - radius, sunY - radius, 540f + radius, sunY + radius)
        paint.color = Palette.SUN.withAlpha(alpha)
        val disc = gallery.stage.art.sun
        if (disc == null) canvas.drawOval(area, paint) else canvas.drawBitmap(disc, null, area, paint)
        canvas.save()
        canvas.translate(540f, sunY)
        canvas.scale(Screen.fit, Screen.fit)
        canvas.drawTextCentred(encounter.first, 0f, -6f, label.fit(encounter.first, 1.7f * SUN, 37f).apply { color = Palette.CREAM.withAlpha(alpha) })
        canvas.drawTextCentred(encounter.second, 0f, 36f, leaning.fit(encounter.second, 1.6f * SUN, 37f).apply { color = Palette.CREAM.withAlpha(alpha) })
        canvas.restore()
    }

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.waysTop) return null
        val onTheWay = bound
        bound = false
        if (hypot(x - 540f, y - sunY) < sun + 16f) {
            press.to(1f)
            return object : Grip() {
                override fun tap(x: Float, y: Float) = if (onTheWay) hurry() else encounter()
                override fun end() = press.to(0f)
            }
        }
        if (y > sunY - 100f) {
            val side = if (x < 540f) -1 else 1
            area.set(540f + side * ARROW - 100f, sunY - 80f, 540f + side * ARROW + 100f, sunY + 80f)
            return gallery.stage.ripples.on(area, x, y, grip = object : Grip() {
                override fun tap(x: Float, y: Float) = fan.step(side)
            })
        }
        return fan.grip(x, y) { saint, from -> gallery.open(saint, from) }
    }

    /** The touch that woke the screen. The same finger can turn the cards at once, but a mere touch opens nothing. */
    fun awaken(x: Float, y: Float): Grip? {
        val turning = fan.grip(x, y) { _, _ -> } ?: return null
        return object : Grip() {
            override fun drag(x: Float, y: Float, dx: Float, dy: Float) = turning.drag(x, y, dx, dy)
            override fun release(vx: Float, vy: Float) = turning.release(vx, vy)
            override fun end() = turning.end()
        }
    }

    /** Leafs through the hand to somebody, and then opens their card as a finger would. */
    private fun encounter() {
        if (fan.moving || fan.front != chosenAt) {
            fan.arrive()
            choose()
        }
        val saint = fan.ahead(way) ?: return
        gallery.stage.images.get(Look.HERO, saint.portrait, urgent = true)
        gallery.stage.images.get(Look.WORDS, saint.id, urgent = true)
        bound = true
        arrived = 0.0
        fan.travel(way, 700f + 130f * way.coerceAtMost(FARTHEST))
    }

    /** Whoever touches the sun again does not want to wait. */
    private fun hurry() {
        fan.arrive()
        open()
    }

    private fun meet() {
        // Something else was opened on the way.
        if (gallery.stage.front != null) bound = false else {
            Frame.wake()
            if (fan.moving) return
            if (arrived == 0.0) arrived = Frame.now
            if (Frame.now - arrived >= LOOK) open()
        }
    }

    private fun open() {
        bound = false
        val saint = fan.members.getOrNull(fan.front) ?: return
        gallery.open(saint, fan.origin())
    }

    private companion object {
        /** How long a cover stays on the resting screen, in seconds. */
        const val STAY = 8f
        const val SUN = 112f

        /** How many cards the sun leafs through. */
        const val NEAREST = 7
        const val FARTHEST = 11

        /** Milliseconds to see who it is before the card opens. */
        const val LOOK = 180.0
        const val ARROW = 268f
    }
}
