package org.hindusaints.kiosk.scene

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel
import com.google.zxing.qrcode.encoder.Encoder
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.withAlpha

/** A link to take away on a phone. The screen itself never opens a browser. */
class Qr(address: String) {
    private val cells = Encoder.encode(address, ErrorCorrectionLevel.M, mapOf(EncodeHintType.CHARACTER_SET to "UTF-8")).matrix
    private val paint = Paint()
    private val area = RectF()

    fun draw(canvas: Canvas, x: Float, y: Float, size: Float, alpha: Float) {
        paint.isAntiAlias = true
        paint.color = Palette.CREAM.withAlpha(alpha)
        area.set(x, y, x + size, y + size)
        canvas.drawRoundRect(area, 22f, 22f, paint)
        paint.isAntiAlias = false
        paint.color = Palette.INK.withAlpha(alpha)
        // The code needs a quiet border of four cells to be read from a distance.
        val cell = size / (cells.width + 8)
        for (row in 0 until cells.height) {
            var column = 0
            while (column < cells.width) {
                if (cells.get(column, row).toInt() == 0) {
                    column += 1
                    continue
                }
                val start = column
                while (column < cells.width && cells.get(column, row).toInt() == 1) column += 1
                canvas.drawRect(x + (start + 4) * cell, y + (row + 4) * cell, x + (column + 4) * cell, y + (row + 5) * cell, paint)
            }
        }
    }
}
