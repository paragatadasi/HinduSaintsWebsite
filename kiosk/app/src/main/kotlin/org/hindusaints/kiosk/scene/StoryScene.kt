package org.hindusaints.kiosk.scene

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.os.SystemClock
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Heading
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Spring
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.drawTextRight
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.image.Qr
import org.hindusaints.kiosk.stage.Cinema
import org.hindusaints.kiosk.stage.Origin
import org.hindusaints.kiosk.stage.Scene
import org.hindusaints.kiosk.stage.Stage
import org.hindusaints.kiosk.stage.Stop
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * An Instagram post, read like a book. Pages follow the finger one to one, the arrows sit at hand
 * height, and the line below them can be dragged to leaf through quickly.
 *
 * A reel is a story with one page that plays by itself once it has opened. The line then runs through the film.
 */
class StoryScene(stage: Stage, private val reading: Stop.Reading, from: Origin?) : Scene(stage, reading, from) {
    private val story = reading.story
    private val saint = story.saints.firstOrNull()
    private val pages = story.slides

    private val cinema = stage.cinema
    private val film = cinema.has(story)

    /** The film has begun once. After its end it waits for a touch. */
    private var begun = false

    /** It stands still only because its page has been turned away. */
    private var turned = false

    /** The film is what the visitor looks at, so the line and the numbers belong to it. */
    private val watching get() = film && goal == 0

    /** One more after the last page, for where to go next. */
    private val last = pages.size

    private val turn = Spring(reading.page.toFloat(), 16f, 0.0006f)
    private val goal get() = turn.target.roundToInt()
    private var held = false

    private val date = story.postedAt?.let(::readableDate).orEmpty()
    private val small = Type.italic(30f, Palette.SOFT)
    private val title = fittingText(story.title, Screen.WIDTH - 2 * Screen.EDGE - small.measureText(date) - if (saint != null) 188f else 40f, 47f, 34f, 1) { Type.serif(it) }
    private val number = Type.serif(46f)
    private val done = Type.italic(46f)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val picture = Picture()
    private val area = RectF()
    private val ending by lazy { Ending() }

    /** The row with the arrows, and the line below it. */
    private val pager = Screen.dockTop - 178f
    private val line = Screen.dockTop - 72f
    private val room = pager - 74f - HEADER

    /** A page as large as fits, with a little of its neighbours showing. */
    private val wide = min(940f, room / 1.25f)
    private val filmWide get() = bitmapOf(0)?.let { min(wide, room * it.width / it.height) } ?: wide

    init {
        turn.set(reading.page.toFloat())
        preload(reading.page)
    }

    private fun preload(page: Int) {
        for (step in intArrayOf(0, 1, -1, 2, -2)) pages.getOrNull(page + step)?.let { stage.images.get(Look.SLIDE, it, urgent = step in -1..1) }
    }

    private fun turnTo(page: Int, speed: Float = turn.speed) {
        val target = page.coerceIn(0, last)
        // A palm may rest on the page while somebody else turns it.
        held = false
        turn.to(target.toFloat(), speed)
        if (reading.page != target) stage.tick(target)
        reading.page = target
        preload(target)
    }

    override fun step() {
        if (!film) return
        val mine = cinema.owner === this
        when {
            !begun && covers && goal == 0 && turn.still -> begin()
            mine && goal != 0 && cinema.running -> {
                turned = true
                cinema.pause()
            }
            mine && turned && goal == 0 && turn.still && !held -> {
                turned = false
                cinema.resume()
            }
        }
    }

    private fun begin() {
        begun = true
        cinema.play(story, this) { if (goal == 0) turnTo(last) }
    }

    /** A touch on the film stops it, and the next one lets it go on. */
    private fun touchFilm() = if (cinema.owner !== this) begin() else if (cinema.running) cinema.pause() else cinema.resume()

    override fun left() {
        if (cinema.owner === this) cinema.stop()
    }

    override fun place(stop: Stop): Origin? = when {
        goal == last -> ending.place(stop)
        stop is Stop.Person && stop.saint === saint -> FACE
        else -> null
    }

    override fun draw(canvas: Canvas) {
        val part = open.value
        if (whole != null && part >= 1f) return within(canvas, window()) { drawAll(canvas) }
        if (part >= 1f) return drawAll(canvas)
        val alpha = ramp(part, 0f, 0.7f)
        paint.color = Palette.PAPER.withAlpha(alpha)
        canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.height, paint)
        drawPages(canvas, part)
        drawAround(canvas, ramp(part, 0.45f, 1f))
    }

    private fun drawAll(canvas: Canvas) {
        paint.color = Palette.PAPER
        canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.height, paint)
        drawPages(canvas, 1f)
        drawAround(canvas, 1f)
    }

    /** The page the visitor touched swells to its full size, and its neighbours come in from the sides. */
    private fun drawPages(canvas: Canvas, part: Float) {
        val position = turn.value
        val middle = position.roundToInt()
        val pitch = (wide + GAP) * mix(1.25f, 1f, part)
        for (index in floor(position - 1f).toInt()..floor(position + 2f).toInt()) {
            val left = (Screen.WIDTH - wide) / 2 + (index - position) * pitch
            if (index !in 0..last || left >= Screen.WIDTH || left + wide <= 0f) continue
            if (index == last) {
                ending.draw(canvas, left, part)
                continue
            }
            val bitmap = bitmapOf(index)
            val ratio = if (bitmap == null) 1.25f else bitmap.height / bitmap.width.toFloat()
            val high = min(room, wide * ratio)
            val broad = high / ratio
            val inset = (wide - broad) / 2
            val full = Origin(left + inset, HEADER + (room - high) / 2, left + inset + broad, HEADER + (room + high) / 2)
            val from = origin
            val place = if (part < 1f && index == middle && from != null) Origin.between(from, full, part) else full
            val alpha = if (part >= 1f) 1f else if (index == middle && from != null) (if (closing) min(1f, part * 6f) else 1f) else part
            area.set(place.left, place.top, place.right, place.bottom)
            if (part >= 1f && index == middle) stage.printer.shadow(canvas, area.left, area.top, area.width(), area.height(), 0.8f)
            if (bitmap == null) {
                paint.color = Palette.SHADE.withAlpha(alpha)
                canvas.drawRect(area, paint)
            } else {
                // A cover in a list may be cut a little shorter than the page it stands for.
                val whole = area.width() * ratio
                val cut = whole > area.height() + 1f
                if (cut) {
                    canvas.save()
                    canvas.clipRect(area)
                    area.bottom = area.top + whole
                }
                picture.draw(canvas, bitmap, area, alpha)
                if (cut) canvas.restore()
            }
            if (film && index == 0) placeFilm(canvas, full, alpha)
        }
    }

    /** The film lies on its still, also while the page is turned or pulled away. */
    private fun placeFilm(canvas: Canvas, still: Origin, alpha: Float) {
        if (cinema.owner === this) {
            val page = window()
            val scale = page.wide / Screen.WIDTH * Screen.scale
            val left = Screen.margin + page.left * Screen.scale
            val top = page.top * Screen.scale
            cinema.place(left + still.left * scale, top + still.top * scale, left + still.right * scale, top + still.bottom * scale)
        } else if (begun || open.value < 1f || !turn.still) Cinema.mark(canvas, (still.left + still.right) / 2, (still.top + still.bottom) / 2, still.wide * 0.1f, alpha * ramp(open.value, 0.6f, 1f))
    }

    /** Full size when ready, the small cover until then. */
    private fun bitmapOf(index: Int): Bitmap? =
        stage.images.get(Look.SLIDE, pages[index], urgent = index == goal) ?: stage.images.peek(Look.PAGE, pages[index]) ?: if (index == 0) stage.images.get(Look.COVER, pages[0]) else null

    private fun drawAround(canvas: Canvas, shown: Float) {
        if (shown <= 0f) return
        var x = Screen.EDGE
        if (saint != null) {
            stage.printer.stamp(canvas, saint, FACE.left, FACE.top, FACE.wide, shown, stage.trail.met(saint))
            x = FACE.right + 24f
        }
        title.draw(canvas, x, 84f - title.height / 2, shown)
        if (saint != null) Cover.drawArrow(canvas, x + title.wide + 58f, 86f, 36f, Palette.CLAY.withAlpha(shown), 2.4f)
        canvas.drawTextRight(date, Screen.WIDTH - Screen.EDGE, 96f, small.apply { color = Palette.SOFT.withAlpha(shown) })

        val position = turn.value
        Cover.drawArrow(canvas, 540f - 300f, pager, -86f, Palette.CLAY.withAlpha(shown * mix(0.22f, 1f, position.coerceIn(0f, 1f))), 3.4f)
        Cover.drawArrow(canvas, 540f + 300f, pager, 86f, Palette.CLAY.withAlpha(shown * mix(0.22f, 1f, (last - position).coerceIn(0f, 1f))), 3.4f)
        if (goal >= last) canvas.drawTextCentred("The end", 540f, pager + 14f, done.apply { color = Palette.INK.withAlpha(shown) }) else if (!watching || cinema.length > 0) {
            val here = if (watching) clock(cinema.position) else two(goal + 1)
            val all = " / " + if (watching) clock(cinema.length) else two(pages.size)
            val left = 540f - (number.measureText(here) + number.measureText(all)) / 2
            canvas.drawText(here, left, pager + 14f, number.apply { color = Palette.INK.withAlpha(shown) })
            canvas.drawText(all, left + number.measureText(here), pager + 14f, number.apply { color = Palette.CLAY.withAlpha(shown) })
        }
        paint.color = Palette.LINE.withAlpha(shown)
        canvas.drawRect(LEFT, line - 1f, RIGHT, line + 1f, paint)
        paint.color = Palette.CLAY.withAlpha(shown)
        if (watching) {
            val seen = if (cinema.owner === this && cinema.length > 0) (cinema.position / cinema.length.toFloat()).coerceIn(0f, 1f) else 0f
            val end = LEFT + seen * (RIGHT - LEFT)
            canvas.drawRect(LEFT, line - 3f, end, line + 3f, paint)
            canvas.drawCircle(end, line, 11f, paint)
            return
        }
        val piece = (RIGHT - LEFT) / (last + 1)
        val at = LEFT + position.coerceIn(0f, last.toFloat()) * piece
        canvas.drawRect(at, line - 3f, at + piece, line + 3f, paint)
    }

    override fun grip(x: Float, y: Float): Grip? {
        if (y > line - 50f) return if (watching) Wind().also { it.at(x) } else Leaf().also { it.at(x) }
        if (y > pager - 74f) {
            val by = if (x < 540f) -1 else 1
            area.set(540f + by * 257f - 130f, pager - 66f, 540f + by * 257f + 130f, pager + 66f)
            // The page turns on touch, not on lift: that is what makes it feel immediate.
            turnTo(goal + by)
            return stage.ripples.on(area, x, y, grip = Grip())
        }
        if (y < HEADER && saint != null && x < 800f) {
            stage.images.get(Look.HERO, saint.portrait, urgent = true)
            stage.images.get(Look.WORDS, saint.id, urgent = true)
            area.set(FACE.left - 20f, FACE.top - 14f, FACE.right + title.wide + 100f, FACE.bottom + 14f)
            return stage.ripples.on(area, x, y, grip = object : Grip() {
                override fun tap(x: Float, y: Float) = stage.open(Stop.Person(saint), FACE)
            })
        }
        val action = if (goal == last && turn.still) ending.touched(x, y) else null
        val swipe = Swipe(action?.second)
        return if (action == null) swipe else {
            area.set(action.first.left, action.first.top, action.first.right, action.first.bottom)
            stage.ripples.on(area, x, y, grip = swipe)
        }
    }

    /** Dragging along the line leafs through the pages. */
    private inner class Leaf : Grip() {
        fun at(x: Float) = turnTo(((x - LEFT) / (RIGHT - LEFT) * (last + 1)).toInt().coerceIn(0, last))
        override fun drag(x: Float, y: Float, dx: Float, dy: Float) = at(x)
    }

    /** Dragging along the line of a film goes to that moment. */
    private inner class Wind : Grip() {
        private val on = cinema.running

        init {
            if (cinema.owner !== this@StoryScene) begin() else cinema.pause()
        }

        fun at(x: Float) = cinema.seek(((x - LEFT) / (RIGHT - LEFT) * cinema.length).toInt().coerceIn(0, (cinema.length - 200).coerceAtLeast(0)))
        override fun drag(x: Float, y: Float, dx: Float, dy: Float) = at(x)

        override fun end() {
            if (on) cinema.resume()
        }
    }

    private inner class Swipe(private val action: (() -> Unit)?) : Grip() {
        private val start = goal
        private val since = SystemClock.uptimeMillis()
        private var decided = false
        private var pulled: Grip? = null
        private var done = false

        init {
            // Catch a page that is still turning.
            if (!turn.still) hold()
        }

        private fun hold() {
            held = true
            turn.set(turn.value)
        }

        override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
            if (!decided && (dx != 0f || dy != 0f)) {
                decided = true
                if (dy > 0f && dy > abs(dx) * 1.2f) pulled = stage.pullDown() else hold()
            }
            pulled?.let { return it.drag(x, y, dx, dy) }
            if (!held) return
            val beyond = turn.value < 0f || turn.value > last
            turn.set(turn.value - dx / (wide + GAP) * if (beyond) 0.35f else 1f)
        }

        override fun release(vx: Float, vy: Float) {
            done = true
            pulled?.let { return it.release(vx, vy) }
            if (!held) return
            val position = turn.value
            val flick = abs(vx) > 320f && abs(vx) > abs(vy)
            val target = if (flick) (if (vx < 0f) floor(position).toInt() + 1 else floor(position).toInt()).coerceIn(start - 1, start + 1) else position.roundToInt()
            turnTo(target, (-vx / (wide + GAP)).coerceIn(-9f, 9f))
        }

        override fun tap(x: Float, y: Float) {
            done = true
            if (held) return turnTo(turn.value.roundToInt())
            if (action != null) return action.invoke()
            if (goal != start || SystemClock.uptimeMillis() - since > RESTING) return
            if (watching && x in (Screen.WIDTH - filmWide) / 2..(Screen.WIDTH + filmWide) / 2) return touchFilm()
            // The sides of a page turn it, as people expect from the same post on their phone.
            if (x > Screen.WIDTH * 0.62f) turnTo(goal + 1) else if (x < Screen.WIDTH * 0.38f) turnTo(goal - 1)
        }

        override fun end() {
            if (held && !done) turnTo(turn.value.roundToInt())
            held = false
            Frame.wake()
        }
    }

    /** After the last page: the saint, a link to take away, and more stories. */
    private inner class Ending {
        private val heading = if (saint != null) Heading("Now meet", "the saint", 62f) else Heading("The", "end", 62f)
        private val more = Heading("More", "stories", 62f)
        private val stories = stage.archive?.stories.orEmpty().let { all -> (1..4).mapNotNull { step -> all.getOrNull((story.index + step) % all.size) } }.filter { it !== story }
        private val qr = Qr(stage.images, story.url.ifEmpty { stage.site })
        private val note = TextBlock("This story\nis on Instagram", Type.serif(44f), 360f, 3, lineSpacing = 1.04f)
        private val hint = TextBlock("Point your phone’s camera at the code, or follow @hindu_saints.", Type.serif(30f, Palette.SOFT), 350f, 5, lineSpacing = 1.22f)

        // Spread over the room there is, so a taller or shorter panel stays balanced.
        private val spare = ((room - 1130f) / 2).coerceIn(0f, 60f)
        private val top = HEADER + 10f + spare * 0.6f
        private val coverTop = top + 96f
        private val moreTop = coverTop + SAINT * Atlas.SHAPE + 74f + spare
        private val coversTop = moreTop + 88f

        fun draw(canvas: Canvas, left: Float, alpha: Float) {
            canvas.save()
            canvas.translate(left, 0f)
            heading.draw(canvas, 0f, top + 48f, alpha)
            if (saint != null) stage.printer.card(canvas, saint, 0f, coverTop, SAINT, Look.CARD, alpha)
            val x = if (saint != null) SAINT + 72f else 0f
            qr.draw(canvas, x, coverTop + 4f, QR, alpha)
            note.draw(canvas, x, coverTop + QR + 40f, alpha)
            hint.draw(canvas, x, coverTop + QR + 40f + note.height + 12f, alpha)
            if (stories.isNotEmpty()) more.draw(canvas, 0f, moreTop + 48f, alpha)
            stories.forEachIndexed { index, other ->
                val bitmap = stage.images.get(Look.COVER, other.slides.first())
                area.set(index * PITCH, coversTop, index * PITCH + COVER_WIDE, coversTop + COVER_HIGH)
                if (bitmap != null) picture.draw(canvas, bitmap, area, alpha)
                if (cinema.has(other)) Cinema.mark(canvas, area, alpha)
            }
            canvas.restore()
        }

        private val left get() = (Screen.WIDTH - wide) / 2
        private val large get() = Origin(left, coverTop, left + SAINT, coverTop + SAINT * Atlas.SHAPE)
        private fun coverAt(index: Int) = Origin(left + index * PITCH, coversTop, left + index * PITCH + COVER_WIDE, coversTop + COVER_HIGH)

        fun place(stop: Stop): Origin? = when {
            stop is Stop.Person && stop.saint === saint -> large
            stop is Stop.Reading -> stories.indexOf(stop.story).takeIf { it >= 0 }?.let(::coverAt)
            else -> null
        }

        /** What lies there, and what a tap on it does. */
        fun touched(x: Float, y: Float): Pair<Origin, () -> Unit>? {
            if (saint != null && x in large.left..large.right && y in large.top..large.bottom) {
                stage.images.get(Look.HERO, saint.portrait, urgent = true)
                stage.images.get(Look.WORDS, saint.id, urgent = true)
                return large to { stage.open(Stop.Person(saint), large) }
            }
            for (index in stories.indices) {
                val at = coverAt(index)
                if (x !in at.left..at.right || y !in at.top..at.bottom) continue
                val other = stories[index]
                stage.images.get(Look.SLIDE, other.slides.first(), urgent = true)
                return at to { stage.open(Stop.Reading(other), at, page = 0) }
            }
            return null
        }
    }

    companion object {
        private const val HEADER = 158f

        /** The saint's face beside the title. */
        private val FACE = Origin(Screen.EDGE, 42f, Screen.EDGE + 70f, 42f + 70f * Atlas.SHAPE, close = true)
        private const val GAP = 26f
        private const val SAINT = 470f
        private const val QR = 216f
        private const val COVER_WIDE = 217f
        private const val COVER_HIGH = 271f
        private const val PITCH = 241f

        /** The line that shows how far the story has been read. */
        private const val LEFT = 197f
        private const val RIGHT = 883f

        /** A hand that lay on the page this many milliseconds did not mean to tap it. */
        private const val RESTING = 700L

        private val months = listOf("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")
        /** 75000 milliseconds as "1:15". */
        fun clock(milliseconds: Int) = (milliseconds / 1000).let { "${it / 60}:${two(it % 60)}" }
        private fun two(number: Int) = number.toString().padStart(2, '0')

        /** "2026-07-25T06:58:43Z" as "25 July 2026". */
        fun readableDate(posted: String): String {
            val parts = parts(posted) ?: return ""
            return "${parts[2]} ${months[parts[1] - 1]} ${parts[0]}"
        }

        /** The same moment as "July 2026". */
        fun readableMonth(posted: String): String {
            val parts = parts(posted) ?: return ""
            return "${months[parts[1] - 1]} ${parts[0]}"
        }

        private fun parts(posted: String) = posted.take(10).split('-').mapNotNull { it.toIntOrNull() }.takeIf { it.size == 3 && it[1] in 1..12 }
    }
}
