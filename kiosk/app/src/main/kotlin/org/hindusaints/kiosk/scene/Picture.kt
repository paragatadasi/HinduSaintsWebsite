package org.hindusaints.kiosk.scene

import android.graphics.Bitmap
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.withAlpha

/**
 * Draws a picture inside a rounded shape in a single call. The same call covers a small round face,
 * a full-width painting and everything between, which is what lets one grow into the other.
 */
class Picture {
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val fit = Matrix()
    private val shape = RectF()
    private var bitmap: Bitmap? = null
    private var shader: BitmapShader? = null

    /** [image] is where the whole picture lies; only the part inside the shape shows. */
    fun draw(canvas: Canvas, bitmap: Bitmap, image: RectF, left: Float, top: Float, right: Float, bottom: Float, corner: Float, alpha: Float = 1f) {
        if (alpha <= 0.004f) return
        paint.alpha = (255 * alpha).toInt()
        shape.set(left, top, right, bottom)
        if (corner < 0.5f && shape == image) {
            paint.shader = null
            canvas.drawBitmap(bitmap, null, image, paint)
            return
        }
        if (this.bitmap !== bitmap) {
            this.bitmap = bitmap
            shader = BitmapShader(bitmap, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
        }
        fit.setScale(image.width() / bitmap.width, image.height() / bitmap.height)
        fit.postTranslate(image.left, image.top)
        shader!!.setLocalMatrix(fit)
        paint.shader = shader
        canvas.drawRoundRect(shape, corner, corner, paint)
    }

    fun outline(canvas: Canvas, left: Float, top: Float, right: Float, bottom: Float, corner: Float, width: Float, alpha: Float) {
        if (alpha <= 0.004f) return
        edge.strokeWidth = width
        edge.color = Palette.GOLD.withAlpha(alpha)
        shape.set(left, top, right, bottom)
        canvas.drawRoundRect(shape, corner, corner, edge)
    }
}
