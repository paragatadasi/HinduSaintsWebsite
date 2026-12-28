package org.hindusaints.kiosk.content

import org.hindusaints.kiosk.core.Json
import org.hindusaints.kiosk.core.asList
import org.hindusaints.kiosk.core.asMap
import org.hindusaints.kiosk.core.asNumber
import org.hindusaints.kiosk.core.asText

/** A part of a plan, counted in squares. Gaps between them are parts of a square. */
class Area(val left: Float, val top: Float, val wide: Float, val high: Float)

/** A town on the map beside the plan. */
class Site(val index: Int, val name: String, val longitude: Float, val latitude: Float)

/**
 * [saints] have a page to open. [others] are here as well, by name only. [sites] are the towns that decided
 * what stands in this vitrine. That can be the home of a teacher or a family, where a saint never lived.
 * [shelves] are only known for some.
 */
class Vitrine(val index: Int, val number: String, val title: String?, val region: Region?, val area: Area, val saints: List<Saint>, val others: List<String>, val sites: List<Site>, val shelves: Map<Saint, String> = emptyMap()) {
    val everybody get() = saints.size + others.size
}

/** Somebody who is in the museum but has no page: a name, and where to find them. */
class Guest(val name: String, val vitrine: Vitrine) {
    internal val words = searchable(name).split(' ').filter { it.isNotEmpty() }
    val key get() = "${vitrine.number}:$name"
}

class Region(val index: Int, val id: String, val name: String) {
    var vitrines: List<Vitrine> = emptyList()
        internal set
    val saints get() = vitrines.flatMap { it.saints }
    val sites get() = vitrines.flatMap { it.sites }.distinct()
}

/** Something to find one's way by. [here] marks the place where the tablet hangs, [cave] is drawn as one. */
class Landmark(val name: String, val area: Area, val here: Boolean, val cave: Boolean)

/** A stop on the walk. [site] is its town on the map. [way] leads here from the stop before: across, down, across, down. */
class Stop(val vitrine: Vitrine, val site: Site, val way: List<Float>)

/**
 * The rooms around the tablet, read from museum.json. The website does not publish this, so it is not part
 * of the archive, the app or the repository. Without the file there is no such page. Who stands where can
 * also come from the website, which knows about today's moves.
 */
class Museum(val columns: Float, val rows: Float, val regions: List<Region>, val vitrines: List<Vitrine>, val landmarks: List<Landmark>, val sites: List<Site>, val route: List<Stop>, val routeEnd: List<Float>, walls: List<Area>) {
    // Worked out while the archive is read, away from the main thread.
    private val aisles = landmarks.firstOrNull { it.here }?.area?.let { Aisles(vitrines.map { vitrine -> vitrine.area } + walls, it.left + HERE, it.top + it.high / 2) }

    /** Everybody without a page, from A to Z. */
    val guests = vitrines.flatMap { vitrine -> vitrine.others.map { Guest(it, vitrine) } }.sortedBy { it.words.joinToString(" ") }

    /** The shortest way from the tablet to a vitrine, as corners on the plan. */
    fun way(vitrine: Vitrine): List<Float> = aisles?.to(vitrine.area).orEmpty()

    /** Where a saint is, if anybody has recorded it. */
    fun home(saint: Saint): Vitrine? = vitrines.firstOrNull { saint in it.saints }

    companion object {
        /** The dot of the tablet stands this far inside its landmark. */
        const val HERE = 0.2f

        /** Null when nothing could be shown. [positions] is the website's answer, and wins over what the file says. */
        fun read(text: String, saints: List<Saint>, positions: String? = null): Museum? {
            val root = Json.parse(text).asMap()
            val columns = root["columns"].asNumber() ?: return null
            val rows = root["rows"].asNumber() ?: return null
            val byId = saints.associateBy { it.id }
            val moved = positions?.let { answer ->
                runCatching { Json.parse(answer).asMap()["vitrines"].asList().map { it.asMap() }.associate { it["number"].asText() to it["saints"] } }.getOrNull()?.takeIf { it.isNotEmpty() }
            }
            val regions = root["regions"].asList().map { it.asMap() }
                .mapNotNull { (it["id"].asText() ?: return@mapNotNull null) to (it["name"].asText() ?: return@mapNotNull null) }
                .mapIndexed { index, (id, name) -> Region(index, id, name) }
            val sites = root["sites"].asList().map { it.asMap() }
                .mapNotNull { Triple(it["name"].asText() ?: return@mapNotNull null, it["longitude"].asNumber() ?: return@mapNotNull null, it["latitude"].asNumber() ?: return@mapNotNull null) }
                .mapIndexed { index, (name, longitude, latitude) -> Site(index, name, longitude, latitude) }
            // The website may not know yet that somebody has a page. The file says so by their name. Two people can have the same
            // name, so this is only for those whom the website has not placed anywhere.
            val placed = (moved?.values?.flatMap { it.asList() } ?: root["vitrines"].asList().flatMap { it.asMap()["saints"].asList() }).mapNotNullTo(HashSet()) { it.asMap()["id"].asText() }
            val pages = root["vitrines"].asList().flatMap { it.asMap()["saints"].asList() }.map { it.asMap() }
                .mapNotNull { (it["name"].asText() ?: return@mapNotNull null) to (byId[it["id"].asText()] ?: return@mapNotNull null) }.filter { (_, saint) -> saint.id !in placed }.toMap()
            fun page(person: Map<String, Any?>) = byId[person["id"].asText()] ?: pages[person["name"].asText()]
            val vitrines = root["vitrines"].asList().map { it.asMap() }
                .mapNotNull { row -> Triple(row, row["number"].asText() ?: return@mapNotNull null, area(row["area"]) ?: return@mapNotNull null) }
                .mapIndexed { index, (row, number, area) ->
                    val people = (if (moved != null) moved[number] else row["saints"]).asList().map { it.asMap() }
                    val known = people.mapNotNull(::page).distinct()
                    val others = people.filter { page(it) == null }.mapNotNull { it["name"].asText() }
                    // The website may not say yet which shelf it is. The file does, as long as the saint has not moved.
                    val filed = row["saints"].asList().map { it.asMap() }.associate { it["id"].asText() to it["shelf"].asText() }
                    val shelves = people.mapNotNull { person -> (page(person) ?: return@mapNotNull null) to (person["shelf"].asText() ?: filed[person["id"].asText()] ?: return@mapNotNull null) }.toMap()
                    Vitrine(index, number, row["title"].asText(), regions.firstOrNull { it.id == row["region"].asText() }, area, known, others, row["sites"].asList().mapNotNull { name -> sites.firstOrNull { it.name == name.asText() } }.distinct(), shelves)
                }
            regions.forEach { region -> region.vitrines = vitrines.filter { it.region === region } }
            val landmarks = root["landmarks"].asList().map { it.asMap() }
                .mapNotNull { Landmark(it["name"].asText() ?: return@mapNotNull null, area(it["area"]) ?: return@mapNotNull null, it["here"] == true, it["cave"] == true) }
            // One stop that cannot be found would tear the line, so then there is no walk.
            val stops = root["route"].asList().map { it.asMap() }.map { row ->
                val way = points(row["way"])
                val vitrine = vitrines.firstOrNull { it.number == row["vitrine"].asText() }
                val site = sites.firstOrNull { it.name == row["site"].asText() }
                if (vitrine == null || site == null || way.isEmpty() || way.size % 2 != 0) null else Stop(vitrine, site, way)
            }
            val route = if (null in stops) emptyList() else stops.filterNotNull()
            return if (vitrines.isEmpty() || regions.isEmpty()) null else Museum(columns, rows, regions, vitrines, landmarks, sites, route, points(root["routeEnd"]), root["walls"].asList().mapNotNull(::area))
        }

        private fun points(value: Any?): List<Float> = value.asList().flatMap { point -> point.asList().mapNotNull { it.asNumber() } }

        /** Left, top, width and height. */
        private fun area(value: Any?): Area? = value.asList().mapNotNull { it.asNumber() }.takeIf { it.size == 4 }?.let { Area(it[0], it[1], it[2], it[3]) }
    }
}
