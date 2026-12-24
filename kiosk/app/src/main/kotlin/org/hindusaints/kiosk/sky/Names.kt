package org.hindusaints.kiosk.sky

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.util.Log
import org.hindusaints.kiosk.BuildConfig
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.caption
import org.hindusaints.kiosk.core.withAlpha
import kotlin.math.ceil

/**
 * Every name, written once. Setting type is the most expensive thing the sky would do in a frame,
 * so the names are kept as pictures: one sheet for each width they appear in.
 */
class Names private constructor(private val sheets: List<Sheet>, private val scale: Float) {
    private class Sheet(val bitmap: Bitmap, val width: Float, val cellWide: Int, val cellHigh: Int, val columns: Int, val heights: FloatArray)

    private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
    private val source = Rect()
    private val target = RectF()

    /** Writes the name centred below a face, in the width that suits its size. */
    fun draw(canvas: Canvas, saint: Int, x: Float, y: Float, radius: Float, alpha: Float) {
        val sheet = sheets[if (radius > 70f) 0 else if (radius > 54f) 1 else 2]
        val left = saint % sheet.columns * sheet.cellWide
        val top = saint / sheet.columns * sheet.cellHigh
        val high = ceil(sheet.heights[saint] * scale).toInt().coerceAtMost(sheet.cellHigh)
        source.set(left, top, left + sheet.cellWide, top + high)
        val wide = sheet.cellWide / scale
        target.set(x - wide / 2, y, x + wide / 2, y + high / scale)
        paint.color = Palette.TEXT.withAlpha(alpha)
        canvas.drawBitmap(sheet.bitmap, source, target, paint)
    }

    companion object {
        private val WIDTHS = floatArrayOf(214f, 158f, 134f)
        private val SIZES = floatArrayOf(22.5f, 20f, 18f)
        private const val WIDEST = 2048

        /** Takes a moment, so it belongs on a background thread. */
        fun write(archive: Archive, scale: Float = Screen.scale) = Names(WIDTHS.indices.map { index ->
            val width = WIDTHS[index]
            val blocks = archive.saints.map { saint -> caption(saint.name, width, SIZES[index], 0.93f) }
            val cellWide = ceil(width * scale).toInt() + 2
            val cellHigh = ceil((blocks.maxOfOrNull { it.height } ?: 1f) * scale).toInt() + 2
            val columns = maxOf(1, WIDEST / cellWide)
            val rows = maxOf(1, ceil(blocks.size / columns.toFloat()).toInt())
            // Only the shape of the letters is kept; their colour is chosen when drawing.
            val bitmap = Bitmap.createBitmap(columns * cellWide, rows * cellHigh, Bitmap.Config.ALPHA_8)
            val canvas = Canvas(bitmap)
            blocks.forEachIndexed { saint, block ->
                canvas.save()
                canvas.translate((saint % columns * cellWide).toFloat() + 1f, (saint / columns * cellHigh).toFloat())
                canvas.scale(scale, scale)
                block.draw(canvas, 0f, 0f)
                canvas.restore()
            }
            bitmap.prepareToDraw()
            if (BuildConfig.DEBUG) Log.i("Kiosk", "Names ${width.toInt()} wide: ${blocks.count { it.cut }} cut, ${blocks.count { it.lines > 2 }} on three lines")
            Sheet(bitmap, width, cellWide, cellHigh, columns, FloatArray(blocks.size) { blocks[it].height })
        }, scale)
    }
}
