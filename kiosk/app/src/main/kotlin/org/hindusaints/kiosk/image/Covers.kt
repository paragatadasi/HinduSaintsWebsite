package org.hindusaints.kiosk.image

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Library
import org.hindusaints.kiosk.content.Role
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.content.fileOf
import org.hindusaints.kiosk.content.keyOf
import org.hindusaints.kiosk.core.Screen
import kotlin.math.ceil
import kotlin.math.min

/**
 * The covers of all saints in the archive. Setting type and laying one veil over another is far too much work
 * for a frame, so a cover that is only moved around is printed once, off the main thread, and then drawn as one picture.
 */
class Covers(private val archive: Archive, private val library: Library, private val prints: List<Print>, private val faces: Map<String, FloatArray>) {
    private val covers = arrayOfNulls<Cover>(archive.saints.size)

    operator fun get(saint: Saint): Cover = covers[saint.index]
        ?: Cover(saint, prints[saint.index], saint.portrait?.let { faces[keyOf(it)] }).also { covers[saint.index] = it }

    fun print(look: Look, id: String): Bitmap? {
        val cover = this[archive.saint(id) ?: return null]
        return when (look) {
            Look.CARD -> card(cover, CARD)
            Look.SMALL -> card(cover, SMALL)
            Look.WORDS -> words(cover)
            else -> null
        }
    }

    private fun card(cover: Cover, wide: Float): Bitmap {
        // On a very fine panel cards stay a little below its sharpness, which nobody sees and the memory feels.
        val width = ceil(wide * min(Screen.scale, 1.6f)).toInt()
        val scale = width / Cover.WIDE
        val options = BitmapFactory.Options().apply { inSampleSize = if (width <= 270) 4 else if (width <= 540) 2 else 1 }
        val portrait = cover.saint.portrait?.let { src -> library.open(fileOf(Role.HERO, src))?.use { BitmapFactory.decodeStream(it, null, options) } }
        val high = (width * Atlas.SHAPE).toInt()
        val made = Bitmap.createBitmap(width + 2 * BORDER, high + 2 * BORDER, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(made)
        canvas.clipRect(BORDER, BORDER, BORDER + width, BORDER + high)
        canvas.translate(BORDER.toFloat(), BORDER.toFloat())
        canvas.scale(scale, scale)
        cover.drawPicture(canvas, portrait, Cover.HIGH + 2f)
        portrait?.recycle()
        if (cover.saint.portrait == null) cover.drawSun(canvas)
        cover.drawTitle(canvas)
        cover.drawNotes(canvas, 1f)
        return made
    }

    /** Only the shape of the letters is kept. Their colour is chosen when drawing. */
    private fun words(cover: Cover): Bitmap {
        val made = Bitmap.createBitmap(ceil(Cover.WIDE * Screen.scale).toInt(), ceil(cover.wordsHigh * Screen.scale).toInt(), Bitmap.Config.ALPHA_8)
        val canvas = Canvas(made)
        canvas.scale(Screen.scale, Screen.scale)
        cover.writeWords(canvas)
        return made
    }

    companion object {
        /** The width a card is printed in for the wheel, and for everywhere else. */
        const val CARD = 700f
        const val SMALL = 300f

        /** Clear pixels around a printed card, which keep its edges smooth when it leans. */
        const val BORDER = 1
    }
}
