package org.hindusaints.kiosk.scene

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.RelativeSizeSpan
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Post
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Layer
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Scroll
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.fittingText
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
import org.hindusaints.kiosk.stage.View
import kotlin.math.abs
import kotlin.math.max

/**
 * Meeting a saint. The cover that was touched grows until it fills the width of the screen. Below it, on
 * paper, wait the post, a few words, and others to meet next.
 */
class SaintScene(stage: Stage, private val person: Stop.Person, from: Origin?) : Scene(stage, person, from) {
    private val saint = person.saint
    private val cover = stage.printer.cover(saint)
    private val post = saint.post

    /** Everything to look at, in one strip: the reels, then the pages of the post. */
    private class Cell(val post: Post, val page: Int) {
        val slide get() = post.slides[page]
    }

    private val reels = saint.reels.map { Cell(it, 0) }
    private val cells = reels + post?.slides.orEmpty().indices.map { Cell(post!!, it) }

    private val scroll = Scroll(stage.context)
    private val pages = Scroll(stage.context, sideways = true)
    private val others = Scroll(stage.context, sideways = true)

    private val finder = stage.archive?.museum?.let { museum -> museum.home(saint)?.let { Finder(museum, it, cover) } }

    /** "Virpur" says nothing new beside "Rajkot / Virpur". */
    private val facts = (saint.places.map { it.name } + saint.traditions.map { it.name }).let { all -> all.filterIndexed { index, name -> all.withIndex().none { (other, longer) -> other != index && name in longer && (longer != name || other < index) } } }.joinToString("  ·  ").takeIf { it.isNotEmpty() }?.let { TextBlock(it, Type.italic(33f, Palette.CLAY), if (finder != null) finder.left - 30f - Screen.EDGE else COLUMN, if (finder != null) 4 else 2, lineSpacing = 1.16f) }
    private val about = saint.about?.let { TextBlock(set(it), Type.serif(38f), COLUMN, lineSpacing = 1.36f) }
    private val reading = Words.heading(if (post == null && reels.isNotEmpty()) R.string.the_reels else R.string.the_post, 58f, 560f)
    private val meeting = Words.heading(R.string.meet_next, 58f)
    private val link = Type.sans(28f)
    private val connected = stage.archive?.sky?.lives?.containsKey(saint) == true
    private val sky = Words[R.string.constellation]
    private val reasons = saint.kin.map { kin -> kin.reason?.let { TextBlock(Words.reason(it), Type.italic(28f, Palette.SOFT), KIN - 6f, 1) } }
    private val qr = Qr(stage.images, "${stage.site}/saints/${saint.id}")
    private val take = fittingText(Words[R.string.take], 640f, 50f, 38f, 2, spacing = 1.02f) { Type.serif(it) }
    private val hint = TextBlock(Words[R.string.take_hint], Type.serif(31f, Palette.SOFT), 640f, 2, lineSpacing = 1.2f)

    // Everything on the paper, from top to bottom. The paper begins where the cover ends.
    private val factsTop = 46f
    private val postTop = max(factsTop + (facts?.let { it.height + 44f } ?: 0f), finder?.let { it.below + 20f } ?: 0f)
    private val pagesTop = postTop + 88f
    private val aboutTop = if (cells.isNotEmpty()) pagesTop + PAGE_HIGH + 64f else postTop + 6f
    private val kinTop = aboutTop + (about?.let { it.height + 74f } ?: 0f)
    private val kinCovers = kinTop + 88f
    private val qrTop = if (saint.kin.isEmpty()) kinTop else kinCovers + KIN * Atlas.SHAPE + (if (reasons.any { it != null }) 58f else 0f) + 70f
    private val end = qrTop + QR + 70f

    private val paper = Layer()
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val picture = Picture()
    private val area = RectF()

    /** The portrait fades in over the small face when it was not ready in time. */
    private val portrait = Anim(0f)
    private val met = stage.trail.met(saint)

    init {
        scroll.max = max(0f, Cover.HIGH + end - Screen.dockTop)
        scroll.jumpTo(person.scroll)
        pages.max = max(0f, cells.size * PAGE_PITCH - PAGE_GAP + 2 * Screen.EDGE - Screen.WIDTH)
        pages.jumpTo(person.pages)
        others.max = max(0f, saint.kin.size * KIN_PITCH - KIN_GAP + 2 * Screen.EDGE - Screen.WIDTH)
        stage.images.get(Look.HERO, saint.portrait, urgent = true)
        stage.images.get(Look.WORDS, saint.id, urgent = true)
    }

    override fun step() {
        scroll.step()
        pages.step()
        others.step()
        person.scroll = scroll.position
        person.pages = pages.position
    }

    override fun place(stop: Stop): Origin? = when {
        stop is Stop.Reading && cells.any { it.post === stop.post } -> {
            // The strip moves to the page that was read last, which then lands in it.
            val page = cells.indexOfLast { it.post === stop.post && it.page <= stop.page }
            pages.jumpTo(pages.position.coerceIn((page + 1) * PAGE_PITCH - PAGE_GAP + 2 * Screen.EDGE - Screen.WIDTH, page * PAGE_PITCH))
            paper.forget()
            pageAt(page).takeIf { it.inSight }
        }
        stop is Stop.Person -> saint.kin.indexOfFirst { it.saint === stop.saint }.takeIf { it >= 0 }?.let(::kinAt)?.takeIf { it.inSight }
        else -> null
    }

    /** Where the paper begins on the screen. */
    private val paperTop get() = Cover.HIGH - scroll.position

    private fun pageAt(index: Int): Origin {
        val left = Screen.EDGE + index * PAGE_PITCH - pages.position
        val top = paperTop + pagesTop
        return Origin(left, top, left + PAGE_WIDE, top + PAGE_HIGH)
    }

    private fun kinAt(index: Int): Origin {
        val left = Screen.EDGE + index * KIN_PITCH - others.position
        val top = paperTop + kinCovers
        return Origin(left, top, left + KIN, top + KIN * Atlas.SHAPE)
    }

    override fun left() = scroll.letGo()

    override fun draw(canvas: Canvas) {
        if (!moving) {
            paper.forget()
            scroll.draw(canvas, 0f, 0f, Screen.WIDTH, Screen.dockTop) { own ->
                drawCover(own, 1f)
                own.save()
                own.translate(0f, paperTop)
                drawPaper(own, Screen.dockTop - paperTop)
                drawFinder(own, 1f)
                own.restore()
            }
            return
        }
        val part = open.value
        within(canvas, window()) { high ->
            drawCover(canvas, part)
            val top = paperTop
            if (high > top) {
                canvas.translate(0f, top)
                paper.draw(canvas, Screen.WIDTH, Screen.height - top) { drawPaper(it, Screen.height - top) }
                drawFinder(canvas, ramp(part, 0.6f, 1f))
            }
        }
    }

    private fun drawCover(canvas: Canvas, part: Float) {
        val low = paperTop
        if (low <= 0f) return
        val from = origin
        val close = if (from?.close == true && part < 1f) 1f - ramp(part, 0f, 0.86f) else 0f
        val bitmap = stage.images.get(Look.HERO, saint.portrait, urgent = true)
        // The picture stays under the finger. Moving at half its pace, it made the whole page feel slow.
        canvas.save()
        canvas.clipRect(0f, 0f, Screen.WIDTH, low)
        canvas.translate(0f, -scroll.position)
        if (bitmap != null && portrait.target == 0f) if (part > 0.05f && part < 1f || from == null) portrait.to(1f, 220f) else portrait.set(1f)
        val seen = if (saint.portrait == null) 1f else portrait.value
        val small = if (from?.close == true) 1f - ramp(part, 0.1f, 0.6f) * seen else 1f - seen
        if (bitmap == null || seen < 1f) cover.drawPicture(canvas, null, Cover.HIGH)
        if (bitmap != null) cover.drawPicture(canvas, bitmap, Cover.HIGH, close, alpha = seen)
        if (saint.portrait == null) cover.drawSun(canvas)
        if (small > 0f && saint.portrait != null) {
            // Until the portrait is ready, and while a stamp is still small, its face lies over the same face.
            cover.placeStamp(area, close)
            stage.printer.stamp(canvas, saint, area.left, area.top, area.width(), small * (if (close > 0f || from?.close == true) 1f else 0.5f), met)
        }
        val words = if (from?.close == true) ramp(part, 0.35f, 0.85f) else 1f
        // On the open page they line up with the text below, which begins nearer to the edge than on a card.
        canvas.save()
        canvas.translate((Screen.EDGE - Cover.SIDE) * part, 0f)
        cover.drawWords(canvas, stage.images.get(Look.WORDS, saint.id, urgent = true), words)
        canvas.restore()
        cover.drawArrow(canvas, words * (1f - ramp(part, 0f, 0.6f)))
        // With the lower panel raised, the cover can hide that there is more to see.
        if (finder == null && Cover.HIGH > Screen.dockTop - 100f) cover.drawMore(canvas, ramp(part, 0.6f, 1f) * (1f - ramp(scroll.position, 20f, 160f)))
        if (from != null && from.tint != 0 && part < 0.5f) {
            paint.color = from.tint.withAlpha(1f - ramp(part, 0f, 0.4f))
            canvas.drawRect(0f, 0f, Screen.WIDTH, Cover.HIGH, paint)
        }
        canvas.restore()
    }

    private fun drawPaper(canvas: Canvas, high: Float) {
        // What the scroll has moved above the top of the screen need not be drawn.
        val above = -paperTop
        paint.color = Palette.PAPER
        canvas.drawRect(0f, max(0f, above), Screen.WIDTH, high, paint)
        facts?.draw(canvas, Screen.EDGE, factsTop)
        if (cells.isNotEmpty() && pagesTop + PAGE_HIGH > above) drawPost(canvas)
        if (aboutTop < high) about?.draw(canvas, Screen.EDGE, aboutTop)
        if (kinTop < high && saint.kin.isNotEmpty()) drawKin(canvas)
        if (qrTop < high) {
            paint.color = Palette.LINE
            canvas.drawRect(Screen.EDGE, qrTop - 36f, Screen.WIDTH - Screen.EDGE, qrTop - 34.4f, paint)
            if (!qr.draw(canvas, Screen.EDGE, qrTop + 14f, QR)) paper.forget()
            val x = Screen.EDGE + QR + 58f
            val top = qrTop + 14f + (QR - take.height - hint.height - 14f) / 2
            take.draw(canvas, x, top)
            hint.draw(canvas, x, top + take.height + 14f)
        }
    }

    private fun drawFinder(canvas: Canvas, alpha: Float) {
        if (finder != null && paperTop + finder.below > 0f) finder?.draw(canvas, alpha)
    }

    private fun drawPost(canvas: Canvas) {
        reading.draw(canvas, Screen.EDGE, postTop + 44f, 1f)
        val count = listOfNotNull(
            reels.size.takeIf { it > 0 }?.let { Words.count(R.plurals.reels, it) },
            post?.let { Words.count(R.plurals.pages, it.slides.size) }
        ).joinToString("  ·  ")
        Cover.drawArrow(canvas, Screen.WIDTH - Screen.EDGE, postTop + 33f, 34f, Palette.CLAY, 2.4f)
        canvas.drawText(count, Screen.WIDTH - Screen.EDGE - 48f - link.measureText(count), postTop + 42f, link)
        cells.forEachIndexed { index, cell ->
            val left = Screen.EDGE + index * PAGE_PITCH - pages.position
            if (left > Screen.WIDTH || left < -PAGE_WIDE) return@forEachIndexed
            area.set(left, pagesTop, left + PAGE_WIDE, pagesTop + PAGE_HIGH)
            val bitmap = stage.images.get(if (cell.page == 0) Look.COVER else Look.PAGE, cell.slide)
            if (bitmap == null) {
                paint.color = Palette.SHADE
                canvas.drawRect(area, paint)
                paper.forget()
                return@forEachIndexed
            }
            canvas.save()
            canvas.clipRect(area)
            area.bottom = pagesTop + PAGE_WIDE * bitmap.height / bitmap.width
            picture.draw(canvas, bitmap, area)
            canvas.restore()
            area.bottom = pagesTop + PAGE_HIGH
            if (stage.cinema.has(cell.post)) Cinema.mark(canvas, area)
        }
    }

    private fun drawKin(canvas: Canvas) {
        meeting.draw(canvas, Screen.EDGE, kinTop + 44f, 1f)
        if (connected) {
            Cover.drawArrow(canvas, Screen.WIDTH - Screen.EDGE, kinTop + 33f, 34f, Palette.CLAY, 2.4f)
            canvas.drawText(sky, Screen.WIDTH - Screen.EDGE - 48f - link.measureText(sky), kinTop + 42f, link)
        }
        saint.kin.forEachIndexed { index, kin ->
            val left = Screen.EDGE + index * KIN_PITCH - others.position
            if (left > Screen.WIDTH || left < -KIN) return@forEachIndexed
            stage.printer.card(canvas, kin.saint, left, kinCovers, KIN, Look.SMALL)
            if (stage.images.peek(Look.SMALL, kin.saint.id) == null) paper.forget()
            reasons[index]?.draw(canvas, left + 2f, kinCovers + KIN * Atlas.SHAPE + 18f)
        }
    }

    override fun grip(x: Float, y: Float): Grip {
        val at = y - paperTop
        val still = !scroll.moving
        val strip = when {
            cells.isNotEmpty() && at in pagesTop - 10f..pagesTop + PAGE_HIGH + 10f -> pages
            saint.kin.isNotEmpty() && at in kinCovers - 10f..kinCovers + KIN * Atlas.SHAPE + 10f -> others
            else -> null
        }
        val calm = still && strip?.moving != true
        val page = if (strip === pages && calm) ((x - Screen.EDGE + pages.position) / PAGE_PITCH).toInt().coerceIn(0, cells.size - 1) else -1
        val kin = if (strip === others && calm) saint.kin.getOrNull(((x - Screen.EDGE + others.position) / KIN_PITCH).toInt()) else null
        if (page >= 0) stage.images.get(Look.SLIDE, cells[page].slide, urgent = true)
        if (kin != null) {
            stage.images.get(Look.HERO, kin.saint.portrait, urgent = true)
            stage.images.get(Look.WORDS, kin.saint.id, urgent = true)
        }
        // The heading of the post opens it as well.
        val heading = cells.isNotEmpty() && calm && at in postTop - 20f..pagesTop - 10f
        val visit = finder != null && calm && x > finder.left && at in finder.above..finder.below
        val follow = connected && calm && saint.kin.isNotEmpty() && x > Screen.WIDTH / 2 && at in kinTop - 24f..kinCovers - 10f
        scroll.hold()
        val grip = object : Grip() {
            private var decided = false
            private var sideways: Scroll? = null
            private var pulled: Grip? = null
            private var thrown = false

            override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
                if (!decided && (dx != 0f || dy != 0f)) {
                    decided = true
                    if (strip != null && abs(dx) > abs(dy)) {
                        sideways = strip
                        scroll.letGo()
                        strip.hold()
                    } else if (dy > 0f && scroll.position <= 0f && still) {
                        scroll.letGo()
                        pulled = stage.pullDown()
                    }
                }
                val pulled = pulled
                when {
                    pulled != null -> pulled.drag(x, y, dx, dy)
                    sideways != null -> sideways?.drag(-dx, (y - paperTop) / Screen.height)
                    else -> scroll.drag(-dy, x / Screen.WIDTH)
                }
            }

            override fun release(vx: Float, vy: Float) {
                thrown = true
                val pulled = pulled
                when {
                    pulled != null -> pulled.release(vx, vy)
                    sideways != null -> sideways?.release(-vx)
                    else -> scroll.release(-vy)
                }
            }

            override fun tap(x: Float, y: Float) {
                when {
                    visit -> stage.open(Stop.Gallery(View.MUSEUM, saint))
                    follow -> stage.open(Stop.Gallery(View.CONSTELLATION, saint))
                    page >= 0 -> cells[page].let { stage.open(Stop.Reading(it.post, it.page), pageAt(page), page = it.page) }
                    heading -> cells[if (post == null) 0 else reels.size].let { stage.open(Stop.Reading(it.post), pageAt(cells.indexOf(it)).takeIf { place -> place.inSight }) }
                    kin != null -> stage.open(Stop.Person(kin.saint), kinAt(saint.kin.indexOf(kin)))
                }
            }

            override fun end() {
                if (!thrown) {
                    scroll.letGo()
                    sideways?.letGo()
                }
                Frame.wake()
            }
        }
        if (visit) {
            area.set(finder!!.left, paperTop + finder.above, Screen.WIDTH, paperTop + finder.below)
            return stage.ripples.on(area, x, y, dark = cover.ground.dark, grip = grip)
        }
        val touched = if (page >= 0) pageAt(page) else if (kin != null) kinAt(saint.kin.indexOf(kin)) else return grip
        area.set(touched.left, touched.top, touched.right, touched.bottom)
        return stage.ripples.on(area, x, y, dark = kin != null && stage.printer.cover(kin.saint).ground.dark, grip = grip)
    }

    companion object {
        /** Sets a description as a page of a book: a little air between paragraphs, none between the lines of a verse. */
        private fun set(text: String): CharSequence = SpannableStringBuilder().apply {
            val lines = paragraphs(text)
            lines.forEachIndexed { index, line ->
                append(line)
                if (index == lines.size - 1) return@forEachIndexed
                append('\n')
                if (line.isEmpty()) setSpan(RelativeSizeSpan(0.5f), length - 1, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            }
        }

        /**
         * The lines of a description, with an empty one wherever there should be a gap. Lists written inside a
         * sentence ("texts like: - the Bijak, - the Sakhi Granth") get a line each.
         */
        fun paragraphs(text: String): List<String> {
            val lines = text.replace("\r", "").replace(Regex("(?<=[:;,.])[^\\S\n]+[-–•]\\s+(?=\\p{L})"), "\n•  ").trim().split('\n').map { it.trim() }
            return lines.flatMapIndexed { index, line ->
                val before = lines.getOrNull(index - 1).orEmpty()
                val gap = before.isNotEmpty() && line.isNotEmpty() && !line.startsWith("•") && before.length > VERSE
                if (line.isEmpty() && before.isEmpty()) emptyList() else if (gap) listOf("", line) else listOf(line)
            }
        }

        /** A line of a verse is shorter than this. */
        private const val VERSE = 80

        private const val COLUMN = Screen.WIDTH - 2 * Screen.EDGE
        private const val PAGE_WIDE = 232f
        private const val PAGE_HIGH = 290f
        private const val PAGE_GAP = 18f
        private const val PAGE_PITCH = PAGE_WIDE + PAGE_GAP
        private const val KIN = 290f
        private const val KIN_GAP = 26f
        private const val KIN_PITCH = KIN + KIN_GAP
        private const val QR = 232f
    }
}
