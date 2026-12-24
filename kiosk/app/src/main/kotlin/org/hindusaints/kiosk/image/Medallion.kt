package org.hindusaints.kiosk.image

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.SweepGradient
import android.os.Build
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Library
import org.hindusaints.kiosk.content.Role
import org.hindusaints.kiosk.content.fileOf
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import kotlin.math.ceil

/** Round portraits in a gold ring, painted once so that drawing one is a single textured square. */
object Medallion {
    const val LARGE = 236

    /** The picture reaches this far out of the medallion's radius; the ring takes the rest. */
    const val INNER = 0.93f

    fun make(face: Bitmap, size: Int, silver: Boolean): Bitmap {
        val made = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        draw(Canvas(made), face, size / 2f, size / 2f, size / 2f - 1f, silver)
        return made
    }

    fun draw(canvas: Canvas, face: Bitmap, x: Float, y: Float, radius: Float, silver: Boolean) {
        val inner = radius * INNER
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
        paint.shader = BitmapShader(face, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP).apply {
            setLocalMatrix(Matrix().apply {
                setScale(inner * 2 / face.width, inner * 2 / face.height)
                postTranslate(x - inner, y - inner)
            })
        }
        if (silver) paint.colorFilter = SILVER
        canvas.drawCircle(x, y, inner, paint)
        frame(canvas, x, y, radius)
    }

    /** A saint without a portrait yet: the emblem takes the place of the face. */
    fun drawEmblem(canvas: Canvas, emblem: Bitmap?, x: Float, y: Float, radius: Float) {
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
        paint.color = Palette.RAISED
        canvas.drawCircle(x, y, radius * INNER, paint)
        val half = radius * 0.72f
        if (emblem != null) canvas.drawBitmap(emblem, null, RectF(x - half, y - half, x + half, y + half), paint)
        frame(canvas, x, y, radius)
    }

    private fun frame(canvas: Canvas, x: Float, y: Float, radius: Float) {
        val inner = radius * INNER
        // A little shade at the rim sets the portrait into its ring.
        val shade = Paint(Paint.ANTI_ALIAS_FLAG)
        shade.shader = RadialGradient(x, y, inner, intArrayOf(0x00050914, 0x00050914, 0x8C050914.toInt()), floatArrayOf(0f, 0.72f, 1f), Shader.TileMode.CLAMP)
        canvas.drawCircle(x, y, inner, shade)

        val ring = Paint(Paint.ANTI_ALIAS_FLAG)
        ring.style = Paint.Style.STROKE
        ring.strokeWidth = radius * 0.05f
        ring.shader = SweepGradient(x, y, intArrayOf(0xFFB8732C.toInt(), 0xFF8E5520.toInt(), 0xFFF1B545.toInt(), 0xFFFFE3A0.toInt(), 0xFFF1B545.toInt(), 0xFFB8732C.toInt()), floatArrayOf(0f, 0.2f, 0.5f, 0.66f, 0.84f, 1f))
        canvas.drawCircle(x, y, radius - ring.strokeWidth / 2f, ring)
    }

    /** Grey with a trace of candlelight, as in the website's paintings. */
    private val SILVER = ColorMatrixColorFilter(ColorMatrix().apply {
        setSaturation(0f)
        postConcat(ColorMatrix(floatArrayOf(
            1.10f, 0f, 0f, 0f, -8f,
            0f, 1.05f, 0f, 0f, -9f,
            0f, 0f, 0.95f, 0f, -9f,
            0f, 0f, 0f, 1f, 0f
        )))
    })
}

/**
 * All faces at small size in one picture. From Android 10 the whole crowd then goes to the
 * graphics chip in a single call; before that it is one small call for each face.
 */
class Atlas private constructor(val bitmap: Bitmap, private val cell: Int, private val columns: Int, private val count: Int) {
    private val source = Rect()
    private val target = RectF()

    private var gathered = 0
    private var corners = FloatArray(0)
    private var cuts = FloatArray(0)
    private var tints = IntArray(0)
    private var triangles = ShortArray(0)
    private val crowd = Paint(Paint.FILTER_BITMAP_FLAG).apply { shader = BitmapShader(bitmap, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP) }
    private val single = Paint(Paint.FILTER_BITMAP_FLAG)

    /** Adds a face to the crowd that [flush] draws. */
    fun add(canvas: Canvas, index: Int, x: Float, y: Float, radius: Float, alpha: Float) {
        if (!TOGETHER) {
            single.alpha = (255 * alpha).toInt()
            draw(canvas, index, x, y, radius, single)
            return
        }
        if (gathered * 8 == corners.size) grow()
        val at = gathered * 8
        corners[at] = x - radius
        corners[at + 1] = y - radius
        corners[at + 2] = x + radius
        corners[at + 3] = y - radius
        corners[at + 4] = x + radius
        corners[at + 5] = y + radius
        corners[at + 6] = x - radius
        corners[at + 7] = y + radius
        val left = (index % columns * cell + PADDING).toFloat()
        val top = (index / columns * cell + PADDING).toFloat()
        val size = cell - 2 * PADDING
        cuts[at] = left
        cuts[at + 1] = top
        cuts[at + 2] = left + size
        cuts[at + 3] = top
        cuts[at + 4] = left + size
        cuts[at + 5] = top + size
        cuts[at + 6] = left
        cuts[at + 7] = top + size
        tints.fill(((255 * alpha).toInt() shl 24) or 0xFFFFFF, gathered * 4, gathered * 4 + 4)
        gathered += 1
    }

    /** A saint as a point of light, from the same picture so it stays in the same crowd. */
    fun addLight(canvas: Canvas, x: Float, y: Float, radius: Float, alpha: Float) = add(canvas, count, x, y, radius, alpha)

    fun flush(canvas: Canvas) {
        if (gathered == 0) return
        canvas.drawVertices(Canvas.VertexMode.TRIANGLES, gathered * 8, corners, 0, cuts, 0, tints, 0, triangles, 0, gathered * 6, crowd)
        gathered = 0
    }

    private fun grow() {
        val room = if (gathered == 0) count + 60 else gathered * 2
        corners = corners.copyOf(room * 8)
        cuts = cuts.copyOf(room * 8)
        tints = tints.copyOf(room * 4)
        triangles = ShortArray(room * 6) { (it / 6 * 4 + CORNERS[it % 6]).toShort() }
    }

    fun draw(canvas: Canvas, index: Int, x: Float, y: Float, radius: Float, paint: Paint) {
        val left = index % columns * cell + PADDING
        val top = index / columns * cell + PADDING
        source.set(left, top, left + cell - 2 * PADDING, top + cell - 2 * PADDING)
        target.set(x - radius, y - radius, x + radius, y + radius)
        canvas.drawBitmap(bitmap, source, target, paint)
    }

    companion object {
        private val TOGETHER = Build.VERSION.SDK_INT >= 29
        private val CORNERS = intArrayOf(0, 1, 2, 0, 2, 3)
        private const val PADDING = 2
        private const val WIDEST = 2048

        fun build(archive: Archive, library: Library, art: Art): Atlas {
            val cell = if (Screen.scale > 1.5f) 148 else 100
            val columns = WIDEST / cell
            val count = archive.saints.size
            val rows = ceil((count + 1) / columns.toFloat()).toInt()
            val bitmap = Bitmap.createBitmap(columns * cell, rows * cell, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bitmap)
            val options = BitmapFactory.Options().apply { inSampleSize = if (cell > 120) 1 else 2 }
            val radius = cell / 2f - PADDING
            val emblem by lazy { art.readEmblem() }
            fun centreX(index: Int) = index % columns * cell + cell / 2f
            fun centreY(index: Int) = index / columns * cell + cell / 2f
            for (saint in archive.saints) {
                val face = saint.portrait?.let { src -> runCatching { library.open(fileOf(Role.FACE, src))?.use { BitmapFactory.decodeStream(it, null, options) } }.getOrNull() }
                if (face == null) {
                    Medallion.drawEmblem(canvas, emblem, centreX(saint.index), centreY(saint.index), radius)
                } else {
                    Medallion.draw(canvas, face, centreX(saint.index), centreY(saint.index), radius, silver = true)
                    face.recycle()
                }
            }
            val light = Paint(Paint.ANTI_ALIAS_FLAG)
            light.shader = RadialGradient(centreX(count), centreY(count), radius, intArrayOf(0xFFFFF6DE.toInt(), 0xE0FFDD94.toInt(), 0x59F1B545, 0x00F1B545), floatArrayOf(0f, 0.16f, 0.42f, 1f), Shader.TileMode.CLAMP)
            canvas.drawCircle(centreX(count), centreY(count), radius, light)
            // Straight into graphics memory where that is possible, which frees the copy in the app's own.
            val kept = if (Images.HARDWARE) bitmap.copy(Bitmap.Config.HARDWARE, false)?.also { bitmap.recycle() } ?: bitmap else bitmap
            kept.prepareToDraw()
            return Atlas(kept, cell, columns, count)
        }
    }
}
