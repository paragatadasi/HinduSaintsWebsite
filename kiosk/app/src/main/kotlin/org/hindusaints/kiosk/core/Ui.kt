package org.hindusaints.kiosk.core

import android.annotation.SuppressLint
import android.content.res.AssetManager
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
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

    val dockTop get() = height - lift - DOCK

    /** Where scenes end and the dock begins. */
    val contentBottom get() = dockTop - 18f

    /** The upper edge of the row of ways to explore. */
    val modesTop get() = contentBottom - 110f

    /** Less than 1 when staff have raised the dock. What lies above it then moves closer together. */
    val fit get() = min(1f, modesTop / 1510f)

    fun measure(width: Int, height: Int) {
        scale = min(width / WIDTH, height / SHORTEST)
        margin = (width - WIDTH * scale) / 2
        this.height = height / scale
    }
}

/** The website's "nocturne" theme. */
object Palette {
    const val NIGHT = 0xFF050914.toInt()
    const val DEEP = 0xFF08101D.toInt()
    const val SURFACE = 0xFF121A28.toInt()
    const val RAISED = 0xFF1A2434.toInt()
    const val CREAM = 0xFFFFF0CF.toInt()
    const val TEXT = 0xFFF7EAD3.toInt()
    const val MUTED = 0xFFC4B79F.toInt()
    const val GOLD = 0xFFF1B545.toInt()
    const val BRIGHT = 0xFFFFC766.toInt()
    const val AMBER = 0xFFE2A23A.toInt()
    const val COPPER = 0xFFB8732C.toInt()
    const val INK = 0xFF2A1705.toInt()
    const val LINE = 0x38E8A944
}

fun Int.withAlpha(alpha: Float): Int {
    val own = (this ushr 24) and 0xFF
    return (this and 0x00FFFFFF) or ((own * alpha.coerceIn(0f, 1f)).toInt() shl 24)
}

object Type {
    private lateinit var display: Typeface
    private lateinit var displayBold: Typeface
    private lateinit var caps: Typeface
    private lateinit var text: Typeface
    private lateinit var textMedium: Typeface

    fun load(assets: AssetManager) {
        display = Typeface.createFromAsset(assets, "fonts/display_semibold.ttf")
        displayBold = Typeface.createFromAsset(assets, "fonts/display_bold.ttf")
        caps = Typeface.createFromAsset(assets, "fonts/caps_semibold.ttf")
        text = Typeface.createFromAsset(assets, "fonts/text_regular.ttf")
        textMedium = Typeface.createFromAsset(assets, "fonts/text_medium.ttf")
    }

    fun display(size: Float, color: Int = Palette.CREAM) = paint(display, size, color)
    fun displayBold(size: Float, color: Int = Palette.CREAM) = paint(displayBold, size, color)
    fun caps(size: Float, color: Int = Palette.GOLD, spacing: Float = 0.08f) = paint(caps, size, color).apply { letterSpacing = spacing }
    fun body(size: Float, color: Int = Palette.TEXT) = paint(text, size, color)
    fun label(size: Float, color: Int = Palette.TEXT) = paint(textMedium, size, color)

    private fun paint(face: Typeface, size: Float, color: Int) = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
        typeface = face
        textSize = size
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
        .setMaxLines(maxLines)
        .setEllipsize(TextUtils.TruncateAt.END)
        .setBreakStrategy(if (align == Align.CENTRE) Layout.BREAK_STRATEGY_BALANCED else Layout.BREAK_STRATEGY_HIGH_QUALITY)
        .build()

    val height = layout.height.toFloat()
    val lines = layout.lineCount

    /** The text did not fit and ends in dots. */
    val cut = layout.getEllipsisCount(layout.lineCount - 1) > 0
    val widest = (0 until layout.lineCount).maxOfOrNull { layout.getLineWidth(it) } ?: 0f

    fun draw(canvas: Canvas, x: Float, y: Float, alpha: Float = 1f) {
        if (alpha <= 0.004f) return
        paint.color = color.withAlpha(alpha)
        canvas.save()
        canvas.translate(x, y)
        layout.draw(canvas)
        canvas.restore()
        paint.color = color
    }
}

/** The largest size, up to [size], at which the text fits in the given lines and no word has to be broken. */
fun fittingText(text: String, width: Float, size: Float, smallest: Float, lines: Int, align: Align = Align.LEFT, spacing: Float = 0.94f, paint: (Float) -> TextPaint): TextBlock {
    var current = size
    val longest = paint(size).let { own -> text.split(' ').maxOf { own.measureText(it) } }
    if (longest > width - 2f) current = (size * (width - 2f) / longest).coerceAtLeast(12f)
    while (true) {
        val block = TextBlock(text, paint(current), width, if (current <= smallest) lines else Int.MAX_VALUE, align, spacing)
        if (block.lines <= lines || current <= smallest) return block
        current -= 4f
    }
}

/** A name below a face. A long one gets smaller, then a third line, before anything of it is lost. */
fun caption(name: String, width: Float, size: Float, spacing: Float = 0.94f): TextBlock {
    val block = fittingText(name, width, size, size * 0.86f, 2, Align.CENTRE, spacing) { Type.label(it) }
    return if (block.cut) fittingText(name, width, size * 0.86f, size * 0.8f, 3, Align.CENTRE, spacing) { Type.label(it) } else block
}

fun Canvas.drawTextCentred(text: String, x: Float, y: Float, paint: Paint) {
    val align = paint.textAlign
    paint.textAlign = Paint.Align.CENTER
    drawText(text, x, y, paint)
    paint.textAlign = align
}
