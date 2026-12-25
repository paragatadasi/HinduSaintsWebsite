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

    @Test
    fun `the view never leaves the picture, wherever the saint stands`() {
        for (high in floatArrayOf(1920f, 2100f)) for ((_, saints) in places) for ((id, spot) in saints.asMap()) {
            val (left, top, width) = spot.asList().map { it.asNumber()!! }
            val flight = Flight(2160f, 3840f, left, top, width, 1080f, high)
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
    fun `it begins with the saint filling the screen and ends with the whole picture`() {
        val flight = Flight(2160f, 3840f, 480f, 960f, 240f, 1080f, 1920f)
        flight.at(0f)
        assertTrue(flight.spotX <= 0.1f && flight.spotX + flight.spotWide >= 1079.9f)
        assertTrue(flight.spotY <= 0.1f && flight.spotY + flight.spotWide * 4 / 3 >= 1919.9f)
        flight.at(1f)
        assertEquals(0.5f, flight.scale, 0.0001f)
        assertEquals(0f, flight.x, 0.1f)
        assertEquals(0f, flight.y, 0.1f)
    }

    @Test
    fun `every picture is there, and every saint begins at least two`() {
        assertEquals(9, places.size)
        for (name in places.keys) assertTrue(name, File(folder, "$name.webp").isFile)
        val counts = places.values.flatMap { it.asMap().keys }.groupingBy { it }.eachCount()
        assertTrue(counts.size >= 254 && counts.values.min() >= 2)
    }
}
