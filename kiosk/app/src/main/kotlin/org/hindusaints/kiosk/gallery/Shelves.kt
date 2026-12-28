package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.withAlpha
import kotlin.math.max

/** A vitrine from the front. The shelves are lettered from the top down, and one of them is meant. */
object Shelves {
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val letter = Type.serif(24f)

    fun draw(canvas: Canvas, area: RectF, shelf: String, alpha: Float) {
        val meant = shelf.first().uppercaseChar() - 'A'
        if (meant !in 0..9) return
        val count = max(USUAL, meant + 1)
        val high = (area.height() - FOOT) / count
        paint.color = Palette.INK.withAlpha(alpha * 0.07f)
        canvas.drawRect(area.left, area.top, area.right, area.bottom - FOOT, paint)
        for (index in 0 until count) {
            val top = area.top + index * high
            if (index == meant) {
                paint.color = Palette.SUN.withAlpha(alpha)
                canvas.drawRect(area.left, top, area.right, top + high, paint)
            }
            letter.color = (if (index == meant) Palette.CREAM else Palette.INK).withAlpha(alpha * if (index == meant) 1f else 0.6f)
            canvas.drawTextCentred(('A' + index).toString(), area.centerX(), top + high / 2 + 8f, letter)
            paint.color = Palette.INK.withAlpha(alpha * 0.55f)
            canvas.drawRect(area.left, top + high - 2f, area.right, top + high, paint)
        }
        paint.color = Palette.INK.withAlpha(alpha * 0.55f)
        canvas.drawRect(area.left, area.top, area.left + 2.4f, area.bottom, paint)
        canvas.drawRect(area.right - 2.4f, area.top, area.right, area.bottom, paint)
        canvas.drawRect(area.left - 5f, area.top - 4f, area.right + 5f, area.top, paint)
        canvas.drawRect(area.left, area.bottom - FOOT, area.right, area.bottom, paint)
    }

    /** What the vitrines have, as far as shelves are recorded. */
    private const val USUAL = 5
    private const val FOOT = 9f
}
