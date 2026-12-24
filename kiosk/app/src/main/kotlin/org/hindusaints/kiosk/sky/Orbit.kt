package org.hindusaints.kiosk.sky

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Origin
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.sin

/**
 * Home. Saints circle a golden moon and turn with the finger. Whoever leaves the screen at the
 * side makes room for somebody new, so turning the sky long enough meets everyone.
 */
class Orbit(sky: Sky) : Arrangement(sky) {
    private class Ring(val wide: Float, val high: Float, val count: Int, val size: Float, val pace: Float, val first: Int)

    private val inner = Ring(382f, 372f, 7, 84f, 1f, 0)
    private val outer = Ring(664f, 610f, 13, 92f, 0.6f, 7)

    private val deck = Deck(saints.indices.filter { saints[it].portrait != null }, saints.size)
    private val slots = IntArray(inner.count + outer.count) { deck.deal(it, -1) }
    private val hidden = BooleanArray(slots.size)

    private var turn = 0.35
    private var speed = DRIFT
    private var held = false
    private var sinceChange = 0f
    private var changes = 0

    // The moon introduces somebody.
    private var chosen = -1
    private val calling = Anim(0f)
    private var arrived = true
    private val press = Anim(0f)

    private val fit get() = Screen.fit
    private val middle get() = Y * fit
    private val moon get() = MOON * fit
    private val halo get() = HALO * fit

    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val picture = Paint(Paint.FILTER_BITMAP_FLAG)
    private val light = Paint(Paint.FILTER_BITMAP_FLAG).apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.ADD) }
    private val area = RectF()
    private val words by lazy { Type.displayBold(66f, Palette.INK) }
    private val small by lazy { Type.displayBold(50f, Palette.INK) }

    override fun begin() {
        speed = DRIFT * 9f
        chosen = -1
        arrived = true
        calling.set(0f)
    }

    private fun angle(slot: Int): Float {
        val ring = if (slot < inner.count) inner else outer
        return (turn * ring.pace % (2 * PI)).toFloat() + (slot - ring.first) * 2f * PI.toFloat() / ring.count
    }

    private fun ring(slot: Int) = if (slot < inner.count) inner else outer

    override fun place(saint: Int, spot: Spot) {
        val called = if (saint == chosen) calling.value else 0f
        val slot = deck.slotOf(saint)
        if (slot < 0) {
            rest(saint, spot)
            // Lights stay in the sky, not in front of the moon.
            val distance = hypot(spot.x - X, spot.y - middle)
            if (distance < halo) {
                val out = (halo + distance * 0.3f) / max(distance, 1f)
                spot.x = X + (spot.x - X) * out
                spot.y = middle + (spot.y - middle) * out
            }
        } else {
            val ring = ring(slot)
            val angle = angle(slot)
            spot.set(X + cos(angle) * ring.wide, middle + sin(angle) * ring.high * fit, ring.size * fit, 1f, 1f)
        }
        if (called > 0f) {
            val part = ramp(called, 0.04f, 1f)
            spot.set(mix(spot.x, X, part), mix(spot.y, middle, part), mix(spot.radius, moon, part), 1f, spot.name * (1f - part))
        } else if (chosen >= 0 && slot >= 0) {
            spot.name *= 1f - ramp(calling.value, 0f, 0.3f)
        }
    }

    override fun step() {
        if (!held) {
            speed = DRIFT + (speed - DRIFT) * exp(-1.5f * Frame.step)
            turn += speed * Frame.step
        }
        if (abs(speed) > DRIFT * 1.6f) Frame.wake() else Frame.drift()
        for (slot in inner.count until slots.size) {
            val x = X + cos(angle(slot)) * outer.wide
            val gone = x < -outer.size || x > 1080f + outer.size
            if (gone && !hidden[slot] && chosen < 0) {
                slots[slot] = deck.deal(slot, slots[slot])
                sky.snap(slots[slot])
            }
            hidden[slot] = gone
        }
        // Now and then a light in the sky becomes a face near the moon, and that saint a light again.
        sinceChange += Frame.step
        if (sinceChange > 6.5f && !held && chosen < 0 && abs(speed) < DRIFT * 3f) {
            sinceChange = 0f
            val slot = (chance(changes++, 9) * inner.count).toInt()
            val leaving = slots[slot]
            slots[slot] = deck.deal(slot, leaving)
            sky.move(leaving, 1900f)
            sky.move(slots[slot], 1900f)
        }
        if (chosen >= 0 && !arrived && calling.value >= 1f) {
            arrived = true
            val saint = chosen
            sky.open(saint, Origin.round(X, middle, moon))
        }
    }

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        val art = sky.stage.art
        line.strokeWidth = 1.5f
        line.color = Palette.GOLD.withAlpha(0.30f * alpha)
        area.set(X - inner.wide, middle - inner.high * fit, X + inner.wide, middle + inner.high * fit)
        canvas.drawOval(area, line)
        line.color = Palette.GOLD.withAlpha(0.20f * alpha)
        area.set(X - outer.wide, middle - outer.high * fit, X + outer.wide, middle + outer.high * fit)
        canvas.drawOval(area, line)

        light.alpha = (255 * alpha * (0.4f + 0.05f * sin(sky.breath * 0.8).toFloat() + 0.25f * calling.value)).toInt()
        area.set(X - 470f * fit, middle - 470f * fit, X + 470f * fit, middle + 470f * fit)
        canvas.drawBitmap(art.glow, null, area, light)

        val swell = (0.9f + 0.1f * alpha) * (1f - 0.03f * press.value)
        art.halo?.let {
            canvas.save()
            canvas.rotate((turn * 14 % 360).toFloat(), X, middle)
            picture.alpha = (255 * alpha * 0.9f).toInt()
            area.set(X - halo * swell, middle - halo * swell, X + halo * swell, middle + halo * swell)
            canvas.drawBitmap(it, null, area, picture)
            canvas.restore()
        }
        art.moon?.let {
            picture.alpha = (255 * alpha).toInt()
            area.set(X - moon * swell, middle - moon * swell, X + moon * swell, middle + moon * swell)
            canvas.drawBitmap(it, null, area, picture)
        }
        val said = alpha * (1f - ramp(calling.value, 0f, 0.3f))
        canvas.save()
        canvas.translate(X, middle)
        canvas.scale(fit, fit)
        canvas.drawTextCentred("Encounter", 0f, -4f, small.apply { color = Palette.INK.withAlpha(said) })
        canvas.drawTextCentred("a saint", 0f, 54f, words.apply { color = Palette.INK.withAlpha(said) })
        canvas.restore()
    }

    /** Turns the sky and lets it settle on somebody the visitor has not met. */
    private fun encounter() {
        if (chosen >= 0) return
        val fresh = saints.filter { it.portrait != null && !sky.stage.trail.met(it) }.ifEmpty { saints }
        val saint = fresh.random().index
        chosen = saint
        arrived = false
        sky.stage.images.get(Look.HERO, saints[saint].portrait, urgent = true)
        sky.stage.images.get(Look.SILVER, saints[saint].portrait, urgent = true)
        speed = 5.2f
        calling.set(0f)
        calling.to(1f, 680f, ease = Ease.linear)
    }

    /** The visitor came back from the saint the moon introduced. */
    fun settle() {
        if (chosen < 0 || !arrived) return
        val saint = chosen
        chosen = -1
        calling.set(0f)
        sky.move(saint, 1100f)
    }

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.modesTop) return null
        val fromMoon = hypot(x - X, y - middle)
        if (fromMoon < moon + 14f) {
            press.to(1f, 90f)
            return object : Turn(x, y, inner) {
                override fun tap(x: Float, y: Float) = encounter()
                override fun end() {
                    super.end()
                    press.to(0f, 260f)
                }
            }
        }
        var touched = -1
        var best = Float.MAX_VALUE
        for (saint in slots) {
            if (saint < 0) continue
            val spot = sky.spot(saint)
            // The name belongs to its face, so a touch on it counts too.
            val distance = hypot(x - spot.x, (y - spot.y - 14f) * 0.9f)
            if (distance < spot.radius + 26f && distance < best) {
                best = distance
                touched = saint
            }
        }
        if (touched >= 0) sky.stage.images.get(Look.HERO, saints[touched].portrait, urgent = true)
        return object : Turn(x, y, if (fromMoon > (inner.high + outer.high) / 2 * fit) outer else inner) {
            override fun tap(x: Float, y: Float) {
                if (touched >= 0) sky.open(touched, sky.origin(touched))
            }
        }
    }

    private open inner class Turn(private var x: Float, private var y: Float, private val ring: Ring) : Grip() {
        init {
            held = true
            Frame.wake()
        }

        override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
            turn += around(x, y, dx, dy) / ring.pace
            this.x = x
            this.y = y
            Frame.wake()
        }

        override fun release(vx: Float, vy: Float) {
            speed = (around(x, y, vx, vy) / ring.pace).coerceIn(-7f, 7f)
        }

        override fun end() {
            held = false
        }

        /** How far a movement at this point turns the sky, in radians. */
        private fun around(x: Float, y: Float, dx: Float, dy: Float): Float {
            val rx = x - X
            val ry = y - middle
            val distance = (rx * rx + ry * ry).coerceAtLeast(200f * 200f)
            return (rx * dy - ry * dx) / distance
        }
    }

    private companion object {
        const val X = 540f
        const val Y = 716f
        const val MOON = 196f
        const val HALO = 298f
        const val DRIFT = 0.055f
    }
}
