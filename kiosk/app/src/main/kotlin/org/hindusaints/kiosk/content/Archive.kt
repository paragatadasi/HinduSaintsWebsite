package org.hindusaints.kiosk.content

import org.hindusaints.kiosk.core.Json
import org.hindusaints.kiosk.core.asList
import org.hindusaints.kiosk.core.asMap
import org.hindusaints.kiosk.core.asNumber
import org.hindusaints.kiosk.core.asText
import java.security.MessageDigest
import java.text.Normalizer
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

class Saint(
    val index: Int,
    val id: String,
    val name: String,
    val sortName: String,
    val dates: String?,
    val born: Int?,
    val samadhi: Int?,
    val about: String?,
    /** Public path of the portrait on the website. */
    val portrait: String?,
    /** The middle of the portrait as the website's editors set it, in percent. */
    val focus: FloatArray,
    val places: List<Named>
) {
    /** Traditions, relatives and posts are filled in once everything is read. */
    var traditions: List<Tradition> = emptyList()
        internal set
    var kin: List<Kin> = emptyList()
        internal set
    var post: Post? = null
        internal set

    /** Films about the saint, newest first. They come beside the post and never take its place. */
    var reels: List<Post> = emptyList()
        internal set

    /** The middle of the saint's life, used to place them in time. */
    val year: Int? = when {
        born != null && samadhi != null -> (born + samadhi) / 2
        born != null -> born + 30
        samadhi != null -> samadhi - 30
        else -> null
    }

    /** 15 for the fifteenth century, -6 for the sixth before the common era. */
    val century: Int? = year?.let { if (it > 0) (it - 1) / 100 + 1 else (it + 1) / 100 - 1 }

    val words = searchable(name).split(' ').filter { it.isNotEmpty() }
    internal val sortKey = searchable(sortName)
    internal val placeWords = places.flatMap { place -> searchable(place.name).let { listOf(it) + it.split(' ') } }.distinct()
}

class Named(val id: String, val name: String)

/** What ties two saints: a relationship the website knows, or something they share. */
enum class Tie { KNOWN, TRADITION, PLACE, ERA }

/** [detail] is the relationship as the website calls it ("Guru"), or the name of the place. */
data class Reason(val tie: Tie, val detail: String? = null)

/** Someone to meet next, and why. */
class Kin(val saint: Saint, val reason: Reason?)

class Tradition(val index: Int, val id: String, val name: String, val saints: List<Saint>)

class Place(val index: Int, val id: String, val name: String, val state: Boolean, val latitude: Float, val longitude: Float, val saints: List<Saint>)

class Post(
    val index: Int,
    val id: String,
    val url: String,
    val postedAt: String?,
    val caption: String?,
    val slides: List<String>,
    val saints: List<Saint>,
    /** Public path of a reel's film on the website. */
    val film: String? = null,
    name: String? = null
) {
    /** Its own title, the saint's name, or the first line of the caption for posts about a theme. */
    val title: String = name ?: saints.firstOrNull()?.name ?: caption?.lineSequence()?.firstOrNull { it.length > 3 }?.trim() ?: "Post"
}

/** Everything the screen can show, read from content.json. */
class Archive(
    val version: String,
    val site: String,
    val saints: List<Saint>,
    val traditions: List<Tradition>,
    val places: List<Place>,
    /** Newest first. */
    val posts: List<Post>
) {
    /** The rooms around the tablet, when it knows them. */
    var museum: Museum? = null
        internal set

    /** Who is connected with whom. */
    var sky: Sky? = null
        internal set

    private val saintsById = saints.associateBy { it.id }
    private val postsById = posts.associateBy { it.id }

    fun saint(id: String) = saintsById[id]
    fun post(id: String) = postsById[id]

    /** Every picture the archive needs, so a sync knows what is missing. */
    fun images(): List<Pair<Role, String>> = buildList {
        saints.forEach { saint ->
            saint.portrait?.let {
                add(Role.FACE to it)
                add(Role.HERO to it)
            }
        }
        posts.forEach { post ->
            add(Role.COVER to post.slides.first())
            post.slides.forEach { add(Role.SLIDE to it) }
        }
    }

    /** The films of all reels, newest first. */
    fun films(): List<String> = posts.mapNotNull { it.film }.distinct()

    companion object {
        const val FORMAT = 1
        private const val KIN = 8

        /**
         * Pictures in [without] could not be fetched. They are left out, so nobody turns to an empty page.
         * [reels] and [members] are what the app knows beyond the website: films, and who else belongs to a tradition.
         * They only add. As soon as the website says the same, its word counts.
         */
        fun read(text: String, without: Set<String> = emptySet(), reels: String? = null, members: String? = null): Archive {
            val root = Json.parse(text).asMap()
            if (root["format"].asNumber()?.toInt() != FORMAT) throw UnknownFormat()

            val saintRows = root["saints"].asList().map { it.asMap() }.filter { it["id"].asText() != null && it["name"].asText() != null }
            val saints = saintRows.mapIndexed { index, row ->
                val name = row["name"].asText()!!
                Saint(
                    index = index,
                    id = row["id"].asText()!!,
                    name = name,
                    sortName = row["sortName"].asText() ?: name,
                    dates = row["dates"].asText(),
                    born = row["born"].asNumber()?.toInt(),
                    samadhi = row["samadhi"].asNumber()?.toInt(),
                    about = row["about"].asText(),
                    portrait = row["portrait"].asMap()["src"].asText()?.takeIf { it !in without },
                    focus = row["portrait"].asMap()["focus"].asMap().let { floatArrayOf(it["x"].asNumber() ?: 50f, it["y"].asNumber() ?: 30f) },
                    places = row["places"].asList().mapNotNull { place ->
                        val fields = place.asMap()
                        Named(fields["id"].asText() ?: return@mapNotNull null, fields["name"].asText() ?: return@mapNotNull null)
                    }
                )
            }
            val byId = saints.associateBy { it.id }
            fun members(value: Any?) = value.asList().mapNotNull { byId[it.asText()] }

            val traditions = root["traditions"].asList().map { it.asMap() }
                .mapNotNull { row -> Triple(row["id"].asText() ?: return@mapNotNull null, row["name"].asText() ?: return@mapNotNull null, members(row["saints"])) }
                .let { known -> joined(known, members, byId) }
                .filter { it.third.isNotEmpty() }
                .mapIndexed { index, (id, name, members) -> Tradition(index, id, name, members) }
            saints.forEach { saint -> saint.traditions = traditions.filter { saint in it.saints } }

            val places = root["places"].asList().map { it.asMap() }
                .filter { it["latitude"].asNumber() != null && it["longitude"].asNumber() != null && members(it["saints"]).isNotEmpty() }
                .mapIndexed { index, row ->
                    Place(index, row["id"].asText().orEmpty(), row["name"].asText().orEmpty(), row["scope"].asText() == "state", row["latitude"].asNumber()!!, row["longitude"].asNumber()!!, members(row["saints"]))
                }

            // Archives made before the website had stories of its own call the posts that.
            val told = (root["posts"] ?: root["stories"]).asList().map { it.asMap() }
            val more = extra(reels)["stories"].asList().map { it.asMap() }.filter { reel -> told.none { it["id"] == reel["id"] && it["video"].asText() != null } }
            val fresh = more.mapTo(HashSet()) { it["id"] }
            // Both are sorted already, and a post without a date stays where the website has it.
            val posts = (if (more.isEmpty()) told else (told.filter { it["id"] !in fresh } + more).sortedByDescending { it["postedAt"].asText().orEmpty() })
                .map { row -> row to row["slides"].asList().mapNotNull { it.asText() }.filter { it !in without } }
                .filter { (row, slides) -> row["id"].asText() != null && slides.isNotEmpty() }
                .mapIndexed { index, (row, slides) ->
                    Post(index, row["id"].asText()!!, row["url"].asText().orEmpty(), row["postedAt"].asText(), row["caption"].asText(), slides, members(row["saints"]), row["video"].asText(), row["title"].asText())
                }
            posts.filter { it.film == null }.forEach { post -> post.saints.forEach { if (it.post == null) it.post = post } }
            saints.forEach { saint -> saint.reels = posts.filter { it.film != null && saint in it.saints } }

            saintRows.forEachIndexed { index, row ->
                val saint = saints[index]
                val known = row["related"].asList().mapNotNull { entry ->
                    val fields = entry.asMap()
                    byId[fields["id"].asText()]?.let { Kin(it, fields["as"].asText()?.let { role -> Reason(Tie.KNOWN, role) }) }
                }
                saint.kin = connect(saint, known, saints)
            }
            return Archive(root["version"].asText().orEmpty(), root["site"].asText().orEmpty(), saints, traditions, places, posts)
        }

        /** A file that came with the app. If it cannot be read, the website's content is still there. */
        private fun extra(text: String?): Map<String, Any?> = text?.let { runCatching { Json.parse(it).asMap() }.getOrNull() }.orEmpty()

        /**
         * Adds the members the app knows of to the website's traditions, and those that are missing altogether. A tradition that
         * is the same as another one joins it.
         */
        private fun joined(known: List<Triple<String, String, List<Saint>>>, members: String?, byId: Map<String, Saint>): List<Triple<String, String, List<Saint>>> {
            val added = extra(members)
            val same = added["same"].asMap().mapValues { it.value.asText() }.filterValues { to -> known.any { it.first == to } }
            val more = added["traditions"].asList().map { it.asMap() }.associateBy { it["id"].asText().orEmpty() }
            fun of(row: Map<String, Any?>?) = row?.get("saints").asMap().keys.mapNotNull { byId[it] }
            return known.filter { it.first !in same }.map { (id, name, saints) -> Triple(id, name, (saints + known.filter { same[it.first] == id }.flatMap { it.third } + of(more[id])).distinct().sortedBy { it.index }) } +
                more.filterKeys { id -> known.none { it.first == id } }.map { (id, row) -> Triple(id, row["name"].asText().orEmpty(), of(row)) }.filter { it.second.isNotEmpty() }
        }

        /**
         * Nobody is a dead end. Reviewed relationships come first; when there are few, saints of the same
         * place, tradition or time follow. Each says why it is there, so a shared town never reads as a lineage.
         */
        private fun connect(saint: Saint, known: List<Kin>, saints: List<Saint>): List<Kin> {
            val found = LinkedHashMap<Saint, Kin>()
            known.sortedBy { if (it.reason == null) 1 else 0 }.forEach { kin ->
                found[kin.saint] = Kin(kin.saint, kin.reason ?: sharedReason(saint, kin.saint))
            }
            val others = saints.filter { it !== saint && it !in found }
            fun add(kin: List<Saint>) = kin.sortedBy { distanceInTime(saint, it) }.forEach { if (found.size < KIN && it !in found) found[it] = Kin(it, sharedReason(saint, it)) }
            add(others.filter { other -> other.traditions.any { it in saint.traditions } })
            add(others.filter { other -> sharedPlace(saint, other) != null })
            add(others.filter { livedTogether(saint, it) })
            // Nothing is known that ties this saint to anyone: offer the next ones from A to Z, without a reason.
            if (found.isEmpty()) for (step in 1..4) saints[(saint.index + step * 7) % saints.size].let { if (it !== saint) found[it] = Kin(it, null) }
            return found.values.take(KIN)
        }

        private fun sharedReason(saint: Saint, other: Saint): Reason? = when {
            other.traditions.any { it in saint.traditions } -> Reason(Tie.TRADITION)
            sharedPlace(saint, other) != null -> Reason(Tie.PLACE, sharedPlace(saint, other))
            livedTogether(saint, other) -> Reason(Tie.ERA)
            else -> null
        }

        private fun sharedPlace(saint: Saint, other: Saint) = saint.places.firstOrNull { place -> other.places.any { it.id == place.id } }?.name

        private fun livedTogether(saint: Saint, other: Saint): Boolean {
            if (saint.born == null || saint.samadhi == null || other.born == null || other.samadhi == null) return false
            return min(saint.samadhi, other.samadhi) - max(saint.born, other.born) >= 20
        }

        private fun distanceInTime(saint: Saint, other: Saint) = if (saint.year == null || other.year == null) 500 else abs(saint.year - other.year)
    }
}

/** Written by a website that is ahead of this app. */
class UnknownFormat : IllegalArgumentException()

/** The sizes pictures are stored in. Folder names match the content pack. */
enum class Role(val folder: String) { HERO("hero"), FACE("face"), COVER("cover"), SLIDE("slide") }

/** Files are named after the picture's public path, so nothing has to look them up. */
fun fileOf(role: Role, src: String) = "${role.folder}/${keyOf(src)}.jpg"

/** Where the film of a reel is kept. */
fun filmOf(src: String) = "$FILMS/${keyOf(src)}.mp4"

const val FILMS = "film"

fun keyOf(src: String): String {
    val hash = MessageDigest.getInstance("SHA-1").digest(src.toByteArray())
    return buildString(16) { for (index in 0 until 8) append("%02x".format(hash[index])) }
}

private val marks = Regex("\\p{Mn}+")
private val others = Regex("[^a-z0-9]+")

/** Lower case without accents or punctuation, so "Mīrā" is found by typing "mira". */
fun searchable(text: String): String = Normalizer.normalize(text, Normalizer.Form.NFD).replace(marks, "").lowercase().replace(others, " ").trim()

/** Saints whose name has words starting with everything typed, best first, then saints of matching places. */
fun Archive.find(typed: String): List<Saint> {
    val parts = searchable(typed).split(' ').filter { it.isNotEmpty() }
    if (parts.isEmpty()) return saints
    val named = saints.filter { it.named(parts) }.sortedBy { if (it.sortKey.startsWith(parts.first())) 0 else 1 }
    val whole = parts.joinToString(" ")
    return named + saints.filter { !it.named(parts) && it.livedIn(whole) }
}

/** The same among those who are in the museum without a page. Nobody typed anything: nobody is listed. */
fun Archive.guests(typed: String): List<Guest> {
    val parts = searchable(typed).split(' ').filter { it.isNotEmpty() }
    if (parts.isEmpty()) return emptyList()
    return museum?.guests.orEmpty().filter { it.words.match(parts) }.sortedBy { if (it.words.first().startsWith(parts.first())) 0 else 1 }
}

/** The letters after which somebody is still found, so a keyboard can show the ways that lead on. */
fun Archive.nextLetters(typed: String): Set<Char> {
    val start = searchable(typed)
    val fresh = start.isEmpty() || typed.endsWith(' ')
    val parts = start.split(' ').filter { it.isNotEmpty() }
    val whole = parts.joinToString(" ") + if (fresh && parts.isNotEmpty()) " " else ""
    return ('a'..'z').filterTo(HashSet()) { letter ->
        val longer = if (fresh) parts + letter.toString() else parts.dropLast(1) + (parts.last() + letter)
        saints.any { it.named(longer) || it.livedIn(whole + letter) } || museum?.guests.orEmpty().any { it.words.match(longer) }
    }
}

private fun Saint.named(parts: List<String>) = words.match(parts)
private fun List<String>.match(parts: List<String>) = parts.all { part -> any { it.startsWith(part) } }
private fun Saint.livedIn(text: String) = placeWords.any { it.startsWith(text) }
