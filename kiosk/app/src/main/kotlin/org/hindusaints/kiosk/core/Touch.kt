package org.hindusaints.kiosk.core

import android.view.MotionEvent
import android.view.VelocityTracker
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.hypot

/**
 * What one finger holds, from touch to lift. Every finger gets its own grip, so two people can
 * use the screen at once and a palm resting on the glass does not block anybody.
 */
open class Grip {
    /** The finger moved past the point where it could still be a tap. */
    open fun drag(x: Float, y: Float, dx: Float, dy: Float) {}

    /** The finger lifted where it landed. */
    open fun tap(x: Float, y: Float) {}

    /** The finger lifted after moving. Speeds are in units per second. */
    open fun release(vx: Float, vy: Float) {}

    /** The finger is gone or something else took over. Always called last. */
    open fun end() {}
}

/** Turns raw touches into grips. */
class Touches(private val pick: (x: Float, y: Float) -> Grip?) {
    private class Finger(val grip: Grip, val startX: Float, val startY: Float) {
        var x = startX
        var y = startY
        var dragging = false
        val tracker: VelocityTracker = VelocityTracker.obtain()
    }

    private val fingers = HashMap<Int, Finger>()

    fun handle(event: MotionEvent) {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> down(event, event.actionIndex)
            MotionEvent.ACTION_MOVE -> move(event)
            MotionEvent.ACTION_UP, MotionEvent.ACTION_POINTER_UP -> up(event, event.actionIndex)
            MotionEvent.ACTION_CANCEL -> cancel()
        }
    }

    fun cancel() {
        val held = fingers.values.toList()
        fingers.clear()
        held.forEach { finger ->
            if (finger.dragging) finger.grip.release(0f, 0f)
            finger.grip.end()
            finger.tracker.recycle()
        }
    }

    private fun down(event: MotionEvent, index: Int) {
        val x = (event.getX(index) - Screen.margin) / Screen.scale
        val y = event.getY(index) / Screen.scale
        val grip = pick(x, y) ?: return
        fingers[event.getPointerId(index)] = Finger(grip, x, y).also { it.track(event, index) }
    }

    private fun move(event: MotionEvent) {
        for (index in 0 until event.pointerCount) {
            val finger = fingers[event.getPointerId(index)] ?: continue
            val x = (event.getX(index) - Screen.margin) / Screen.scale
            val y = event.getY(index) / Screen.scale
            finger.track(event, index)
            if (!finger.dragging && hypot(x - finger.startX, y - finger.startY) > SLOP) {
                // Start from here, not from where the finger landed, so nothing jumps by the slop.
                finger.dragging = true
                finger.x = x
                finger.y = y
            }
            if (finger.dragging) finger.grip.drag(x, y, x - finger.x, y - finger.y)
            finger.x = x
            finger.y = y
        }
    }

    private fun up(event: MotionEvent, index: Int) {
        val finger = fingers.remove(event.getPointerId(index)) ?: return
        finger.track(event, index)
        if (finger.dragging) {
            finger.tracker.computeCurrentVelocity(1000, FASTEST)
            finger.grip.release(finger.tracker.xVelocity, finger.tracker.yVelocity)
        } else {
            finger.grip.tap(finger.x, finger.y)
        }
        finger.grip.end()
        finger.tracker.recycle()
    }

    /** The tracker follows a single finger, so each one gets its own events. */
    private fun Finger.track(event: MotionEvent, index: Int) {
        val own = MotionEvent.obtain(event.downTime, event.eventTime, MotionEvent.ACTION_MOVE, (event.getX(index) - Screen.margin) / Screen.scale, event.getY(index) / Screen.scale, 0)
        tracker.addMovement(own)
        own.recycle()
    }

    private companion object {
        /** Infrared frames report a fingertip a few millimetres off as it lands and lifts. */
        const val SLOP = 22f
        const val FASTEST = 9000f
    }
}

/** A position that can be dragged, thrown and pulled past its ends. */
class Scroll(var min: Float = 0f, var max: Float = 0f) {
    var position = 0f
    private var speed = 0f
    private var held = false
    private var goal = Float.NaN

    val moving get() = held || abs(speed) > 1f || !goal.isNaN()

    fun hold() {
        held = true
        speed = 0f
        goal = Float.NaN
        Frame.wake()
    }

    fun drag(delta: Float) {
        val outside = position < min || position > max
        position += if (outside) delta * 0.4f else delta
        Frame.wake()
    }

    fun release(velocity: Float) {
        held = false
        speed = velocity
        Frame.wake()
    }

    /** The finger lifted without throwing. A glide that began meanwhile goes on. */
    fun letGo() {
        held = false
        Frame.wake()
    }

    fun glideTo(target: Float) {
        held = false
        goal = target.coerceIn(min, max)
        speed = 0f
        Frame.wake()
    }

    fun jumpTo(target: Float) {
        position = target.coerceIn(min, max)
        speed = 0f
        goal = Float.NaN
        Frame.wake()
    }

    fun step() {
        if (held) return
        if (!goal.isNaN()) {
            position += (goal - position) * follow(11f)
            if (abs(goal - position) < 0.4f) {
                position = goal
                goal = Float.NaN
            }
            Frame.wake()
            return
        }
        if (position < min || position > max) {
            val edge = if (position < min) min else max
            speed *= exp(-14f * Frame.step)
            position += speed * Frame.step
            position += (edge - position) * follow(13f)
            if (abs(edge - position) < 0.4f && abs(speed) < 30f) {
                position = edge
                speed = 0f
            } else Frame.wake()
            return
        }
        if (abs(speed) > 12f) {
            position += speed * Frame.step
            speed *= exp(-2.1f * Frame.step)
            Frame.wake()
        } else speed = 0f
    }
}
