package org.hindusaints.kiosk.stage

import android.content.res.ColorStateList
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.RectF
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.Drawable
import android.graphics.drawable.RippleDrawable
import android.view.View
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.withAlpha

/**
 * Android's own ripple, on things that are painted instead of being views. It starts in the same frame
 * as the touch, every finger has its own, and it lets go as soon as the finger starts to drag.
 */
class Ripples(view: View) {
    private val pool = List(8) { RippleDrawable(ColorStateList.valueOf(0), null, ColorDrawable(Color.WHITE)).apply { callback = view } }
    private var next = 0

    fun owns(drawable: Drawable) = pool.any { it === drawable }

    /** Shows the touch at [x], [y] inside [area] for as long as [grip] is held without dragging. */
    fun on(area: RectF, x: Float, y: Float, dark: Boolean = false, grip: Grip): Grip {
        val ripple = pool[next]
        next = (next + 1) % pool.size
        ripple.jumpToCurrentState()
        ripple.setColor(ColorStateList.valueOf(if (dark) Palette.CREAM.withAlpha(0.24f) else Palette.INK.withAlpha(0.13f)))
        ripple.setBounds(area.left.toInt(), area.top.toInt(), area.right.toInt(), area.bottom.toInt())
        ripple.setHotspot(x, y)
        ripple.state = PRESSED
        Frame.wake()
        return object : Grip() {
            override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
                ripple.state = FREE
                grip.drag(x, y, dx, dy)
            }

            override fun tap(x: Float, y: Float) = grip.tap(x, y)
            override fun release(vx: Float, vy: Float) = grip.release(vx, vy)

            override fun end() {
                ripple.state = FREE
                grip.end()
            }
        }
    }

    /** What was touched above [y] has gone, and its ripples with it. */
    fun clear(y: Float) {
        for (ripple in pool) if (ripple.bounds.top < y) {
            ripple.state = FREE
            ripple.jumpToCurrentState()
            ripple.setBounds(0, 0, 0, 0)
        }
    }

    fun draw(canvas: Canvas) {
        for (ripple in pool) if (!ripple.bounds.isEmpty) ripple.draw(canvas)
    }

    private companion object {
        val PRESSED = intArrayOf(android.R.attr.state_pressed, android.R.attr.state_enabled)
        val FREE = intArrayOf(android.R.attr.state_enabled)
    }
}
