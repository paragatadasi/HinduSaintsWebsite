package org.hindusaints.kiosk.sky

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import org.hindusaints.kiosk.content.Place
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Look
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * India as a map of lights. A finger on the map works like a lamp: the nearest place answers at
 * once and its saints come forward to a tray at hand height.
 */
class Places(sky: Sky) : Arrangement(sky) {
    private inner class Pin(val place: Place, private val east: Float, private val south: Float) {
        val x get() = TIP + (east - TIP) * size
        val y get() = TOP + south * size
    }

    /** The tray sits right above the ways to explore, and the map takes the room that is left. */
    private val shelf get() = Screen.modesTop - TRAY
    private val size get() = min(1f, (shelf - TOP) / 986f)

    private val map = sky.stage.art.map
    private val pins = archive.places.map { Pin(it, map.x(it.longitude), map.y(it.latitude)) }

    /** Where each saint waits on the map: beside the place they are best known for. */
    private val homes = arrayOfNulls<Pin>(saints.size)
    private val seat = IntArray(saints.size)

    private var chosen: Pin? = null
    private var tray = emptyList<Int>()
    private val trayAt = IntArray(saints.size) { -1 }
    private var trayRadius = 60f
    private var heading: TextBlock? = null
    private var count: TextBlock? = null

    private val picture = Paint(Paint.FILTER_BITMAP_FLAG)
    private val light = Paint(Paint.FILTER_BITMAP_FLAG).apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.ADD) }
    private val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 2.4f
    }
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
    }

    private fun choose(pin: Pin?, animate: Boolean = true) {
        if (pin == null || pin === chosen) return
        val before = tray
        chosen = pin
        before.forEach { trayAt[it] = -1 }
        tray = pin.place.saints.map { it.index }.take(MOST)
        tray.forEachIndexed { index, saint -> trayAt[saint] = index }
        val columns = columns()
        trayRadius = if (rows() == 1) min(88f, 1000f / columns * 0.42f) else 50f
        heading = fittingText(pin.place.name, 560f, 86f, 54f, 1) { Type.display(it) }
        count = TextBlock(if (pin.place.saints.size == 1) "1 saint" else "${pin.place.saints.size} saints", Type.body(30f, Palette.BRIGHT), 400f, 1)
        if (animate) {
            before.forEach { if (trayAt[it] < 0) sky.move(it, 420f) }
            tray.forEachIndexed { index, saint -> sky.move(saint, 460f, index * 14f) }
        }
        tray.forEach { sky.stage.images.get(Look.SILVER, saints[it].portrait) }
        Frame.wake()
    }

    private fun rows() = if (tray.size > 7) 2 else 1
    private fun columns() = if (rows() == 1) maxOf(tray.size, 6) else (tray.size + 1) / 2

    override fun place(saint: Int, spot: Spot) {
        val inTray = trayAt[saint]
        if (inTray >= 0) {
            val columns = columns()
            val row = inTray / columns
            val inRow = if (row == rows() - 1) tray.size - row * columns else columns
            val pitch = min(1036f / columns, 196f)
            val column = inTray % columns
            val middle = shelf + if (rows() == 1) 126f else 52f + row * 149f
            spot.set(540f + (column - (inRow - 1) / 2f) * pitch, middle, trayRadius, 1f, 1f)
            return
        }
        val home = homes[saint] ?: return rest(saint, spot, 0.35f)
        // Seeds in a sunflower: many saints of one place stay close without covering each other.
        val turn = seat[saint] * 2.39996f
        val far = 15f * sqrt(seat[saint] + 0.35f)
        spot.set(home.x + cos(turn) * far, home.y + sin(turn) * far, 13.5f)
    }

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        Sky.title(canvas, "Across India", "Slide a finger over the map", alpha)
        sky.stage.art.india?.let {
            picture.alpha = (255 * alpha).toInt()
            area.set(TIP - TIP * size, TOP, TIP + (map.width - TIP) * size, TOP + map.height * size)
            canvas.drawBitmap(it, null, area, picture)
        }
        val pin = chosen ?: return
        val pulse = 0.5f + 0.5f * sin(sky.breath * 3.2).toFloat()
        light.alpha = (255 * alpha * (0.62f + 0.2f * pulse)).toInt()
        area.set(pin.x - 120f, pin.y - 120f, pin.x + 120f, pin.y + 120f)
        canvas.drawBitmap(sky.stage.art.glow, null, area, light)
        ring.color = Palette.BRIGHT.withAlpha(alpha * 0.9f)
        canvas.drawCircle(pin.x, pin.y, 34f + 5f * pulse, ring)
        Frame.drift()

        val title = heading ?: return
        title.draw(canvas, 452f, shelf - 142f, alpha)
        count?.draw(canvas, 456f, shelf - 142f + title.height + 2f, alpha)
    }

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.modesTop) return null
        if (y > shelf - 24f) {
            val touched = tray.minByOrNull { hypot(sky.spot(it).x - x, sky.spot(it).y - y) } ?: return null
            if (hypot(sky.spot(touched).x - x, sky.spot(touched).y - y) > trayRadius + 40f) return null
            sky.stage.images.get(Look.HERO, saints[touched].portrait, urgent = true)
            return object : Grip() {
                override fun tap(x: Float, y: Float) = sky.open(touched, sky.origin(touched))
            }
        }
        if (y < TOP - 40f) return null
        return object : Grip() {
            init {
                nearest(x, y)
            }

            override fun drag(x: Float, y: Float, dx: Float, dy: Float) = nearest(x, y)
        }
    }

    private fun nearest(x: Float, y: Float) = choose(pins.minByOrNull { hypot(it.x - x, it.y - y) })

    private companion object {
        const val TOP = 206f

        /** Height of the tray, and how far east the southern tip lies: the map shrinks towards it. */
        const val TRAY = 318f
        const val TIP = 400f
        const val MOST = 20
    }
}
