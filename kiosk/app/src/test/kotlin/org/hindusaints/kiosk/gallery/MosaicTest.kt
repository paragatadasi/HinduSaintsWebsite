package org.hindusaints.kiosk.gallery

import org.hindusaints.kiosk.core.Json
import org.hindusaints.kiosk.core.asList
import org.hindusaints.kiosk.core.asMap
import org.hindusaints.kiosk.core.asNumber
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class MosaicTest {
    private val folder = File("src/main/assets/mosaic")
    private val places = Json.parse(File(folder, "places.json").readText()).asMap()

    /** As a cover has its portrait on the resting screen: a little wider than the screen, and higher than its upper edge. */
    private fun flight(spot: List<Float>, high: Float, top: Float) = Flight(2160f, 3840f, spot[0], spot[1], spot[2], -32f, top, 1144f, 1080f, high)

    @Test
    fun `the view never leaves the picture, wherever the saint stands`() {
        for (high in floatArrayOf(1920f, 2100f)) for (top in floatArrayOf(0f, -100f)) for ((_, saints) in places) for ((id, spot) in saints.asMap()) {
            val flight = flight(spot.asList().map { it.asNumber()!! }, high, top)
            if (!flight.inside) continue
            var last = Float.MAX_VALUE
            for (step in 0..50) {
                flight.at(step / 50f)
                assertTrue(id, flight.x <= 0.6f && flight.y <= 0.6f)
                assertTrue(id, flight.x + 2160f * flight.scale >= 1079.4f && flight.y + 3840f * flight.scale >= high - 0.6f)
                assertTrue(id, flight.scale < last)
                last = flight.scale
            }
        }
    }

    @Test
    fun `it begins with the portrait where the cover has it and ends with the whole picture`() {
        val flight = flight(listOf(480f, 960f, 240f), 1920f, -40f)
        flight.at(0f)
        assertEquals(-32f, flight.spotX, 0.1f)
        assertEquals(-40f, flight.spotY, 0.1f)
        assertEquals(1144f, flight.spotWide, 0.1f)
        flight.at(1f)
        assertEquals(0.5f, flight.scale, 0.0001f)
        assertEquals(0f, flight.x, 0.1f)
        assertEquals(0f, flight.y, 0.1f)
    }

    @Test
    fun `every saint begins at least one`() {
        val begun = places.values.flatMap { saints -> saints.asMap().filterValues { spot -> flight(spot.asList().map { it.asNumber()!! }, 2100f, -100f).inside }.keys }.toSet()
        assertEquals(places.values.flatMap { it.asMap().keys }.toSet(), begun)
    }

    @Test
    fun `every picture is there, and every saint begins at least two`() {
        assertEquals(9, places.size)
        for (name in places.keys) assertTrue(name, File(folder, "$name.webp").isFile)
        val counts = places.values.flatMap { it.asMap().keys }.groupingBy { it }.eachCount()
        assertTrue(counts.size >= 254 && counts.values.min() >= 2)
    }
}
