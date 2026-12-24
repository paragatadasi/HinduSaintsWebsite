package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.content.Place
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Heading
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Scroll
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Look
import kotlin.math.abs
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
    private val shelf get() = Screen.waysTop - 30f - COVER * Atlas.SHAPE
    private val size get() = min(1.06f, (shelf - 96f - TOP) / map.height)

    private val map = gallery.stage.art.map
    private val pins = archive.places.map { Pin(it, map.x(it.longitude), map.y(it.latitude)) }

    /** Where each saint waits on the map. */
    private val homes = arrayOfNulls<Pin>(saints.size)
    private val seat = IntArray(saints.size)

    private var chosen: Pin? = null
    private var row = emptyList<Int>()
    private val rowAt = IntArray(saints.size) { -1 }
    private val scroll = Scroll(gallery.stage.context, sideways = true)
    private var name: TextBlock? = null
    private var count = ""

    /** The mark that jumps from place to place. */
    private val markX = Spring(0f, 24f, 0.1f)
    private val markY = Spring(0f, 24f, 0.1f)

    private val title = Heading("Across", "India")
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
        val before = row
        chosen = pin
        before.forEach { rowAt[it] = -1 }
        row = pin.place.saints.map { it.index }
        row.forEachIndexed { index, saint -> rowAt[saint] = index }
        scroll.max = (row.size * PITCH - (PITCH - COVER) + 2 * Screen.EDGE - Screen.WIDTH).coerceAtLeast(0f)
        scroll.jumpTo(0f)
        name = fittingText(pin.place.name, 760f, 66f, 44f, 1) { Type.serif(it) }
        count = if (row.size == 1) "1 saint" else "${row.size} saints"
        if (animate) {
            before.forEach { if (rowAt[it] < 0) gallery.move(it, 300f) }
            row.forEachIndexed { index, saint -> gallery.move(saint, 360f, min(index, 6) * 14f) }
            markX.to(pin.x)
            markY.to(pin.y)
            gallery.stage.tick(pin.place.index)
        }
        row.take(6).forEach { gallery.stage.images.get(Look.SMALL, saints[it].id) }
        Frame.wake()
    }

    override fun step() = scroll.step()

    override fun place(saint: Int, spot: Spot) {
        val at = rowAt[saint]
        if (at >= 0) return spot.set(Screen.EDGE + at * PITCH + COVER / 2 - scroll.position, shelf + COVER * Atlas.SHAPE / 2, COVER)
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
        canvas.drawText("Slide a finger over the map", Screen.EDGE + 2f, 190f, hint.apply { color = Palette.SOFT.withAlpha(alpha) })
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
        if (y > shelf - 20f) return Row(x)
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

    /** The covers of one place, which can be pushed along. */
    private inner class Row(x: Float) : Grip() {
        private val touched = if (scroll.moving) null else row.getOrNull(((x + scroll.position - Screen.EDGE) / PITCH).toInt())?.let { saints[it] }
        private var thrown = false

        init {
            scroll.hold()
            touched?.let { gallery.stage.images.get(Look.HERO, it.portrait, urgent = true) }
        }

        override fun drag(x: Float, y: Float, dx: Float, dy: Float) = scroll.drag(-dx)

        override fun release(vx: Float, vy: Float) {
            thrown = true
            if (abs(vx) > abs(vy)) scroll.release(-vx) else scroll.letGo()
        }

        override fun tap(x: Float, y: Float) {
            touched?.let { gallery.open(it, gallery.origin(it)) }
        }

        override fun end() {
            if (!thrown) scroll.letGo()
        }
    }

    private companion object {
        const val TOP = 216f

        /** The line the map grows and shrinks around. */
        const val MIDDLE = 540f
        const val STAMP = 25f
        const val COVER = 206f
        const val PITCH = 222f
    }
}
