package org.hindusaints.kiosk.content

import org.hindusaints.kiosk.core.Json
import org.hindusaints.kiosk.core.asList
import org.hindusaints.kiosk.core.asMap
import org.hindusaints.kiosk.core.asNumber
import org.hindusaints.kiosk.core.asText

/** A part of a plan, counted in its columns and rows. */
class Area(val left: Float, val top: Float, val wide: Float, val high: Float)

/** [saints] have a page to open. [others] are here as well, by name only. */
class Vitrine(val index: Int, val number: String, val title: String?, val region: Region?, val area: Area, val saints: List<Saint>, val others: List<String>) {
    val everybody get() = saints.size + others.size
}

class Region(val index: Int, val id: String, val name: String) {
    var vitrines: List<Vitrine> = emptyList()
        internal set
    val saints get() = vitrines.flatMap { it.saints }
}

/** A door, a passage or a window. [here] marks the place where the tablet hangs. */
class Landmark(val name: String, val area: Area, val here: Boolean)

/**
 * The rooms around the tablet, read from museum.json. The website does not publish this, so it is not part
 * of the archive, the app or the repository. Without the file there is no such page. Who stands where can
 * also come from the website, which knows about today's moves.
 */
class Museum(val columns: Int, val rows: Int, val regions: List<Region>, val vitrines: List<Vitrine>, val landmarks: List<Landmark>, /** Free floor on the plan, where the names of the regions fit. */ val names: Area) {
    companion object {
        /** Null when nothing could be shown. [positions] is the website's answer, and wins over what the file says. */
        fun read(text: String, saints: List<Saint>, positions: String? = null): Museum? {
            val root = Json.parse(text).asMap()
            val columns = root["columns"].asNumber()?.toInt() ?: return null
            val rows = root["rows"].asNumber()?.toInt() ?: return null
            val names = area(root["names"]) ?: return null
            val byId = saints.associateBy { it.id }
            val moved = positions?.let { answer ->
                runCatching { Json.parse(answer).asMap()["vitrines"].asList().map { it.asMap() }.associate { it["number"].asText() to it["saints"] } }.getOrNull()?.takeIf { it.isNotEmpty() }
            }
            val regions = root["regions"].asList().map { it.asMap() }
                .mapNotNull { (it["id"].asText() ?: return@mapNotNull null) to (it["name"].asText() ?: return@mapNotNull null) }
                .mapIndexed { index, (id, name) -> Region(index, id, name) }
            val vitrines = root["vitrines"].asList().map { it.asMap() }
                .mapNotNull { row -> Triple(row, row["number"].asText() ?: return@mapNotNull null, area(row["area"]) ?: return@mapNotNull null) }
                .mapIndexed { index, (row, number, area) ->
                    val people = (if (moved != null) moved[number] else row["saints"]).asList().map { it.asMap() }
                    val known = people.mapNotNull { byId[it["id"].asText()] }.distinct()
                    val others = people.filter { byId[it["id"].asText()] == null }.mapNotNull { it["name"].asText() }
                    Vitrine(index, number, row["title"].asText(), regions.firstOrNull { it.id == row["region"].asText() }, area, known, others)
                }
            regions.forEach { region -> region.vitrines = vitrines.filter { it.region === region } }
            val landmarks = root["landmarks"].asList().map { it.asMap() }
                .mapNotNull { Landmark(it["name"].asText() ?: return@mapNotNull null, area(it["area"]) ?: return@mapNotNull null, it["here"] == true) }
            return if (vitrines.isEmpty() || regions.isEmpty()) null else Museum(columns, rows, regions, vitrines, landmarks, names)
        }

        /** Left, top, width and height. */
        private fun area(value: Any?): Area? = value.asList().mapNotNull { it.asNumber() }.takeIf { it.size == 4 }?.let { Area(it[0], it[1], it[2], it[3]) }
    }
}
