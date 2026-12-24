package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Origin
import org.hindusaints.kiosk.stage.Stage
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.roundToInt
import kotlin.math.sign

/**
 * Covers held like a hand of cards: one in front, its neighbours leaning out behind it. The card under
 * the finger follows it one to one. Let go with a swing and they pass by until one comes to rest.
 */
class Fan(private val stage: Stage) {
    var members: List<Saint> = emptyList()
        private set

    /** The middle of the front card, and its width. */
    var x = Screen.WIDTH / 2
    var y = 660f
    var wide = 700f

    /** With only a few cards there is a first and a last one. */
    private val endless get() = members.size > 4

    /** Where the hand is: 3 when the fourth card lies in front, 3.5 on the way to the fifth. */
    private val turn = Spring(0f, 17f, 0.0006f)
    private var held = false
    private var swing: Swing? = null
    private var glide: Anim? = null

    /** How far the front card has been lifted off the others, in units. */
    private val lift = Spring(0f, 20f, 0.2f)

    /** On its way after a throw. It slows down so that it ends exactly on a card. */
    private class Swing(val target: Int, val distance: Float, val friction: Float) {
        val start = Frame.now
        fun left() = distance * exp(-friction * ((Frame.now - start) / 1000).toFloat())
    }

    fun show(members: List<Saint>, first: Int = 0) {
        this.members = members
        swing = null
        glide = null
        turn.set(first.toFloat())
        prepare(first)
    }

    private val place: Float
        get() = glide?.value ?: swing?.let { it.target - it.left() } ?: turn.value

    /** Whoever comes after the card in front. */
    val following: Saint? get() = if (has(goal + 1)) members[index(goal + 1)] else null

    /** The card in front at this moment. */
    val showing get() = index(place.roundToInt())

    /** The card in front, or about to be. */
    val front get() = index(goal)
    private val goal get() = glide?.target?.roundToInt() ?: swing?.target ?: turn.target.roundToInt()
    val moving get() = held || glide != null || swing != null || !turn.still

    private fun index(card: Int) = if (members.isEmpty()) 0 else Math.floorMod(card, members.size)
    private fun has(card: Int) = members.isNotEmpty() && (endless || card in members.indices)

    /** Turns by whole cards, as the arrows do. */
    fun step(by: Int) {
        val target = goal + by
        if (!has(target)) return
        val from = place
        val speed = turn.speed
        glide = null
        swing = null
        turn.set(from)
        turn.to(target.toFloat(), speed)
        prepare(target)
    }

    /** As if a visitor had thrown the hand past [by] cards. */
    fun spin(by: Int) = throwBy(by * FRICTION, turn.value.roundToInt())

    /** The slow change of the resting screen. */
    fun drift(milliseconds: Float) {
        val from = goal
        glide = Anim(from.toFloat()).apply { to(from + 1f, milliseconds, ease = Ease.inOut) }
        prepare(from + 1)
    }

    /** Leafs through [by] cards to one that somebody is on the way to. It sets off gently and arrives gently. */
    fun travel(by: Int, milliseconds: Float) {
        val from = place
        val target = goal + by
        swing = null
        glide = Anim(from).apply { to(target.toFloat(), milliseconds, ease = Ease.inOut) }
        prepare(target)
        Frame.wake()
    }

    /** Ends a journey at once. */
    fun arrive() {
        turn.set(goal.toFloat())
        glide = null
        swing = null
        Frame.wake()
    }

    /** Who lies [by] cards further on. */
    fun ahead(by: Int): Saint? = if (has(goal + by)) members[index(goal + by)] else null

    /** Covers on both sides are printed before they are needed. */
    private fun prepare(card: Int) {
        for (step in intArrayOf(0, 1, -1, 2, -2)) if (has(card + step)) stage.images.get(look, members[index(card + step)].id, urgent = step == 0)
    }

    private val look get() = if (wide > 400f) Look.CARD else Look.SMALL

    fun update() {
        glide?.let {
            if (!it.running) {
                turn.set(it.target)
                glide = null
            }
        }
        swing?.let {
            val left = it.left()
            if (abs(left) < 0.45f) {
                // The last bit is a spring, so a thrown card arrives as crisply as one that was pushed.
                turn.set(it.target - left)
                turn.to(it.target.toFloat(), left * it.friction)
                swing = null
            } else Frame.wake()
        }
    }

    /** Draws a card that has grown beyond the others: the saint, its left and top, its size, and whether it is the one that stays. */
    var poster: ((Canvas, Saint, Float, Float, Float, Float, Boolean) -> Unit)? = null

    /** [rest] grows the front card until it fills the screen; the next one then waits beside it. */
    fun draw(canvas: Canvas, alpha: Float, rest: Float = 0f) {
        if (members.isEmpty() || alpha <= 0.004f) return
        val place = place
        val middle = place.roundToInt()
        // From the outside in, so the front card comes last.
        for (away in 2 downTo 0) for (side in if (away == 0) intArrayOf(0) else intArrayOf(-1, 1)) {
            val card = middle + away * side
            if (has(card)) drawCard(canvas, card, card - place, alpha, rest)
        }
    }

    private fun drawCard(canvas: Canvas, card: Int, away: Float, alpha: Float, rest: Float) {
        val saint = members[index(card)]
        val seen = alpha * mix(1f - ramp(abs(away), 1.02f, 1.42f), 1f, rest)
        if (seen <= 0.004f || rest > 0.98f && abs(away) >= 1f) return
        val up = if (abs(away) < 0.5f) lift.value else 0f
        val width = mix(width(away) * (1f + up * 0.00035f), Screen.WIDTH, rest)
        val height = mix(width * Atlas.SHAPE, Screen.height, rest)
        canvas.save()
        canvas.translate(mix(x + reach(away), Screen.WIDTH * (0.5f + away), rest), mix(y + sink(away) - up, Screen.height / 2, rest))
        canvas.rotate(lean(away) * (1f - rest))
        val poster = poster
        if (poster != null && rest > 0f && (abs(away) < 0.5f || rest > 0.9f)) poster(canvas, saint, -width / 2, -height / 2, width, height, card == goal)
        else stage.printer.card(canvas, saint, -width / 2, -height / 2, width, look, seen)
        canvas.restore()
    }

    // How a card moves as it leaves the front: straight along with the finger until it is clear of the
    // next one, then around behind it.

    private fun reach(away: Float): Float {
        val d = abs(away)
        val part = when {
            d <= 0.5f -> STEP * d
            d <= 1f -> {
                val t = (d - 0.5f) * 2f
                val near = STEP / 2
                (2 * t * t * t - 3 * t * t + 1) * near + (t * t * t - 2 * t * t + t) * 0.5f * STEP + (-2 * t * t * t + 3 * t * t) * SIDE + (t * t * t - t * t) * 0.5f * -0.2f
            }
            else -> SIDE - 0.2f * (d - 1f)
        }
        return part * wide * sign(away)
    }

    private fun lean(away: Float) = sign(away) * abs(away).let { if (it <= 1f) LEAN * it * (2f - it) else LEAN + 3f * (it - 1f) }
    private fun width(away: Float) = wide * (1f - 0.08f * abs(away).coerceAtMost(2f))
    private fun sink(away: Float) = wide * 0.04f * abs(away)

    /** Where the front card lies, for a page to grow out of. */
    fun origin(): Origin {
        val width = wide * (1f + lift.value * 0.00035f)
        val high = width * Atlas.SHAPE
        return Origin(x - width / 2, y - lift.value - high / 2, x + width / 2, y - lift.value + high / 2)
    }

    fun origin(saint: Saint): Origin? = if (members.getOrNull(front) === saint) Origin(x - wide / 2, y - wide * Atlas.SHAPE / 2, x + wide / 2, y + wide * Atlas.SHAPE / 2) else null

    fun covers(x: Float, y: Float): Boolean = abs(y - this.y) < wide * Atlas.SHAPE / 2 + 50f && abs(x - this.x) < wide * 0.98f

    /** Turning, lifting and opening. [open] is called with the saint and the place the page grows from. */
    fun grip(x: Float, y: Float, open: (Saint, Origin) -> Unit): Grip? {
        if (members.isEmpty()) return null
        val inside = abs(x - this.x) < wide / 2 && abs(y - this.y) < wide * Atlas.SHAPE / 2
        val calm = !moving
        // A touch catches a hand that is still turning.
        val at = place
        glide = null
        swing = null
        turn.set(at)
        held = true
        val start = at.roundToInt()
        val saint = members[index(start)]
        if (inside) stage.images.get(Look.HERO, saint.portrait, urgent = true)
        if (inside) stage.images.get(Look.WORDS, saint.id, urgent = true)
        return object : Grip() {
            private var upright = false
            private var decided = false
            private var done = false

            override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
                if (!decided && (dx != 0f || dy != 0f)) {
                    decided = true
                    upright = inside && calm && dy < 0f && -dy > abs(dx) * 1.4f
                }
                if (upright) lift.set((lift.value - dy).coerceIn(-20f, 420f)) else {
                    val beyond = !endless && (turn.value < 0f || turn.value > members.size - 1)
                    turn.set(turn.value - dx / (STEP * wide) * if (beyond) 0.35f else 1f)
                    stage.tick(turn.value.roundToInt())
                }
            }

            override fun release(vx: Float, vy: Float) {
                done = true
                held = false
                if (upright) {
                    if (vy < -500f || lift.value > 130f && vy < 300f) open(saint, origin())
                    lift.to(0f, 0f)
                } else throwBy(-vx / (STEP * wide), start)
            }

            override fun tap(x: Float, y: Float) {
                done = true
                held = false
                when {
                    inside && calm -> open(saint, origin())
                    inside -> settle()
                    else -> step(if (x < this@Fan.x) -1 else 1)
                }
            }

            override fun end() {
                held = false
                if (!done) settle()
                if (lift.target != 0f) lift.to(0f)
                Frame.wake()
            }
        }
    }

    private fun settle() = throwBy(0f, turn.value.roundToInt())

    /** [speed] in cards per second. The hand was at [start] when the finger caught it. */
    private fun throwBy(speed: Float, start: Int) {
        val from = turn.value
        // On a panel this large nobody drags a card all the way: a third of it says what is meant.
        val lean = (from - start).coerceIn(-1f, 1f).let { if (abs(it) > 0.3f) 0.2f * sign(it) else 0f }
        var target = (from + lean + speed / FRICTION).roundToInt()
        // A short flick is meant for the next card, even when it is a weak one.
        if (target == from.roundToInt() && abs(speed) > 0.7f) target = if (speed > 0f) kotlin.math.floor(from).toInt() + 1 else kotlin.math.ceil(from).toInt() - 1
        if (!endless) target = target.coerceIn(0, members.size - 1)
        val distance = target - from
        prepare(target)
        val friction = if (distance == 0f) 0f else speed / distance
        if (abs(distance) > 1.2f && friction > 1.2f) swing = Swing(target, distance, friction) else turn.to(target.toFloat(), speed.coerceIn(-9f, 9f))
        Frame.wake()
    }

    private companion object {
        /** What a card travels until the next one lies in its place, as part of its width. */
        const val STEP = 1.08f

        /** How far out a neighbour rests, and how much it leans. */
        const val SIDE = 0.48f
        const val LEAN = 8f
        const val FRICTION = 3.1f
    }
}
