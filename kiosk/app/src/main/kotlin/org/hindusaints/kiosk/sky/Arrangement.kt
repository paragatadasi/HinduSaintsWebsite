package org.hindusaints.kiosk.sky

import android.graphics.Canvas
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Grip
import kotlin.math.floor
import kotlin.math.sin

/** Where a saint is, how large, and how clearly. */
class Spot {
    var x = 0f
    var y = 0f
    var radius = 0f
    var alpha = 1f

    /** How visible the name under the face is. */
    var name = 0f

    fun set(x: Float, y: Float, radius: Float, alpha: Float = 1f, name: Float = 0f) {
        this.x = x
        this.y = y
        this.radius = radius
        this.alpha = alpha
        this.name = name
    }

    fun copy(other: Spot) = set(other.x, other.y, other.radius, other.alpha, other.name)
}

/** A second appearance of a saint who belongs in two places at once. It stands still and answers like the first. */
class Twin(val saint: Int, val x: Float, val y: Float, val radius: Float)

/** One way of ordering the sky. It says where each saint belongs; [Sky] flies them there. */
abstract class Arrangement(protected val sky: Sky) {
    protected val archive: Archive get() = sky.archive
    protected val saints: List<Saint> get() = sky.archive.saints

    /** How present the arrangement's own lines, words and map are. */
    val shown = Anim(0f)

    /** Faces under the finger swell and say who they are. */
    open val magnifies = false

    /** Whether the row of ways to explore stays below it. */
    open val showsModes = true

    open val twins: List<Twin> = emptyList()

    abstract fun place(saint: Int, spot: Spot)

    /** About to appear. */
    open fun begin() {}
    open fun step() {}
    open fun under(canvas: Canvas) {}
    open fun over(canvas: Canvas) {}
    open fun grip(x: Float, y: Float): Grip? = null

    /** Milliseconds each saint waits before setting off. */
    open fun delay(saint: Int): Float = chance(saint, 3) * 260f

    /** A saint without a place in this arrangement rests in the sky as a point of light. */
    protected fun rest(saint: Int, spot: Spot, dim: Float = 1f) {
        val at = saint * 5
        val glimmer = 0.72f + 0.28f * sin(sky.breath * lights[at + 3] + saint).toFloat()
        spot.set(lights[at], lights[at + 1], lights[at + 2], dim * glimmer * lights[at + 4])
    }

    /** For each saint: where their light rests, its size, how fast it glimmers and how bright it is. */
    private val lights = FloatArray(saints.size * 5) {
        val saint = it / 5
        when (it % 5) {
            0 -> 24f + chance(saint, 1) * 1032f
            1 -> 30f + chance(saint, 2) * 1440f
            2 -> 5f + chance(saint, 4) * 4.5f
            3 -> 0.5f + chance(saint, 5)
            else -> 0.45f + 0.55f * chance(saint, 6)
        }
    }
}

/** The same "random" number for the same saint every time, between 0 and 1. */
fun chance(index: Int, salt: Int): Float {
    val value = sin(index * 12.9898f + salt * 78.233f) * 43758.547f
    return value - floor(value)
}
