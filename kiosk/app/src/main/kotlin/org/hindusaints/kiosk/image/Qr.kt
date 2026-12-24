package org.hindusaints.kiosk.image

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel
import com.google.zxing.qrcode.encoder.Encoder
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.withAlpha

/** A link to take away on a phone. The screen itself never opens a browser. */
class Qr(private val images: Images, private val address: String) {
    // Newer versions of Android smooth every picture unless told otherwise, and a camera wants sharp edges.
    private val paint = Paint().apply { isFilterBitmap = false }
    private val area = RectF()

    /** The paper around it is the quiet border a camera needs. Returns false while the code is still being made. */
    fun draw(canvas: Canvas, x: Float, y: Float, size: Float, alpha: Float = 1f): Boolean {
        val code = images.get(Look.CODE, address) ?: return false
        paint.color = Palette.INK.withAlpha(alpha)
        area.set(x, y, x + size, y + size)
        canvas.drawBitmap(code, null, area, paint)
        return true
    }

    companion object {
        /** One pixel for every cell. Drawn larger without smoothing, it stays sharp. */
        fun print(address: String): Bitmap {
            val cells = Encoder.encode(address, ErrorCorrectionLevel.M, mapOf(EncodeHintType.CHARACTER_SET to "UTF-8")).matrix
            val made = Bitmap.createBitmap(cells.width, cells.height, Bitmap.Config.ALPHA_8)
            for (y in 0 until cells.height) for (x in 0 until cells.width) if (cells.get(x, y).toInt() == 1) made.setPixel(x, y, Color.BLACK)
            return made
        }
    }
}
