package org.hindusaints.kiosk.content

import org.hindusaints.kiosk.core.Json
import org.hindusaints.kiosk.core.asList
import org.hindusaints.kiosk.core.asMap
import org.hindusaints.kiosk.core.asNumber
import org.hindusaints.kiosk.core.asText

/** What connects two saints, as the website tells it. */
enum class Bond { MEETING, TEACHER, FAMILY, LINEAGE, IDENTIFICATION, ASSOCIATION }

class Strand(val one: Saint, val other: Saint, val bond: Bond, val account: String?) {
    fun joins(saint: Saint) = saint === one || saint === other
}

/** Somebody's place in the sky: the middle of the stamp and its height, in hundredths of the screen's width. */
class Star(val saint: Saint, val x: Float, val y: Float, val high: Float, val above: Boolean, val name: List<String>)

/** Everybody around one saint, who comes first. [type] is the size of the names. */
open class Scenery(val type: Float, val stars: List<Star>)

/** Saints that belong together. [heart] stands for them where all lives are seen at once. */
class Circle(val id: String, val title: String, val note: String?, val heart: Saint, type: Float, stars: List<Star>) : Scenery(type, stars)

/** The face of a circle among all lives, with the lines of its title. */
class Door(val circle: Circle, val x: Float, val y: Float, val high: Float, val lines: List<String>)

/**
 * Who is connected with whom, and where everybody stands. All of it comes from constellation.json, which
 * kiosk/content/build-constellation.mts arranges. Whoever is no longer in the archive is left out.
 */
class Sky(val threads: List<Strand>, val doors: List<Door>, val type: Float, val stars: List<Star>, val lives: Map<Saint, Scenery>) {
    val circles = doors.map { it.circle }

    fun between(one: Saint, other: Saint) = threads.firstOrNull { it.joins(one) && it.joins(other) && one !== other }

    companion object {
        fun read(text: String, archive: Archive): Sky {
            val root = Json.parse(text).asMap()
            fun number(value: Any?) = value.asNumber() ?: 0f
            fun star(row: List<Any?>): Star? = archive.saint(row[0].asText().orEmpty())?.let { Star(it, number(row[1]), number(row[2]), number(row[3]), number(row[4]) > 0f, row.drop(5).mapNotNull { name -> name.asText() }) }
            fun stars(row: Map<String, Any?>) = row["places"].asList().mapNotNull { star(it.asList()) }

            val threads = root["threads"].asList().map { it.asList() }.mapNotNull { row ->
                val bond = Bond.entries.firstOrNull { it.name.equals(row[2].asText(), ignoreCase = true) }
                Strand(archive.saint(row[0].asText().orEmpty()) ?: return@mapNotNull null, archive.saint(row[1].asText().orEmpty()) ?: return@mapNotNull null, bond ?: Bond.ASSOCIATION, row.getOrNull(3).asText())
            }
            val circles = root["circles"].asList().map { it.asMap() }.mapNotNull { row ->
                val heart = archive.saint(row["heart"].asText().orEmpty()) ?: return@mapNotNull null
                Circle(row["id"].asText().orEmpty(), row["title"].asText().orEmpty(), row["note"].asText(), heart, number(row["type"]), stars(row))
            }.associateBy { it.id }
            val all = root["all"].asMap()
            val doors = all["faces"].asList().map { it.asList() }.mapNotNull { row ->
                circles[row[1].asText()]?.let { Door(it, number(row[2]), number(row[3]), number(row[4]), row.drop(6).mapNotNull { line -> line.asText() }) }
            }
            val stars = all["stars"].asMap().mapNotNull { (id, place) -> archive.saint(id)?.let { Star(it, number(place.asList()[0]), number(place.asList()[1]), 0f, false, emptyList()) } }
            val lives = root["lives"].asMap().mapNotNull { (id, row) -> archive.saint(id)?.let { it to Scenery(number(row.asMap()["type"]), stars(row.asMap())) } }.toMap()
            return Sky(threads, doors, number(all["type"]), stars, lives)
        }
    }
}
