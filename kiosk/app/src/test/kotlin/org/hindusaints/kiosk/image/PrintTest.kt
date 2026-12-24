package org.hindusaints.kiosk.image

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PrintTest {
    private val side = 24

    /** A face in the middle of a plain background. */
    private fun portrait(background: Int, face: (Int, Int) -> Int = { x, y -> if ((x + y) % 2 == 0) 0xFFB07850.toInt() else 0xFF603820.toInt() }) =
        IntArray(side * side) { index ->
            val x = index % side
            val y = index / side
            if (x in 5..18 && y in 4..21) face(x, y) else background
        }

    private fun grey(light: Int) = (0xFF shl 24) or (light shl 16) or (light shl 8) or light

    @Test fun `a light picture goes on parchment, whatever its colour`() {
        assertEquals(Ground.PARCHMENT, Print.of(portrait(0xFFF4E8D0.toInt()), side, 1).ground)
        assertEquals(Ground.PARCHMENT, Print.of(portrait(0xFFCFE6F5.toInt()), side, 2).ground)
    }

    @Test fun `dark hair up to the edge asks for a dark cover, except on a white background`() {
        val hair = { x: Int, y: Int -> if (y < 8) 0xFF140C08.toInt() else if ((x + y) % 2 == 0) 0xFFB07850.toInt() else 0xFF603820.toInt() }
        fun head(background: Int) = portrait(background, hair).also { pixels -> for (y in 0..3) for (x in 7..16) pixels[y * side + x] = 0xFF140C08.toInt() }
        assertTrue(Print.of(head(0xFFD8B090.toInt()), side, 1).ground.dark)
        assertEquals(Ground.PARCHMENT, Print.of(head(0xFFFFFFFF.toInt()), side, 1).ground)
    }

    @Test fun `a dark picture goes on the colour nearest to its background`() {
        assertEquals(Ground.OXBLOOD, Print.of(portrait(0xFF8A2A1A.toInt()), side, 1).ground)
        assertEquals(Ground.FOREST, Print.of(portrait(0xFF2C5A1E.toInt()), side, 1).ground)
        assertEquals(Ground.TEAL, Print.of(portrait(0xFF1A5E5C.toInt()), side, 1).ground)
        assertEquals(Ground.NIGHT, Print.of(portrait(0xFF1E3A78.toInt()), side, 1).ground)
    }

    @Test fun `a photograph without colours takes those of its cover`() {
        val old = Print.of(portrait(grey(60)) { x, y -> grey(90 + (x * 7 + y * 5) % 120) }, side, 5)
        assertTrue(old.toned)
        assertTrue(old.ground.dark)
        assertFalse(Print.of(portrait(0xFF1E3A78.toInt()), side, 5).toned)
    }

    @Test fun `where the picture does not say, covers spread over all dark colours and never change`() {
        val pixels = portrait(grey(40)) { x, y -> grey(80 + (x * 3 + y) % 60) }
        assertEquals(setOf(Ground.OXBLOOD, Ground.TEAL, Ground.FOREST, Ground.NIGHT), (0..3).map { Print.of(pixels, side, it).ground }.toSet())
        assertEquals(Print.of(pixels, side, 41).ground, Print.of(pixels, side, 41).ground)
    }
}
