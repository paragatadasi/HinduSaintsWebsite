package org.hindusaints.kiosk.image

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** The expected numbers are what kiosk/content/build-pack.mts makes of the same pictures. */
class CuttingTest {
    private val middle = floatArrayOf(50f, 30f)
    private fun Crop.list() = listOf(left, top, width, height)

    @Test fun `cuts around a face as the pack builder does`() {
        val face = Face(600f, 400f, 300f)
        assertEquals(listOf(285, 100, 630, 630), Cutting.face(face, 1200, 1500, middle).list())
        assertEquals(listOf(90, 0, 1020, 1275), Cutting.hero(face, 1200, 1500, middle).list())
    }

    @Test fun `a small face in a corner stays inside the picture`() {
        val face = Face(90f, 110f, 80f)
        assertEquals(listOf(6, 30, 168, 168), Cutting.face(face, 1200, 900, middle).list())
        assertEquals(listOf(0, 0, 490, 613), Cutting.hero(face, 1200, 900, middle).list())
    }

    @Test fun `without a face it goes by the middle the editors set`() {
        val focus = floatArrayOf(62.5f, 41f)
        assertEquals(listOf(550, 0, 900, 900), Cutting.face(null, 1600, 900, focus).list())
        assertEquals(listOf(640, 0, 720, 900), Cutting.hero(null, 1600, 900, focus).list())
        assertEquals(listOf(0, 70, 700, 700), Cutting.face(null, 700, 1400, middle).list())
        assertEquals(listOf(0, 105, 700, 875), Cutting.hero(null, 700, 1400, middle).list())
    }

    @Test fun `a face counts when three looks agree on it`() {
        val real = Face(500f, 300f, 100f)
        val hand = Face(200f, 900f, 260f)
        assertEquals(500f, Cutting.agreed(listOf(listOf(real, hand), listOf(Face(505f, 298f, 104f)), listOf(real), emptyList()), 1000, 1200, middle)!!.x, 6f)
        assertNull(Cutting.agreed(listOf(listOf(real), listOf(hand), listOf(real), emptyList()), 1000, 1200, middle))
    }
}
