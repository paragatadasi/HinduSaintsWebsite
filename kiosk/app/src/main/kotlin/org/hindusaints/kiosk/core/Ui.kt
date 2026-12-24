package org.hindusaints.kiosk.core

import android.annotation.SuppressLint
import android.content.res.AssetManager
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.fonts.Font
import android.graphics.fonts.FontFamily
import android.os.Build
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.text.TextUtils
import kotlin.math.min

/**
 * The screen in units. It is always 1080 units wide, whatever the panel, and one unit is about
 * 0.6 mm on a 55-inch totem. Everything is laid out in units and scaled once, when drawing.
 */
object Screen {
    const val WIDTH = 1080f
    const val DOCK = 172f

    /** The height of the row of ways to explore. */
    const val WAYS = 124f

    /** Where text begins, on the paper as on the covers. */
    const val EDGE = 58f

    /** Every scene has room at this height. */
    private const val SHORTEST = 1920f

    var height = SHORTEST
        private set
    var scale = 1f
        private set

    /** Pixels left free at both sides of a screen that is wider than 9:16, or that keeps a system bar. */
    var margin = 0f
        private set

    /** How far the controls sit above the lower edge. Staff can raise them to hand height. */
    var lift = 110f

    /** Where scenes end and the dock begins. */
    val dockTop get() = height - lift - DOCK

    /** The upper edge of the row of ways to explore. */
    val waysTop get() = dockTop - WAYS

    /** Less than 1 when staff have raised the dock. What lies above it then moves closer together. */
    val fit get() = min(1f, waysTop / 1514f)

    fun measure(width: Int, height: Int) {
        scale = min(width / WIDTH, height / SHORTEST)
        margin = (width - WIDTH * scale) / 2
        this.height = height / scale
    }
}

/** Paper, ink and one warm accent. Every other colour belongs to the covers. */
object Palette {
    const val PAPER = 0xFFFBF5E9.toInt()

    /** Paper with a little shade on it: keys, and pictures that are still loading. */
    const val SHADE = 0xFFF2E9D8.toInt()
    const val LINE = 0xFFE4DAC8.toInt()
    const val INK = 0xFF2A1D14.toInt()

    /** Dates, counts and hints. */
    const val SOFT = 0xFF7A6B5D.toInt()

    /** Arrows, links and whatever is chosen. */
    const val CLAY = 0xFF7A3E2A.toInt()

    /** The one strong colour, for the sun and for the place a finger points at. */
    const val SUN = 0xFFB63F27.toInt()

    /** Words on a dark cover. */
    const val CREAM = 0xFFF8ECD6.toInt()

    /** The regions on a plan. Quiet earth colours that carry cream numbers. */
    val REGIONS = intArrayOf(0xFF71271C.toInt(), 0xFF8A6420.toInt(), 0xFF6B5A4A.toInt(), 0xFF1F4A6B.toInt(), 0xFF22594A.toInt(), 0xFF5A2F55.toInt(), 0xFF97502B.toInt(), 0xFF3D4A24.toInt(), 0xFF2B3A5E.toInt())
}

fun Int.withAlpha(alpha: Float): Int {
    val own = (this ushr 24) and 0xFF
    return (this and 0x00FFFFFF) or ((own * alpha.coerceIn(0f, 1f)).toInt() shl 24)
}

/**
 * One serif for everything there is to read, and Android's own letters for what there is to press. Scripts the
 * serif does not have come from Android, which has all of India's and those of Russian.
 */
object Type {
    private lateinit var regular: Typeface
    private lateinit var medium: Typeface
    private lateinit var italic: Typeface
    private val system: Typeface by lazy { Typeface.create("sans-serif-medium", Typeface.NORMAL) }

    fun load(assets: AssetManager) {
        regular = face(assets, "fonts/text_regular.ttf")
        medium = face(assets, "fonts/text_medium.ttf")
        italic = face(assets, "fonts/text_italic.ttf")
    }

    /** From Android 10 a missing script is taken from the serifs of the system, before that from its plain letters. */
    private fun face(assets: AssetManager, path: String): Typeface =
        if (Build.VERSION.SDK_INT < 29) Typeface.createFromAsset(assets, path)
        else Typeface.CustomFallbackBuilder(FontFamily.Builder(Font.Builder(assets, path).build()).build()).setSystemFallback("serif").build()

    /** Titles are set tight, reading text is not. */
    fun serif(size: Float, color: Int = Palette.INK, spacing: Float = if (size > 44f) -0.025f else 0f) = paint(regular, size, color, spacing)
    fun italic(size: Float, color: Int = Palette.INK, spacing: Float = if (size > 44f) -0.02f else 0f) = paint(italic, size, color, spacing)
    fun strong(size: Float, color: Int = Palette.INK) = paint(medium, size, color, 0f)

    /** For a few words in capitals. The caller writes them that way. */
    fun caps(size: Float, color: Int = Palette.INK) = paint(regular, size, color, 0.12f)
    fun sans(size: Float, color: Int = Palette.CLAY) = paint(system, size, color, 0f)

    private fun paint(face: Typeface, size: Float, color: Int, spacing: Float) = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
        typeface = face
        textSize = size
        letterSpacing = spacing
        this.color = color
        isLinearText = true
    }
}

enum class Align { LEFT, CENTRE, RIGHT }

/** Text broken into lines once and drawn many times. */
@SuppressLint("WrongConstant") // The newer names for the same numbers only exist from Android 10.
class TextBlock(
    text: CharSequence,
    private val paint: TextPaint,
    val width: Float,
    maxLines: Int = Int.MAX_VALUE,
    align: Align = Align.LEFT,
    lineSpacing: Float = 1f
) {
    private val color = paint.color
    private val layout = StaticLayout.Builder
        .obtain(text, 0, text.length, paint, width.toInt())
        .setAlignment(
            when (align) {
                Align.LEFT -> Layout.Alignment.ALIGN_NORMAL
                Align.CENTRE -> Layout.Alignment.ALIGN_CENTER
                Align.RIGHT -> Layout.Alignment.ALIGN_OPPOSITE
            }
        )
        .setLineSpacing(0f, lineSpacing)
        .setIncludePad(false)
        // Letters of India reach higher and lower than Latin ones, and the lines make room for them.
        .apply { if (Build.VERSION.SDK_INT >= 28) setUseLineSpacingFromFallbacks(true) }
        .setMaxLines(maxLines)
        .setEllipsize(TextUtils.TruncateAt.END)
        .setBreakStrategy(if (align == Align.CENTRE) Layout.BREAK_STRATEGY_BALANCED else Layout.BREAK_STRATEGY_HIGH_QUALITY)
        .build()

    val height = layout.height.toFloat()
    val lines = layout.lineCount

    /** How wide the longest line really is. */
    val wide get() = (0 until layout.lineCount).maxOf { layout.getLineWidth(it) }

    /** The text with its line breaks written out, so another typeface can be broken at the same places. */
    val broken get() = (0 until layout.lineCount).joinToString("\n") { layout.text.substring(layout.getLineStart(it), layout.getLineEnd(it)).trim() }

    /** The text did not fit and ends in dots. */
    val cut = layout.getEllipsisCount(layout.lineCount - 1) > 0

    fun draw(canvas: Canvas, x: Float, y: Float, alpha: Float = 1f, color: Int = this.color) {
        if (alpha <= 0.004f) return
        paint.color = color.withAlpha(alpha)
        canvas.save()
        canvas.translate(x, y)
        layout.draw(canvas)
        canvas.restore()
        paint.color = this.color
    }
}

/** The largest size, up to [size], at which the text fits in the given lines and no word has to be broken. */
fun fittingText(text: String, width: Float, size: Float, smallest: Float, lines: Int, align: Align = Align.LEFT, spacing: Float = 1f, paint: (Float) -> TextPaint): TextBlock {
    var current = size
    val longest = paint(size).let { own -> text.split(' ', '\n').maxOf { own.measureText(it) } }
    if (longest > width - 2f) current = (size * (width - 2f) / longest).coerceAtLeast(12f)
    while (true) {
        val block = TextBlock(text, paint(current), width, if (current <= smallest) lines else Int.MAX_VALUE, align, spacing)
        if (block.lines <= lines || current <= smallest) return block
        current -= 2f
    }
}

/** Sets this type at [size], or smaller when [text] would not fit into [room]. Words differ in length from language to language. */
fun <T : Paint> T.fit(text: String, room: Float, size: Float): T = apply {
    textSize = size
    val wide = measureText(text)
    if (wide > room) textSize = size * room / wide
}

/** A title in two voices, the second one leaning: "Through *the centuries*". It becomes smaller rather than wider than [room]. */
class Heading(private val first: String, private val second: String = "", size: Float = 96f, room: Float = Screen.WIDTH - 2 * Screen.EDGE) {
    private val upright = Type.serif(size)
    private val leaning = Type.italic(size)

    /** "Hindu-Heilige" is one word. */
    private val gap = if (second.isEmpty() || first.endsWith('-')) "" else " "
    private val at: Float
    val width: Float

    init {
        val both = arrayOf(upright, leaning)
        // The scripts of India reach further down, and their letters are wider. Set tight they would run into each other.
        if (Words.language.indic) for (paint in both) {
            paint.letterSpacing = 0f
            paint.textSize = size * 0.74f
        }
        fun wide() = upright.measureText(first + gap) + leaning.measureText(second)
        val whole = wide()
        if (whole > room) for (paint in both) paint.textSize *= room / whole
        at = upright.measureText(first + gap)
        width = wide()
    }

    /** What hangs below the line of a script of India must not touch the words under the title. */
    private val up = if (Words.language.indic) size * 0.07f else 0f

    fun draw(canvas: Canvas, x: Float, line: Float, alpha: Float) {
        if (alpha <= 0.004f) return
        val y = line - up
        canvas.drawText(first, x, y, upright.apply { color = Palette.INK.withAlpha(alpha) })
        if (second.isNotEmpty()) canvas.drawText(second, x + at, y, leaning.apply { color = Palette.INK.withAlpha(alpha) })
    }
}

fun Canvas.drawTextCentred(text: String, x: Float, y: Float, paint: Paint) = aligned(Paint.Align.CENTER, text, x, y, paint)
fun Canvas.drawTextRight(text: String, x: Float, y: Float, paint: Paint) = aligned(Paint.Align.RIGHT, text, x, y, paint)

private fun Canvas.aligned(align: Paint.Align, text: String, x: Float, y: Float, paint: Paint) {
    val own = paint.textAlign
    paint.textAlign = align
    drawText(text, x, y, paint)
    paint.textAlign = own
}
