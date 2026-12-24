package org.hindusaints.kiosk.stage

import android.graphics.Bitmap
import android.graphics.BlurMaskFilter
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.image.Covers
import org.hindusaints.kiosk.image.Images
import org.hindusaints.kiosk.image.Look

/** Puts saints on the canvas at every size they come in, with what is ready at that moment. */
class Printer(private val images: Images) {
    private var atlas: Atlas? = null
    private lateinit var covers: Covers

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val area = RectF()
    private val cut = Rect()

    fun show(atlas: Atlas, covers: Covers) {
        this.atlas = atlas
        this.covers = covers
    }

    fun cover(saint: Saint): Cover = covers[saint]

    /** The face alone. In its own colours for a saint the visitor has met. */
    fun stamp(canvas: Canvas, saint: Saint, left: Float, top: Float, wide: Float, alpha: Float, met: Boolean = false) {
        if (alpha <= 0.004f) return
        val right = left + wide
        val bottom = top + wide * Atlas.SHAPE
        val face = if (met) images.get(Look.FACE, saint.portrait) else null
        if (face == null) {
            atlas?.draw(canvas, saint.index, left, top, right, bottom, alpha)
            return
        }
        val spare = ((face.width - face.height / Atlas.SHAPE) / 2).toInt().coerceAtLeast(0)
        cut.set(spare, 0, face.width - spare, face.height)
        area.set(left, top, right, bottom)
        paint.color = BLACK.withAlpha(alpha)
        paint.colorFilter = covers[saint].print.filter
        canvas.drawBitmap(face, cut, area, paint)
        paint.colorFilter = null
    }

    /** The whole cover, lying on the paper. Until it is printed, its colour and the face stand in for it. */
    fun card(canvas: Canvas, saint: Saint, left: Float, top: Float, wide: Float, look: Look, alpha: Float = 1f, shadow: Float = 1f) {
        if (alpha <= 0.004f) return
        val high = wide * Atlas.SHAPE
        if (shadow > 0f) shadow(canvas, left, top, wide, high, alpha * shadow)
        val bitmap = images.get(look, saint.id) ?: images.peek(Look.CARD, saint.id) ?: images.peek(Look.SMALL, saint.id)
        if (bitmap == null) {
            area.set(left, top, left + wide, top + high)
            paint.color = covers[saint].ground.color.withAlpha(alpha)
            canvas.drawRect(area, paint)
            stamp(canvas, saint, left, top, wide, alpha * 0.55f)
            return
        }
        // Printed cards have a clear border one pixel wide, which keeps their edges smooth when they lean.
        val edge = wide / (bitmap.width - 2 * Covers.BORDER) * Covers.BORDER
        area.set(left - edge, top - edge, left + wide + edge, top + high + edge)
        paint.color = BLACK.withAlpha(alpha)
        canvas.drawBitmap(bitmap, null, area, paint)
    }

    /** Only the part that can be seen around the card is drawn. */
    fun shadow(canvas: Canvas, left: Float, top: Float, wide: Float, high: Float, alpha: Float) {
        if (alpha <= 0.004f) return
        val out = wide.coerceAtMost(LARGEST) * SPREAD / SHEET
        val down = wide.coerceAtMost(LARGEST) * DROP
        paint.color = Palette.INK.withAlpha(alpha * 0.34f)
        val right = left + wide
        val bottom = top + high
        val low = bottom + down + out
        val sheetHigh = SHEET * Atlas.SHAPE
        // How much of the shadow's own picture lies under the card.
        val inTop = SPREAD - DROP * SHEET
        val inBottom = inTop + sheetHigh
        strip(canvas, 0f, inTop, SPREAD, SOFT.height.toFloat(), left - out, top, left, low)
        strip(canvas, SPREAD + SHEET, inTop, SOFT.width.toFloat(), SOFT.height.toFloat(), right, top, right + out, low)
        strip(canvas, SPREAD, inBottom, SPREAD + SHEET, SOFT.height.toFloat(), left, bottom, right, low)
    }

    private fun strip(canvas: Canvas, fromLeft: Float, fromTop: Float, fromRight: Float, fromBottom: Float, left: Float, top: Float, right: Float, bottom: Float) {
        cut.set(fromLeft.toInt(), fromTop.toInt(), fromRight.toInt(), fromBottom.toInt())
        area.set(left, top, right, bottom)
        canvas.drawBitmap(SOFT, cut, area, paint)
    }

    private companion object {
        const val BLACK = 0xFF000000.toInt()

        /** The shadow of a card this many pixels wide, and how far it reaches beyond it. */
        const val SHEET = 200f
        const val SPREAD = 28f
        const val DROP = 0.028f

        /** Beyond this width a card lies no higher, so its shadow grows no further. */
        const val LARGEST = 700f

        val SOFT: Bitmap by lazy {
            val high = SHEET * Atlas.SHAPE
            Bitmap.createBitmap((SHEET + 2 * SPREAD).toInt(), (high + 2 * SPREAD).toInt(), Bitmap.Config.ALPHA_8).also { bitmap ->
                val blur = Paint(Paint.ANTI_ALIAS_FLAG).apply { maskFilter = BlurMaskFilter(SPREAD * 0.62f, BlurMaskFilter.Blur.NORMAL) }
                Canvas(bitmap).drawRect(SPREAD + 4f, SPREAD + 4f, SPREAD + SHEET - 4f, SPREAD + high - 4f, blur)
            }
        }
    }
}
