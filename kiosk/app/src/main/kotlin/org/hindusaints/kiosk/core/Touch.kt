package org.hindusaints.kiosk.core

import android.view.MotionEvent
import android.view.VelocityTracker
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

        /** When it last moved. */
        var movedAt = 0L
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
        if (finger.dragging) {
            // The lift itself is no movement. Counted as one, it would take up to a third of the speed away.
            if (event.eventTime - finger.movedAt > STOOD_STILL) finger.tracker.clear()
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
        // A slow tablet reports several positions at once, and the earlier ones say how fast the finger is.
        for (past in 0 until event.historySize) track(event.getHistoricalEventTime(past), event.getHistoricalX(index, past), event.getHistoricalY(index, past))
        track(event.eventTime, event.getX(index), event.getY(index))
    }

    private fun Finger.track(time: Long, x: Float, y: Float) {
        val own = MotionEvent.obtain(time, time, MotionEvent.ACTION_MOVE, (x - Screen.margin) / Screen.scale, y / Screen.scale, 0)
        tracker.addMovement(own)
        own.recycle()
        movedAt = time
    }

    private companion object {
        /** Infrared frames report a fingertip a few millimetres off as it lands and lifts. */
        const val SLOP = 22f
        const val FASTEST = 9000f

        /** Whoever holds still this long before lifting did not mean to throw. Android's lists wait as long. */
        const val STOOD_STILL = 40L
    }
}
