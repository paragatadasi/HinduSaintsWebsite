package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.mix
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.stage.Stage
import kotlin.math.abs

/**
 * A cover as tall as the screen. It is the same sheet as the card, so it can shrink into one in front of
 * the visitor's eyes: the picture and the name stay what they are and only move closer together.
 */
class Poster(private val stage: Stage) {
    private val brand = Type.caps(44f)
    private val invitation = Type.italic(50f)

    /** Whoever comes by should see that their language is here, so every other cover invites in another one. */
    private val invitations by lazy { Words.everywhere(R.string.touch) }
    private fun invite(saint: Saint): String = if (saint.index % 2 == 0) Words[R.string.touch] else invitations[saint.index / 2 % invitations.size]
    private val low get() = Screen.height - 1920f

    /** True when picture and words are there. */
    fun prepare(saint: Saint): Boolean {
        val picture = stage.images.get(Look.HERO, saint.portrait)
        val words = stage.images.get(Look.WORDS, saint.id)
        return words != null && (picture != null || saint.portrait == null)
    }

    /** [rest] is 1 for the whole screen and 0 for the card. [breath] lets the picture come very slowly closer. [said] is how clearly the words show, and without [picture] there is nothing else. */
    fun draw(canvas: Canvas, saint: Saint, left: Float, top: Float, wide: Float, high: Float, rest: Float, breath: Float, said: Float = 1f, picture: Boolean = true) {
        val cover = stage.printer.cover(saint)
        val portrait = stage.images.get(Look.HERO, saint.portrait, urgent = true)
        if (rest < 1f) stage.printer.shadow(canvas, left, top, wide, high, 1f - rest)
        canvas.save()
        canvas.translate(left, top)
        canvas.scale(wide / Cover.WIDE, wide / Cover.WIDE)
        val sheet = high * Cover.WIDE / wide
        canvas.clipRect(0f, 0f, Cover.WIDE, sheet)
        if (picture) {
            cover.drawPicture(canvas, portrait, sheet, rest = rest, breath = breath)
            if (saint.portrait == null) cover.drawSun(canvas)
        }
        val down = rest * (DOWN + low * 0.6f)
        // The place leaves the top of the card and appears again beside the name, without crossing the face.
        val lower = rest > 0.5f
        cover.drawWords(canvas, stage.images.get(Look.WORDS, saint.id, urgent = true), said, down, if (lower) cover.nameTop + down - ABOVE else 0f, abs(rest * 2f - 1f))
        cover.drawArrow(canvas, 1f - ramp(rest, 0f, 0.3f))
        val bright = said * ramp(rest, 0.5f, 1f)
        if (bright > 0f) {
            val color = cover.ground.words.withAlpha(bright)
            canvas.drawText("SAINTS OF INDIA MUSEUM", Cover.SIDE, 104f, brand.apply { this.color = color })
            val words = invite(saint)
            canvas.drawText(words, Cover.SIDE, sheet - 150f, invitation.fit(words, 760f, 50f).apply { this.color = color })
            Cover.drawArrow(canvas, mix(0.86f, 0.935f, ramp(rest, 0.5f, 1f)) * Cover.WIDE, sheet - 165f, 92f, color, 3.4f)
        }
        canvas.restore()
    }

    private companion object {
        /** How much lower the name stands than on the card, and how close the place comes to it. */
        const val DOWN = 268f
        const val ABOVE = 128f
    }
}
