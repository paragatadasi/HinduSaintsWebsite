package org.hindusaints.kiosk.stage

import android.graphics.Bitmap
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Story
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Scroll
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.follow
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Look

/**
 * The narrow panel that never leaves: home, back, everything this visitor has seen, and the newest
 * stories. One touch returns to any of it, exactly as it was left.
 */
class Dock(private val stage: Stage) {
    private class Thumb(val stop: Stop) {
        val grow = Anim(0f).apply { to(1f, 640f, 360f) }
        var lit = 0f
        var x = Float.NaN
    }

    private val thumbs = ArrayList<Thumb>()
    private var newest = emptyList<Story>()
    private val strip = Scroll()
    private var backShown = 0f
    private var pressed: Any? = null

    private val back = Paint(Paint.ANTI_ALIAS_FLAG)
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val picture = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
    private val area = RectF()
    private val label by lazy { Type.label(23f) }
    private val heading by lazy { Type.caps(24f, Palette.GOLD, 0.06f) }
    private val hint by lazy { TextBlock("The saints you meet\nwill wait for you here", Type.body(26f, Palette.MUTED), 420f, 2, lineSpacing = 1.12f) }

    fun show(archive: Archive) {
        newest = archive.stories.take(NEWEST)
        thumbs.clear()
    }

    /** Catches up with the trail after every move. */
    fun follow() {
        val path = stage.trail.path
        thumbs.removeAll { thumb -> path.none { it === thumb.stop } }
        path.forEach { stop -> if (thumbs.none { it.stop === stop }) thumbs.add(Thumb(stop)) }
        strip.min = 0f
        strip.max = (thumbs.size * PITCH - (STRIP_RIGHT - STRIP_LEFT)).coerceAtLeast(0f)
        val at = thumbs.indexOfFirst { it.stop === stage.trail.current }
        if (at >= 0) strip.glideTo(at * PITCH - (STRIP_RIGHT - STRIP_LEFT) / 2 + PITCH / 2)
        Frame.wake()
    }

    fun draw(canvas: Canvas, look: Float) {
        val shown = ((look - 0.4f) / 0.6f).coerceIn(0f, 1f)
        if (shown <= 0f) return
        strip.step()
        val top = Screen.dockTop + (1f - shown) * 260f
        val middle = top + 100f

        area.set(MARGIN, top, Screen.WIDTH - MARGIN, top + Screen.DOCK)
        back.color = Palette.DEEP.withAlpha(0.94f * shown)
        canvas.drawRoundRect(area, 40f, 40f, back)
        edge.strokeWidth = 1.5f
        edge.color = Palette.GOLD.withAlpha(0.34f * shown)
        canvas.drawRoundRect(area, 40f, 40f, edge)

        // Home
        stage.art.emblem?.let {
            val size = if (pressed == HOME) 47f else 52f
            picture.alpha = (255 * shown).toInt()
            area.set(HOME_X - size, top + 68f - size, HOME_X + size, top + 68f + size)
            canvas.drawBitmap(it, null, area, picture)
        }
        canvas.drawTextCentred("Home", HOME_X, top + 150f, label.apply { color = Palette.TEXT.withAlpha(shown) })

        // Back
        val canGoBack = stage.trail.canGoBack
        backShown += ((if (canGoBack) 1f else 0f) - backShown) * follow(12f)
        if (kotlin.math.abs((if (canGoBack) 1f else 0f) - backShown) > 0.004f) Frame.wake()
        val faint = (0.28f + 0.72f * backShown) * shown
        back.color = Palette.RAISED.withAlpha(faint)
        canvas.drawCircle(BACK_X, top + 68f, if (pressed == BACK) 40f else 44f, back)
        edge.color = Palette.GOLD.withAlpha(0.5f * faint)
        canvas.drawCircle(BACK_X, top + 68f, if (pressed == BACK) 40f else 44f, edge)
        Icon.BACK.draw(canvas, BACK_X - 2f, top + 68f, 44f, Palette.BRIGHT, faint, 3.4f)
        canvas.drawTextCentred("Back", BACK_X, top + 150f, label.apply { color = Palette.TEXT.withAlpha(faint) })

        line(canvas, STRIP_LEFT - 12f, top, shown)
        drawPath(canvas, top, middle, shown)
        line(canvas, STRIP_RIGHT + 12f, top, shown)
        drawNewest(canvas, top, middle, shown)
    }

    private fun drawPath(canvas: Canvas, top: Float, middle: Float, shown: Float) {
        if (thumbs.isEmpty()) {
            hint.draw(canvas, STRIP_LEFT + 14f, top + (Screen.DOCK - hint.height) / 2, shown)
            return
        }
        canvas.drawText("Your path", STRIP_LEFT + 10f, top + 34f, heading.apply { color = Palette.GOLD.withAlpha(shown) })
        canvas.save()
        canvas.clipRect(STRIP_LEFT, top + 38f, STRIP_RIGHT, top + Screen.DOCK)
        thumbs.forEachIndexed { index, thumb ->
            val x = STRIP_LEFT + PITCH / 2 + index * PITCH - strip.position
            thumb.x = x
            val here = thumb.stop === stage.trail.current
            thumb.lit += ((if (here) 1f else 0f) - thumb.lit) * follow(14f)
            if (kotlin.math.abs((if (here) 1f else 0f) - thumb.lit) > 0.004f) Frame.wake()
            if (x < STRIP_LEFT - PITCH || x > STRIP_RIGHT + PITCH) return@forEachIndexed
            val grow = thumb.grow.value * (if (pressed === thumb) 0.92f else 1f)
            when (val stop = thumb.stop) {
                is Stop.Person -> round(canvas, stop, x, middle, grow, shown, thumb.lit)
                is Stop.Reading -> cover(canvas, stop.story, x, middle, 78f, 98f, grow, shown, thumb.lit)
                else -> Unit
            }
        }
        canvas.restore()
    }

    private fun round(canvas: Canvas, stop: Stop.Person, x: Float, y: Float, grow: Float, shown: Float, lit: Float) {
        val radius = 49f * grow
        val bitmap = stage.images.get(Look.COLOUR, stop.saint.portrait)
        area.set(x - radius, y - radius, x + radius, y + radius)
        if (bitmap != null) {
            picture.alpha = (255 * shown * grow).toInt()
            canvas.drawBitmap(bitmap, null, area, picture)
        } else if (stop.saint.portrait == null) stage.sky.medallion(canvas, stop.saint.index, x, y, radius, shown * grow)
        if (lit > 0.01f) {
            edge.strokeWidth = 4f
            edge.color = Palette.BRIGHT.withAlpha(shown * lit)
            canvas.drawCircle(x, y, radius + 4f, edge)
            edge.strokeWidth = 1.5f
        }
    }

    private val shaders = HashMap<Bitmap, BitmapShader>()
    private val fit = Matrix()

    private fun cover(canvas: Canvas, story: Story, x: Float, y: Float, width: Float, height: Float, grow: Float, shown: Float, lit: Float) {
        val halfWidth = width / 2 * grow
        val halfHeight = height / 2 * grow
        area.set(x - halfWidth, y - halfHeight, x + halfWidth, y + halfHeight)
        val bitmap = stage.images.get(Look.COVER, story.slides.first())
        if (bitmap == null) {
            back.color = Palette.RAISED.withAlpha(shown)
            canvas.drawRoundRect(area, 12f, 12f, back)
            return
        }
        if (shaders.size > 40) shaders.clear()
        val shader = shaders.getOrPut(bitmap) { BitmapShader(bitmap, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP) }
        fit.setScale(area.width() / bitmap.width, area.height() / bitmap.height)
        fit.postTranslate(area.left, area.top)
        shader.setLocalMatrix(fit)
        picture.shader = shader
        picture.alpha = (255 * shown).toInt()
        canvas.drawRoundRect(area, 12f, 12f, picture)
        picture.shader = null
        edge.strokeWidth = if (lit > 0.01f) 1.5f + 2.5f * lit else 1.5f
        edge.color = if (lit > 0.5f) Palette.BRIGHT.withAlpha(shown) else Palette.GOLD.withAlpha(0.45f * shown)
        canvas.drawRoundRect(area, 12f, 12f, edge)
        edge.strokeWidth = 1.5f
    }

    private fun drawNewest(canvas: Canvas, top: Float, middle: Float, shown: Float) {
        canvas.drawText("Newest stories", STRIP_RIGHT + 28f, top + 34f, heading.apply { color = Palette.GOLD.withAlpha(shown) })
        newest.forEachIndexed { index, story ->
            cover(canvas, story, newestX(index), middle + 2f, 88f, 110f, if (pressed === story) 0.92f else 1f, shown, 0f)
        }
    }

    private fun newestX(index: Int) = STRIP_RIGHT + 74f + index * 104f

    private fun line(canvas: Canvas, x: Float, top: Float, shown: Float) {
        edge.strokeWidth = 1.5f
        edge.color = Palette.GOLD.withAlpha(0.22f * shown)
        canvas.drawLine(x, top + 24f, x, top + Screen.DOCK - 24f, edge)
    }

    fun grip(x: Float, y: Float): Grip? {
        val middle = Screen.dockTop + 100f
        return when {
            y > Screen.dockTop + Screen.DOCK + 30f -> null
            x < (HOME_X + BACK_X) / 2 -> press(HOME) { stage.home() }
            x < STRIP_LEFT - 12f -> if (stage.trail.canGoBack) press(BACK) { stage.back() } else null
            x > STRIP_RIGHT + 12f -> {
                val index = newest.indices.minByOrNull { kotlin.math.abs(newestX(it) - x) } ?: return null
                val story = newest[index]
                stage.images.get(Look.SLIDE, story.slides.first(), urgent = true)
                press(story) { stage.open(Stop.Reading(story), Origin(newestX(index) - 44f, middle - 53f, newestX(index) + 44f, middle + 57f, 12f)) }
            }
            else -> {
                val thumb = thumbs.minByOrNull { kotlin.math.abs(it.x - x) }?.takeIf { kotlin.math.abs(it.x - x) < PITCH * 0.7f }
                (thumb?.stop as? Stop.Person)?.let { stage.images.get(Look.HERO, it.saint.portrait, urgent = true) }
                pressed = thumb
                strip.hold()
                object : Grip() {
                    private var thrown = false

                    override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
                        pressed = null
                        strip.drag(-dx)
                    }

                    override fun release(vx: Float, vy: Float) {
                        strip.release(-vx)
                        thrown = true
                    }

                    override fun tap(x: Float, y: Float) {
                        val stop = thumb?.stop ?: return
                        stage.open(stop, if (stop is Stop.Person) Origin.round(thumb.x, middle, 49f) else Origin(thumb.x - 39f, middle - 49f, thumb.x + 39f, middle + 49f, 12f))
                    }

                    override fun end() {
                        pressed = null
                        if (!thrown) strip.letGo()
                        Frame.wake()
                    }
                }
            }
        }
    }

    private fun press(what: Any, action: () -> Unit): Grip {
        pressed = what
        Frame.wake()
        return object : Grip() {
            override fun tap(x: Float, y: Float) = action()

            override fun end() {
                pressed = null
                Frame.wake()
            }
        }
    }

    private companion object {
        const val HOME = "home"
        const val BACK = "back"
        const val NEWEST = 3
        const val MARGIN = 14f
        const val HOME_X = 88f
        const val BACK_X = 204f
        const val STRIP_LEFT = 278f
        const val STRIP_RIGHT = 708f
        const val PITCH = 114f
    }
}
