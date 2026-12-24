package org.hindusaints.kiosk.scene

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.os.SystemClock
import org.hindusaints.kiosk.core.Align
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.caption
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.follow
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Icon
import org.hindusaints.kiosk.stage.Origin
import org.hindusaints.kiosk.stage.Scene
import org.hindusaints.kiosk.stage.Stage
import org.hindusaints.kiosk.stage.Stop
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * An Instagram post, read like a book. Pages follow the finger one to one, the large arrows sit at
 * hand height, and the row of marks between them can be dragged to leaf through quickly.
 */
class StoryScene(stage: Stage, private val reading: Stop.Reading, from: Origin?) : Scene(stage, reading, from) {
    private val story = reading.story
    private val saint = story.saints.firstOrNull()
    private val pages = story.slides
    /** One more after the last page, for where to go next. */
    private val last = pages.size

    private var position = reading.page.toFloat()
    private var goal = reading.page
    private var speed = 0f
    private var held = false
    private var previousHeld = 0f
    private var nextHeld = 0f
    private var previousDown = false
    private var nextDown = false

    private val title = fittingText(story.title, 700f, 46f, 34f, 1) { Type.display(it) }
    private val date = story.postedAt?.let { Type.body(28f, Palette.MUTED) to readableDate(it) }
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val picture = Picture()
    private val image = RectF()
    private val area = RectF()
    private val count = Type.label(32f)
    private val ending by lazy { Ending() }

    private val controlTop = Screen.contentBottom - CONTROL
    private val room = controlTop - 14f - HEADER

    init {
        preload(goal)
    }

    private fun preload(page: Int) {
        for (step in intArrayOf(0, 1, -1, 2, -2)) pages.getOrNull(page + step)?.let { stage.images.get(Look.SLIDE, it, urgent = step in -1..1) }
    }

    private fun turnTo(page: Int) {
        goal = page.coerceIn(0, last)
        // A palm may rest on the page while somebody else turns it.
        held = false
        reading.page = goal
        preload(goal)
        Frame.wake()
    }

    override fun place(stop: Stop): Origin? = when {
        goal == last -> ending.place(stop)
        stop is Stop.Person && stop.saint === saint -> FACE
        else -> null
    }

    override fun step() {
        if (!held) {
            // A spring without bounce: quick to answer, calm to arrive.
            val pull = 210f
            val brake = 29f
            speed += ((goal - position) * pull - speed * brake) * Frame.step
            position += speed * Frame.step
            if (abs(goal - position) < 0.0006f && abs(speed) < 0.01f) {
                position = goal.toFloat()
                speed = 0f
            } else Frame.wake()
        }
        previousHeld += ((if (previousDown) 1f else 0f) - previousHeld) * follow(if (previousDown) 50f else 12f)
        nextHeld += ((if (nextDown) 1f else 0f) - nextHeld) * follow(if (nextDown) 50f else 12f)
        if (abs((if (nextDown) 1f else 0f) - nextHeld) + abs((if (previousDown) 1f else 0f) - previousHeld) > 0.01f) Frame.wake()
    }

    override fun draw(canvas: Canvas) {
        val part = open.value
        paint.color = Palette.NIGHT.withAlpha(if (origin == null) part else ramp(part, 0f, 0.6f))
        canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.height, paint)
        if (part < 1f) drawGrowing(canvas, part) else drawPages(canvas)
        val shown = ramp(part, 0.6f, 1f)
        if (shown > 0f) {
            drawHeader(canvas, shown)
            drawControls(canvas, shown)
        }
    }

    /** The page the visitor touched swells to full width. */
    private fun drawGrowing(canvas: Canvas, part: Float) {
        val index = position.roundToInt().coerceIn(0, last)
        if (index == last) {
            canvas.saveLayerAlpha(0f, 0f, Screen.WIDTH, controlTop, (255 * part).toInt())
            ending.draw(canvas, 0f)
            canvas.restore()
            return
        }
        val bitmap = bitmapOf(index)
        val full = frame(bitmap)
        val from = origin
        val shape = if (from == null) full else Origin.between(from, full, part)
        val alpha = if (from == null) part else if (closing) min(1f, part * 6f) else 1f
        if (bitmap == null) return
        image.set(shape.left, shape.top, shape.right, shape.top + (shape.right - shape.left) * bitmap.height / bitmap.width)
        picture.draw(canvas, bitmap, image, shape.left, shape.top, shape.right, min(shape.bottom, image.bottom), shape.corner, alpha)
    }

    private fun drawPages(canvas: Canvas) {
        val first = floor(position).toInt()
        for (index in first..first + 1) {
            val left = (index - position) * (Screen.WIDTH + GAP)
            if (left >= Screen.WIDTH || left <= -Screen.WIDTH) continue
            if (index == last) {
                ending.draw(canvas, left)
                continue
            }
            if (index !in pages.indices) continue
            val bitmap = bitmapOf(index)
            val frame = frame(bitmap)
            image.set(left + frame.left, frame.top, left + frame.right, frame.bottom)
            if (bitmap == null) {
                paint.color = Palette.SURFACE
                canvas.drawRect(image, paint)
                stage.art.emblem?.let {
                    paint.alpha = 70
                    area.set(image.centerX() - 100f, image.centerY() - 100f, image.centerX() + 100f, image.centerY() + 100f)
                    canvas.drawBitmap(it, null, area, paint)
                }
                continue
            }
            paint.alpha = 255
            paint.isFilterBitmap = true
            canvas.drawBitmap(bitmap, null, image, paint)
        }
    }

    /** Full size when ready, the small cover until then. */
    private fun bitmapOf(index: Int): Bitmap? =
        stage.images.get(Look.SLIDE, pages[index], urgent = index == goal) ?: stage.images.peek(Look.PAGE, pages[index]) ?: if (index == 0) stage.images.get(Look.COVER, pages[0]) else null

    /** The whole page, as large as fits and never out of shape. */
    private fun frame(bitmap: Bitmap?): Origin {
        val ratio = if (bitmap == null) 1.25f else bitmap.height / bitmap.width.toFloat()
        val wide = min(Screen.WIDTH, room / ratio)
        val high = wide * ratio
        val left = (Screen.WIDTH - wide) / 2
        val top = HEADER + (room - high) / 2
        return Origin(left, top, left + wide, top + high, 0f)
    }

    private fun drawHeader(canvas: Canvas, shown: Float) {
        var x = 40f
        if (saint != null) {
            stage.sky.medallion(canvas, saint.index, 74f, HEADER / 2, 37f, shown)
            x = 130f
        }
        title.draw(canvas, x, (HEADER - title.height) / 2, shown)
        date?.let { (paint, text) -> canvas.drawText(text, Screen.WIDTH - 40f - paint.measureText(text), HEADER / 2 + 10f, paint.apply { color = Palette.MUTED.withAlpha(shown) }) }
    }

    private fun drawControls(canvas: Canvas, shown: Float) {
        val middle = controlTop + CONTROL / 2
        arrow(canvas, 96f, middle, Icon.BACK, previousHeld, shown * if (goal > 0) 1f else 0.25f)
        arrow(canvas, Screen.WIDTH - 96f, middle, Icon.NEXT, nextHeld, shown * if (goal < last) 1f else 0.25f)

        val label = if (goal >= last) "The end" else "${goal + 1} of ${pages.size}"
        canvas.drawTextCentred(label, 540f, controlTop + 42f, count.apply { color = Palette.TEXT.withAlpha(shown) })
        val wide = (MARKS_RIGHT - MARKS_LEFT) / pages.size
        for (index in pages.indices) {
            val near = (1f - abs(position - index)).coerceIn(0f, 1f)
            val left = MARKS_LEFT + index * wide + 4f
            val high = 9f + 9f * near
            area.set(left, controlTop + 84f - high / 2, left + wide - 8f, controlTop + 84f + high / 2)
            paint.color = (if (index <= position + 0.5f) Palette.BRIGHT else Palette.MUTED).withAlpha(shown * (if (index <= position + 0.5f) 0.55f + 0.45f * near else 0.28f))
            canvas.drawRoundRect(area, high / 2, high / 2, paint)
        }
    }

    private fun arrow(canvas: Canvas, x: Float, y: Float, icon: Icon, held: Float, alpha: Float) {
        val half = 58f - 4f * held
        paint.color = Palette.RAISED.withAlpha(alpha)
        canvas.drawCircle(x, y, half, paint)
        if (held > 0.01f) {
            paint.color = Palette.AMBER.withAlpha(alpha * held * 0.6f)
            canvas.drawCircle(x, y, half, paint)
        }
        picture.outline(canvas, x - half, y - half, x + half, y + half, half, 2f, 0.7f * alpha)
        icon.draw(canvas, x + if (icon == Icon.BACK) -2f else 2f, y, 58f, Palette.BRIGHT, alpha, 3.2f)
    }

    override fun grip(x: Float, y: Float): Grip? {
        if (y > controlTop - 6f) {
            if (x < 200f) return button({ previousDown = it }) { turnTo(goal - 1) }
            if (x > Screen.WIDTH - 200f) return button({ nextDown = it }) { turnTo(goal + 1) }
            return Leaf().also { it.at(x) }
        }
        if (y < HEADER && saint != null && x < 760f) {
            stage.images.get(Look.HERO, saint.portrait, urgent = true)
            return object : Grip() {
                override fun tap(x: Float, y: Float) = stage.open(Stop.Person(saint), FACE)
            }
        }
        return Swipe(if (goal == last && !held) ending.touched(x, y) else null)
    }

    private fun button(press: (Boolean) -> Unit, action: () -> Unit): Grip {
        press(true)
        // The page turns on touch, not on lift: that is what makes it feel immediate.
        action()
        return object : Grip() {
            override fun end() = press(false)
        }
    }

    /** Dragging along the marks leafs through the pages. */
    private inner class Leaf : Grip() {
        fun at(x: Float) = turnTo(((x - MARKS_LEFT) / (MARKS_RIGHT - MARKS_LEFT) * pages.size).toInt().coerceIn(0, pages.size - 1))
        override fun drag(x: Float, y: Float, dx: Float, dy: Float) = at(x)
    }

    private inner class Swipe(private val action: (() -> Unit)?) : Grip() {
        private val start = goal
        private val since = SystemClock.uptimeMillis()

        init {
            // Catch a page that is still turning.
            held = true
            speed = 0f
        }

        override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
            held = true
            val beyond = position < 0f || position > last
            position -= dx / (Screen.WIDTH + GAP) * if (beyond) 0.35f else 1f
            Frame.wake()
        }

        override fun release(vx: Float, vy: Float) {
            speed = -vx / (Screen.WIDTH + GAP)
            val flick = abs(vx) > 320f && abs(vx) > abs(vy)
            turnTo(if (flick) (if (vx < 0f) floor(position).toInt() + 1 else floor(position).toInt()).coerceIn(start - 1, start + 1) else position.roundToInt())
        }

        override fun tap(x: Float, y: Float) {
            if (action != null) return action.invoke()
            if (goal != start || SystemClock.uptimeMillis() - since > RESTING) return
            // The sides of a page turn it, as people expect from the same post on their phone.
            if (goal < last && x > Screen.WIDTH * 0.62f) turnTo(goal + 1) else if (x < Screen.WIDTH * 0.38f) turnTo(goal - 1)
        }

        override fun end() {
            held = false
            Frame.wake()
        }
    }

    /** After the last page: the saint, others close to them, more stories, and a link to take away. */
    private inner class Ending {
        private val meet = TextBlock(if (saint != null) "The story of" else "The end", Type.caps(34f, Palette.GOLD, 0.08f), 660f, 1)
        private val name = fittingText(saint?.name ?: story.title, 640f, 88f, 54f, 3, spacing = 0.88f) { Type.display(it) }
        private val others = (saint?.kin?.map { it.saint } ?: emptyList()).take(4)
        private val otherNames = others.map { caption(it.name, 236f, 25f, 0.98f) }
        private val stories = stage.archive?.stories.orEmpty().let { all -> (1..4).mapNotNull { step -> all.getOrNull((story.index + step) % all.size) } }.filter { it !== story }
        private val covers = stories.map { Picture() }
        private val heading = Type.caps(31f, Palette.GOLD, 0.07f)
        private val qr = Qr(story.url.ifEmpty { stage.site })
        private val note = TextBlock("Follow @hindu_saints", Type.display(48f), 660f, 2, lineSpacing = 0.96f)
        private val hint = TextBlock("Point your phone’s camera at the code to open this story on Instagram.", Type.body(28f, Palette.MUTED), 640f, 3, lineSpacing = 1.18f)

        // Spread over the room there is, so a taller or shorter panel stays balanced.
        private val spare = ((controlTop - HEADER - 1290f) / 4).coerceIn(0f, 60f)
        private val faceY = HEADER + 140f + spare * 0.5f
        private val othersTop = faceY + 170f + spare
        private val othersY = othersTop + 58f + 74f
        private val storiesTop = if (others.isEmpty()) othersTop else othersY + 74f + 82f + spare
        private val coversTop = storiesTop + 44f
        private val qrY = coversTop + COVER_HIGH + 40f + spare

        fun draw(canvas: Canvas, left: Float) {
            canvas.save()
            canvas.translate(left, 0f)
            val textX = if (saint != null) 358f else 60f
            if (saint != null) stage.sky.medallion(canvas, saint.index, 200f, faceY, 126f, 1f)
            val top = faceY - (meet.height + name.height + 4f) / 2
            meet.draw(canvas, textX, top)
            name.draw(canvas, textX, top + meet.height + 4f)

            if (others.isNotEmpty()) canvas.drawText("Meet next", 58f, othersTop + 26f, heading)
            others.forEachIndexed { index, other ->
                stage.sky.medallion(canvas, other.index, otherX(index), othersY, 74f, 1f)
                otherNames[index].draw(canvas, otherX(index) - 118f, othersY + 82f)
            }
            canvas.drawText("More stories", 58f, storiesTop + 26f, heading)
            stories.forEachIndexed { index, other ->
                val x = coverX(index)
                val bitmap = stage.images.get(Look.COVER, other.slides.first())
                image.set(x, coversTop, x + COVER_WIDE, coversTop + COVER_HIGH)
                if (bitmap != null) covers[index].draw(canvas, bitmap, image, image.left, image.top, image.right, image.bottom, 16f)
                covers[index].outline(canvas, image.left, image.top, image.right, image.bottom, 16f, 1.5f, 0.4f)
            }
            qr.draw(canvas, 58f, qrY, QR, 1f)
            val textTop = qrY + (QR - note.height - hint.height - 10f) / 2
            note.draw(canvas, 58f + QR + 44f, textTop)
            hint.draw(canvas, 58f + QR + 44f, textTop + note.height + 10f)
            canvas.restore()
        }

        fun place(stop: Stop): Origin? = when {
            stop is Stop.Person && stop.saint === saint -> large
            stop is Stop.Person -> others.indexOf(stop.saint).takeIf { it >= 0 }?.let(::otherAt)
            stop is Stop.Reading -> stories.indexOf(stop.story).takeIf { it >= 0 }?.let(::coverAt)
            else -> null
        }

        private val large get() = Origin.round(200f, faceY, 126f)
        private fun otherAt(index: Int) = Origin.round(otherX(index), othersY, 74f)
        private fun coverAt(index: Int) = Origin(coverX(index), coversTop, coverX(index) + COVER_WIDE, coversTop + COVER_HIGH, 16f)
        private fun otherX(index: Int) = 540f + (index - (others.size - 1) / 2f) * 246f
        private fun coverX(index: Int) = 58f + index * (COVER_WIDE + 21f)

        fun touched(x: Float, y: Float): (() -> Unit)? {
            others.forEachIndexed { index, other ->
                if (hypot(x - otherX(index), y - othersY - 24f) < 122f) {
                    stage.images.get(Look.HERO, other.portrait, urgent = true)
                    return { stage.open(Stop.Person(other), otherAt(index)) }
                }
            }
            if (y > coversTop - 20f && y < coversTop + COVER_HIGH + 20f) {
                val index = ((x - 58f) / (COVER_WIDE + 21f)).toInt()
                val other = stories.getOrNull(index) ?: return null
                stage.images.get(Look.SLIDE, other.slides.first(), urgent = true)
                return { stage.open(Stop.Reading(other), coverAt(index), page = 0) }
            }
            if (saint != null && y < othersTop - 16f) {
                stage.images.get(Look.HERO, saint.portrait, urgent = true)
                return { stage.open(Stop.Person(saint), large) }
            }
            return null
        }
    }

    companion object {
        private const val HEADER = 98f

        /** The saint's face beside the title. */
        private val FACE = Origin.round(74f, HEADER / 2, 37f)
        private const val CONTROL = 140f
        private const val GAP = 26f
        private const val COVER_WIDE = 225f
        private const val COVER_HIGH = 281f
        private const val QR = 212f
        private const val MARKS_LEFT = 196f

        /** A hand that lay on the page this many milliseconds did not mean to tap it. */
        private const val RESTING = 700L
        private const val MARKS_RIGHT = 884f

        private val months = listOf("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")

        /** "2026-07-25T06:58:43Z" as "25 July 2026". */
        fun readableDate(posted: String): String {
            val parts = posted.take(10).split('-').mapNotNull { it.toIntOrNull() }
            if (parts.size != 3 || parts[1] !in 1..12) return ""
            return "${parts[2]} ${months[parts[1] - 1]} ${parts[0]}"
        }
    }
}
