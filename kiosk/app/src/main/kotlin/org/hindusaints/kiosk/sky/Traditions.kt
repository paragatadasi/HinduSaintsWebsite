package org.hindusaints.kiosk.sky

import android.graphics.Canvas
import org.hindusaints.kiosk.content.Tradition
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.fittingText
import kotlin.math.ceil
import kotlin.math.max

/** Saints gathered by the tradition they belong to, largest first. */
class Traditions(sky: Sky) : Arrangement(sky) {
    override val magnifies = true

    private class Group(val title: TextBlock, val x: Float, val y: Float)

    private val x = FloatArray(saints.size)
    private val y = FloatArray(saints.size) { -1f }
    private val radius: Float
    private val groups = ArrayList<Group>()

    /** A saint flies to one tradition and is already there in any other they belong to. */
    override val twins = ArrayList<Twin>()

    init {
        val traditions = archive.traditions.sortedByDescending { it.saints.size }
        var pitch = 74f
        while (pitch > 40f && lay(traditions, pitch, dry = true) > Screen.contentBottom - 124f) pitch -= 1f
        radius = pitch * 0.47f
        lay(traditions, pitch, dry = false)
    }

    /** Fills three columns, always the shortest next. Returns how far down the longest one reaches. */
    private fun lay(traditions: List<Tradition>, pitch: Float, dry: Boolean): Float {
        val bottoms = FloatArray(3) { TOP }
        val across = (COLUMN / pitch).toInt()
        for (tradition in traditions) {
            val column = bottoms.indices.minBy { bottoms[it] }
            val left = 34f + column * (COLUMN + 24f)
            val top = bottoms[column]
            val alone = tradition.saints.size == 1
            // One saint shares a line with the name; more gather below it.
            val title = fittingText(tradition.name, if (alone) COLUMN - pitch - 12f else COLUMN - 6f, 27f, 22f, 2, spacing = 0.9f) { Type.label(it, Palette.BRIGHT) }
            val facesTop = if (alone) top else top + title.height + 7f
            if (!dry) {
                groups.add(if (alone) Group(title, left + pitch + 10f, top + (pitch - title.height) / 2) else Group(title, left, top))
                tradition.saints.forEachIndexed { index, saint ->
                    seat(saint.index, left + pitch / 2 + index % across * pitch, facesTop + pitch / 2 + index / across * pitch)
                }
            }
            bottoms[column] = if (alone) top + max(pitch, title.height) + 11f else facesTop + ceil(tradition.saints.size / across.toFloat()) * pitch + 17f
        }
        return bottoms.max()
    }

    private fun seat(saint: Int, atX: Float, atY: Float) {
        if (y[saint] >= 0f) twins.add(Twin(saint, atX, atY, radius)) else {
            x[saint] = atX
            y[saint] = atY
        }
    }

    override fun place(saint: Int, spot: Spot) {
        if (y[saint] < 0f) rest(saint, spot, 0.45f) else spot.set(x[saint], y[saint], radius)
    }

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        Sky.title(canvas, "Traditions", "Slide a finger across the faces to see who they are", alpha)
        for (group in groups) group.title.draw(canvas, group.x, group.y, alpha)
    }

    private companion object {
        const val TOP = 238f
        const val COLUMN = 322f
    }
}
