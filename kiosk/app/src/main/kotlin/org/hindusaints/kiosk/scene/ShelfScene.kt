package org.hindusaints.kiosk.scene

import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import org.hindusaints.kiosk.content.Story
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Scroll
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Origin
import org.hindusaints.kiosk.stage.Scene
import org.hindusaints.kiosk.stage.Stage
import org.hindusaints.kiosk.stage.Stop
import kotlin.math.max

/** Every story as its cover, newest first. */
class ShelfScene(stage: Stage, private val shelf: Stop.Shelf, from: Origin?) : Scene(stage, shelf, from) {
    private val stories = stage.archive?.stories.orEmpty()
    private val scroll = Scroll()
    private val pictures = HashMap<Int, Picture>()
    private val titles = HashMap<Int, TextBlock>()
    private val image = RectF()
    private val paint = Paint()
    private val fade = Paint()
    private val title = Type.display(80f)
    private val hint = Type.body(29f, Palette.MUTED)
    private val date = Type.body(23f, Palette.MUTED)
    private var held = -1

    init {
        val rows = (stories.size + ACROSS - 1) / ACROSS
        scroll.max = max(0f, TOP + rows * PITCH_Y + 20f - Screen.contentBottom)
        scroll.position = shelf.scroll.coerceIn(0f, scroll.max)
        fade.shader = LinearGradient(0f, Screen.contentBottom - 70f, 0f, Screen.contentBottom + 6f, Palette.NIGHT.withAlpha(0f), Palette.NIGHT, Shader.TileMode.CLAMP)
    }

    override fun step() {
        scroll.step()
        shelf.scroll = scroll.position
    }

    override fun place(stop: Stop): Origin? {
        val index = if (stop is Stop.Reading) stop.story.index else return null
        return coverAt(index).takeIf { it.bottom > 0f && it.top < Screen.contentBottom }
    }

    private fun coverAt(index: Int): Origin {
        val top = y(index) - scroll.position
        return Origin(x(index), top, x(index) + WIDE, top + HIGH, 18f)
    }

    override fun draw(canvas: Canvas) {
        val part = open.value
        paint.color = Palette.NIGHT.withAlpha(ramp(part, 0f, 0.7f))
        canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.height, paint)
        val shown = ramp(part, 0.1f, 1f)
        val up = scroll.position
        val rise = (1f - part) * 130f
        canvas.save()
        canvas.clipRect(0f, 0f, Screen.WIDTH, Screen.contentBottom + 6f)
        canvas.translate(0f, rise - up)
        canvas.drawTextCentred("Stories", 540f, 138f, title.apply { color = Palette.CREAM.withAlpha(shown) })
        canvas.drawTextCentred("${stories.size} posts from @hindu_saints, newest first", 540f, 190f, hint.apply { color = Palette.MUTED.withAlpha(shown) })
        val first = (((up - TOP) / PITCH_Y).toInt() * ACROSS).coerceAtLeast(0)
        val last = ((((up + Screen.height - TOP) / PITCH_Y).toInt() + 1) * ACROSS).coerceAtMost(stories.size)
        for (index in first until last) drawCover(canvas, index, shown)
        canvas.restore()
        // The rows just out of sight load before they are needed, in the direction of travel or not.
        for (index in last until (last + 2 * ACROSS).coerceAtMost(stories.size)) stage.images.get(Look.COVER, stories[index].slides.first())
        for (index in (first - 2 * ACROSS).coerceAtLeast(0) until first) stage.images.get(Look.COVER, stories[index].slides.first())

        fade.alpha = (255 * shown).toInt()
        canvas.drawRect(0f, Screen.contentBottom - 70f, Screen.WIDTH, Screen.contentBottom + 6f, fade)
    }

    private fun drawCover(canvas: Canvas, index: Int, shown: Float) {
        val story = stories[index]
        val inset = if (index == held) 8f else 0f
        val left = x(index) + inset
        val top = y(index) + inset
        val right = x(index) + WIDE - inset
        val bottom = y(index) + HIGH - inset
        val picture = pictures.getOrPut(index % 24) { Picture() }
        val bitmap = stage.images.get(Look.COVER, story.slides.first())
        image.set(left, top, right, bottom)
        if (bitmap == null) {
            paint.color = Palette.SURFACE.withAlpha(shown)
            canvas.drawRoundRect(image, 18f, 18f, paint)
        } else picture.draw(canvas, bitmap, image, left, top, right, bottom, 18f, shown)
        picture.outline(canvas, left, top, right, bottom, 18f, 1.5f, 0.34f * shown)
        titles.getOrPut(index) { fittingText(story.title, WIDE - 8f, 26f, 21f, 1) { Type.label(it) } }.draw(canvas, x(index) + 6f, y(index) + HIGH + 10f, shown)
        story.postedAt?.let { canvas.drawText(StoryScene.readableDate(it), x(index) + 6f, y(index) + HIGH + 68f, date.apply { color = Palette.MUTED.withAlpha(shown) }) }
    }

    private fun x(index: Int) = SIDE + index % ACROSS * PITCH_X
    private fun y(index: Int) = TOP + index / ACROSS * PITCH_Y

    override fun grip(x: Float, y: Float): Grip {
        val column = ((x - SIDE) / PITCH_X).toInt().coerceIn(0, ACROSS - 1)
        val index = ((y + scroll.position - TOP) / PITCH_Y).toInt() * ACROSS + column
        val story: Story? = if (y + scroll.position < TOP) null else stories.getOrNull(index)
        // A touch that only stops a moving shelf should not open whatever happens to be there.
        val moving = scroll.moving
        if (story != null && !moving) {
            held = index
            stage.images.get(Look.SLIDE, story.slides.first(), urgent = true)
        }
        scroll.hold()
        return object : Grip() {
            private var thrown = false

            override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
                held = -1
                scroll.drag(-dy)
            }

            override fun release(vx: Float, vy: Float) {
                thrown = true
                scroll.release(-vy)
            }

            override fun tap(x: Float, y: Float) {
                if (story == null || moving) return
                stage.open(Stop.Reading(story), coverAt(index))
            }

            override fun end() {
                held = -1
                if (!thrown) scroll.letGo()
                Frame.wake()
            }
        }
    }

    private companion object {
        const val ACROSS = 3
        const val WIDE = 336f
        const val HIGH = 420f
        const val PITCH_X = 353f
        const val PITCH_Y = 514f
        const val SIDE = 19f
        const val TOP = 238f
    }
}
