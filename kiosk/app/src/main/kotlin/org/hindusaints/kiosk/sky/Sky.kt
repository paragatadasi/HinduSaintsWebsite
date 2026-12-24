package org.hindusaints.kiosk.sky

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.util.LruCache
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.core.Align
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.follow
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Origin
import org.hindusaints.kiosk.stage.Stage
import org.hindusaints.kiosk.stage.Stop
import org.hindusaints.kiosk.stage.View
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.sin

/**
 * One night sky in which every saint is a light. The river lies below it; the camera tilts between
 * the two. Changing the arrangement never cuts: the same faces fly to their new places.
 */
class Sky(val stage: Stage) {
    lateinit var archive: Archive
        private set
    private var atlas: Atlas? = null
    val ready get() = atlas != null

    /** 0 looks at the river, 1 at the sky. */
    val tilt = Anim(0f)

    /** Slow time for things that glimmer. */
    var breath = 0f
        private set

    private var spots = emptyArray<Spot>()
    private var left = emptyArray<Spot>()
    private var began = FloatArray(0)
    private var lasts = FloatArray(0)
    private val goal = Spot()
    private var large = IntArray(64)

    private var arrangements = emptyMap<View, Arrangement>()
    var view = View.PROCESSION
        private set
    private var current: Arrangement? = null
    private var previous: Arrangement? = null

    private val river = River(this)
    private val modes = Modes(this)

    private val face = Paint(Paint.FILTER_BITMAP_FLAG)
    private val picture = Paint(Paint.FILTER_BITMAP_FLAG)
    private val area = RectF()
    private val names = LruCache<Int, TextBlock>(90)

    // The finger that browses the faces.
    private var fingerX = 0f
    private var fingerY = 0f
    private var fingerDown = false
    private var lens = 0f
    private var under = -1
    private val callout = Callout(this)

    fun show(archive: Archive, atlas: Atlas) {
        this.archive = archive
        this.atlas = atlas
        spots = Array(archive.saints.size) { Spot() }
        left = Array(archive.saints.size) { Spot() }
        began = FloatArray(archive.saints.size)
        lasts = FloatArray(archive.saints.size) { 1f }
        names.evictAll()
        arrangements = mapOf(
            View.PROCESSION to Procession(this),
            View.ORBIT to Orbit(this),
            View.TIME to Time(this),
            View.PLACES to Places(this),
            View.TRADITIONS to Traditions(this),
            View.FIND to Find(this)
        )
        current = null
        previous = null
        arrange(View.PROCESSION, instantly = true)
    }

    fun arrange(view: View, instantly: Boolean = false) {
        val next = arrangements[view] ?: return
        if (next === current) return
        this.view = view
        previous = current
        previous?.shown?.to(0f, 260f)
        current = next
        next.begin()
        next.shown.to(1f, if (instantly) 1f else 620f, if (instantly) 0f else 260f)
        for (saint in spots.indices) if (instantly) snap(saint) else move(saint, 980f, next.delay(saint))
        lens = 0f
        under = -1
    }

    /** Sends a saint from where they are now to where they belong. */
    fun move(saint: Int, milliseconds: Float, delay: Float = 0f) {
        left[saint].copy(spots[saint])
        began[saint] = Frame.now + delay
        lasts[saint] = milliseconds
        Frame.wake()
    }

    /** Puts a saint where they belong without a flight, for when nobody can see it. */
    fun snap(saint: Int) {
        lasts[saint] = 0f
    }

    /** The visitor is looking at the sky again. */
    fun settle() = (current as? Orbit)?.settle()

    fun spot(saint: Int) = spots[saint]

    /** Where a scene for this saint can grow from, if they can be seen. */
    fun origin(saint: Int): Origin? {
        val spot = spots.getOrNull(saint) ?: return null
        if (spot.radius < 14f || spot.y < 0f || spot.y > Screen.contentBottom || spot.x < -20f || spot.x > Screen.WIDTH + 20f) return null
        return Origin.round(spot.x, spot.y, spot.radius)
    }

    fun step() {
        breath += Frame.step
        val arrangement = current ?: return
        arrangement.step()
        lens += ((if (fingerDown && arrangement.magnifies) 1f else 0f) - lens) * follow(if (fingerDown) 26f else 12f)
        if (lens > 0.004f && !(fingerDown && lens > 0.996f)) Frame.wake()

        var nearest = -1
        var nearestDistance = Float.MAX_VALUE
        for (saint in spots.indices) {
            val spot = spots[saint]
            arrangement.place(saint, goal)
            val duration = lasts[saint]
            val time = if (duration == 0f) 1f else (Frame.now - began[saint]) / duration
            if (time >= 1f) spot.copy(goal) else {
                Frame.wake()
                val from = left[saint]
                val part = if (time <= 0f) 0f else Ease.inOut(time)
                // A slight bow in the path keeps a flight of 254 from looking like a machine.
                val bow = sin(part * PI.toFloat()) * (if (saint % 2 == 0) 0.1f else -0.1f)
                spot.set(
                    mix(from.x, goal.x, part) + (goal.y - from.y) * bow,
                    mix(from.y, goal.y, part) - (goal.x - from.x) * bow,
                    mix(from.radius, goal.radius, part),
                    mix(from.alpha, goal.alpha, part),
                    mix(from.name, goal.name, part)
                )
            }
            if (lens > 0.004f && spot.radius > LIGHT) {
                val dx = spot.x - fingerX
                val dy = spot.y - fingerY
                val distance = hypot(dx, dy)
                if (distance < nearestDistance) {
                    nearestDistance = distance
                    nearest = saint
                }
                val pull = exp(-distance * distance / (2f * LENS * LENS)) * lens
                spot.x += dx * pull * 0.62f
                spot.y += dy * pull * 0.62f
                spot.radius *= 1f + pull * 0.72f
            }
        }
        if (lens > 0.004f) for (twin in arrangement.twins) {
            val distance = hypot(twin.x - fingerX, twin.y - fingerY)
            if (distance < nearestDistance) {
                nearestDistance = distance
                nearest = twin.saint
            }
        }
        if (fingerDown) under = if (nearestDistance < 95f) nearest else -1
        callout.step(under, fingerX, fingerY, lens)
        previous?.let { if (!it.shown.running && it.shown.target == 0f) previous = null }
    }

    fun draw(canvas: Canvas) {
        val art = stage.art
        val look = tilt.value
        val camera = (WORLD - Screen.height) * (1f - look)
        if (look < 1f) Frame.wake()
        picture.alpha = 255
        if (camera < SKY) art.sky?.let {
            area.set(0f, -camera, Screen.WIDTH, SKY - camera)
            canvas.drawBitmap(it, null, area, picture)
        }
        if (camera + Screen.height > SKY) art.river?.let {
            area.set(0f, SKY - camera, Screen.WIDTH, WORLD - camera)
            canvas.drawBitmap(it, null, area, picture)
        }
        river.draw(canvas, SKY - camera, 1f - look)
        if (!ready) return
        canvas.save()
        canvas.translate(0f, -camera)
        previous?.under(canvas)
        current?.under(canvas)
        drawFaces(canvas)
        previous?.over(canvas)
        current?.over(canvas)
        callout.draw(canvas)
        canvas.restore()
        river.drawTitle(canvas, SKY - camera, 1f - look)
        modes.draw(canvas, look, current?.showsModes != false)
    }

    private fun drawFaces(canvas: Canvas) {
        val atlas = atlas ?: return
        current?.let { arrangement ->
            face.alpha = (255 * arrangement.shown.value).toInt()
            for (twin in arrangement.twins) {
                val near = if (lens > 0.004f) exp(-((twin.x - fingerX) * (twin.x - fingerX) + (twin.y - fingerY) * (twin.y - fingerY)) / (2f * LENS * LENS)) * lens else 0f
                atlas.draw(canvas, twin.saint, twin.x + (twin.x - fingerX) * near * 0.62f, twin.y + (twin.y - fingerY) * near * 0.62f, twin.radius * (1f + near * 0.72f), face)
            }
        }
        var count = 0
        for (saint in spots.indices) {
            val spot = spots[saint]
            if (spot.alpha <= 0.01f || spot.radius < 0.5f) continue
            if (spot.radius > SMALL) {
                if (count == large.size) large = large.copyOf(count * 2)
                var at = count
                while (at > 0 && spots[large[at - 1]].radius > spot.radius) {
                    large[at] = large[at - 1]
                    at -= 1
                }
                large[at] = saint
                count += 1
                continue
            }
            val faceShown = ramp(spot.radius, 8f, 15f)
            if (faceShown < 1f) {
                face.alpha = (255 * spot.alpha * (1f - faceShown)).toInt()
                atlas.light(canvas, spot.x, spot.y, spot.radius * 1.5f, face)
            }
            if (faceShown > 0f) {
                face.alpha = (255 * spot.alpha * faceShown).toInt()
                val colour = if (stage.trail.met(archive.saints[saint])) stage.images.get(Look.COLOUR, archive.saints[saint].portrait) else null
                if (colour == null) atlas.draw(canvas, saint, spot.x, spot.y, spot.radius, face) else {
                    area.set(spot.x - spot.radius, spot.y - spot.radius, spot.x + spot.radius, spot.y + spot.radius)
                    canvas.drawBitmap(colour, null, area, face)
                }
            }
        }
        for (at in 0 until count) {
            val saint = large[at]
            val spot = spots[saint]
            medallion(canvas, saint, spot.x, spot.y, spot.radius, spot.alpha)
            if (spot.name > 0.01f) name(saint).draw(canvas, spot.x - NAME / 2, spot.y + spot.radius + 8f, spot.name * spot.alpha)
        }
    }

    /** A saint at any size: silver until met, then in colour. */
    fun medallion(canvas: Canvas, saint: Int, x: Float, y: Float, radius: Float, alpha: Float) {
        if (x + radius < 0f || x - radius > Screen.WIDTH) return
        val who = archive.saints[saint]
        val look = if (stage.trail.met(who)) Look.COLOUR else Look.SILVER
        face.alpha = (255 * alpha).toInt()
        val bitmap = stage.images.get(look, who.portrait)
        if (bitmap == null) atlas?.draw(canvas, saint, x, y, radius, face) else {
            area.set(x - radius, y - radius, x + radius, y + radius)
            canvas.drawBitmap(bitmap, null, area, face)
        }
    }

    private fun name(saint: Int): TextBlock = names.get(saint) ?: fittingText(archive.saints[saint].name, NAME, 23f, 19f, 2, Align.CENTRE, 0.95f) { Type.label(it) }.also { names.put(saint, it) }

    fun grip(x: Float, y: Float): Grip? {
        if (!ready) return null
        if (current?.showsModes != false) modes.grip(x, y)?.let { return it }
        current?.grip(x, y)?.let { return it }
        return if (current?.magnifies == true && y < Screen.contentBottom) Browse(x, y) else null
    }

    fun open(saint: Int, from: Origin?) {
        stage.images.get(Look.HERO, archive.saints[saint].portrait, urgent = true)
        stage.open(Stop.Person(archive.saints[saint]), from)
    }

    /** Slide across the crowd to see who is there; lift to meet the one under the finger. */
    private inner class Browse(x: Float, y: Float) : Grip() {
        init {
            fingerX = x
            fingerY = y
            fingerDown = true
            lens = maxOf(lens, 0.35f)
            Frame.wake()
        }

        override fun drag(x: Float, y: Float, dx: Float, dy: Float) {
            fingerX = x
            fingerY = y
            Frame.wake()
        }

        override fun tap(x: Float, y: Float) = choose()
        override fun release(vx: Float, vy: Float) = choose()

        private fun choose() {
            val saint = under
            if (saint >= 0) open(saint, callout.origin() ?: origin(saint))
        }

        override fun end() {
            fingerDown = false
            Frame.wake()
        }
    }

    companion object {
        /** Heights of the two paintings, one above the other. */
        const val SKY = 1920f
        const val WORLD = 3840f

        /** Up to this radius faces come from the atlas. */
        const val SMALL = 50f
        const val LIGHT = 12f
        private const val LENS = 74f
        private const val NAME = 214f

        fun title(canvas: Canvas, title: String, hint: String, alpha: Float) {
            if (alpha <= 0.01f) return
            canvas.drawTextCentred(title, 540f, 138f, titlePaint.apply { color = Palette.CREAM.withAlpha(alpha) })
            canvas.drawTextCentred(hint, 540f, 190f, hintPaint.apply { color = Palette.MUTED.withAlpha(alpha) })
        }

        private val titlePaint by lazy { Type.display(80f) }
        private val hintPaint by lazy { Type.body(29f, Palette.MUTED) }
    }
}

/** Who is under the finger, shown above it where the hand does not cover it. */
private class Callout(private val sky: Sky) {
    private var saint = -1
    private var x = 0f
    private var y = 0f
    private var grow = 0f
    private var name: TextBlock? = null
    private var dates: TextBlock? = null
    private val back = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Palette.DEEP.withAlpha(0.94f) }
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 1.6f
        color = Palette.GOLD.withAlpha(0.6f)
    }
    private val panel = RectF()

    fun step(under: Int, fingerX: Float, fingerY: Float, lens: Float) {
        val target = if (under >= 0 && lens > 0.02f) 1f else 0f
        if (under >= 0 && under != saint) {
            saint = under
            val who = sky.archive.saints[under]
            name = fittingText(who.name, 470f, 46f, 32f, 2) { Type.display(it) }
            dates = (who.dates ?: who.places.firstOrNull()?.name)?.let { TextBlock(it, Type.body(27f, Palette.BRIGHT), 470f, 1) }
        }
        val goalX = fingerX.coerceIn(HALF + 20f, Screen.WIDTH - HALF - 20f)
        val goalY = if (fingerY > 420f) fingerY - 210f else fingerY + 230f
        if (grow < 0.05f) {
            x = goalX
            y = goalY
        }
        x += (goalX - x) * follow(24f)
        y += (goalY - y) * follow(24f)
        grow += (target - grow) * follow(if (target > grow) 24f else 12f)
        if (kotlin.math.abs(target - grow) > 0.004f || hypot(goalX - x, goalY - y) > 0.5f && target > 0f) Frame.wake()
        if (saint >= 0 && target > 0f) sky.stage.images.get(Look.HERO, sky.archive.saints[saint].portrait)
    }

    fun origin(): Origin? = if (saint >= 0 && grow > 0.3f) Origin.round(x - HALF + FACE + 18f, y, FACE) else null

    fun draw(canvas: Canvas) {
        if (grow < 0.02f || saint < 0) return
        val alpha = min(1f, grow * 1.4f)
        canvas.save()
        canvas.scale(mix(0.8f, 1f, grow), mix(0.8f, 1f, grow), x, y + 100f)
        panel.set(x - HALF, y - FACE - 18f, x + HALF, y + FACE + 18f)
        back.color = Palette.DEEP.withAlpha(0.95f * alpha)
        edge.color = Palette.GOLD.withAlpha(0.65f * alpha)
        canvas.drawRoundRect(panel, FACE + 18f, FACE + 18f, back)
        canvas.drawRoundRect(panel, FACE + 18f, FACE + 18f, edge)
        sky.medallion(canvas, saint, x - HALF + FACE + 18f, y, FACE, alpha)
        val title = name
        if (title != null) {
            val height = title.height + (dates?.let { it.height + 8f } ?: 0f)
            val textX = x - HALF + FACE * 2 + 44f
            title.draw(canvas, textX, y - height / 2, alpha)
            dates?.draw(canvas, textX, y - height / 2 + title.height + 8f, alpha)
        }
        canvas.restore()
    }

    private companion object {
        const val HALF = 370f
        const val FACE = 92f
    }
}
