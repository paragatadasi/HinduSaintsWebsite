package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.stage.Icon
import org.hindusaints.kiosk.stage.Stop
import org.hindusaints.kiosk.stage.View
import kotlin.math.min

/** The ways to explore, in one row at hand height, with a mark that slides to the one that is open. */
class Ways(private val gallery: Gallery) {
    private class Way(val label: Int, val icon: Icon, val view: View)

    private val ways = listOfNotNull(
        Way(R.string.time, Icon.TIME, View.TIME),
        Way(R.string.places, Icon.PLACE, View.PLACES),
        Way(R.string.traditions, Icon.TRADITION, View.TRADITIONS),
        if (gallery.archive.sky != null) Way(R.string.constellation, Icon.CONSTELLATION, View.CONSTELLATION) else null,
        if (gallery.archive.museum != null) Way(R.string.museum, Icon.MUSEUM, View.MUSEUM) else null,
        Way(R.string.find, Icon.FIND, View.FIND)
    )
    private val line = Paint()
    private val area = RectF()
    private val upright by lazy { Type.serif(NAME) }
    private val leaning by lazy { Type.italic(NAME, Palette.CLAY) }

    /** The same for all of them, so no name looks smaller than its neighbours. */
    private val size by spoken { ways.minOf { min(upright.fit(Words[it.label], wide - AIR, NAME).textSize, leaning.fit(Words[it.label], wide - AIR, NAME).textSize) } }
    private val shown = Spring(0f, 16f, 0.002f)
    private val mark = Spring(0f, 20f, 0.1f)
    private val marked = Spring(0f, 20f, 0.004f)

    fun draw(canvas: Canvas, present: Float, wanted: Boolean) {
        val target = if (wanted) 1f else 0f
        if (shown.target != target) shown.to(target)
        val alpha = shown.value * present
        if (alpha <= 0.01f) return
        val top = Screen.waysTop + (1f - alpha) * 50f
        line.color = Palette.PAPER
        line.alpha = (255 * alpha).toInt()
        canvas.drawRect(0f, top, Screen.WIDTH, Screen.dockTop, line)
        line.color = Palette.LINE.withAlpha(alpha)
        canvas.drawRect(Screen.EDGE, top, Screen.WIDTH - Screen.EDGE, top + 1.6f, line)

        val here = ways.indexOfFirst { it.view == gallery.view }
        if (here >= 0 && (marked.target == 0f || mark.target != middle(here))) {
            if (marked.value < 0.05f) mark.set(middle(here)) else mark.to(middle(here))
        }
        if (marked.target != (if (here >= 0) 1f else 0f)) marked.to(if (here >= 0) 1f else 0f)
        val strong = marked.value * alpha
        if (strong > 0.01f) {
            line.color = Palette.CLAY.withAlpha(strong)
            canvas.drawRect(mark.value - 46f, top - 1f, mark.value + 46f, top + 3f, line)
        }
        ways.forEachIndexed { index, way ->
            val on = index == here
            val color = if (on) Palette.CLAY else Palette.INK
            way.icon.draw(canvas, middle(index), top + 47f, 60f, color, alpha, 2.3f)
            val label = Words[way.label]
            canvas.drawTextCentred(label, middle(index), top + 106f, (if (on) leaning else upright).apply { textSize = size; this.color = color.withAlpha(alpha) })
        }
    }

    private val wide = (Screen.WIDTH - 2 * LEFT) / ways.size
    private fun middle(index: Int) = LEFT + (index + 0.5f) * wide

    fun grip(x: Float, y: Float): Grip? {
        if (y < Screen.waysTop || y > Screen.dockTop) return null
        val index = ((x - LEFT) / wide).toInt().coerceIn(0, ways.size - 1)
        val way = ways[index]
        area.set(LEFT + index * wide, Screen.waysTop + 2f, LEFT + (index + 1) * wide, Screen.dockTop)
        Frame.wake()
        return gallery.stage.ripples.on(area, x, y, grip = object : Grip() {
            override fun tap(x: Float, y: Float) = gallery.stage.open(Stop.Gallery(way.view))
        })
    }

    private companion object {
        const val LEFT = 20f

        /** The size of a name, and how much of its place stays free. */
        const val NAME = 25f
        const val AIR = 30f
    }
}
