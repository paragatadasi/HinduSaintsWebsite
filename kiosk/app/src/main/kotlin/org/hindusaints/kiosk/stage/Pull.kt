package org.hindusaints.kiosk.stage

import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Spring
import kotlin.math.abs
import kotlin.math.max

/**
 * A page being pulled away: from the edge of the screen, as Back works on every Android phone, or down
 * from its top. It shrinks under the finger and shows what lies behind. Let go early and it returns.
 */
class Pull(private val stage: Stage) {
    private var scene: Scene? = null

    /** How far the page has been pulled, from 0 to 1, and where the finger has taken it. */
    private val amount = Spring(0f, 22f, 0.002f)
    private val x = Spring(0f, 22f, 0.2f)
    private val y = Spring(0f, 22f, 0.2f)
    private var side = 0f

    fun holds(scene: Scene) = this.scene === scene

    fun start(scene: Scene, side: Float) {
        if (this.scene !== scene) {
            this.scene = scene
            stage.peek()
        }
        this.side = side
        Frame.wake()
    }

    /** [progress] from 0 to 1, as Android reports it. */
    fun follow(progress: Float) {
        if (scene == null) return
        // Android's own curve: it gives way at once and then resists.
        val eased = 1f - (1f - progress.coerceIn(0f, 1f)).let { it * it * it }
        amount.set(eased)
        x.set(side * eased * 34f)
    }

    fun letGo() {
        if (scene == null) return
        amount.to(0f, 0f)
        x.to(0f, 0f)
        y.to(0f, 0f)
    }

    fun step() {
        val scene = scene ?: return
        if (scene.closing) {
            // It leaves from where the finger let go of it.
            this.scene = null
            amount.set(0f)
            x.set(0f)
            y.set(0f)
            return
        }
        val part = amount.value
        val scale = 1f - SHRINK * part
        val wide = Screen.WIDTH * scale
        val left = (Screen.WIDTH - wide) / 2 + x.value
        val top = Screen.height * (1f - scale) * 0.45f + y.value
        scene.whole = Origin(left, top, left + wide, top + Screen.height * scale, 34f * part)
        if (amount.target == 0f && amount.still && x.still && y.still) {
            scene.whole = null
            this.scene = null
            stage.unpeek()
        }
    }

    /** A finger that comes in from the side of the screen. It has to move sideways first; until then the page keeps the touch. */
    fun edge(x: Float, y: Float, front: Scene): Grip? {
        val from = if (x < EDGE) 1f else if (x > Screen.WIDTH - EDGE) -1f else return null
        if (!stage.trail.canGoBack) return null
        val under = front.grip(x, y)
        return object : Grip() {
            private var decided = false
            private var ours = false
            private var far = 0f

            override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
                if (!decided && (dx != 0f || dy != 0f)) {
                    decided = true
                    ours = dx * from > 0f && abs(dx) > abs(dy)
                    if (ours) {
                        under?.end()
                        start(front, from)
                    }
                }
                if (!ours) under?.drag(x, y, dx, dy) else {
                    far = max(0f, far + dx * from)
                    follow(far / REACH)
                }
            }

            override fun tap(x: Float, y: Float) {
                under?.tap(x, y)
            }

            override fun release(vx: Float, vy: Float) {
                if (!ours) under?.release(vx, vy) else if (vx * from > FLICK || far > REACH * 0.35f && vx * from > -FLICK / 2) stage.back() else letGo()
            }

            override fun end() {
                if (!ours) under?.end()
            }
        }
    }

    /** A page that stands at its top follows the finger down. */
    fun down(front: Scene): Grip? {
        if (!stage.trail.canGoBack) return null
        start(front, 0f)
        return object : Grip() {
            private var farX = 0f
            private var farY = 0f

            override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
                farX += dx
                farY = max(0f, farY + dy)
                val part = 1f - 1f / (1f + farY / 420f)
                amount.set(part * 1.4f)
                this@Pull.x.set(farX * 0.5f * part * 2f)
                this@Pull.y.set(farY * 0.72f)
            }

            override fun release(vx: Float, vy: Float) {
                if (vy > FLICK || farY > 260f && vy > -FLICK / 2) stage.back() else letGo()
            }
        }
    }

    private companion object {
        const val EDGE = 34f

        /** How far the finger travels for the whole gesture. */
        const val REACH = 460f
        const val FLICK = 500f
        const val SHRINK = 0.1f
    }
}
