package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Guest
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.stage.Origin
import org.hindusaints.kiosk.stage.Stop
import kotlin.math.floor
import kotlin.math.sin

/** Where a saint's stamp is, how wide, and how clearly it shows. */
class Spot {
    var x = 0f
    var y = 0f
    var wide = 0f
    var alpha = 0f

    fun set(x: Float, y: Float, wide: Float, alpha: Float = 1f) {
        this.x = x
        this.y = y
        this.wide = wide
        this.alpha = alpha
    }

    fun copy(other: Spot) = set(other.x, other.y, other.wide, other.alpha)
}

/** A second stamp of a saint who belongs in two places at once. It stands still and answers like the first. */
class Twin(val saint: Int, val x: Float, val y: Float, val wide: Float)

/** One way of showing all saints. It says where each belongs; [Gallery] takes them there. */
abstract class Arrangement(protected val gallery: Gallery) {
    protected val archive: Archive get() = gallery.archive
    protected val saints: List<Saint> get() = gallery.archive.saints

    /** How present the arrangement's own lines, words and map are. */
    val shown = Anim(0f)

    /** Stamps under the finger swell and say who they are. */
    open val magnifies = false

    /** Whether the row of ways to explore stays below it. */
    open val showsWays = true

    open val twins: List<Twin> = emptyList()

    abstract fun place(saint: Int, spot: Spot)

    /** About to appear. */
    open fun begin() {}
    open fun step() {}

    /** Shows the part of it the visitor went to, or came back to. */
    open fun show(stop: Stop.Gallery) {}

    /** The finger that slid over the crowd lifted from this saint. False when that should open the page. */
    open fun choose(saint: Saint) = false

    /** Somebody wants to know where this saint is. */
    open fun point(saint: Saint) {}
    open fun point(guest: Guest) {}

    /** The language has changed. Whatever is `spoken` changes by itself. */
    open fun speak() {}

    /** Below the stamps, and above them. */
    open fun under(canvas: Canvas) {}
    open fun over(canvas: Canvas) {}
    open fun grip(x: Float, y: Float): Grip? = null

    /** Where a page for this saint grows from, when it is not a stamp. */
    open fun origin(saint: Saint): Origin? = null

    /** Milliseconds each saint waits before setting off. */
    open fun delay(saint: Int): Float = chance(saint, 3) * 160f

    /** A saint without a place in this arrangement waits in the pile the cards are dealt from. */
    protected fun rest(spot: Spot) = spot.set(gallery.pileX, gallery.pileY, 120f, 0f)
}

/** The same "random" number for the same saint every time, between 0 and 1. */
fun chance(index: Int, salt: Int): Float {
    val value = sin(index * 12.9898f + salt * 78.233f) * 43758.547f
    return value - floor(value)
}
