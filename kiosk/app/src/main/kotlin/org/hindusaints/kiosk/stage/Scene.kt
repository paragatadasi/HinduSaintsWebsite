package org.hindusaints.kiosk.stage

import android.graphics.Canvas
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.mix

/** The shape a scene grows out of, and shrinks back into. */
class Origin(val left: Float, val top: Float, val right: Float, val bottom: Float, val corner: Float) {
    companion object {
        fun round(x: Float, y: Float, radius: Float) = Origin(x - radius, y - radius, x + radius, y + radius, radius)

        /** A shape between two others. */
        fun between(from: Origin, to: Origin, part: Float) = Origin(mix(from.left, to.left, part), mix(from.top, to.top, part), mix(from.right, to.right, part), mix(from.bottom, to.bottom, part), mix(from.corner, to.corner, part))
    }
}

/** Something that covers the sky: a saint, a story or the shelf of stories. */
abstract class Scene(protected val stage: Stage, val stop: Stop, var origin: Origin?) {
    /** 0 is the shape it came from, 1 fills the screen. */
    val open = Anim(0f)
    var closing = false
        private set

    /** Hides everything beneath, which then need not be drawn. */
    val covers get() = !closing && !open.running && open.value >= 1f
    val gone get() = closing && !open.running

    fun appear() = open.to(1f, 560f)

    fun appearAtOnce() = open.set(1f)

    fun leave(to: Origin?) {
        closing = true
        origin = to
        open.to(0f, 380f, ease = Ease.inOut)
        left()
    }

    protected open fun left() {}

    /** Where in this scene [stop] was opened from, so it can go back there. Null when it is not in sight. */
    open fun place(stop: Stop): Origin? = null

    open fun step() {}
    abstract fun draw(canvas: Canvas)
    abstract fun grip(x: Float, y: Float): Grip?
}
