package org.hindusaints.kiosk.scene

import android.graphics.Canvas
import android.graphics.Paint
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel
import com.google.zxing.qrcode.encoder.Encoder
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.withAlpha

/** A link to take away on a phone. The screen itself never opens a browser. */
class Qr(address: String) {
    private val cells = Encoder.encode(address, ErrorCorrectionLevel.M, mapOf(EncodeHintType.CHARACTER_SET to "UTF-8")).matrix
    private val paint = Paint()

    /** The paper around it is the quiet border a camera needs. */
    fun draw(canvas: Canvas, x: Float, y: Float, size: Float, alpha: Float) {
        paint.color = Palette.INK.withAlpha(alpha)
        val cell = size / cells.width
        for (row in 0 until cells.height) {
            var column = 0
            while (column < cells.width) {
                if (cells.get(column, row).toInt() == 0) {
                    column += 1
                    continue
                }
                val start = column
                while (column < cells.width && cells.get(column, row).toInt() == 1) column += 1
                canvas.drawRect(x + start * cell, y + row * cell, x + column * cell, y + (row + 1) * cell, paint)
            }
        }
    }
}
