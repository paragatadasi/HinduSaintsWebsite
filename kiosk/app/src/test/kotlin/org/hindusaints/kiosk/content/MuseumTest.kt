package org.hindusaints.kiosk.content

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The rooms here are made up. */
class MuseumTest {
    private val saints = sample().saints

    @Test
    fun putsSaintsIntoTheirVitrines() {
        val museum = Museum.read(ROOMS, saints)!!
        assertEquals(listOf("mira"), museum.regions[0].saints.map { it.id })
        assertEquals(listOf("A", "B"), museum.vitrines.map { it.number })
        assertNull(museum.vitrines[1].region)
        assertTrue(museum.landmarks.single().here)
    }

    @Test
    fun namesThoseWithoutAPage() {
        val vitrine = Museum.read(ROOMS, saints)!!.vitrines[0]
        assertEquals(listOf("Newer", "Somebody"), vitrine.others)
        assertEquals(3, vitrine.everybody)
    }

    @Test
    fun theWebsiteKnowsWhoHasMoved() {
        val museum = Museum.read(ROOMS, saints, """{"vitrines": [{"number": "B", "saints": [{"id": "mira", "name": "Mira"}]}]}""")!!
        assertEquals(listOf(0, 1), museum.vitrines.map { it.everybody })
        assertEquals(1, Museum.read(ROOMS, saints, "broken")!!.vitrines[0].saints.size)
    }

    @Test
    fun knowsTheTownsBehindAVitrine() {
        val museum = Museum.read(ROOMS, saints)!!
        assertEquals(listOf("Village"), museum.vitrines[0].sites.map { it.name })
        assertEquals(listOf("Village"), museum.regions[0].sites.map { it.name })
        assertTrue(museum.vitrines[1].sites.isEmpty())
    }

    @Test
    fun withoutVitrinesThereIsNoPage() {
        assertNull(Museum.read("""{"columns": 4, "rows": 4, "regions": [], "vitrines": []}""", saints))
    }

    private companion object {
        const val ROOMS = """{"columns": 4, "rows": 4, "sites": [{"name": "Town", "longitude": 77, "latitude": 27}, {"name": "Village", "longitude": 78, "latitude": 12.5}],
            "regions": [{"id": "one", "name": "One"}],
            "landmarks": [{"name": "Here", "area": [0, 3, 1, 1], "here": true}],
            "vitrines": [
                {"number": "A", "region": "one", "area": [0, 0, 1, 1], "sites": ["Village", "Elsewhere"], "saints": [{"id": "mira", "name": "Mira"}, {"id": "newer", "name": "Newer"}, {"name": "Somebody"}]},
                {"number": "B", "region": "gone", "area": [1, 0, 1, 1], "saints": []},
                {"number": "C", "region": "one", "area": [1, 0], "saints": []}
            ]}"""
    }
}
