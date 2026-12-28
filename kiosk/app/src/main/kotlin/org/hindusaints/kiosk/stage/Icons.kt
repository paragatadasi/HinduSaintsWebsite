package org.hindusaints.kiosk.stage

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import org.hindusaints.kiosk.core.withAlpha

/** Line icons on a 48-unit square, in the weight of the website's own. */
enum class Icon(build: Path.() -> Unit) {
    TIME({
        addCircle(24f, 24f, 17f, Path.Direction.CW)
        moveTo(24f, 13f); lineTo(24f, 24f); lineTo(31.5f, 28.5f)
    }),
    PLACE({
        moveTo(24f, 42f); cubicTo(17f, 34f, 10f, 27f, 10f, 19.5f)
        cubicTo(10f, 11.5f, 16.3f, 6f, 24f, 6f); cubicTo(31.7f, 6f, 38f, 11.5f, 38f, 19.5f)
        cubicTo(38f, 27f, 31f, 34f, 24f, 42f); close()
        addCircle(24f, 19.5f, 5.2f, Path.Direction.CW)
    }),
    /** A family tree: one teacher, and those who follow. */
    TRADITION({
        addCircle(24f, 10.5f, 4.4f, Path.Direction.CW)
        moveTo(24f, 14.9f); lineTo(24f, 31.2f)
        moveTo(10f, 31.2f); lineTo(10f, 28f); cubicTo(10f, 24.5f, 12f, 23f, 15f, 23f)
        lineTo(33f, 23f); cubicTo(36f, 23f, 38f, 24.5f, 38f, 28f); lineTo(38f, 31.2f)
        addCircle(10f, 35f, 3.8f, Path.Direction.CW)
        addCircle(24f, 35f, 3.8f, Path.Direction.CW)
        addCircle(38f, 35f, 3.8f, Path.Direction.CW)
    }),
    /** Stars and the threads between them. */
    CONSTELLATION({
        addCircle(11f, 14f, 3.6f, Path.Direction.CW)
        addCircle(26f, 24f, 5.4f, Path.Direction.CW)
        addCircle(39f, 11f, 3.6f, Path.Direction.CW)
        addCircle(36f, 39f, 3.6f, Path.Direction.CW)
        addCircle(11f, 35f, 3.6f, Path.Direction.CW)
        moveTo(14.2f, 16f); lineTo(21.4f, 21f)
        moveTo(30f, 20.2f); lineTo(36.4f, 13.6f)
        moveTo(29f, 28.6f); lineTo(34f, 36f)
        moveTo(21.4f, 27f); lineTo(14.2f, 33f)
    }),
    /** A front with columns. */
    MUSEUM({
        moveTo(7f, 18f); lineTo(24f, 8f); lineTo(41f, 18f); close()
        moveTo(12f, 23f); lineTo(12f, 35f)
        moveTo(24f, 23f); lineTo(24f, 35f)
        moveTo(36f, 23f); lineTo(36f, 35f)
        moveTo(7f, 40f); lineTo(41f, 40f)
    }),
    FIND({
        addCircle(21f, 21f, 13f, Path.Direction.CW)
        moveTo(30.6f, 30.6f); lineTo(41f, 41f)
    }),
    /** A globe. */
    LANGUAGE({
        addCircle(24f, 24f, 17f, Path.Direction.CW)
        addOval(16.5f, 7f, 31.5f, 41f, Path.Direction.CW)
        moveTo(8.5f, 18f); lineTo(39.5f, 18f)
        moveTo(8.5f, 30f); lineTo(39.5f, 30f)
    }),
    BACK({ moveTo(28.5f, 11f); lineTo(15.5f, 24f); lineTo(28.5f, 37f) }),
    NEXT({ moveTo(19.5f, 11f); lineTo(32.5f, 24f); lineTo(19.5f, 37f) }),
    CLOSE({ moveTo(13f, 13f); lineTo(35f, 35f); moveTo(35f, 13f); lineTo(13f, 35f) });

    private val path = Path().apply(build)

    fun draw(canvas: Canvas, x: Float, y: Float, size: Float, color: Int, alpha: Float = 1f, weight: Float = 2.6f) {
        paint.color = color.withAlpha(alpha)
        paint.strokeWidth = weight
        canvas.save()
        canvas.translate(x - size / 2, y - size / 2)
        canvas.scale(size / 48f, size / 48f)
        canvas.drawPath(path, paint)
        canvas.restore()
    }

    private companion object {
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeCap = Paint.Cap.ROUND
            strokeJoin = Paint.Join.ROUND
        }
    }
}
