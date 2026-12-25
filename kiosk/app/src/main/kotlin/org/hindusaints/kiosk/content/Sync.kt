package org.hindusaints.kiosk.content

import org.hindusaints.kiosk.core.Json
import org.hindusaints.kiosk.core.asList
import org.hindusaints.kiosk.core.asMap
import org.hindusaints.kiosk.core.asNumber
import org.hindusaints.kiosk.core.asText
import android.content.Context
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.os.Process
import org.hindusaints.kiosk.BuildConfig
import org.hindusaints.kiosk.image.Cutting
import org.hindusaints.kiosk.image.Original
import org.hindusaints.kiosk.image.store
import org.hindusaints.kiosk.system.Settings
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.util.EnumSet
import kotlin.math.abs

/** A picture the tablet lacks, and what to cut from it. */
class Job(val src: String, val roles: Set<Role>, val focus: FloatArray?)

/** What must be fetched before [archive] can be shown. [faces] tells which focal point each portrait was cut with. */
fun missing(archive: Archive, faces: Map<String, FloatArray>, has: (String) -> Boolean): List<Job> {
    val roles = LinkedHashMap<String, EnumSet<Role>>()
    fun need(src: String, role: Role) = roles.getOrPut(src) { EnumSet.noneOf(Role::class.java) }.add(role)
    for ((role, src) in archive.images()) if (!has(fileOf(role, src))) need(src, role)
    val focus = archive.saints.mapNotNull { saint -> saint.portrait?.let { it to saint.focus } }.toMap()
    for ((src, middle) in focus) {
        val cut = faces[keyOf(src)]
        // On the website an editor has moved the middle of this portrait.
        val moved = cut != null && cut.size >= 6 && (abs(cut[4] - middle[0]) > 0.5f || abs(cut[5] - middle[1]) > 0.5f)
        if (moved || cut == null || roles[src]?.any { it == Role.HERO || it == Role.FACE } == true) {
            need(src, Role.HERO)
            need(src, Role.FACE)
        }
    }
    return roles.map { (src, needed) -> Job(src, needed, focus[src]) }
}

/**
 * Keeps the archive on the tablet the same as the website's. Every few minutes it asks for the
 * content; while nothing has changed the answer is empty. After a change only the pictures the
 * tablet lacks are fetched, and content.json is written last. So an import that is cut off leaves
 * the screen as it was, and the next one carries on where it stopped.
 */
class Sync(context: Context, private val library: Library, private val settings: Settings) {
    enum class Step { IDLE, ASKING, FETCHING, FILMING, CURRENT, IMPORTED, FAILED }

    /** [problem] is written for the person at the tablet. [skipped] pictures could not be used. */
    class State(val step: Step, val done: Int = 0, val total: Int = 0, val skipped: Int = 0, val problem: String? = null)

    @Volatile var state = State(Step.IDLE)
        private set

    /** The website did not say who stands in which vitrine, because the key is missing or wrong. */
    @Volatile var refused = false
        private set

    /** Main thread. */
    var onState: (State) -> Unit = {}

    /** Main thread. A new archive is complete on the tablet. */
    var onImport: () -> Unit = {}

    /** Main thread. The film of a reel is complete on the tablet. */
    var onFilm: () -> Unit = {}

    /** While somebody uses the screen, its processor belongs to them. */
    @Volatile var visitor = false

    private val main = Handler(Looper.getMainLooper())
    private val worker = HandlerThread("import", Process.THREAD_PRIORITY_BACKGROUND).apply { start() }.let { Handler(it.looper) }
    private val incoming = File(context.cacheDir, "incoming")

    /** Staff asked for this import and are waiting for it. */
    @Volatile private var byHand = false

    /** Until the first import after a start has gone well, the pictures are checked even when the content is current. */
    private var checked = false

    /** The version of the content whose films have all been looked after. */
    private var filmed: String? = null

    /** The version of the content on the tablet. */
    private var shown: String? = null

    /** The archive of the last import, which may still wait for the screen to rest. */
    @Volatile var latest: Archive? = null
        private set

    private val round = Runnable {
        plan(if (settings.automatic) import() else EVERY)
    }

    fun start() = plan(SOON)

    /** Imports what is new right away, also while the screen is in use. */
    fun now() {
        byHand = true
        worker.removeCallbacks(round)
        worker.post {
            checked = false
            filmed = null
            val next = import()
            byHand = false
            plan(next)
        }
    }

    /** Removes pictures that nothing shows any more. To be called once [archive] is on the screen. */
    fun tidy(archive: Archive) {
        worker.post {
            // An import that has finished meanwhile already waits to be shown, and its pictures must stay.
            if (latest?.let { it.version != archive.version } == true) return@post
            val wanted = archive.images().mapTo(HashSet()) { (role, src) -> fileOf(role, src) }
            for (role in Role.entries) {
                File(library.imported, role.folder).listFiles()?.forEach { if ("${role.folder}/${it.name}" !in wanted) it.delete() }
            }
            val films = archive.films().mapTo(HashSet()) { filmOf(it) }
            File(library.imported, FILMS).listFiles()?.forEach { if ("$FILMS/${it.name}" !in films) it.delete() }
            incoming.deleteRecursively()
        }
    }

    private fun plan(delay: Long) {
        worker.removeCallbacks(round)
        worker.postDelayed(round, delay)
    }

    /** Gives the milliseconds until it is worth asking again: soon when only the connection failed. */
    private fun import(): Long = try {
        work()
        positions()
        films()
        EVERY
    } catch (problem: Exception) {
        tell(State(Step.FAILED, state.done, state.total, problem = explain(problem)))
        if (problem is IOException) AGAIN else EVERY
    }

    private fun work() {
        tell(State(Step.ASKING))
        if (shown == null) shown = library.archive()?.version
        val text = ask(shown.takeIf { checked })
        settings.checkedAt = System.currentTimeMillis()
        if (text == null) return tell(State(Step.CURRENT))

        val archive = try {
            Archive.read(text)
        } catch (newer: UnknownFormat) {
            throw Problem("The website has moved on. This app needs an update to read it.")
        } catch (unreadable: IllegalArgumentException) {
            throw Problem("The website's answer could not be read.")
        }
        // An empty answer means something is wrong over there. The screen keeps what it has.
        if (archive.saints.isEmpty()) throw Problem("The website sent no saints.")

        val jobs = missing(archive, library.faces(), library::has)
        val unusable = fetch(jobs)
        checked = true
        if (jobs.size == unusable.size && shown == archive.version) return tell(State(Step.CURRENT, skipped = unusable.size))

        keep(Library.UNUSABLE, unusable.joinToString("\n"))
        keep(Library.CONTENT, text)
        shown = archive.version
        latest = archive
        tell(State(Step.IMPORTED, jobs.size, jobs.size, unusable.size))
        main.post { onImport() }
    }

    /** Who stands in which vitrine. The website answers 404 to anybody without the key; the tablet then keeps what it has. */
    private fun positions() {
        if (!library.hasPlan()) return
        val before = library.positions()
        val connection = connect("${settings.server}/api/kiosk/museum")
        // The key must not travel on to another address.
        connection.instanceFollowRedirects = false
        settings.museumKey.takeIf { it.isNotEmpty() }?.let { connection.setRequestProperty("Authorization", "Bearer $it") }
        before?.let { Json.parse(it).asMap()["version"].asText() }?.let { connection.setRequestProperty("If-None-Match", "\"$it\"") }
        val code = connection.responseCode
        refused = code == HttpURLConnection.HTTP_NOT_FOUND
        if (code != HttpURLConnection.HTTP_OK) return
        val text = connection.inputStream.use { it.readBytes().decodeToString() }
        val answer = runCatching { Json.parse(text).asMap() }.getOrNull() ?: return
        if (answer["format"].asNumber()?.toInt() != 1 || answer["vitrines"].asList().isEmpty() || text == before) return
        keep(Library.POSITIONS, text)
        main.post { onImport() }
    }

    /**
     * Films are large, so they come last: the new content is on the screen by then, and a reel shows its
     * still until its film is here. The newest come first. When the tablet is full, older ones stay stills.
     */
    private fun films() {
        val archive = latest ?: library.archive() ?: return
        if (filmed == archive.version) return
        val before = state
        val wanted = archive.films().filter { !library.hasFilm(it) }
        val folder = File(library.imported, FILMS).apply { mkdirs() }
        for ((index, film) in wanted.withIndex()) {
            while (visitor && !byHand) Thread.sleep(500)
            if (folder.usableSpace < SPARE + LARGEST_FILM) break
            tell(State(Step.FILMING, index, wanted.size))
            val part = File(library.imported, "${filmOf(film)}.part")
            try {
                download(film, part, LARGEST_FILM)
                if (!part.renameTo(File(library.imported, filmOf(film)))) throw IOException("Could not store a film")
                main.post { onFilm() }
            } catch (broken: Unusable) {
                // Its still stays. The next start or a hand on "Import" tries again.
            } finally {
                part.delete()
            }
        }
        filmed = archive.version
        if (wanted.isNotEmpty()) tell(before)
    }

    /** The content as text, or null when it is still [version]. */
    private fun ask(version: String?): String? {
        val connection = connect("${settings.server}/api/kiosk/content")
        if (version != null) connection.setRequestProperty("If-None-Match", "\"$version\"")
        return when (connection.responseCode) {
            HttpURLConnection.HTTP_OK -> connection.inputStream.use { it.readBytes().decodeToString() }
            HttpURLConnection.HTTP_NOT_MODIFIED -> null
            HttpURLConnection.HTTP_NOT_FOUND -> throw Problem("The website does not offer its content for this screen yet.")
            else -> throw Problem("The website answered with error ${connection.responseCode}.")
        }
    }

    /** Fetches and cuts the pictures one after the other. Gives those that could not be used. */
    private fun fetch(jobs: List<Job>): List<String> {
        if (jobs.isEmpty()) return emptyList()
        if (library.imported.apply { mkdirs() }.usableSpace < SPARE + jobs.size * PER_PICTURE) throw Problem("The tablet is too full for ${jobs.size} new pictures.")
        incoming.mkdirs()
        val faces = library.importedFaces().toMutableMap()
        val unusable = ArrayList<String>()
        jobs.forEachIndexed { index, job ->
            while (visitor && !byHand) Thread.sleep(500)
            tell(State(Step.FETCHING, index, jobs.size, unusable.size))
            val file = File(incoming, keyOf(job.src))
            try {
                download(job.src, file)
                cut(Original(file), job)?.let {
                    faces[keyOf(job.src)] = it
                    keep(Library.FACES, faces.entries.joinToString(",\n", "{\n", "\n}\n") { (key, box) -> "\"$key\": [${box.joinToString()}]" })
                }
            } catch (broken: Unusable) {
                unusable.add(job.src)
            } finally {
                file.delete()
            }
        }
        return unusable
    }

    /** For a portrait it gives what faces.json keeps about it. */
    private fun cut(original: Original, job: Job): FloatArray? {
        fun target(role: Role) = File(library.imported, fileOf(role, job.src))
        if (Role.SLIDE in job.roles) original.slide(target(Role.SLIDE))
        if (Role.COVER in job.roles) original.cover(target(Role.COVER))
        if (Role.HERO !in job.roles || job.focus == null) return null
        val face = original.findFace(job.focus)
        original.face(face, job.focus, target(Role.FACE))
        original.hero(face, job.focus, target(Role.HERO))
        return Cutting.place(face, original.width, original.height, job.focus) + job.focus
    }

    /** The old file stays whole until the new one is complete. */
    private fun keep(name: String, text: String) {
        val part = File(library.imported.apply { mkdirs() }, "$name.part")
        store(part) { it.write(text.toByteArray()) }
        if (!part.renameTo(File(library.imported, name))) throw IOException("Could not store $name")
    }

    private fun download(src: String, file: File, largest: Long = LARGEST) {
        // The website stores its pictures under its own address, or on a public address of their own.
        val address = if (src.startsWith("/")) settings.server + URI(null, null, src, null).toASCIIString() else src
        if (!address.startsWith("https://") && !address.startsWith("${settings.server}/")) throw Unusable()
        val connection = connect(address)
        when (val code = connection.responseCode) {
            HttpURLConnection.HTTP_OK -> connection.inputStream.use { from ->
                file.outputStream().use { to ->
                    val piece = ByteArray(16 * 1024)
                    var size = 0L
                    while (true) {
                        val read = from.read(piece)
                        if (read < 0) break
                        size += read
                        if (size > largest) throw Unusable()
                        to.write(piece, 0, read)
                    }
                }
            }
            HttpURLConnection.HTTP_CLIENT_TIMEOUT, 429 -> throw IOException("Answered $code")
            in 400..499 -> throw Unusable()
            else -> throw IOException("Answered $code")
        }
    }

    private fun connect(address: String) = (URL(address).openConnection() as HttpURLConnection).apply {
        connectTimeout = 15_000
        readTimeout = 30_000
        useCaches = false
        setRequestProperty("User-Agent", "HinduSaintsKiosk/${BuildConfig.VERSION_NAME}")
    }

    private fun tell(next: State) {
        state = next
        main.post { onState(state) }
    }

    private fun explain(problem: Exception) = when (problem) {
        is Problem -> problem.message
        is IOException -> "The website could not be reached."
        else -> "The import stopped unexpectedly (${problem.javaClass.simpleName})."
    }

    private class Problem(message: String) : Exception(message)

    private companion object {
        const val SOON = 10_000L
        const val EVERY = 10 * 60_000L
        const val AGAIN = 2 * 60_000L

        /** The largest original that is accepted, in bytes. */
        const val LARGEST = 40_000_000L
        const val LARGEST_FILM = 160_000_000L

        /** Room to leave free on the tablet, and what one picture takes in all its sizes. */
        const val SPARE = 150_000_000L
        const val PER_PICTURE = 400_000L
    }
}

/** A picture that will not get better by trying again. */
class Unusable : Exception()
