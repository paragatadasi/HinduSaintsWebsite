package org.hindusaints.kiosk.scene

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Post
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Scroll
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextRight
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Cinema
import org.hindusaints.kiosk.stage.Origin
import org.hindusaints.kiosk.stage.Scene
import org.hindusaints.kiosk.stage.Stage
import org.hindusaints.kiosk.stage.Stop
import kotlin.math.abs
import kotlin.math.max

/** Every post as its cover, newest first. A handle at the side runs through the years. */
class ShelfScene(stage: Stage, private val shelf: Stop.Shelf, from: Origin?) : Scene(stage, shelf, from) {
    private val posts = stage.archive?.posts.orEmpty()
    private val scroll = Scroll(stage.context)
    private val titles = HashMap<Int, TextBlock>()
    private val dates = posts.map { it.postedAt?.let(PostScene::readableDate).orEmpty() }
    private val picture = Picture()
    private val area = RectF()
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val title = Words.heading(R.string.posts)
    private val hint = Type.serif(29f, Palette.SOFT)
    private val date = Type.italic(27f, Palette.SOFT)
    private val month = Type.italic(58f)

    /** The handle shows while the shelf moves and for a moment after. */
    private val handle = Spring(0f, 14f, 0.004f)
    private val grown = Spring(0f, 20f, 0.004f)
    private var seen = 0.0
    private var leafing = false

    private val window get() = Screen.dockTop

    init {
        val rows = (posts.size + ACROSS - 1) / ACROSS
        scroll.max = max(0f, TOP + rows * PITCH_Y - 10f - window)
        scroll.jumpTo(shelf.scroll)
    }

    override fun step() {
        scroll.step()
        shelf.scroll = scroll.position
        if (scroll.moving || leafing) seen = Frame.now
        val wanted = if (scroll.max > 4 * window && (leafing || seen > 0.0 && Frame.now - seen < LINGER)) 1f else 0f
        if (handle.target != wanted) handle.to(wanted)
        if (wanted == 1f && !scroll.moving) Frame.drift()
    }

    override fun place(stop: Stop): Origin? = if (stop is Stop.Reading) coverAt(stop.post.index).takeIf { it.inSight } else null

    private fun coverAt(index: Int): Origin {
        val top = y(index) - scroll.position
        return Origin(x(index), top, x(index) + WIDE, top + HIGH)
    }

    override fun draw(canvas: Canvas) {
        if (!moving) {
            scroll.draw(canvas, 0f, 0f, Screen.WIDTH, window) { drawShelf(it, window) }
            drawHandle(canvas)
        } else within(canvas, window()) { high -> drawShelf(canvas, high) }
    }

    private fun drawShelf(canvas: Canvas, high: Float) {
        paint.color = Palette.PAPER
        canvas.drawRect(0f, 0f, Screen.WIDTH, high, paint)
        val up = scroll.position
        canvas.save()
        canvas.translate(0f, -up)
        if (up < TOP) {
            title.draw(canvas, Screen.EDGE, 142f, 1f)
            val said = Words.count(R.plurals.posts_line, posts.size)
            canvas.drawText(said, Screen.EDGE + 2f, 190f, hint.fit(said, Screen.WIDTH - 2 * Screen.EDGE, 29f))
        }
        val first = (((up - TOP) / PITCH_Y).toInt() * ACROSS).coerceAtLeast(0)
        val last = ((((up + high - TOP) / PITCH_Y).toInt() + 1) * ACROSS).coerceAtMost(posts.size)
        for (index in first until last) drawCover(canvas, index)
        canvas.restore()
        // The rows just out of sight load before they are needed.
        for (index in last until (last + 3 * ACROSS).coerceAtMost(posts.size)) stage.images.get(Look.COVER, posts[index].slides.first())
        for (index in (first - 2 * ACROSS).coerceAtLeast(0) until first) stage.images.get(Look.COVER, posts[index].slides.first())
    }

    private fun drawCover(canvas: Canvas, index: Int) {
        val post = posts[index]
        val bitmap = stage.images.get(Look.COVER, post.slides.first())
        area.set(x(index), y(index), x(index) + WIDE, y(index) + HIGH)
        if (bitmap == null) {
            paint.color = Palette.SHADE
            canvas.drawRect(area, paint)
        } else picture.draw(canvas, bitmap, area)
        if (stage.cinema.has(post)) Cinema.mark(canvas, area)
        val name = titles.getOrPut(index) { TextBlock(post.title, Type.serif(30f), WIDE, 2, lineSpacing = 1.02f) }
        name.draw(canvas, x(index), y(index) + HIGH + 14f)
        canvas.drawText(dates[index], x(index), y(index) + HIGH + 42f + name.height, date)
    }

    private fun x(index: Int) = Screen.EDGE + index % ACROSS * PITCH_X
    private fun y(index: Int) = TOP + index / ACROSS * PITCH_Y

    // ---- The handle ----

    private val track get() = window - 2 * RAIL - HANDLE
    private val handleY get() = RAIL + (if (scroll.max > 0f) scroll.position / scroll.max else 0f) * track + HANDLE / 2

    private fun drawHandle(canvas: Canvas) {
        val alpha = handle.value
        if (alpha <= 0.01f) return
        val held = grown.value
        val wide = 6f + 5f * held
        val right = Screen.WIDTH - 15f
        val y = handleY
        paint.color = Palette.CLAY.withAlpha(alpha * (0.6f + 0.4f * held))
        area.set(right - wide, y - HANDLE / 2, right, y + HANDLE / 2)
        canvas.drawRect(area, paint)
        if (held <= 0.01f) return
        // The month of the post at the top of what can be seen.
        val index = ((scroll.position + window * 0.3f - TOP) / PITCH_Y).toInt().coerceAtLeast(0) * ACROSS
        val text = posts.getOrNull(index)?.postedAt?.let(PostScene::readableMonth).orEmpty()
        val room = month.measureText(text) + 84f
        area.set(right - 96f - room, y - 66f, right - 96f, y + 66f)
        stage.printer.shadow(canvas, area.left, area.top, area.width(), area.height(), held * 0.8f)
        paint.color = Palette.PAPER.withAlpha(held)
        canvas.drawRect(area, paint)
        canvas.drawTextRight(text, area.right - 42f, y + 18f, month.apply { color = Palette.INK.withAlpha(held) })
    }

    private inner class Leaf(y: Float) : Grip() {
        private val off = handleY - y

        init {
            leafing = true
            scroll.hold()
            grown.to(1f)
        }

        override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
            scroll.jumpTo(((y + off - RAIL - HANDLE / 2) / track).coerceIn(0f, 1f) * scroll.max)
            stage.tick((scroll.position / PITCH_Y).toInt())
        }

        override fun end() {
            leafing = false
            scroll.letGo()
            grown.to(0f)
        }
    }

    override fun grip(x: Float, y: Float): Grip {
        if (handle.value > 0.3f && x > Screen.WIDTH - 80f && abs(y - handleY) < HANDLE / 2 + 50f) return Leaf(y)
        val still = !scroll.moving
        val column = ((x - Screen.EDGE + (PITCH_X - WIDE) / 2) / PITCH_X).toInt().coerceIn(0, ACROSS - 1)
        val index = if (y + scroll.position < TOP) -1 else ((y + scroll.position - TOP) / PITCH_Y).toInt() * ACROSS + column
        // A touch that only stops a moving shelf should not open whatever happens to be there.
        val post: Post? = if (still) posts.getOrNull(index) else null
        if (post != null) stage.images.get(Look.SLIDE, post.slides.first(), urgent = true)
        scroll.hold()
        val grip = object : Grip() {
            private var decided = false
            private var pulled: Grip? = null
            private var thrown = false

            override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
                if (!decided && (dx != 0f || dy != 0f)) {
                    decided = true
                    if (dy > 0f && scroll.position <= 0f && still) {
                        scroll.letGo()
                        pulled = stage.pullDown()
                    }
                }
                val pulled = pulled
                if (pulled != null) pulled.drag(x, y, dx, dy) else scroll.drag(-dy, x / Screen.WIDTH)
            }

            override fun release(vx: Float, vy: Float) {
                thrown = true
                val pulled = pulled
                if (pulled != null) pulled.release(vx, vy) else scroll.release(-vy)
            }

            override fun tap(x: Float, y: Float) {
                if (post != null) stage.open(Stop.Reading(post), coverAt(index))
            }

            override fun end() {
                if (!thrown) scroll.letGo()
                Frame.wake()
            }
        }
        if (post == null) return grip
        val at = coverAt(index)
        area.set(at.left, at.top, at.right, at.bottom)
        return stage.ripples.on(area, x, y, grip = grip)
    }

    private companion object {
        const val ACROSS = 3
        const val WIDE = 302f
        const val HIGH = 377.5f
        const val PITCH_X = 331f
        const val PITCH_Y = 540f
        const val TOP = 238f

        const val HANDLE = 110f
        const val RAIL = 40f

        /** Milliseconds the handle stays after the shelf has come to rest. */
        const val LINGER = 1600.0
    }
}
