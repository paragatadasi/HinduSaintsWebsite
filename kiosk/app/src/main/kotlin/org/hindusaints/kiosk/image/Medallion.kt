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
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Library
import org.hindusaints.kiosk.content.Role
import org.hindusaints.kiosk.content.fileOf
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
 * All faces at small size in one picture. The whole archive on screen is then one batch for the
 * graphics chip instead of 254 separate ones.
 */
class Atlas private constructor(val bitmap: Bitmap, private val cell: Int, private val columns: Int, private val count: Int) {
    private val source = Rect()
    private val target = RectF()

    fun draw(canvas: Canvas, index: Int, x: Float, y: Float, radius: Float, paint: Paint) {
        val left = index % columns * cell + PADDING
        val top = index / columns * cell + PADDING
        source.set(left, top, left + cell - 2 * PADDING, top + cell - 2 * PADDING)
        target.set(x - radius, y - radius, x + radius, y + radius)
        canvas.drawBitmap(bitmap, source, target, paint)
    }

    /** A saint as a point of light, from the same picture so it stays in the same batch. */
    fun light(canvas: Canvas, x: Float, y: Float, radius: Float, paint: Paint) = draw(canvas, count, x, y, radius, paint)

    companion object {
        private const val PADDING = 2
        private const val WIDEST = 2048

        fun build(archive: Archive, library: Library): Atlas {
            val cell = if (Screen.scale > 1.5f) 148 else 100
            val columns = WIDEST / cell
            val count = archive.saints.size
            val rows = ceil((count + 1) / columns.toFloat()).toInt()
            val bitmap = Bitmap.createBitmap(columns * cell, rows * cell, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bitmap)
            val options = BitmapFactory.Options().apply { inSampleSize = if (cell > 120) 1 else 2 }
            val radius = cell / 2f - PADDING
            fun centreX(index: Int) = index % columns * cell + cell / 2f
            fun centreY(index: Int) = index / columns * cell + cell / 2f
            for (saint in archive.saints) {
                val face = saint.portrait?.let { src -> runCatching { library.open(fileOf(Role.FACE, src))?.use { BitmapFactory.decodeStream(it, null, options) } }.getOrNull() } ?: continue
                Medallion.draw(canvas, face, centreX(saint.index), centreY(saint.index), radius, silver = true)
                face.recycle()
            }
            val light = Paint(Paint.ANTI_ALIAS_FLAG)
            light.shader = RadialGradient(centreX(count), centreY(count), radius, intArrayOf(0xFFFFF6DE.toInt(), 0xE0FFDD94.toInt(), 0x59F1B545, 0x00F1B545), floatArrayOf(0f, 0.16f, 0.42f, 1f), Shader.TileMode.CLAMP)
            canvas.drawCircle(centreX(count), centreY(count), radius, light)
            bitmap.setHasMipMap(true)
            bitmap.prepareToDraw()
            return Atlas(bitmap, cell, columns, count)
        }
    }
}
