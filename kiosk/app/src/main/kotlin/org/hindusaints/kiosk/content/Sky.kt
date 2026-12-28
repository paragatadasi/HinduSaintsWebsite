package org.hindusaints.kiosk.content

import org.hindusaints.kiosk.core.Json
import org.hindusaints.kiosk.core.asList
import org.hindusaints.kiosk.core.asMap
import org.hindusaints.kiosk.core.asNumber
import org.hindusaints.kiosk.core.asText

/** What connects two saints, as the website tells it. */
enum class Bond { MEETING, TEACHER, FAMILY, LINEAGE, IDENTIFICATION, ASSOCIATION }

/** [account] tells of it in a few sentences, and [brief] in a few words. */
class Strand(val one: Saint, val other: Saint, val bond: Bond, val account: String?, val brief: String? = null) {
    fun joins(saint: Saint) = saint === one || saint === other
    fun beyond(saint: Saint) = if (saint === one) other else one
}

/**
 * Somebody's place in the sky: the middle of the stamp and its height, in hundredths of the screen's width. Whoever is
 * [outside] does not belong to the circle in focus, but is connected with somebody who does, and waits at the edge.
 */
class Star(val saint: Saint, val x: Float, val y: Float, val high: Float, val above: Boolean, val name: List<String>, val outside: Boolean = false)

/** Everybody around one saint, who comes first. [type] is the size of the names. */
class Scenery(val type: Float, val stars: List<Star>)

/** Saints that belong together. [heart] stands for them where all lives are seen at once, and each of them can come into the middle. */
class Circle(val id: String, val title: String, val note: String?, val heart: Saint, val around: Map<Saint, Scenery>)

/** The face of a circle among all lives, with the lines of its title. */
class Door(val circle: Circle, val x: Float, val y: Float, val high: Float, val lines: List<String>)

/**
 * Who is connected with whom, and where everybody stands. All of it comes from constellation.json, which
 * kiosk/content/build-constellation.mts arranges. Whoever is no longer in the archive is left out.
 */
class Sky(val threads: List<Strand>, val doors: List<Door>, val type: Float, val stars: List<Star>, val lives: Map<Saint, Scenery>) {
    val circles = doors.map { it.circle }

    /** Everybody's threads, in the order they were written. */
    private val ties = HashMap<Saint, ArrayList<Strand>>().also { ties ->
        for (thread in threads) for (saint in listOf(thread.one, thread.other)) ties.getOrPut(saint) { ArrayList() }.add(thread)
    }

    /** Short names, as they stand in the sky. */
    private val names = HashMap<Saint, String>().also { names ->
        for (scenery in lives.values) for (star in scenery.stars) if (star.name.isNotEmpty()) names[star.saint] = star.name.joinToString(" ")
    }

    fun nameOf(saint: Saint) = names[saint] ?: saint.name
    fun tiesOf(saint: Saint): List<Strand> = ties[saint].orEmpty()
    fun between(one: Saint, other: Saint) = tiesOf(one).firstOrNull { it.joins(other) && one !== other }

    /**
     * The shortest way from one life to another, both included. Empty where no thread leads there. Of several it is the
     * same one from either end, and the same as on the website (components/sky/network.ts).
     */
    fun way(from: Saint, to: Saint): List<Saint> {
        if (from.id > to.id) return way(to, from).reversed()
        val steps = hashMapOf(to to 0)
        val queue = arrayListOf(to)
        var at = 0
        while (at < queue.size) {
            val one = queue[at++]
            for (thread in tiesOf(one)) thread.beyond(one).let { next -> if (next !in steps) { steps[next] = steps.getValue(one) + 1; queue.add(next) } }
        }
        if (from !in steps) return emptyList()
        val way = arrayListOf(from)
        while (way.last() !== to) way.add(tiesOf(way.last()).map { it.beyond(way.last()) }.first { steps[it] == steps.getValue(way.last()) - 1 })
        return way
    }

    companion object {
        fun read(text: String, archive: Archive): Sky {
            val root = Json.parse(text).asMap()
            fun number(value: Any?) = value.asNumber() ?: 0f
            val who = root["who"].asList().map { archive.saint(it.asText().orEmpty()) }
            fun saint(value: Any?) = value.asNumber()?.let { who.getOrNull(it.toInt()) }
            fun star(row: List<Any?>): Star? = saint(row[0])?.let { Star(it, number(row[1]), number(row[2]), number(row[3]), number(row[4]) == 1f, row.drop(5).mapNotNull { name -> name.asText() }, number(row[4]) == 2f) }

            /** Nothing without whoever stands in the middle. */
            fun scenery(value: Any?): Pair<Saint, Scenery>? {
                val row = value.asMap()
                val places = row["places"].asList().map { it.asList() }
                val middle = saint(places.firstOrNull()?.get(0)) ?: return null
                return middle to Scenery(number(row["type"]), places.mapNotNull(::star))
            }

            val threads = root["threads"].asList().map { it.asList() }.mapNotNull { row ->
                val bond = Bond.entries.firstOrNull { it.name.equals(row[2].asText(), ignoreCase = true) }
                Strand(saint(row[0]) ?: return@mapNotNull null, saint(row[1]) ?: return@mapNotNull null, bond ?: Bond.ASSOCIATION, row.getOrNull(3).asText(), row.getOrNull(4).asText())
            }
            val circles = root["circles"].asList().map { it.asMap() }.mapNotNull { row ->
                val heart = saint(row["heart"]) ?: return@mapNotNull null
                Circle(row["id"].asText().orEmpty(), row["title"].asText().orEmpty(), row["note"].asText(), heart, row["around"].asList().mapNotNull(::scenery).toMap())
            }.associateBy { it.id }
            val all = root["all"].asMap()
            val doors = all["faces"].asList().map { it.asList() }.mapNotNull { row ->
                circles[row[1].asText()]?.let { Door(it, number(row[2]), number(row[3]), number(row[4]), row.drop(6).mapNotNull { line -> line.asText() }) }
            }
            val stars = all["stars"].asList().map { it.asList() }.mapNotNull { row -> saint(row[0])?.let { Star(it, number(row[1]), number(row[2]), 0f, false, emptyList()) } }
            return Sky(threads, doors, number(all["type"]), stars, root["lives"].asList().mapNotNull(::scenery).toMap())
        }
    }
}
