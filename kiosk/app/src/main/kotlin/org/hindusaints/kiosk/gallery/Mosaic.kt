package org.hindusaints.kiosk.gallery

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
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
 *
 * The portrait on the cover is the portrait in the picture. It never jumps or gives way to another one: while the
 * view already draws back, its colours turn into ink, and the colour of the cover clears like a mist, with all the others behind it.
 */
class Mosaic(private val stage: Stage, private val poster: Poster) {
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
    private val print = Paint(Paint.FILTER_BITMAP_FLAG)
    private val inks = ColorMatrixColorFilter(inks())
    private val area = RectF()
    private val upright = Type.serif(SIZE, NIGHT)
    private val leaning = Type.italic(SIZE, NIGHT)

    /** Fetches the picture this saint will be part of, while their cover is still on the screen. */
    fun prepare(saint: Saint) {
        if (asked === saint) return
        asked = saint
        sheet = null
        val (name, flight) = find(saint) ?: return
        thread(name = "mosaic", priority = Thread.MIN_PRIORITY) {
            val picture = stage.art.mosaic(name) ?: return@thread
            stage.post { if (asked === saint) sheet = Sheet(name, saint, picture, flight) }
        }
    }

    /** There is a picture this saint can turn into. */
    fun has(saint: Saint) = find(saint) != null

    /** The picture whose turn it is among those that show this saint, and the way back from the cover to it. */
    private fun find(saint: Saint): Pair<String, Flight>? {
        val start = RectF().also(stage.printer.cover(saint)::placeResting)
        // The part of the portrait the picture shows, where the cover has it on the screen.
        val wide = min(start.width(), start.height() / SHAPE)
        val left = start.centerX() - wide / 2
        for (name in turns) {
            val spot = stage.art.mosaics[name]?.get(saint.id) ?: continue
            val flight = Flight(SHEET_WIDE, SHEET_HIGH, spot[0], spot[1], spot[2], left, start.top, wide, Screen.WIDTH, Screen.height)
            if (flight.inside) return name to flight
        }
        return null
    }

    /** Gives false when there is no picture for this saint, or it is not there yet. */
    fun begin(saint: Saint): Boolean {
        val sheet = sheet?.takeIf { it.saint === saint } ?: return false
        turns.remove(sheet.name)
        turns.addLast(sheet.name)
        time = 0f
        return true
    }

    /** Hides everything behind it. It draws the cover it begins with by itself. */
    val covers get() = time in 0f..LAST

    /** Moves on. Gives true once, when the next cover can take its place behind the picture. */
    fun step(): Boolean {
        val before = time
        time += Frame.step
        val still = time in SET_OFF + TRAVEL..LAST && time > TITLED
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
        val seen = alpha * (1f - ramp(time, LAST, LAST + LEAVE))
        if (seen <= 0.004f) return
        val flight = sheet.flight
        flight.at(Ease.inOut(((time - SET_OFF) / TRAVEL).coerceIn(0f, 1f)))
        canvas.save()
        canvas.clipRect(0f, 0f, Screen.WIDTH, Screen.height)
        val cover = stage.printer.cover(sheet.saint)
        paint.alpha = (255 * seen).toInt()
        area.set(flight.x, flight.y, flight.x + flight.scale * SHEET_WIDE, flight.y + flight.scale * SHEET_HIGH)
        canvas.drawBitmap(sheet.picture, null, area, paint)
        // The colour of the cover becomes clear where it is, like a mist, and the others are behind it.
        val mist = 1f - ramp(time, CLEARING, CLEAR)
        if (mist > 0f) canvas.drawColor(cover.ground.color.withAlpha(seen * mist))
        val portrait = stage.images.get(Look.HERO, sheet.saint.portrait, urgent = true)
        // Close by, the saint's own picture is sharp. Further away it settles into its place among the others.
        val near = if (portrait == null) 0f else ramp(flight.scale / flight.nearest, 0.22f, 0.8f)
        if (portrait != null && near > 0f) {
            val ink = ramp(time, SET_OFF, INKED)
            canvas.save()
            follow(canvas, flight)
            cover.placeResting(area)
            // The cover shows a little more to the left and right than the picture has room for.
            val side = (area.width() - flight.spotWide * flight.nearest / flight.scale) / 2 * ink
            canvas.clipRect(area.left + side, area.top, area.right - side, area.top + flight.spotWide * SHAPE * flight.nearest / flight.scale)
            if (ink < 1f) {
                print.colorFilter = cover.print.filter
                print.alpha = (255 * seen * near).toInt()
                canvas.drawBitmap(portrait, null, area, print)
            }
            if (ink > 0f) {
                print.colorFilter = inks
                print.alpha = (255 * seen * near * ink).toInt()
                canvas.drawBitmap(portrait, null, area, print)
            }
            if (mist > 0f) cover.drawRestingVeils(canvas, Screen.height, seen * mist)
            canvas.restore()
        }
        if (time < SILENT && alpha >= 1f) poster.draw(canvas, sheet.saint, 0f, 0f, Screen.WIDTH, Screen.height, 1f, 1f, 1f - ramp(time, 0f, SILENT), picture = false)
        drawTitle(canvas, seen)
        canvas.restore()
    }

    /** From where things lay when the view set off to where they are now. */
    private fun follow(canvas: Canvas, flight: Flight) {
        val by = flight.scale / flight.nearest
        canvas.translate(flight.x - flight.startX * by, flight.y - flight.startY * by)
        canvas.scale(by, by)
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

        /** The size of every picture in the folder. */
        const val SHEET_WIDE = 2160f
        const val SHEET_HIGH = 3840f

        // In seconds: the words are gone, the view sets off and travels, the portrait is in ink, the colour of
        // the cover begins to clear and is gone, the name begins and is there, all of it leaves.
        const val SILENT = 0.8f
        const val SET_OFF = 0.3f
        const val TRAVEL = 10f
        const val INKED = 2.4f
        const val CLEARING = 0.6f
        const val CLEAR = 3.2f
        const val TITLE = 9.4f
        const val TITLED = 11f
        const val LAST = 22f
        const val LEAVE = 1.2f
    }
}

/**
 * The way from one portrait, where the cover has it on the screen, back to the whole picture. It is one straight zoom,
 * equally fast to the eye all along. When it is [inside], it never shows anything beyond the edge of the picture.
 */
class Flight(private val wide: Float, private val high: Float, private val left: Float, private val top: Float, private val width: Float, fromLeft: Float, fromTop: Float, fromWide: Float, private val screenWide: Float, private val screenHigh: Float) {
    private val whole = max(screenWide / wide, screenHigh / high)

    /** The scale at which the portrait is as large as on the cover, and where the picture then lies. */
    val nearest = fromWide / width
    val startX = fromLeft - left * nearest
    val startY = fromTop - top * nearest
    private val endX = (screenWide - wide * whole) / 2
    private val endY = (screenHigh - high * whole) / 2

    /** The picture fills the screen from the beginning. It then does all the way, because every edge moves in one direction. */
    val inside get() = startX <= 0.5f && startY <= 0.5f && startX + wide * nearest >= screenWide - 0.5f && startY + high * nearest >= screenHigh - 0.5f

    var scale = nearest
        private set
    var x = startX
        private set
    var y = startY
        private set

    /** [part] is 0 at the portrait and 1 at the whole picture. */
    fun at(part: Float) {
        scale = nearest * (whole / nearest).pow(part)
        val away = (nearest - scale) / (nearest - whole)
        x = startX + (endX - startX) * away
        y = startY + (endY - startY) * away
    }

    /** Where the portrait is on the screen now, and how wide. */
    val spotX get() = x + left * scale
    val spotY get() = y + top * scale
    val spotWide get() = width * scale
}
