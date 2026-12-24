package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Align
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Heading
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Scroll
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Cover
import kotlin.math.abs
import kotlin.math.max

/** A numbered list of traditions beside a hand of covers: the saints of the one that is chosen. */
class Traditions(gallery: Gallery) : Arrangement(gallery) {
    private class Row(val name: String, val saints: List<Saint>, val top: Float) {
        val leaning = TextBlock(name, Type.italic(36.5f, Palette.CLAY), NAME, 3, lineSpacing = 1.02f)
        val upright = TextBlock(leaning.broken, Type.serif(36.5f), NAME + 60f, 3, lineSpacing = 1.02f)
        val height = max(94f, upright.height + 46f)
        val era = era(saints)?.let { TextBlock(it, Type.italic(36f, Palette.CLAY), ERA, 2, Align.CENTRE, 1.12f) }
    }

    private val rows = ArrayList<Row>()
    private var chosen = 0
    private val scroll = Scroll(gallery.stage.context)
    private val fan = Fan(gallery.stage)

    /** The covers arrive with a small step to the side when another tradition is chosen. */
    private val arrive = Spring(0f, 15f, 0.002f)

    private val title = Heading("Traditions")
    private val number = Type.italic(29f)
    private val pager = Type.serif(40f)
    private val line = Paint()
    private val area = RectF()

    init {
        var top = 0f
        for (tradition in archive.traditions.sortedByDescending { it.saints.size }) Row(tradition.name, tradition.saints, top).also {
            rows.add(it)
            top += it.height
        }
        scroll.max = max(0f, top - (Screen.waysTop - TOP))
        fan.x = 832f
        fan.wide = 336f
        fan.y = TOP + (Screen.waysTop - TOP) * 0.38f
        if (rows.isNotEmpty()) fan.show(rows[0].saints)
    }

    override fun place(saint: Int, spot: Spot) = rest(spot)
    override fun delay(saint: Int) = 0f
    override fun origin(saint: Saint) = fan.origin(saint)

    private fun choose(index: Int) {
        if (index == chosen) return
        chosen = index
        fan.show(rows[index].saints)
        arrive.set(1f)
        arrive.to(0f)
        gallery.stage.tick(index)
    }

    override fun step() {
        scroll.step()
        fan.update()
    }

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f || rows.isEmpty()) return
        title.draw(canvas, Screen.EDGE, 142f, alpha)
        scroll.draw(canvas, 0f, TOP, LIST, Screen.waysTop - TOP) { own ->
            rows.forEachIndexed { index, row ->
                val top = TOP + row.top - scroll.position
                if (top > Screen.waysTop || top + row.height < TOP) return@forEachIndexed
                val on = index == chosen
                line.color = Palette.LINE.withAlpha(alpha)
                own.drawRect(Screen.EDGE, top, LIST - 20f, top + 1.6f, line)
                val name = if (on) row.leaning else row.upright
                val textTop = top + (row.height - name.height) / 2
                own.drawText((index + 1).toString().padStart(2, '0'), Screen.EDGE + 4f, textTop + 34f, number.apply { color = Palette.CLAY.withAlpha(alpha * if (on) 1f else 0.62f) })
                name.draw(own, Screen.EDGE + 62f, textTop, alpha)
                if (on) Cover.drawArrow(own, LIST - 20f, top + row.height / 2, 34f, Palette.CLAY.withAlpha(alpha), 2.6f)
            }
        }
        // Rows leave under this line.
        line.color = Palette.LINE.withAlpha(alpha)
        if (scroll.position > 0f) canvas.drawRect(Screen.EDGE, TOP, LIST - 20f, TOP + 1.6f, line)
    }

    override fun over(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f || rows.isEmpty()) return
        val come = arrive.value
        canvas.save()
        canvas.clipRect(LIST, 0f, Screen.WIDTH, Screen.waysTop)
        canvas.translate(come * 70f, 0f)
        fan.draw(canvas, alpha * (1f - come * 0.8f))
        canvas.restore()
        val row = rows[chosen]
        val members = row.saints
        if (members.size == 1) return
        row.era?.draw(canvas, fan.x - ERA / 2, pagerY + 74f, alpha * (1f - come))
        val y = pagerY
        val here = (fan.showing + 1).toString().padStart(2, '0')
        val all = " / ${members.size.toString().padStart(2, '0')}"
        val left = fan.x - (pager.measureText(here) + pager.measureText(all)) / 2
        canvas.drawText(here, left, y + 13f, pager.apply { color = Palette.INK.withAlpha(alpha) })
        canvas.drawText(all, left + pager.measureText(here), y + 13f, pager.apply { color = Palette.CLAY.withAlpha(alpha) })
        for (side in intArrayOf(-1, 1)) Cover.drawArrow(canvas, fan.x + side * 168f, y, 58f * side, Palette.CLAY.withAlpha(alpha), 3f)
    }

    private val pagerY get() = fan.y + fan.wide * Atlas.SHAPE / 2 + 96f

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.waysTop || rows.isEmpty()) return null
        if (x > LIST) {
            if (y > pagerY - 70f && y < pagerY + 70f && rows[chosen].saints.size > 1) {
                val side = if (x < fan.x) -1 else 1
                area.set(fan.x + side * 140f - 76f, pagerY - 60f, fan.x + side * 140f + 76f, pagerY + 60f)
                return gallery.stage.ripples.on(area, x, y, grip = object : Grip() {
                    override fun tap(x: Float, y: Float) = fan.step(side)
                })
            }
            return fan.grip(x, y) { saint, from -> gallery.open(saint, from) }
        }
        if (y < TOP) return null
        val still = !scroll.moving
        val at = y - TOP + scroll.position
        val index = rows.indexOfLast { it.top <= at }
        scroll.hold()
        val list = object : Grip() {
            private var thrown = false
            override fun drag(x: Float, y: Float, dx: Float, dy: Float) = scroll.drag(-dy, x / LIST)

            override fun release(vx: Float, vy: Float) {
                thrown = true
                scroll.release(-vy)
            }

            override fun tap(x: Float, y: Float) {
                if (still) choose(index)
            }

            override fun end() {
                if (!thrown) scroll.letGo()
                Frame.wake()
            }
        }
        if (!still) return list
        val row = rows[index]
        area.set(0f, max(TOP, TOP + row.top - scroll.position), LIST, TOP + row.top + row.height - scroll.position)
        return gallery.stage.ripples.on(area, x, y, grip = list)
    }

    companion object {
        private const val TOP = 226f
        private const val LIST = 498f
        private const val NAME = 318f
        private const val ERA = 420f

        /** When the saints of a tradition lived, as far as the archive knows. */
        fun era(saints: List<Saint>): String? {
            val centuries = saints.mapNotNull { it.century }.sorted()
            if (centuries.size < 2) return null
            fun named(century: Int) = "${abs(century)}${Time.ordinal(abs(century))}"
            val (first, last) = centuries.first() to centuries.last()
            return when {
                first == last -> "All in the\n${named(first)} century" + if (first < 0) " BCE" else ""
                first < 0 -> "From the ${named(first)} century BCE\nto the ${named(last)} century" + if (last < 0) " BCE" else ""
                else -> "From the ${named(first)}\nto the ${named(last)} century"
            }
        }
    }
}
