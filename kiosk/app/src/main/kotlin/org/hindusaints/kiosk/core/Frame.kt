package org.hindusaints.kiosk.core

import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * The clock every movement runs on.
 *
 * It counts drawn time, not wall time: when a frame arrives late the clock moves by one long
 * step at most, so a hiccup slows a movement for an instant and never makes it jump.
 * The screen draws every frame until [awakeUntil]; anything that moves extends it with [wake].
 * What only glimmers or floats asks for [drift] instead, which draws every other frame. That is
 * enough for slow light, and it keeps a tablet that is on all day cool and quick to answer.
 */
object Frame {
    private const val LONGEST_STEP = 48f

    /** Milliseconds of drawn time. A Float would be too coarse to count single frames after a few days. */
    var now = 0.0
        private set

    /** Seconds since the previous frame. */
    var step = 0f
        private set

    private var awakeUntil = 0.0
    private var driftUntil = 0.0

    var drawing = false
        private set

    /** Asks the stage for another frame. */
    var request: () -> Unit = {}

    /** Told how long each frame of a movement took, while somebody measures. */
    var watch: ((Int) -> Unit)? = null
    private var moving = false

    private var last = 0L

    fun begin(time: Long) {
        if (moving && last != 0L) watch?.invoke((time - last).toInt())
        val passed = if (last == 0L) 16f else min((time - last).toFloat(), LONGEST_STEP)
        last = time
        now += max(passed, 0f)
        step = max(passed, 0f) / 1000f
        drawing = true
    }

    enum class Next { SOON, LATER, NEVER }

    /** When the next frame is wanted. */
    fun end(): Next {
        drawing = false
        moving = now < awakeUntil
        return if (moving) Next.SOON else if (now < driftUntil) Next.LATER else Next.NEVER
    }

    /** After standing still, the next frame starts a fresh step instead of a long one. */
    fun rest() {
        last = 0L
    }

    fun wake(milliseconds: Float = 34f) {
        awakeUntil = max(awakeUntil, now + milliseconds)
        if (!drawing) request()
    }

    fun drift() {
        driftUntil = max(driftUntil, now + 50f)
        if (!drawing) request()
    }
}

/** A value that eases to its target. Its clock starts with the first frame that draws it. */
class Anim(initial: Float = 0f) {
    private var from = initial
    private var start = NOT_STARTED
    private var duration = 0f
    private var delay = 0f
    private var ease: (Float) -> Float = Ease.out

    var target = initial
        private set

    val value: Float
        get() {
            val t = progress()
            return if (t >= 1f) target else from + (target - from) * ease(t)
        }

    val running: Boolean get() = progress() < 1f

    fun to(target: Float, milliseconds: Float, delay: Float = 0f, ease: (Float) -> Float = Ease.out) {
        from = value
        this.target = target
        this.duration = milliseconds
        this.delay = delay
        this.ease = ease
        start = NOT_STARTED
        Frame.wake(milliseconds + delay + 34f)
    }

    fun set(value: Float) {
        from = value
        target = value
        duration = 0f
        delay = 0f
        start = NOT_STARTED
        Frame.wake()
    }

    private fun progress(): Float {
        if (duration == 0f) return 1f
        if (start == NOT_STARTED) {
            if (!Frame.drawing) return 0f
            start = Frame.now
            Frame.wake(duration + delay + 34f)
        }
        return ((Frame.now - start - delay) / duration).toFloat().coerceIn(0f, 1f)
    }

    private companion object {
        const val NOT_STARTED = -1.0
    }
}

/**
 * A value on a spring that never swings past its target. It can be caught and sent somewhere else at any
 * moment and keeps the speed it has, so nothing on the screen ever has to finish before it answers again.
 */
class Spring(initial: Float = 0f, private val quickness: Float = 18f, private val finest: Float = 0.001f) {
    private var at = initial
    private var velocity = 0f
    private var seen = Frame.now

    var target = initial
        private set

    val value: Float
        get() {
            follow()
            return at
        }

    /** In units per second. */
    val speed: Float
        get() {
            follow()
            return velocity
        }

    val still: Boolean
        get() {
            follow()
            return at == target && velocity == 0f
        }

    fun to(target: Float, speed: Float = this.speed) {
        follow()
        this.target = target
        velocity = speed
        Frame.wake()
    }

    /** Puts the value somewhere at once, for example under a finger. */
    fun set(value: Float, speed: Float = 0f) {
        at = value
        target = value
        velocity = speed
        seen = Frame.now
        Frame.wake()
    }

    private fun follow() {
        val passed = ((Frame.now - seen) / 1000).toFloat()
        seen = Frame.now
        if (at == target && velocity == 0f) return
        if (passed > 0f) {
            val away = at - target
            val pull = velocity + quickness * away
            val fade = exp(-quickness * passed)
            at = target + (away + pull * passed) * fade
            velocity = (velocity - quickness * pull * passed) * fade
            if (abs(at - target) < finest && abs(velocity) < finest * quickness) {
                at = target
                velocity = 0f
            }
        }
        // Whoever draws the value keeps the clock running until it has arrived.
        Frame.wake()
    }
}

object Ease {
    /** The website's own curve, cubic-bezier(0.22, 1, 0.36, 1). */
    val out: (Float) -> Float = { 1f - (1f - it).pow(5) }

    /** Softer at the start, for large things that travel. */
    val inOut: (Float) -> Float = { if (it < 0.5f) 4f * it * it * it else 1f - (-2f * it + 2f).pow(3) / 2f }

    val linear: (Float) -> Float = { it }
}

fun mix(from: Float, to: Float, amount: Float) = from + (to - from) * amount

/** 0 before [from], 1 after [to], smooth between. */
fun ramp(value: Float, from: Float, to: Float): Float {
    val t = ((value - from) / (to - from)).coerceIn(0f, 1f)
    return t * t * (3f - 2f * t)
}

/** How far a value moves toward its target in one frame, whatever the frame rate. */
fun follow(speed: Float) = 1f - exp(-speed * Frame.step)
