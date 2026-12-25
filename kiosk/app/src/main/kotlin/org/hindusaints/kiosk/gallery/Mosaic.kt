package org.hindusaints.kiosk.gallery

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Stage
import kotlin.concurrent.thread
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * The saint on the resting screen turns out to be one of many: the view draws back until all of them
 * together are a picture of the Guru or a deity, and the name of the museum appears above it.
 */
class Mosaic(private val stage: Stage) {
    private class Sheet(val name: String, val saint: Saint, val picture: Bitmap, val flight: Flight)

    private var sheet: Sheet? = null

    /** The saint a picture is being fetched for, or was looked for in vain. */
    private var asked: Saint? = null

    /** Names of the pictures, the one shown longest ago first. */
    private val turns by lazy { ArrayDeque(stage.art.mosaics.keys.shuffled()) }

    /** Seconds since the saint began to turn into a picture, or less than nothing. */
    private var time = -1f
    val running get() = time >= 0f

    private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
    private val print = Paint(Paint.FILTER_BITMAP_FLAG).apply { colorFilter = ColorMatrixColorFilter(inks()) }
    private val part = Rect()
    private val area = RectF()
    private val upright = Type.serif(SIZE, NIGHT)
    private val leaning = Type.italic(SIZE, NIGHT)

    /** Fetches the picture this saint will be part of, while their cover is still on the screen. */
    fun prepare(saint: Saint) {
        if (asked === saint) return
        asked = saint
        sheet = null
        val name = turns.firstOrNull { stage.art.mosaics[it]?.containsKey(saint.id) == true } ?: return
        val spot = stage.art.mosaics.getValue(name).getValue(saint.id)
        thread(name = "mosaic", priority = Thread.MIN_PRIORITY) {
            val picture = stage.art.mosaic(name) ?: return@thread
            stage.post { if (asked === saint) sheet = Sheet(name, saint, picture, Flight(picture.width.toFloat(), picture.height.toFloat(), spot[0], spot[1], spot[2], Screen.WIDTH, Screen.height)) }
        }
    }

    /** Gives false when there is no picture for this saint, or it is not there yet. */
    fun begin(saint: Saint): Boolean {
        val sheet = sheet?.takeIf { it.saint === saint } ?: return false
        turns.remove(sheet.name)
        turns.addLast(sheet.name)
        time = 0f
        return true
    }

    /** Hides everything behind it. */
    val covers get() = time in APPEAR..LAST

    /** Moves on. Gives true once, when the next cover can take its place behind the picture. */
    fun step(): Boolean {
        val before = time
        time += Frame.step
        val still = time in APPEAR..SET_OFF || time in SET_OFF + TRAVEL..LAST && time > TITLED
        if (still) Frame.drift() else Frame.wake()
        if (time > LAST + LEAVE) end()
        return before <= LAST && (time > LAST || time < 0f)
    }

    /** The picture is large, so it is let go as soon as nobody sees it. */
    fun end() {
        time = -1f
        sheet = null
        asked = null
    }

    fun draw(canvas: Canvas, alpha: Float) {
        val sheet = sheet ?: return
        if (time < 0f) return
        val seen = alpha * ramp(time, 0f, APPEAR) * (1f - ramp(time, LAST, LAST + LEAVE))
        if (seen <= 0.004f) return
        val flight = sheet.flight
        flight.at(Ease.inOut(((time - SET_OFF) / TRAVEL).coerceIn(0f, 1f)))
        canvas.save()
        canvas.clipRect(0f, 0f, Screen.WIDTH, Screen.height)
        val portrait = stage.images.get(Look.HERO, sheet.saint.portrait, urgent = true)
        // Close by, the saint's own picture is sharp. Further away it settles into its place among the others.
        val near = if (portrait == null) 0f else ramp(flight.scale / flight.nearest, 0.22f, 0.9f)
        if (near < 1f) {
            paint.alpha = (255 * seen).toInt()
            area.set(flight.x, flight.y, flight.x + flight.scale * sheet.picture.width, flight.y + flight.scale * sheet.picture.height)
            canvas.drawBitmap(sheet.picture, null, area, paint)
        }
        if (portrait != null && near > 0f) {
            val wide = min(portrait.width.toFloat(), portrait.height / SHAPE)
            val left = (portrait.width - wide) / 2
            part.set(left.toInt(), 0, (left + wide).toInt(), (wide * SHAPE).toInt())
            print.alpha = (255 * seen * near).toInt()
            area.set(flight.spotX, flight.spotY, flight.spotX + flight.spotWide, flight.spotY + flight.spotWide * SHAPE)
            canvas.drawBitmap(portrait, part, area, print)
        }
        drawTitle(canvas, seen)
        canvas.restore()
    }

    /** The name of the museum is a name, so it is the same in every language. */
    private fun drawTitle(canvas: Canvas, seen: Float) {
        val alpha = seen * ramp(time, TITLE, TITLED)
        if (alpha <= 0.004f) return
        val size = upright.fit(FIRST, Screen.WIDTH - 2 * Screen.EDGE, SIZE).textSize
        val rise = 14f * (1f - ramp(time, TITLE, TITLED))
        canvas.drawText(FIRST, Screen.EDGE, 196f + rise, upright.apply { color = NIGHT.withAlpha(alpha) })
        canvas.drawText(SECOND, Screen.EDGE, 196f + size + rise, leaning.apply {
            textSize = size
            color = NIGHT.withAlpha(alpha)
        })
    }

    /** Dark becomes the blue ink and light the paper of the pictures. */
    private fun inks(): ColorMatrix {
        val rows = FloatArray(20)
        for ((row, shift) in intArrayOf(16, 8, 0).withIndex()) {
            val dark = (NIGHT shr shift and 0xFF).toFloat()
            val span = ((PAPER shr shift and 0xFF) - dark) / 255f
            rows[row * 5] = 0.299f * span
            rows[row * 5 + 1] = 0.587f * span
            rows[row * 5 + 2] = 0.114f * span
            rows[row * 5 + 4] = dark
        }
        rows[18] = 1f
        return ColorMatrix(rows)
    }

    private companion object {
        const val FIRST = "Saints of India"
        const val SECOND = "Museum"
        const val SIZE = 158f

        /** The two inks the pictures were printed in, besides the red. */
        const val NIGHT = 0xFF122B49.toInt()
        const val PAPER = 0xFFF3E6CD.toInt()

        /** Height of a portrait in a mosaic, as part of its width. */
        const val SHAPE = 4f / 3f

        // In seconds: the portrait is there, the view sets off and travels, the name begins and is there, all of it leaves.
        const val APPEAR = 0.9f
        const val SET_OFF = 1.8f
        const val TRAVEL = 9f
        const val TITLE = 9.4f
        const val TITLED = 11f
        const val LAST = 22f
        const val LEAVE = 1.2f
    }
}

/**
 * The way from one portrait, which fills the screen, back to the whole picture. It is one straight zoom,
 * equally fast to the eye all along, and never shows anything beyond the edge of the picture.
 */
class Flight(wide: Float, high: Float, private val left: Float, private val top: Float, private val width: Float, private val screenWide: Float, private val screenHigh: Float) {
    private val whole = max(screenWide / wide, screenHigh / high)

    /** The scale at which the portrait fills the screen. */
    val nearest = max(screenWide / width, screenHigh / (width * 4f / 3f))
    private val endX = wide / 2
    private val endY = high / 2
    private val startX = left + width / 2
    private val startY = top + width * 2f / 3f

    var scale = nearest
        private set
    var x = 0f
        private set
    var y = 0f
        private set

    /** [part] is 0 at the portrait and 1 at the whole picture. */
    fun at(part: Float) {
        scale = nearest * (whole / nearest).pow(part)
        val away = (1f / scale - 1f / nearest) / (1f / whole - 1f / nearest)
        x = screenWide / 2 - (startX + (endX - startX) * away) * scale
        y = screenHigh / 2 - (startY + (endY - startY) * away) * scale
    }

    /** Where the portrait is on the screen now, and how wide. */
    val spotX get() = x + left * scale
    val spotY get() = y + top * scale
    val spotWide get() = width * scale
}
