package org.hindusaints.kiosk.content

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class SkyTest {
    private val text = File("src/main/assets/constellation.json").readText()
    private val ids = Regex("\"who\":\\[(.*?)]").find(text)!!.groupValues[1].split(',').map { it.trim('"') }

    private fun archive(ids: List<String>) = Archive.read("""{"format":1,"saints":[${ids.joinToString(",") { """{"id":"$it","name":"$it"}""" }}]}""")

    @Test
    fun `everybody is seen at once and can come into the middle`() {
        val sky = Sky.read(text, archive(ids))
        assertEquals(ids.size, sky.lives.size)
        assertEquals(ids.size, (sky.stars.map { it.saint } + sky.doors.map { it.circle.heart }).toSet().size)
        for ((saint, scenery) in sky.lives) {
            assertEquals(saint, scenery.stars.first().saint)
            // Whoever a thread leads to stands there, too.
            val near = sky.threads.filter { it.joins(saint) }.flatMap { listOf(it.one, it.other) }.toSet()
            assertTrue(scenery.stars.map { it.saint }.containsAll(near))
        }
        for (circle in sky.circles) {
            assertTrue(circle.heart in circle.around)
            for ((saint, scenery) in circle.around) {
                assertEquals(saint, scenery.stars.first().saint)
                // Its own people stand in focus, and only they. Whoever they are connected with waits at the edge.
                val (outside, inside) = scenery.stars.partition { it.outside }
                assertEquals(circle.around.keys, inside.map { it.saint }.toSet())
                assertEquals(circle.around.keys.flatMap { one -> sky.tiesOf(one).map { it.beyond(one) } }.toSet() - circle.around.keys, outside.map { it.saint }.toSet())
            }
        }
    }

    @Test
    fun `nobody stands beyond the edge or on somebody else`() {
        val sky = Sky.read(text, archive(ids))
        for (scenery in sky.lives.values + sky.circles.flatMap { it.around.values }) for ((index, one) in scenery.stars.withIndex()) {
            val half = one.high / 2.5f
            assertTrue(one.x - half >= 0f && one.x + half <= 100f && one.y - one.high / 2 >= 0f && one.y + one.high / 2 <= 83.5f)
            for (other in scenery.stars.drop(index + 1)) {
                assertTrue("${one.saint.id} and ${other.saint.id}", Math.abs(one.x - other.x) >= half + other.high / 2.5f || Math.abs(one.y - other.y) >= (one.high + other.high) / 2)
            }
        }
    }

    @Test
    fun `the way between two lives is the same from either end and can be told`() {
        val sky = Sky.read(text, archive(ids))
        val saints = sky.lives.keys.toList()
        for (one in saints) for (other in saints.filterIndexed { index, _ -> index % 7 == 0 }) {
            val way = sky.way(one, other)
            assertEquals(way, sky.way(other, one).reversed())
            if (way.isEmpty()) continue
            assertEquals(listOf(one, other), listOf(way.first(), way.last()))
            way.zipWithNext { from, to -> assertTrue(sky.between(from, to)!!.brief!!.length <= 60) }
        }
        assertTrue(saints.any { sky.way(saints.first(), it).size > 2 })
    }

    @Test
    fun `who has left the archive is left out`() {
        val gone = "sri-meher-baba"
        val sky = Sky.read(text, archive(ids - gone))
        assertTrue(sky.circles.none { it.id == "five-perfect-masters" })
        assertTrue(sky.lives.values.none { life -> life.stars.any { it.saint.id == gone } })
        assertTrue(sky.threads.none { it.one.id == gone || it.other.id == gone })
        assertNull(sky.between(sky.lives.keys.first(), sky.lives.keys.first()))
    }
}
