package org.hindusaints.kiosk.stage

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Language
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import kotlin.math.min

/** A sheet of paper with every language in its own letters: those of Europe on the left, those of India on the right. */
class Languages(private val stage: Stage) {
    private val shown = Anim(0f)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val area = RectF()
    private val title by spoken { Words.heading(R.string.language) }
    private val upright by lazy { Type.serif(50f, spacing = 0f) }
    private val chosen by lazy { Type.serif(50f, Palette.CLAY, 0f) }

    val open get() = shown.target == 1f

    fun show() {
        shown.to(1f, 260f)
    }

    /** Returns true when it was open. */
    fun hide(): Boolean {
        if (!open) return false
        shown.to(0f, 200f)
        return true
    }

    private val rows = Language.offered.count { !it.indic }
    private val pitch get() = min(130f, (Screen.dockTop - TOP - 20f) / rows)

    private fun lay(index: Int) {
        val left = if (index < rows) 0f else Screen.WIDTH / 2
        val top = TOP + index % rows * pitch
        area.set(left, top, left + Screen.WIDTH / 2, top + pitch)
    }

    fun draw(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        canvas.save()
        canvas.clipRect(0f, 0f, Screen.WIDTH, Screen.dockTop)
        paint.color = Palette.PAPER.withAlpha(alpha)
        canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.dockTop, paint)
        canvas.translate(0f, (1f - alpha) * 46f)
        title.draw(canvas, Screen.EDGE, 142f, alpha)
        for (language in Language.offered) {
            lay(language.ordinal)
            val left = area.left + if (language.ordinal < rows) Screen.EDGE else 24f
            val right = area.right - if (language.ordinal < rows) 24f else Screen.EDGE
            paint.color = Palette.LINE.withAlpha(alpha)
            canvas.drawRect(left, area.top, right, area.top + 1.6f, paint)
            val here = language == Words.language
            canvas.drawText(language.title, left, area.centerY() + 17f, (if (here) chosen else upright).apply { color = (if (here) Palette.CLAY else Palette.INK).withAlpha(alpha) })
            if (here) {
                paint.color = Palette.SUN.withAlpha(alpha)
                canvas.drawCircle(right - 14f, area.centerY(), 12f, paint)
            }
        }
        canvas.restore()
    }

    fun grip(x: Float, y: Float): Grip {
        val index = ((y - TOP) / pitch).toInt()
        val outside = object : Grip() {
            override fun tap(x: Float, y: Float) {
                hide()
            }
        }
        if (y < TOP || index >= rows) return outside
        val language = Language.offered.getOrNull(index + if (x < Screen.WIDTH / 2) 0 else rows) ?: return outside
        lay(language.ordinal)
        return stage.ripples.on(area, x, y, grip = object : Grip() {
            override fun tap(x: Float, y: Float) {
                stage.speak(language)
                hide()
            }
        })
    }

    private companion object {
        const val TOP = 214f
    }
}
