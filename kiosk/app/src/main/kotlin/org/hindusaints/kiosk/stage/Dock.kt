package org.hindusaints.kiosk.stage

import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Post
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Scroll
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.drawTextRight
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.image.Look
import kotlin.math.abs

/**
 * The narrow panel that never leaves: home, back, the language, everything this visitor has seen, and the newest
 * posts with the way to all of them. One touch returns to any of it, exactly as it was left.
 */
class Dock(private val stage: Stage) {
    private class Thumb(val stop: Stop) {
        /** A new one grows into the row; its neighbours are already in place. */
        val grow = Spring(0f, 14f, 0.002f).apply { to(1f) }
        var x = Float.NaN
    }

    private val thumbs = ArrayList<Thumb>()
    private var newest = emptyList<Post>()
    private val strip = Scroll(stage.context, sideways = true)
    private val backShown = Spring(0f, 16f, 0.004f)

    /** The line under the page that is open slides along with the visitor. */
    private val mark = Spring(0f, 20f, 0.2f)
    private val marked = Spring(0f, 20f, 0.004f)

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val veil = Paint().apply { shader = LinearGradient(0f, 0f, VEIL, 0f, Palette.PAPER, Palette.PAPER.withAlpha(0f), Shader.TileMode.CLAMP) }
    private val area = RectF()
    private val label = Type.sans(25f, Palette.INK)
    private val heading = Type.italic(27f, Palette.CLAY)
    private val hint by spoken { fittingText(Words[R.string.path_hint], STRIP_RIGHT - STRIP_LEFT - 28f, 28f, 19f, 2, spacing = 1.14f) { Type.italic(it, Palette.SOFT) } }

    fun show(archive: Archive) {
        newest = archive.posts.take(NEWEST)
        thumbs.clear()
    }

    /** Catches up with the trail after every move. */
    fun follow() {
        val path = stage.trail.path
        thumbs.removeAll { thumb -> path.none { it === thumb.stop } }
        path.forEach { stop -> if (thumbs.none { it.stop === stop }) thumbs.add(Thumb(stop)) }
        strip.max = (thumbs.size * PITCH - (STRIP_RIGHT - STRIP_LEFT)).coerceAtLeast(0f)
        backShown.to(if (stage.trail.canGoBack) 1f else 0f)
        val at = thumbs.indexOfFirst { it.stop === stage.trail.current }
        if (at >= 0) {
            strip.glideTo(at * PITCH - (STRIP_RIGHT - STRIP_LEFT) / 2 + PITCH / 2)
            val x = (at + 0.5f) * PITCH
            if (marked.value < 0.05f) mark.set(x) else mark.to(x)
        }
        marked.to(if (at >= 0) 1f else 0f)
        Frame.wake()
    }

    fun draw(canvas: Canvas, look: Float) {
        val shown = ramp(look, 0.3f, 1f)
        if (shown <= 0f) return
        strip.step()
        val top = Screen.dockTop + (1f - shown) * (Screen.height - Screen.dockTop)
        paint.color = Palette.PAPER
        canvas.drawRect(0f, top, Screen.WIDTH, Screen.height, paint)
        paint.color = Palette.LINE
        canvas.drawRect(0f, top, Screen.WIDTH, top + 1.6f, paint)

        // The sun is home.
        val disc = stage.art.sun
        area.set(HOME_X - 29f, top + 74f - 29f, HOME_X + 29f, top + 74f + 29f)
        paint.color = Palette.SUN
        if (disc == null) canvas.drawOval(area, paint) else canvas.drawBitmap(disc, null, area, paint)
        name(canvas, Words[R.string.home], HOME_X, top, Palette.INK)

        val faint = 0.24f + 0.76f * backShown.value
        Cover.drawArrow(canvas, BACK_X - 29f, top + 74f, -58f, Palette.CLAY.withAlpha(faint), 3.2f)
        name(canvas, Words[R.string.back], BACK_X, top, Palette.INK.withAlpha(faint))

        Icon.LANGUAGE.draw(canvas, LANGUAGE_X, top + 74f, 62f, Palette.CLAY, 1f, 2.3f)
        name(canvas, Words.language.title, LANGUAGE_X, top, Palette.INK)

        paint.color = Palette.LINE
        canvas.drawRect(STRIP_LEFT - 14f, top + 30f, STRIP_LEFT - 12.4f, top + Screen.DOCK - 22f, paint)
        canvas.drawRect(STRIP_RIGHT + 12.4f, top + 30f, STRIP_RIGHT + 14f, top + Screen.DOCK - 22f, paint)
        drawPath(canvas, top)
        drawNewest(canvas, top)
    }

    private fun name(canvas: Canvas, text: String, x: Float, top: Float, color: Int) =
        canvas.drawTextCentred(text, x, top + 140f, label.fit(text, BACK_X - HOME_X - 6f, 25f).apply { this.color = color })

    private fun drawPath(canvas: Canvas, top: Float) {
        if (thumbs.isEmpty()) {
            hint.draw(canvas, STRIP_LEFT + 14f, top + (Screen.DOCK - hint.height) / 2)
            return
        }
        Words[R.string.your_path].let { canvas.drawText(it, STRIP_LEFT + 10f, top + 35f, heading.fit(it, STRIP_RIGHT - STRIP_LEFT - 30f, 27f)) }
        strip.draw(canvas, STRIP_LEFT, top + PICTURES, STRIP_RIGHT - STRIP_LEFT, 116f) { own ->
            thumbs.forEachIndexed { index, thumb ->
                val x = STRIP_LEFT + PITCH / 2 + index * PITCH - strip.position
                thumb.x = x
                if (x < STRIP_LEFT - PITCH || x > STRIP_RIGHT + PITCH) return@forEachIndexed
                val grow = thumb.grow.value
                own.save()
                own.translate(x, top + PICTURES + HIGH / 2)
                own.scale(grow, grow)
                when (val stop = thumb.stop) {
                    is Stop.Person -> stage.printer.stamp(own, stop.saint, -PERSON / 2, -HIGH / 2, PERSON, 1f, met = true)
                    is Stop.Reading -> cover(own, stop.post, 0f, 0f)
                    else -> Unit
                }
                own.restore()
            }
            val here = marked.value
            if (here > 0.01f) {
                paint.color = Palette.CLAY.withAlpha(here)
                val x = STRIP_LEFT + mark.value - strip.position
                own.drawRect(x - PERSON / 2, top + PICTURES + HIGH + 9f, x + PERSON / 2, top + PICTURES + HIGH + 13f, paint)
            }
        }
        // Where the path goes on, it fades into the paper instead of ending at a line.
        fade(canvas, STRIP_LEFT, 1f, top, strip.position)
        fade(canvas, STRIP_RIGHT, -1f, top, strip.max - strip.position)
    }

    private fun fade(canvas: Canvas, edge: Float, inward: Float, top: Float, more: Float) {
        val alpha = ramp(more, 0f, 40f)
        if (alpha <= 0.01f) return
        veil.alpha = (255 * alpha).toInt()
        canvas.save()
        canvas.translate(edge, 0f)
        canvas.scale(inward, 1f)
        canvas.drawRect(0f, top + PICTURES - 2f, VEIL, top + PICTURES + 116f, veil)
        canvas.restore()
    }

    private fun cover(canvas: Canvas, post: Post, x: Float, y: Float) {
        area.set(x - POST / 2, y - HIGH / 2, x + POST / 2, y + HIGH / 2)
        val bitmap = stage.images.get(Look.COVER, post.slides.first())
        if (bitmap == null) {
            paint.color = Palette.SHADE
            canvas.drawRect(area, paint)
            return
        }
        paint.color = BLACK
        canvas.drawBitmap(bitmap, null, area, paint)
        if (stage.cinema.has(post)) Cinema.mark(canvas, area)
    }

    private fun drawNewest(canvas: Canvas, top: Float) {
        val all = Words[R.string.see_all]
        label.fit(all, 150f, 25f)
        val room = SEE_ALL - 40f - label.measureText(all) - 18f - (STRIP_RIGHT + 34f)
        Cover.drawArrow(canvas, SEE_ALL, top + 26f, 28f, Palette.CLAY, 2.4f)
        canvas.drawTextRight(all, SEE_ALL - 40f, top + 35f, label.apply { color = Palette.CLAY })
        Words[R.string.newest].let { canvas.drawText(it, STRIP_RIGHT + 34f, top + 35f, heading.fit(it, room, 27f)) }
        newest.forEachIndexed { index, post -> cover(canvas, post, newestX(index), top + PICTURES + HIGH / 2) }
    }

    private fun newestX(index: Int) = STRIP_RIGHT + 34f + POST / 2 + index * 106f

    fun grip(x: Float, y: Float): Grip? {
        val top = Screen.dockTop
        if (y > top + Screen.DOCK + 30f) return null
        val middle = (HOME_X + BACK_X) / 2
        return when {
            x < middle -> press(x, y, 0f, middle) { stage.home() }
            x > (BACK_X + LANGUAGE_X) / 2 && x < STRIP_LEFT - 13f -> press(x, y, (BACK_X + LANGUAGE_X) / 2, STRIP_LEFT - 14f) { stage.languages.show() }
            x < STRIP_LEFT - 13f -> if (stage.trail.canGoBack) press(x, y, middle, (BACK_X + LANGUAGE_X) / 2) { stage.back() } else null
            x > STRIP_RIGHT + 13f && y < top + PICTURES - 4f -> {
                area.set(STRIP_RIGHT + 14f, top + 2f, Screen.WIDTH, top + PICTURES - 4f)
                stage.ripples.on(area, x, y, grip = object : Grip() {
                    override fun tap(x: Float, y: Float) = stage.open(Stop.Shelf())
                })
            }
            x > STRIP_RIGHT + 13f -> {
                val index = newest.indices.minByOrNull { abs(newestX(it) - x) } ?: return null
                val post = newest[index]
                stage.images.get(Look.SLIDE, post.slides.first(), urgent = true)
                val from = picture(newestX(index), POST)
                area.set(from.left, from.top, from.right, from.bottom)
                stage.ripples.on(area, x, y, grip = object : Grip() {
                    override fun tap(x: Float, y: Float) = stage.open(Stop.Reading(post), from)
                })
            }
            else -> path(x, y)
        }
    }

    private fun picture(x: Float, wide: Float, close: Boolean = false): Origin {
        val top = Screen.dockTop + PICTURES
        return Origin(x - wide / 2, top, x + wide / 2, top + HIGH, close = close)
    }

    private fun path(x: Float, y: Float): Grip {
        val still = !strip.moving
        val thumb = if (still) thumbs.minByOrNull { abs(it.x - x) }?.takeIf { abs(it.x - x) < PITCH * 0.6f } else null
        (thumb?.stop as? Stop.Person)?.let {
            stage.images.get(Look.HERO, it.saint.portrait, urgent = true)
            stage.images.get(Look.WORDS, it.saint.id, urgent = true)
        }
        strip.hold()
        val grip = object : Grip() {
            private var thrown = false
            override fun drag(x: Float, y: Float, dx: Float, dy: Float) = strip.drag(-dx)

            override fun release(vx: Float, vy: Float) {
                strip.release(-vx)
                thrown = true
            }

            override fun tap(x: Float, y: Float) {
                val stop = thumb?.stop ?: return
                stage.open(stop, if (stop is Stop.Person) picture(thumb.x, PERSON, close = true) else picture(thumb.x, POST))
            }

            override fun end() {
                if (!thrown) strip.letGo()
            }
        }
        if (thumb == null) return grip
        val from = picture(thumb.x, if (thumb.stop is Stop.Person) PERSON else POST)
        area.set(from.left.coerceAtLeast(STRIP_LEFT), from.top, from.right.coerceAtMost(STRIP_RIGHT), from.bottom)
        return stage.ripples.on(area, x, y, grip = grip)
    }

    private fun press(x: Float, y: Float, left: Float, right: Float, action: () -> Unit): Grip {
        area.set(left, Screen.dockTop + 2f, right, Screen.dockTop + Screen.DOCK)
        return stage.ripples.on(area, x, y, grip = object : Grip() {
            override fun tap(x: Float, y: Float) = action()
        })
    }

    private companion object {
        const val BLACK = 0xFF000000.toInt()
        const val NEWEST = 3
        const val HOME_X = 66f
        const val BACK_X = 164f
        const val LANGUAGE_X = 262f
        const val STRIP_LEFT = 326f
        const val STRIP_RIGHT = 704f

        /** Four pictures and a part of the fifth, which says that there are more. */
        const val PITCH = 88f
        const val VEIL = 46f
        const val SEE_ALL = 1046f

        /** Pictures begin this far below the dock's upper edge. A saint is five wide and six high, a post four and five. */
        const val PICTURES = 54f
        const val HIGH = 98f
        const val PERSON = HIGH / Atlas.SHAPE
        const val POST = HIGH * 0.8f
    }
}
