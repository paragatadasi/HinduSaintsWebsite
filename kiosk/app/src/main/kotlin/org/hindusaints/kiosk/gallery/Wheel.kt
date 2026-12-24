package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Heading
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Origin
import org.hindusaints.kiosk.stage.Stop
import kotlin.math.hypot

/**
 * Home. Everybody's cover in one hand of cards, and a sun that introduces somebody by chance. When
 * nobody is there the front card fills the whole screen, and every few seconds the next one takes its place.
 */
class Wheel(gallery: Gallery) : Arrangement(gallery) {
    private val fan = Fan(gallery.stage)
    private val title = Heading("Hindu", "saints")
    private val number = Type.serif(40f)
    private val label = Type.serif(37f, Palette.CREAM, -0.01f)
    private val leaning = Type.italic(37f, Palette.CREAM, -0.01f)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val area = RectF()
    private val press = Spring(0f, 26f)
    private var since = 0f

    /** Whom the sun introduces next, chosen early so the page is ready when it is touched. */
    private var next: Saint? = null

    private val sunY get() = Screen.waysTop - 204f * Screen.fit
    private val sun get() = SUN * Screen.fit

    private val poster = Poster(gallery.stage)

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
        introduce()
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

    private fun introduce() {
        next = saints.filter { it.portrait != null && it !== next && !gallery.stage.trail.met(it) }.randomOrNull() ?: saints.random()
        gallery.stage.images.get(Look.HERO, next?.portrait)
        gallery.stage.images.get(Look.WORDS, next?.id)
    }

    fun spin(by: Int) = fan.spin(by)

    override fun place(saint: Int, spot: Spot) = rest(spot)
    override fun delay(saint: Int) = 0f
    override fun origin(saint: Saint) = fan.origin(saint) ?: if (saint === introduced) sunOrigin() else null
    private var introduced: Saint? = null

    private fun sunOrigin() = Origin(Screen.WIDTH / 2 - sun, sunY - sun, Screen.WIDTH / 2 + sun, sunY + sun, corner = sun, close = true, tint = Palette.SUN)

    override fun step() {
        fan.update()
        // The picture keeps the size it has when somebody touches the screen, and forgets it on the way to the card.
        if (gallery.rest.target < 1f) {
            if (gallery.rest.still) since = 0f
            return
        }
        since += Frame.step
        Frame.drift()
        if (since > 1f) fan.following?.let(poster::prepare)
        if (since > STAY) {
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

    override fun over(canvas: Canvas) = fan.draw(canvas, shown.value, gallery.rest.value)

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
        canvas.drawTextCentred("Encounter", 0f, -6f, label.apply { color = Palette.CREAM.withAlpha(alpha) })
        canvas.drawTextCentred("a saint", 0f, 36f, leaning.apply { color = Palette.CREAM.withAlpha(alpha) })
        canvas.restore()
    }

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.waysTop) return null
        if (hypot(x - 540f, y - sunY) < sun + 16f) {
            press.to(1f)
            return object : Grip() {
                override fun tap(x: Float, y: Float) = encounter()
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

    private fun encounter() {
        val saint = next ?: return
        introduced = saint
        gallery.stage.images.get(Look.HERO, saint.portrait, urgent = true)
        gallery.stage.open(Stop.Person(saint), sunOrigin())
        introduce()
    }

    private companion object {
        /** How long a cover stays on the resting screen, in seconds. */
        const val STAY = 8f
        const val SUN = 112f
        const val ARROW = 268f
    }
}
