package org.hindusaints.kiosk.scene

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.core.withAlpha

/** Draws a page of a story or its cover. They have square corners, so this is always one simple call. */
class Picture {
    private val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)

    fun draw(canvas: Canvas, bitmap: Bitmap, area: RectF, alpha: Float = 1f) {
        if (alpha <= 0.004f) return
        paint.color = BLACK.withAlpha(alpha)
        canvas.drawBitmap(bitmap, null, area, paint)
    }

    private companion object {
        const val BLACK = 0xFF000000.toInt()
    }
}
