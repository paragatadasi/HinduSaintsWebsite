package org.hindusaints.kiosk.scene

import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import org.hindusaints.kiosk.content.keyOf
import org.hindusaints.kiosk.core.Align
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Scroll
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.caption
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.image.Medallion
import org.hindusaints.kiosk.stage.Origin
import org.hindusaints.kiosk.stage.Scene
import org.hindusaints.kiosk.stage.Stage
import org.hindusaints.kiosk.stage.Stop
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max

/**
 * Meeting a saint. The small silver face grows to life size and gains its colour; below it wait the
 * story, a few words, and others to meet next.
 */
class SaintScene(stage: Stage, private val person: Stop.Person, from: Origin?) : Scene(stage, person, from) {
    private val saint = person.saint
    private val story = saint.story
    private val face = stage.faces[saint.portrait?.let(::keyOf)] ?: floatArrayOf(0.1f, 0.02f, 0.8f, 0.64f)

    private val scroll = Scroll()
    private val hero = Picture()
    private val image = RectF()
    private val heroShown = Anim(0f)

    private val name = if (saint.name.length > 44) fittingText(saint.name, 980f, 84f, 70f, 3, Align.CENTRE, 0.86f) { Type.display(it) } else fittingText(saint.name, 980f, 118f, 74f, 2, Align.CENTRE, 0.86f) { Type.display(it) }
    private val facts = TextBlock(
        listOfNotNull(saint.dates, saint.places.firstOrNull()?.name, saint.traditions.firstOrNull()?.name).joinToString("   ·   "),
        Type.body(33f, Palette.BRIGHT), 1000f, 2, Align.CENTRE, 1.15f
    )
    private val about = saint.about?.let { TextBlock(paragraphs(it), Type.body(37f), COLUMN, lineSpacing = 1.34f) }
    private val heading = Type.caps(33f, Palette.GOLD, 0.07f)
    private val quiet = Type.body(30f, Palette.MUTED)
    private val kinNames = saint.kin.map { caption(it.saint.name, KIN_WIDE - 10f, 26f, 0.98f) }
    private val kinReasons = saint.kin.map { kin -> kin.reason?.let { TextBlock(it, Type.body(24f, Palette.BRIGHT), KIN_WIDE - 6f, 1, Align.CENTRE) } }
    private val qr by lazy { Qr("${stage.site}/saints/${saint.id}") }
    private val qrText = TextBlock("Take ${saint.name} with you", Type.display(50f), 600f, 3, lineSpacing = 0.94f)
    private val qrHint = TextBlock("Point your phone’s camera at the code to open this page.", Type.body(30f, Palette.MUTED), 600f, 3, lineSpacing = 1.2f)

    /** How much the room above a raised dock falls short. The words move up by it, the picture by half. */
    private val short = max(0f, 1620f - Screen.contentBottom)

    // Everything below the picture, from top to bottom.
    private val nameBottom = NAME_BOTTOM - short
    private val nameTop = nameBottom - name.height
    private val factsTop = nameBottom + 14f
    private val storyTop = factsTop + facts.height + 40f
    private val aboutTop = storyTop + if (story != null) 54f + PAGE_HIGH + 56f else 10f
    private val kinTop = aboutTop + (about?.let { it.height + 76f } ?: 0f)
    private val kinRows = (saint.kin.size + KIN_ACROSS - 1) / KIN_ACROSS
    private val qrTop = kinTop + if (kinRows > 0) 62f + kinRows * KIN_HIGH + 34f else 0f
    private val end = qrTop + QR + 56f

    private val pages = Scroll()
    private val page = Picture()
    private val shade = Paint()
    private val night = Paint()
    private val fade = Paint()
    private val medal = Paint(Paint.FILTER_BITMAP_FLAG)
    private val area = RectF()

    init {
        scroll.max = max(0f, end - Screen.contentBottom)
        scroll.position = person.scroll.coerceIn(0f, scroll.max)
        pages.max = max(0f, (story?.slides?.size ?: 0) * PAGE_PITCH + 2 * EDGE - 18f - Screen.WIDTH)
        pages.position = person.pages.coerceIn(0f, pages.max)
        shade.shader = LinearGradient(0f, 700f - short, 0f, 1352f - short, intArrayOf(Palette.NIGHT.withAlpha(0f), Palette.NIGHT.withAlpha(0.5f), Palette.NIGHT.withAlpha(0.94f), Palette.NIGHT), floatArrayOf(0f, 0.36f, 0.68f, 1f), Shader.TileMode.CLAMP)
        fade.shader = LinearGradient(0f, Screen.contentBottom - 90f, 0f, Screen.contentBottom + 10f, Palette.NIGHT.withAlpha(0f), Palette.NIGHT, Shader.TileMode.CLAMP)
        stage.images.get(Look.HERO, saint.portrait, urgent = true)
    }

    override fun step() {
        scroll.step()
        pages.step()
        person.scroll = scroll.position
        person.pages = pages.position
    }

    override fun place(stop: Stop): Origin? = when {
        stop is Stop.Reading && stop.story === story -> {
            // The strip moves to the page that was read last, which then lands in it.
            val page = stop.page.coerceAtMost(story.slides.size - 1)
            pages.position = pages.position.coerceIn((page + 1) * PAGE_PITCH + 2 * EDGE - 18f - Screen.WIDTH, page * PAGE_PITCH).coerceIn(0f, pages.max)
            pageAt(page).takeIf { it.bottom > 0f && it.top < Screen.contentBottom }
        }
        stop is Stop.Person -> saint.kin.indexOfFirst { it.saint === stop.saint }.takeIf { it >= 0 }?.let { kin -> Origin.round(kinX(kin), kinY(kin) - scroll.position, KIN).takeIf { it.top > -KIN && it.top < Screen.contentBottom - KIN } }
        else -> null
    }

    private fun pageAt(index: Int): Origin {
        val left = EDGE + index * PAGE_PITCH - pages.position
        val top = storyTop + 54f - scroll.position
        return Origin(left, top, left + PAGE_WIDE, top + PAGE_HIGH, 16f)
    }

    override fun left() {
        scroll.letGo()
    }

    override fun draw(canvas: Canvas) {
        val part = open.value
        val up = scroll.position
        night.color = Palette.NIGHT.withAlpha(if (origin == null) part else ramp(part, 0f, 0.55f))
        canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.height, night)
        drawHero(canvas, part, up)

        val shown = ramp(part, 0.5f, 1f)
        if (shown <= 0f) return
        val rise = (1f - part) * 90f
        canvas.save()
        canvas.clipRect(0f, 0f, Screen.WIDTH, Screen.contentBottom + 10f)
        canvas.translate(0f, rise - up)
        shade.alpha = (255 * shown).toInt()
        canvas.drawRect(0f, 700f - short, Screen.WIDTH, 1352f - short, shade)
        if (up > 0f || short > 0f) {
            night.color = Palette.NIGHT.withAlpha(shown)
            canvas.drawRect(0f, 1351f - short, Screen.WIDTH, Screen.height + up, night)
        }
        name.draw(canvas, 50f, nameTop, shown)
        facts.draw(canvas, 40f, factsTop, shown)
        if (story != null) drawStory(canvas, up, shown)
        about?.let { if (aboutTop - up < Screen.height) it.draw(canvas, EDGE, aboutTop, shown) }
        if (kinTop - up < Screen.height) drawKin(canvas, shown)
        if (qrTop - up < Screen.height) drawQr(canvas, shown)
        canvas.restore()

        // Text sinks into the night above the dock, which also says there is more.
        if (up < scroll.max - 1f) {
            fade.alpha = (255 * shown).toInt()
            canvas.drawRect(0f, Screen.contentBottom - 90f, Screen.WIDTH, Screen.contentBottom + 10f, fade)
        }
    }

    private fun drawHero(canvas: Canvas, part: Float, up: Float) {
        val top = -(up + short) * 0.55f
        if (top < -HERO) return
        if (saint.portrait == null) return drawEmblem(canvas, part, top)
        val from = origin
        val bitmap = stage.images.get(Look.HERO, saint.portrait, urgent = true)
        if (bitmap != null && heroShown.target == 0f) if (part > 0.02f && part < 0.9f || from == null) heroShown.to(1f, 260f) else heroShown.set(1f)
        val seen = heroShown.value

        if (from == null) {
            // Nowhere to come from or go to: fade, with a breath of movement.
            val grow = mix(1.05f, 1f, part)
            val x = 540f - 540f * grow
            image.set(x, top, x + 1080f * grow, top + HERO * grow)
            bitmap?.let { hero.draw(canvas, it, image, image.left, image.top, image.right, image.bottom, 0f, part * seen) }
            return
        }
        // The face inside the painting lies exactly over the round one it grows from.
        val round = (from.right - from.left) / 2 * Medallion.INNER
        val small = round * 2 / (face[2] * Screen.WIDTH)
        val scale = mix(small, 1f, part)
        val startX = (from.left + from.right) / 2 - (face[0] + face[2] / 2) * Screen.WIDTH * small
        val startY = (from.top + from.bottom) / 2 - (face[1] + face[3] / 2) * HERO * small
        val x = mix(startX, 0f, part)
        val y = mix(startY, top, part)
        image.set(x, y, x + Screen.WIDTH * scale, y + HERO * scale)
        val inset = (from.right - from.left) / 2 - round
        val left = mix(from.left + inset, 0f, part)
        val shapeTop = mix(from.top + inset, top, part)
        val right = mix(from.right - inset, Screen.WIDTH, part)
        val bottom = mix(from.bottom - inset, top + HERO, part)
        val corner = mix(round, 0f, ramp(part, 0.1f, 1f))
        if (bitmap != null) hero.draw(canvas, bitmap, image, left, shapeTop, right, bottom, corner, seen)
        val silver = 1f - ramp(part, 0.02f, 0.5f) * seen
        if (silver > 0f) {
            // Until the painting is ready, and as it takes on colour, the small face stands in for it.
            val x1 = image.left + face[0] * image.width()
            val y1 = image.top + face[1] * image.height()
            val rim = face[2] * image.width() / Medallion.INNER / 2
            stage.sky.medallion(canvas, saint.index, x1 + face[2] * image.width() / 2, y1 + face[3] * image.height() / 2, rim, silver)
        }
        hero.outline(canvas, left, shapeTop, right, bottom, corner, 5f, 0.9f * (1f - ramp(part, 0.3f, 0.95f)))
    }

    /** No portrait yet: the emblem in its halo instead of an empty sky. */
    private fun drawEmblem(canvas: Canvas, part: Float, top: Float) {
        val from = origin
        val x = mix(from?.let { (it.left + it.right) / 2 } ?: 540f, 540f, part)
        val y = mix(from?.let { (it.top + it.bottom) / 2 } ?: 560f, 560f + top, part)
        val size = mix(from?.let { (it.right - it.left) / 2 } ?: 200f, 236f, part)
        medal.alpha = (255 * part).toInt()
        stage.art.halo?.let {
            area.set(x - size * 1.9f, y - size * 1.9f, x + size * 1.9f, y + size * 1.9f)
            canvas.drawBitmap(it, null, area, medal)
        }
        stage.art.emblem?.let {
            area.set(x - size, y - size, x + size, y + size)
            canvas.drawBitmap(it, null, area, medal)
        }
    }

    private fun drawStory(canvas: Canvas, up: Float, shown: Float) {
        val story = story ?: return
        if (storyTop - up < -PAGE_HIGH - 80f) return
        canvas.drawText("The story", EDGE, storyTop + 26f, heading.apply { color = Palette.GOLD.withAlpha(shown) })
        val count = "${story.slides.size} pages"
        canvas.drawText(count, Screen.WIDTH - EDGE - quiet.measureText(count), storyTop + 26f, quiet.apply { color = Palette.MUTED.withAlpha(shown) })
        val top = storyTop + 54f
        story.slides.forEachIndexed { index, slide ->
            val left = EDGE + index * PAGE_PITCH - pages.position
            if (left > Screen.WIDTH || left < -PAGE_WIDE) return@forEachIndexed
            image.set(left, top, left + PAGE_WIDE, top + PAGE_HIGH)
            val bitmap = if (index == 0) stage.images.get(Look.COVER, slide) else stage.images.get(Look.PAGE, slide)
            if (bitmap != null) {
                image.bottom = top + PAGE_WIDE * bitmap.height / bitmap.width
                page(index).draw(canvas, bitmap, image, left, top, left + PAGE_WIDE, top + PAGE_HIGH, 16f, shown)
            } else {
                night.color = Palette.SURFACE.withAlpha(shown)
                canvas.drawRoundRect(image, 16f, 16f, night)
            }
            page.outline(canvas, left, top, left + PAGE_WIDE, top + PAGE_HIGH, 16f, 1.5f, 0.4f * shown)
        }
    }

    private val shelves = HashMap<Int, Picture>()
    private fun page(index: Int) = shelves.getOrPut(index) { Picture() }

    private fun drawKin(canvas: Canvas, shown: Float) {
        if (saint.kin.isEmpty()) return
        canvas.drawText("Meet next", EDGE, kinTop + 26f, heading.apply { color = Palette.GOLD.withAlpha(shown) })
        saint.kin.forEachIndexed { index, kin ->
            val x = kinX(index)
            val y = kinY(index)
            stage.sky.medallion(canvas, kin.saint.index, x, y, KIN, shown)
            var below = y + KIN + 12f
            kinReasons[index]?.let {
                it.draw(canvas, x - (KIN_WIDE - 6f) / 2, below, shown)
                below += it.height + 2f
            }
            kinNames[index].draw(canvas, x - (KIN_WIDE - 10f) / 2, below, shown)
        }
    }

    private fun kinX(index: Int): Float {
        val row = index / KIN_ACROSS
        val inRow = if (row == kinRows - 1) saint.kin.size - row * KIN_ACROSS else KIN_ACROSS
        return 540f + (index % KIN_ACROSS - (inRow - 1) / 2f) * KIN_WIDE
    }

    private fun kinY(index: Int) = kinTop + 62f + KIN + index / KIN_ACROSS * KIN_HIGH

    private fun drawQr(canvas: Canvas, shown: Float) {
        area.set(EDGE - 14f, qrTop - 24f, Screen.WIDTH - EDGE + 14f, qrTop + QR + 24f)
        night.color = Palette.SURFACE.withAlpha(0.8f * shown)
        canvas.drawRoundRect(area, 34f, 34f, night)
        qr.draw(canvas, EDGE + 12f, qrTop, QR, shown)
        val x = EDGE + QR + 56f
        val top = qrTop + (QR - qrText.height - qrHint.height - 16f) / 2
        qrText.draw(canvas, x, top, shown)
        qrHint.draw(canvas, x, top + qrText.height + 16f, shown)
    }

    override fun grip(x: Float, y: Float): Grip {
        val touchedAt = y + scroll.position
        val inStory = story != null && touchedAt in storyTop..(storyTop + 54f + PAGE_HIGH + 12f)
        val touched = if (inStory) ((x - EDGE + pages.position) / PAGE_PITCH).toInt().coerceIn(0, story!!.slides.size - 1) else -1
        if (touched >= 0) stage.images.get(Look.SLIDE, story!!.slides[touched], urgent = true)
        val kin = saint.kin.indices.minByOrNull { hypot(kinX(it) - x, kinY(it) + 26f - touchedAt) }
            ?.takeIf { hypot(kinX(it) - x, kinY(it) + 26f - touchedAt) < KIN + 56f }
        if (kin != null) stage.images.get(Look.HERO, saint.kin[kin].saint.portrait, urgent = true)
        scroll.hold()
        return object : Grip() {
            private var sideways = false
            private var decided = false
            private var thrown = false

            override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
                if (!decided && (dx != 0f || dy != 0f)) {
                    decided = true
                    sideways = inStory && abs(dx) > abs(dy)
                    if (sideways) {
                        scroll.letGo()
                        pages.hold()
                    }
                }
                if (sideways) pages.drag(-dx) else scroll.drag(-dy)
            }

            override fun release(vx: Float, vy: Float) {
                thrown = true
                if (sideways) pages.release(-vx) else scroll.release(-vy)
            }

            override fun tap(x: Float, y: Float) {
                if (touched >= 0 && story != null) {
                    stage.open(Stop.Reading(story, touched), pageAt(touched), page = touched)
                } else if (kin != null) {
                    val next = saint.kin[kin].saint
                    stage.open(Stop.Person(next), Origin.round(kinX(kin), kinY(kin) - scroll.position, KIN))
                }
            }

            override fun end() {
                if (!thrown) scroll.letGo()
                Frame.wake()
            }
        }
    }

    companion object {
        /** Lists written inside a sentence ("texts like: - the Bijak, - the Sakhi Granth") get a line each. */
        fun paragraphs(text: String) = text.replace(Regex("(?<=[:;,.])\\s+[-–•]\\s+(?=\\p{L})"), "\n•  ").replace(Regex("\n{3,}"), "\n\n").trim()

        private const val HERO = 1350f
        private const val NAME_BOTTOM = 1108f
        private const val EDGE = 58f
        private const val COLUMN = 964f
        private const val PAGE_WIDE = 208f
        private const val PAGE_HIGH = 260f
        private const val PAGE_PITCH = 226f
        private const val KIN = 86f
        private const val KIN_ACROSS = 4
        private const val KIN_WIDE = 246f
        private const val KIN_HIGH = 306f
        private const val QR = 264f
    }
}
