package org.hindusaints.kiosk.image

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.os.Build
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Library
import org.hindusaints.kiosk.content.Role
import org.hindusaints.kiosk.content.fileOf
import org.hindusaints.kiosk.content.keyOf
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import kotlin.math.ceil

/**
 * Every saint as a stamp: the face alone, printed in the colour of its cover. They share one picture, and
 * from Android 10 the whole crowd goes to the graphics chip in a single call; before that it is one small
 * call for each.
 */
class Atlas private constructor(private val bitmap: Bitmap, private val wide: Int, private val high: Int, private val columns: Int, val prints: List<Print>) {
    private val source = Rect()
    private val target = RectF()

    private var gathered = 0
    private var corners = FloatArray(0)
    private var cuts = FloatArray(0)
    private var tints = IntArray(0)
    private var triangles = ShortArray(0)
    private val crowd = Paint(Paint.FILTER_BITMAP_FLAG).apply { shader = BitmapShader(bitmap, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP) }
    private val single = Paint(Paint.FILTER_BITMAP_FLAG)

    /** Adds a stamp around [x], [y] to the crowd that [flush] draws. */
    fun add(canvas: Canvas, index: Int, x: Float, y: Float, width: Float, alpha: Float) {
        if (!TOGETHER) return draw(canvas, index, x, y, width, alpha)
        if (gathered * 8 == corners.size) grow()
        val at = gathered * 8
        val left = x - width / 2
        val top = y - width * SHAPE / 2
        put(corners, at, left, top, left + width, top + width * SHAPE)
        val cutLeft = (index % columns * wide + PADDING).toFloat()
        val cutTop = (index / columns * high + PADDING).toFloat()
        put(cuts, at, cutLeft, cutTop, cutLeft + wide - 2 * PADDING, cutTop + high - 2 * PADDING)
        tints.fill(((255 * alpha).toInt() shl 24) or 0xFFFFFF, gathered * 4, gathered * 4 + 4)
        gathered += 1
    }

    private fun put(into: FloatArray, at: Int, left: Float, top: Float, right: Float, bottom: Float) {
        into[at] = left
        into[at + 1] = top
        into[at + 2] = right
        into[at + 3] = top
        into[at + 4] = right
        into[at + 5] = bottom
        into[at + 6] = left
        into[at + 7] = bottom
    }

    fun flush(canvas: Canvas) {
        if (gathered == 0) return
        canvas.drawVertices(Canvas.VertexMode.TRIANGLES, gathered * 8, corners, 0, cuts, 0, tints, 0, triangles, 0, gathered * 6, crowd)
        gathered = 0
    }

    private fun grow() {
        val room = if (gathered == 0) prints.size + 60 else gathered * 2
        corners = corners.copyOf(room * 8)
        cuts = cuts.copyOf(room * 8)
        tints = tints.copyOf(room * 4)
        triangles = ShortArray(room * 6) { (it / 6 * 4 + CORNERS[it % 6]).toShort() }
    }

    /** One stamp by itself, around [x], [y]. */
    fun draw(canvas: Canvas, index: Int, x: Float, y: Float, width: Float, alpha: Float = 1f) {
        val half = width / 2
        draw(canvas, index, x - half, y - half * SHAPE, x + half, y + half * SHAPE, alpha)
    }

    fun draw(canvas: Canvas, index: Int, left: Float, top: Float, right: Float, bottom: Float, alpha: Float) {
        if (alpha <= 0.004f) return
        val cutLeft = index % columns * wide + PADDING
        val cutTop = index / columns * high + PADDING
        source.set(cutLeft, cutTop, cutLeft + wide - 2 * PADDING, cutTop + high - 2 * PADDING)
        target.set(left, top, right, bottom)
        single.alpha = (255 * alpha).toInt()
        canvas.drawBitmap(bitmap, source, target, single)
    }

    companion object {
        /** A stamp has the shape of a cover. */
        const val SHAPE = Cover.HIGH / Cover.WIDE
        private val TOGETHER = Build.VERSION.SDK_INT >= 29
        private val CORNERS = intArrayOf(0, 1, 2, 0, 2, 3)
        private const val PADDING = 2
        private const val WIDEST = 2048
        private const val SAMPLE = 25

        /** Takes a moment, so it belongs on a background thread. While at it, it decides how each portrait is printed. */
        fun build(archive: Archive, library: Library): Atlas {
            val inner = if (Screen.scale > 1.5f) 150 else 100
            val wide = inner + 2 * PADDING
            val high = (inner * SHAPE).toInt() + 2 * PADDING
            val columns = WIDEST / wide
            val rows = ceil(archive.saints.size / columns.toFloat()).toInt().coerceAtLeast(1)
            val bitmap = Bitmap.createBitmap(columns * wide, rows * high, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bitmap)
            val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG)
            val round = Paint(Paint.ANTI_ALIAS_FLAG)
            val pixels = IntArray(SAMPLE * SAMPLE)
            val cell = Rect()
            val cut = Rect()
            val prints = archive.saints.map { saint ->
                cell.set(saint.index % columns * wide, saint.index / columns * high, 0, 0)
                cell.right = cell.left + wide
                cell.bottom = cell.top + high
                val face = saint.portrait?.let { src -> runCatching { library.open(fileOf(Role.FACE, src))?.use(BitmapFactory::decodeStream) }.getOrNull() }
                if (face == null) {
                    // Nobody has a picture of this saint yet. The sun stands in for it.
                    paint.color = Ground.PARCHMENT.color
                    canvas.drawRect(cell, paint)
                    round.color = Palette.SUN
                    canvas.drawCircle(cell.exactCenterX(), cell.exactCenterY(), inner * 0.27f, round)
                    return@map Print(Ground.PARCHMENT, false)
                }
                for (index in pixels.indices) pixels[index] = face.getPixel((index % SAMPLE * 2 + 1) * face.width / (2 * SAMPLE), (index / SAMPLE * 2 + 1) * face.height / (2 * SAMPLE))
                val print = Print.of(pixels, SAMPLE, keyOf(saint.portrait).take(4).toInt(16))
                val spare = ((face.width - face.height / SHAPE) / 2).toInt().coerceAtLeast(0)
                cut.set(spare, 0, face.width - spare, face.height)
                paint.colorFilter = print.ground.tone
                canvas.drawBitmap(face, cut, cell, paint)
                paint.colorFilter = null
                face.recycle()
                print
            }
            // Straight into graphics memory where that is possible, which frees the copy in the app's own.
            val kept = if (Images.HARDWARE) bitmap.copy(Bitmap.Config.HARDWARE, false)?.also { bitmap.recycle() } ?: bitmap else bitmap
            kept.prepareToDraw()
            return Atlas(kept, wide, high, columns, prints)
        }
    }
}
