package org.hindusaints.kiosk.image

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ColorFilter
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.withAlpha
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cbrt
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sqrt

/** The colours covers are printed on. They are the website's. */
enum class Ground(val color: Int, val words: Int) {
    PARCHMENT(0xFFEFDCBC.toInt(), Palette.INK),
    OXBLOOD(0xFF71271C.toInt(), Palette.CREAM),
    TEAL(0xFF0D3537.toInt(), Palette.CREAM),
    FOREST(0xFF0F392F.toInt(), Palette.CREAM),
    NIGHT(0xFF122B49.toInt(), Palette.CREAM);

    val dark get() = this != PARCHMENT

    /** A picture in the colours of this cover alone: shadows sink into the dark ones, light paper into parchment. */
    val tone: ColorFilter by lazy {
        val low = FloatArray(3) { if (dark) channel(color, it) * 0.72f else channel(Palette.INK, it) }
        val high = FloatArray(3) { channel(if (dark) Palette.CREAM else color, it) }
        val black = if (dark) 0.04f else 0.02f
        val white = if (dark) 0.92f else 1f
        val matrix = FloatArray(20)
        for (row in 0..2) {
            val slope = (high[row] - low[row]) / (255f * (white - black))
            matrix[row * 5] = 0.299f * slope
            matrix[row * 5 + 1] = 0.587f * slope
            matrix[row * 5 + 2] = 0.114f * slope
            matrix[row * 5 + 4] = low[row] - slope * 255f * black
        }
        matrix[18] = 1f
        ColorMatrixColorFilter(matrix)
    }

    /** A picture in its own colours, calmed and warmed until it belongs to the paper it is on. */
    val print: ColorFilter by lazy {
        val matrix = ColorMatrix().apply { setSaturation(0.86f) }
        val warm = floatArrayOf(1f, 0.975f, 0.925f)
        val under = FloatArray(3) { if (dark) 1f else 0.4f + 0.6f * channel(color, it) / 239f }
        matrix.postConcat(ColorMatrix().apply { setScale(warm[0] * under[0], warm[1] * under[1], warm[2] * under[2], 1f) })
        ColorMatrixColorFilter(matrix)
    }

    private fun channel(color: Int, index: Int) = (color ushr (16 - 8 * index) and 0xFF).toFloat()
}

/** How a portrait is printed. One that has no colours of its own takes those of its cover. */
class Print(val ground: Ground, val toned: Boolean) {
    val filter: ColorFilter get() = if (toned) ground.tone else ground.print

    companion object {
        /**
         * Reads the small picture of a face as a printer would. Light edges go on parchment, the others on the
         * dark colour nearest to them. Where the picture has no colour to go by, [lot] decides, always the same way.
         */
        fun of(pixels: IntArray, side: Int, lot: Int): Print {
            val count = pixels.size
            val light = FloatArray(count)
            val red = FloatArray(count)
            val yellow = FloatArray(count)
            val edges = ArrayList<Int>()
            val crown = ArrayList<Int>()
            for (index in pixels.indices) {
                oklab(pixels[index]) { l, a, b ->
                    light[index] = l
                    red[index] = a
                    yellow[index] = b
                }
                val x = index % side / side.toFloat()
                val y = index / side / side.toFloat()
                if ((x < 0.125f || x >= 0.875f || y < 0.083f) && y < 0.8f) edges.add(index)
                if (y < 0.1f && x > 0.3f && x < 0.7f) crown.add(index)
            }
            // A photograph without colour, or toned in one, has all its colours on a short straight line.
            val middleRed = red.average().toFloat()
            val middleYellow = yellow.average().toFloat()
            var rr = 0f
            var yy = 0f
            var ry = 0f
            for (index in pixels.indices) {
                val r = red[index] - middleRed
                val y = yellow[index] - middleYellow
                rr += r * r / count
                yy += y * y / count
                ry += r * y / count
            }
            val spread = sqrt(rr + yy)
            val narrow = sqrt(max(0f, (rr + yy) / 2 - sqrt(max(0f, (rr + yy) * (rr + yy) / 4 - (rr * yy - ry * ry)))))
            val toned = spread < 0.02f || spread < 0.0275f && narrow < 0.005f

            val brightness = edges.map { light[it] }.sorted()[edges.size / 2]
            // Dark hair that reaches the upper edge cannot fade into light paper, unless it is cut out on white.
            val covered = crown.map { light[it] }.sorted()[crown.size / 2] < 0.42f && brightness < 0.88f
            val r = edges.map { red[it] }.average().toFloat()
            val y = edges.map { yellow[it] }.average().toFloat()
            val strength = hypot(r, y)
            val hue = (Math.toDegrees(atan2(y, r).toDouble()).toFloat() + 360f) % 360f
            val any = DARK[Math.floorMod(lot, DARK.size)]
            val ground = when {
                brightness > 0.66f && !covered -> Ground.PARCHMENT
                toned || strength < 0.022f -> any
                hue < 80f || hue > 330f -> if (brightness < 0.42f && strength < 0.045f) any else Ground.OXBLOOD
                hue < 170f -> Ground.FOREST
                hue < 232f -> Ground.TEAL
                else -> Ground.NIGHT
            }
            return Print(ground, toned)
        }

        private val DARK = listOf(Ground.OXBLOOD, Ground.TEAL, Ground.FOREST, Ground.NIGHT)

        private inline fun oklab(color: Int, take: (Float, Float, Float) -> Unit) {
            val r = linear(color ushr 16 and 0xFF)
            val g = linear(color ushr 8 and 0xFF)
            val b = linear(color and 0xFF)
            val l = cbrt(0.41222146f * r + 0.53633255f * g + 0.051445995f * b)
            val m = cbrt(0.2119035f * r + 0.6806995f * g + 0.10739696f * b)
            val s = cbrt(0.08830246f * r + 0.28171885f * g + 0.6299787f * b)
            take(0.21045426f * l + 0.7936178f * m - 0.004072047f * s, 1.9779985f * l - 2.4285922f * m + 0.4505937f * s, 0.025904037f * l + 0.78277177f * m - 0.80867577f * s)
        }

        private fun linear(value: Int): Float = (value / 255f).let { if (it <= 0.04045f) it / 12.92f else ((it + 0.055f) / 1.055f).pow(2.4f) }
    }
}

/**
 * A saint's cover. It is laid out once on a sheet 1080 wide and drawn at any size: as a card, as the
 * head of the saint's page, and taller, as the resting screen. So one can grow into the other
 * without anything on it changing.
 */
class Cover(val saint: Saint, val print: Print, face: FloatArray?) {
    val ground get() = print.ground

    /** Where the face sits inside the portrait, as fractions of it. */
    private val face = face ?: floatArrayOf(0.1f, 0.02f, 0.8f, 0.64f)

    /** A close portrait moves up, so the name never lies on a mouth. */
    private val lift: Float

    init {
        val size = this.face[2] / 2.1f * WIDE
        val middle = (this.face[1] + this.face[3] / 2) * PICTURE - 0.05f * size
        val chin = middle + 0.62f * size
        val highest = max(0f, middle - 0.1f * size - 0.24f * WIDE)
        lift = min(chin - 0.67f * WIDE, highest).coerceIn(0f, 0.24f * WIDE)
    }

    private val over = (saint.places.firstOrNull()?.name ?: saint.traditions.firstOrNull()?.name).orEmpty().substringBefore(',').uppercase()
    /** Where the dates end on the sheet. */
    val datesEnd get() = SIDE + Tools.mine.small.measureText(dates)
    val dates get() = Words.dates(saint.dates.orEmpty())
    private val lines: List<String>
    private val size: Float

    init {
        val (split, type) = arrange(saint.name)
        lines = split
        size = type
    }

    /** Below this, no line of the name reaches further to the right than [x]. */
    fun nameFoot(x: Float): Float {
        val last = lines.indices.lastOrNull { index -> NAME + Tools.mine.type(size, index == lines.size - 1 && index > 0).measureText(lines[index]) > x } ?: return 0f
        return TITLE - (lines.size - 1 - last) * size + 0.27f * size
    }

    /** The upper edge of the name on the sheet. */
    val nameTop get() = TITLE - (lines.size - 1) * size - size * 0.9f

    /** The height of all words when they are kept as a picture: first the line at the top, then the name with the dates. */
    val wordsHigh get() = OVER_HIGH + HIGH - nameTop

    /** Writes the words that never change into that picture. */
    fun writeWords(canvas: Canvas) {
        canvas.save()
        canvas.translate(0f, -OVER_TOP)
        drawNotes(canvas, 1f, arrow = 0f, dated = false)
        canvas.restore()
        canvas.translate(0f, OVER_HIGH - nameTop)
        drawTitle(canvas)
        canvas.drawText(dates, SIDE, DATES, Tools.mine.small.apply { color = ground.words })
    }

    /** Puts them back on the cover. The name with its dates can stand lower than on a card, by [down], and so can the line above. */
    fun drawWords(canvas: Canvas, words: Bitmap?, alpha: Float, down: Float = 0f, overDown: Float = 0f, over: Float = 1f) {
        if (alpha <= 0.004f) return
        if (words == null) {
            canvas.save()
            canvas.translate(0f, down)
            drawTitle(canvas, alpha)
            canvas.drawText(dates, SIDE, DATES, Tools.mine.small.apply { color = ground.words.withAlpha(alpha) })
            canvas.restore()
            return
        }
        val tools = Tools.mine
        val split = (OVER_HIGH * words.width / WIDE).toInt()
        tools.paint.color = ground.words.withAlpha(alpha * over)
        tools.cut.set(0, 0, words.width, split)
        tools.area.set(0f, OVER_TOP + overDown, WIDE, OVER_TOP + OVER_HIGH + overDown)
        canvas.drawBitmap(words, tools.cut, tools.area, tools.paint)
        tools.paint.color = ground.words.withAlpha(alpha)
        tools.cut.set(0, split, words.width, words.height)
        tools.area.set(0f, nameTop + down, WIDE, HIGH + down)
        canvas.drawBitmap(words, tools.cut, tools.area, tools.paint)
    }

    /**
     * The picture on its colour. [high] is the height of the sheet. [close] moves from the whole portrait (0) to
     * the face alone (1), as it is on a stamp. [rest] lets more of the picture show on the tall resting screen,
     * and [breath] lets it come a little closer still.
     */
    fun drawPicture(canvas: Canvas, portrait: Bitmap?, high: Float, close: Float = 0f, rest: Float = 0f, breath: Float = 0f, alpha: Float = 1f) {
        val tools = Tools.mine
        val paint = tools.paint
        val area = tools.area
        paint.color = ground.color.withAlpha(alpha)
        canvas.drawRect(0f, 0f, WIDE, high, paint)
        if (portrait == null) return
        place(area, close, rest, breath)
        paint.color = BLACK.withAlpha(alpha)
        paint.colorFilter = print.filter
        canvas.drawBitmap(portrait, null, area, paint)
        paint.colorFilter = null
        if (close < 1f) drawVeils(canvas, area.bottom, rest, alpha * (1f - close))
    }

    /** What lets the picture sink into the colour of the cover, below and at the top. [bottom] is where the picture ends. */
    private fun drawVeils(canvas: Canvas, bottom: Float, rest: Float, alpha: Float) {
        val tools = Tools.mine
        val from = mix(0.606f, 0.84f, rest) * WIDE
        val until = mix(0.906f, 1.18f, rest) * WIDE
        // A little further than the picture. Where both ended together, a line would shine through.
        tools.fade(canvas, ground, from, until, max(bottom + 3f, until), alpha)
        // The line in capitals needs a calm ground. Without one the picture may reach the top.
        val veil = if (over.isEmpty()) 0.4f else if (ground.dark) 0.8f else 0.9f
        tools.fade(canvas, ground, 0.235f * WIDE, 0f, 0f, alpha * veil)
    }

    /** The same on the resting screen, down to its lower edge, when something else was drawn over the picture. */
    fun drawRestingVeils(canvas: Canvas, high: Float, alpha: Float) {
        canvas.save()
        // The picture reaches past the cover on both sides, which shows as soon as it draws back.
        canvas.scale(1.15f, 1f, WIDE / 2, 0f)
        drawVeils(canvas, high, 1f, alpha)
        canvas.restore()
    }

    /** Where the picture lies on the resting screen, once it has come as close as it does. */
    fun placeResting(area: RectF) = place(area, 0f, 1f, 1f)

    private fun place(area: RectF, close: Float, rest: Float, breath: Float) {
        val more = (0.08f + 0.05f * breath) * rest
        val grown = mix(1f + more, HIGH / (face[2] * WIDE), close)
        val left = mix(-more / 2 * WIDE, WIDE / 2 - (face[0] + face[2] / 2) * WIDE * grown, close)
        val top = mix(-lift * (1f - 0.6f * rest), -face[1] * PICTURE * grown, close)
        area.set(left, top, left + WIDE * grown, top + PICTURE * grown)
    }

    /** Where a stamp has to lie on the sheet to cover the same face in the portrait. */
    fun placeStamp(area: RectF, close: Float) {
        place(area, close, 0f, 0f)
        val wide = face[2] * area.width()
        val left = area.left + face[0] * area.width() + wide / 12
        val top = area.top + face[1] * area.height()
        area.set(left, top, left + wide * 5 / 6, top + face[3] * area.height())
    }

    /** Nobody has a picture of this saint yet. The sun stands in for it. */
    fun drawSun(canvas: Canvas, alpha: Float = 1f) {
        val paint = Tools.mine.paint
        paint.color = Palette.SUN.withAlpha(alpha)
        canvas.drawCircle(WIDE / 2, 0.52f * WIDE, 0.27f * WIDE, paint)
    }

    /** The name alone, for covers that change their size while they are seen. */
    fun drawTitle(canvas: Canvas, alpha: Float = 1f, color: Int = ground.words) {
        lines.forEachIndexed { index, line ->
            val type = Tools.mine.type(size, index == lines.size - 1 && index > 0)
            canvas.drawText(line, NAME, TITLE - (lines.size - 1 - index) * size, type.apply { this.color = color.withAlpha(alpha) })
        }
    }

    /** What else is written on a card: where, when, and that it leads somewhere. */
    fun drawNotes(canvas: Canvas, alpha: Float, arrow: Float = 1f, dated: Boolean = true) {
        if (alpha <= 0.004f) return
        val color = ground.words.withAlpha(alpha)
        canvas.drawText(over, SIDE, 0.114f * WIDE, Tools.mine.caps.apply { this.color = color })
        if (dated) canvas.drawText(dates, SIDE, DATES, Tools.mine.small.apply { this.color = color })
        drawArrow(canvas, alpha * arrow)
    }

    fun drawArrow(canvas: Canvas, alpha: Float) {
        if (alpha > 0.004f) drawArrow(canvas, WIDE - SIDE, DATES - 0.0135f * WIDE, 0.07f * WIDE, ground.words.withAlpha(alpha), 0.0045f * WIDE)
    }

    /** The same arrow pointing down: the page goes on below. */
    fun drawMore(canvas: Canvas, alpha: Float) {
        if (alpha <= 0.004f) return
        val y = DATES - 0.0135f * WIDE
        canvas.save()
        canvas.rotate(90f, WIDE - SIDE - 0.035f * WIDE, y)
        drawArrow(canvas, WIDE - SIDE, y, 0.07f * WIDE, ground.words.withAlpha(alpha), 0.0045f * WIDE)
        canvas.restore()
    }

    companion object {
        const val WIDE = 1080f

        /** Six high for every five wide. */
        const val HIGH = 1296f

        /** The portrait itself is a little taller than its cover. */
        const val PICTURE = 1350f
        /** The empty border inside a cover, the same on every side. */
        const val SIDE = 0.09f * WIDE
        private const val NAME = 0.0874f * WIDE
        const val TITLE = 0.854f * HIGH
        const val DATES = 0.923f * HIGH

        /** The strip at the top that holds the line in capitals. */
        private const val OVER_TOP = 76f
        private const val OVER_HIGH = 68f
        private const val BLACK = 0xFF000000.toInt()

        /** A thin arrow that ends at [x]. A negative [length] points to the left. */
        fun drawArrow(canvas: Canvas, x: Float, y: Float, length: Float, color: Int, weight: Float) {
            val stroke = Tools.mine.stroke
            stroke.color = color
            stroke.strokeWidth = weight
            val tip = length * 0.27f
            canvas.drawLine(x - length, y, x, y, stroke)
            canvas.drawLine(x - tip, y - abs(tip) * 0.78f, x, y, stroke)
            canvas.drawLine(x - tip, y + abs(tip) * 0.78f, x, y, stroke)
        }

        /** Breaks a name into the lines that let it stand largest, and says how large. */
        private fun arrange(name: String): Pair<List<String>, Float> =
            Names.arrange(name) { line, last -> Tools.mine.type(100f, last).measureText(line) / 100f }.let { (lines, size) -> lines to size * WIDE }
    }
}

/** What a cover is drawn with. Covers are prepared on several threads at once, and each has its own. */
private class Tools {
    val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG)
    val area = RectF()
    val cut = Rect()
    val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    val caps = Type.caps(0.043f * Cover.WIDE)
    val small = Type.serif(0.05f * Cover.WIDE, spacing = 0f)
    private val upright = Type.serif(100f, spacing = -0.03f)
    private val leaning = Type.italic(100f, spacing = -0.025f)
    private val veil = Paint(Paint.DITHER_FLAG)
    private val place = Matrix()

    /** From clear to the full colour, over a height of 1. */
    private val veils = Ground.entries.map { ground -> LinearGradient(0f, 0f, 0f, 1f, IntArray(STEPS.size) { ground.color.withAlpha(STEPS[it]) }, null, Shader.TileMode.CLAMP) }

    fun type(size: Float, last: Boolean) = (if (last) leaning else upright).apply { textSize = size }

    /** From nothing at [from] to the full colour at [until], and on to [end]. */
    fun fade(canvas: Canvas, ground: Ground, from: Float, until: Float, end: Float, alpha: Float) {
        if (alpha <= 0.004f) return
        val shader = veils[ground.ordinal]
        place.setScale(1f, until - from)
        place.postTranslate(0f, from)
        shader.setLocalMatrix(place)
        veil.shader = shader
        veil.alpha = (255 * alpha).toInt()
        canvas.drawRect(0f, min(from, until), Cover.WIDE, max(max(from, until), end), veil)
    }

    companion object {
        private val STEPS = floatArrayOf(0f, 0.156f, 0.5f, 0.844f, 1f)
        private val own = object : ThreadLocal<Tools>() {
            override fun initialValue() = Tools()
        }
        val mine: Tools get() = own.get()!!
    }
}
