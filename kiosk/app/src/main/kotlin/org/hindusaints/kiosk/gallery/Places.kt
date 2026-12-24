package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Place
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * India, with everybody at the place they are best known for. The nearest place answers the finger at
 * once, and its saints come forward as covers at hand height.
 */
class Places(gallery: Gallery) : Arrangement(gallery) {
    private inner class Pin(val place: Place, private val east: Float, private val south: Float) {
        val x get() = MIDDLE + (east - MIDDLE) * size
        val y get() = TOP + south * size
    }

    /** The covers lie right above the ways to explore, and the map takes the room that is left. */
    private val tray = Tray(gallery)
    private val shelf get() = tray.top
    private val size get() = min(1.06f, (shelf - 96f - TOP) / map.height)

    private val map = gallery.stage.art.map
    private val pins = archive.places.map { Pin(it, map.x(it.longitude), map.y(it.latitude)) }

    /** Where each saint waits on the map. */
    private val homes = arrayOfNulls<Pin>(saints.size)
    private val seat = IntArray(saints.size)

    private var chosen: Pin? = null
    private var name: TextBlock? = null

    /** The mark that jumps from place to place. */
    private val markX = Spring(0f, 24f, 0.1f)
    private val markY = Spring(0f, 24f, 0.1f)

    private val title by spoken { Words.heading(R.string.places_title) }
    private val hint = Type.serif(29f)
    private val number = Type.italic(33f)
    private val picture = Paint(Paint.FILTER_BITMAP_FLAG)
    private val ring = Paint(Paint.ANTI_ALIAS_FLAG)
    private val area = RectF()

    init {
        val taken = HashMap<Pin, Int>()
        // A town says more than a state, so a saint known in both waits at the town.
        for (pin in pins.sortedBy { if (it.place.state) 1 else 0 }) for (saint in pin.place.saints) {
            if (homes[saint.index] != null) continue
            homes[saint.index] = pin
            seat[saint.index] = taken.getOrDefault(pin, 0)
            taken[pin] = seat[saint.index] + 1
        }
    }

    override fun begin() {
        choose(pins.maxByOrNull { it.place.saints.size }, animate = false)
        chosen?.let {
            markX.set(it.x)
            markY.set(it.y)
        }
    }

    private fun choose(pin: Pin?, animate: Boolean = true) {
        if (pin == null || pin === chosen) return
        chosen = pin
        tray.show(pin.place.saints.map { it.index }, animate)
        name = fittingText(pin.place.name, 760f, 66f, 44f, 1) { Type.serif(it) }
        if (animate) {
            markX.to(pin.x)
            markY.to(pin.y)
            gallery.stage.tick(pin.place.index)
        }
        Frame.wake()
    }

    override fun step() = tray.step()

    override fun place(saint: Int, spot: Spot) {
        if (tray.place(saint, spot)) return
        val home = homes[saint] ?: return rest(spot)
        // Seeds in a sunflower: many saints of one place stay close without covering each other.
        val turn = seat[saint] * 2.39996f
        val far = 15f * sqrt(seat[saint].toFloat())
        spot.set(home.x + cos(turn) * far, home.y + sin(turn) * far * 1.1f, STAMP)
    }

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        title.draw(canvas, Screen.EDGE, 142f, alpha)
        val how = Words[R.string.places_hint]
        canvas.drawText(how, Screen.EDGE + 2f, 190f, hint.fit(how, Screen.WIDTH - 2 * Screen.EDGE, 29f).apply { color = Palette.SOFT.withAlpha(alpha) })
        gallery.stage.art.india?.let {
            picture.alpha = (255 * alpha).toInt()
            area.set(MIDDLE - MIDDLE * size, TOP, MIDDLE + (map.width - MIDDLE) * size, TOP + map.height * size)
            canvas.drawBitmap(it, null, area, picture)
        }
        if (chosen == null) return
        ring.style = Paint.Style.FILL
        ring.color = Palette.SUN.withAlpha(alpha * 0.16f)
        canvas.drawCircle(markX.value, markY.value, 46f, ring)
        ring.style = Paint.Style.STROKE
        ring.strokeWidth = 2.6f
        ring.color = Palette.SUN.withAlpha(alpha)
        canvas.drawCircle(markX.value, markY.value, 46f, ring)
        name?.let {
            it.draw(canvas, Screen.EDGE, shelf - 26f - it.height, alpha)
            val count = Words.count(R.plurals.saints, chosen?.place?.saints?.size ?: 0)
            canvas.drawText(count, Screen.WIDTH - Screen.EDGE - number.measureText(count), shelf - 40f, number.apply { color = Palette.CLAY.withAlpha(alpha) })
        }
    }

    /** The spot itself, above the stamps that gather around it. */
    override fun over(canvas: Canvas) {
        val alpha = shown.value
        if (chosen == null || alpha <= 0.004f) return
        ring.style = Paint.Style.FILL
        ring.color = Palette.SUN.withAlpha(alpha)
        canvas.drawCircle(markX.value, markY.value, 9f, ring)
    }

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.waysTop) return null
        if (y > shelf - 20f) return tray.grip(x)
        if (y < TOP - 30f) return null
        return object : Grip() {
            init {
                nearest(x, y)
            }

            override fun drag(x: Float, y: Float, dx: Float, dy: Float) = nearest(x, y)
        }
    }

    private fun nearest(x: Float, y: Float) {
        if (y < shelf - 90f) choose(pins.minByOrNull { hypot(it.x - x, it.y - y) })
    }

    private companion object {
        const val TOP = 216f

        /** The line the map grows and shrinks around. */
        const val MIDDLE = 540f
        const val STAMP = 25f
    }
}
