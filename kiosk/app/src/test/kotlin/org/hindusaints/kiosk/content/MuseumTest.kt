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
    fun findsThoseWithoutAPageByName() {
        val archive = sample().also { it.museum = Museum.read(ROOMS, it.saints) }
        assertEquals(listOf("Somebody" to "A"), archive.guests("some").map { it.name to it.vitrine.number })
        assertTrue(archive.guests("").isEmpty())
        assertTrue('e' in archive.nextLetters("som"))
    }

    @Test
    fun theWebsiteKnowsWhoHasMoved() {
        val museum = Museum.read(ROOMS, saints, """{"vitrines": [{"number": "B", "saints": [{"id": "mira", "name": "Mira"}]}]}""")!!
        assertEquals(listOf(0, 1), museum.vitrines.map { it.everybody })
        assertEquals(1, Museum.read(ROOMS, saints, "broken")!!.vitrines[0].saints.size)
        // Without a page on the website yet, the name in the file is enough.
        val named = ROOMS.substringAfter("\"id\": \"mira\"").substringAfter("\"name\": \"").substringBefore("\"")
        val byName = Museum.read(ROOMS, saints, """{"vitrines": [{"number": "B", "saints": [{"name": "$named"}]}]}""")!!
        assertEquals(listOf("mira"), byName.vitrines[1].saints.map { it.id })
        // Somebody else with the same name stays somebody else.
        val twice = Museum.read(ROOMS, saints, """{"vitrines": [{"number": "A", "saints": [{"name": "$named"}]}, {"number": "B", "saints": [{"id": "mira", "name": "$named"}]}]}""")!!
        assertEquals(listOf(emptyList(), listOf("mira")), twice.vitrines.map { vitrine -> vitrine.saints.map { it.id } })
    }

    @Test
    fun knowsTheTownsBehindAVitrine() {
        val museum = Museum.read(ROOMS, saints)!!
        assertEquals(listOf("Village"), museum.vitrines[0].sites.map { it.name })
        assertEquals(listOf("Village"), museum.regions[0].sites.map { it.name })
        assertTrue(museum.vitrines[1].sites.isEmpty())
    }

    @Test
    fun walksFromStopToStop() {
        val stop = """{"vitrine": "A", "site": "Village", "way": [[0.5, 3], [0.5, 1.2]]}"""
        fun walk(stops: String) = Museum.read(ROOMS.replaceFirst("{", """{"route": [$stops], """), saints)!!.route
        assertEquals(listOf(0.5f, 3f, 0.5f, 1.2f), walk(stop).single().way)
        assertTrue(walk("""$stop, {"vitrine": "Z", "site": "Village", "way": [[1, 1]]}""").isEmpty())
        assertTrue(Museum.read(ROOMS, saints)!!.route.isEmpty())
    }

    @Test
    fun leadsAroundAVitrineToTheOneBehind() {
        // Three in a row across the room, one behind them, and a wall that closes the left side.
        val row = listOf(Area(0f, 2f, 1f, 1f), Area(1f, 2f, 1f, 1f), Area(2f, 2f, 1f, 1f))
        val behind = Area(1f, 0f, 1f, 1f)
        val aisles = Aisles(row + behind + Area(-1f, 0f, 1f, 5f) + Area(4f, 0f, 1f, 5f), 1.5f, 4f)
        val way = aisles.to(behind).chunked(2)
        assertEquals(listOf(1.5f, 4f), way.first())
        assertTrue(way.maxOf { it[0] } in 3.2f..3.8f)
        assertTrue(way.zipWithNext().all { (one, other) -> one[0] == other[0] || one[1] == other[1] })
        assertEquals(listOf(1.5f, 4f, 1.5f), aisles.to(row[1]).take(3))
        assertTrue(aisles.to(Area(8f, 8f, 1f, 1f)).isEmpty())
    }

    @Test
    fun knowsTheShelfUntilTheSaintMoves() {
        val rooms = ROOMS.replaceFirst("\"name\": \"Mira\"", "\"name\": \"Mira\", \"shelf\": \"B\"")
        fun shelf(positions: String?) = Museum.read(rooms, saints, positions)!!.let { it.home(saints.first { saint -> saint.id == "mira" })!! }.let { it.number to it.shelves.values.singleOrNull() }
        assertEquals("A" to "B", shelf(null))
        assertEquals("A" to "B", shelf("""{"vitrines": [{"number": "A", "saints": [{"id": "mira", "name": "Mira"}]}]}"""))
        assertEquals("A" to "C", shelf("""{"vitrines": [{"number": "A", "saints": [{"id": "mira", "name": "Mira", "shelf": "C"}]}]}"""))
        assertEquals("B" to null, shelf("""{"vitrines": [{"number": "B", "saints": [{"id": "mira", "name": "Mira"}]}]}"""))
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
