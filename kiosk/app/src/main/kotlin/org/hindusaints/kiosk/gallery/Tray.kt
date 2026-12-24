package org.hindusaints.kiosk.gallery

import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Scroll
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Look
import kotlin.math.abs
import kotlin.math.min

/** Covers in a row at hand height, right above the ways to explore: the saints of whatever is chosen on a map. */
class Tray(private val gallery: Gallery) {
    val top get() = Screen.waysTop - 30f - COVER * Atlas.SHAPE

    private val saints get() = gallery.archive.saints
    private var row = emptyList<Int>()
    private val at = IntArray(gallery.archive.saints.size) { -1 }
    private val scroll = Scroll(gallery.stage.context, sideways = true)

    /** Those who were here go home, the others come forward. [extra] is room for something else behind the last cover. */
    fun show(next: List<Int>, animate: Boolean, extra: Float = 0f) {
        val before = row
        before.forEach { at[it] = -1 }
        row = next
        row.forEachIndexed { index, saint -> at[saint] = index }
        scroll.max = (row.size * PITCH - (PITCH - COVER) + extra + 2 * Screen.EDGE - Screen.WIDTH).coerceAtLeast(0f)
        scroll.jumpTo(0f)
        if (animate) {
            before.forEach { if (at[it] < 0) gallery.move(it, 300f) }
            row.forEachIndexed { index, saint -> gallery.move(saint, 360f, min(index, 6) * 14f) }
        }
        row.take(6).forEach { gallery.stage.images.get(Look.SMALL, saints[it].id) }
        Frame.wake()
    }

    /** Where the row ends right now, with the usual gap. */
    val end get() = Screen.EDGE + row.size * PITCH - scroll.position

    fun step() = scroll.step()

    /** False when the saint is not in the row. */
    fun place(saint: Int, spot: Spot): Boolean {
        if (at[saint] < 0) return false
        spot.set(Screen.EDGE + at[saint] * PITCH + COVER / 2 - scroll.position, top + COVER * Atlas.SHAPE / 2, COVER)
        return true
    }

    fun grip(x: Float): Grip = Push(x)

    private inner class Push(x: Float) : Grip() {
        private val touched = if (scroll.moving) null else row.getOrNull(((x + scroll.position - Screen.EDGE) / PITCH).toInt())?.let { saints[it] }
        private var thrown = false

        init {
            scroll.hold()
            touched?.let { gallery.stage.images.get(Look.HERO, it.portrait, urgent = true) }
        }

        override fun drag(x: Float, y: Float, dx: Float, dy: Float) = scroll.drag(-dx)

        override fun release(vx: Float, vy: Float) {
            thrown = true
            if (abs(vx) > abs(vy)) scroll.release(-vx) else scroll.letGo()
        }

        override fun tap(x: Float, y: Float) {
            touched?.let { gallery.open(it, gallery.origin(it)) }
        }

        override fun end() {
            if (!thrown) scroll.letGo()
        }
    }

    private companion object {
        const val COVER = 206f
        const val PITCH = 222f
    }
}
