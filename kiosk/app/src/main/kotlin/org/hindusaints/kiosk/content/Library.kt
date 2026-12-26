package org.hindusaints.kiosk.content

import android.content.Context
import android.media.MediaPlayer
import org.hindusaints.kiosk.core.Json
import org.hindusaints.kiosk.core.asList
import org.hindusaints.kiosk.core.asMap
import org.hindusaints.kiosk.core.asNumber
import java.io.File
import java.io.FileInputStream
import java.io.IOException
import java.io.InputStream

/**
 * The archive on the tablet. What was imported from the website comes first, then the pack that
 * came with the app. A picture's name never changes meaning, so the two can be mixed freely.
 */
class Library(private val context: Context) {
    /** Written by [Sync]. */
    val imported = File(context.filesDir, "archive")

    /** A pack pushed over USB, for development and for tablets without a connection. */
    private val pushed = context.getExternalFilesDir(null)?.let { File(it, "pack") }

    fun open(name: String): InputStream? {
        for (folder in listOfNotNull(imported, pushed)) {
            val file = File(folder, name)
            if (file.isFile) return FileInputStream(file)
        }
        return try {
            context.assets.open("pack/$name")
        } catch (missing: IOException) {
            null
        }
    }

    fun has(name: String) = open(name)?.use { true } ?: false

    fun hasFilm(src: String) = has(filmOf(src))

    /** Hands the film of a reel to a player. Gives false when it is not on the tablet. */
    fun openFilm(src: String, player: MediaPlayer): Boolean {
        val name = filmOf(src)
        val file = listOfNotNull(imported, pushed).map { File(it, name) }.firstOrNull { it.isFile }
        if (file != null) {
            FileInputStream(file).use { player.setDataSource(it.fd) }
            return true
        }
        return try {
            context.assets.openFd("pack/$name").use { player.setDataSource(it.fileDescriptor, it.startOffset, it.length) }
            true
        } catch (missing: IOException) {
            false
        }
    }

    fun archive(): Archive? {
        val import = File(imported, CONTENT)
        val updated = context.packageManager.getPackageInfo(context.packageName, 0).lastUpdateTime
        val reels = readPack(REELS)
        val members = runCatching { context.assets.open(MEMBERS).use { it.readBytes().decodeToString() } }.getOrNull()
        // What came onto the tablet last is shown: an import, or the pack inside a newer version of the app.
        val pack = { readPack(CONTENT)?.let { Archive.read(it, reels = reels, members = members) } }
        val latest = { readImport(CONTENT)?.let { Archive.read(it, readImport(UNUSABLE).orEmpty().lines().toSet(), reels, members) } }
        // Something unreadable must not blank the screen, so the next one gets its turn.
        return (if (import.lastModified() >= updated) listOf(latest, pack) else listOf(pack, latest)).firstNotNullOfOrNull { read ->
            runCatching(read).getOrNull()?.takeIf { it.saints.isNotEmpty() }
        }?.also { archive ->
            archive.sky = runCatching { Sky.read(context.assets.open(SKY).use { it.readBytes().decodeToString() }, archive) }.getOrNull()
            archive.museum = runCatching { readPack(MUSEUM)?.let { Museum.read(it, archive.saints, readImport(POSITIONS)) } }.getOrNull()
        }
    }

    /** Without the plan there is nothing to put positions on. */
    fun hasPlan() = has(MUSEUM)

    fun positions(): String? = readImport(POSITIONS)

    /** Goes back to the pack, if there is one. Pictures stay, so importing again takes a moment only. */
    fun forgetImport() {
        if (readPack(CONTENT) != null) File(imported, CONTENT).delete()
    }

    /**
     * What is known about each portrait: where the face sits inside it (left, top, width and height
     * as fractions), then the focal point it was cut with.
     */
    fun faces(): Map<String, FloatArray> = readFaces(readPack(FACES)) + readFaces(readImport(FACES))

    fun importedFaces(): Map<String, FloatArray> = readFaces(readImport(FACES))

    private fun readFaces(text: String?): Map<String, FloatArray> = runCatching {
        Json.parse(text ?: "{}").asMap().mapValues { (_, value) -> value.asList().mapNotNull { it.asNumber() }.toFloatArray() }.filterValues { it.size >= 4 }
    }.getOrDefault(emptyMap())

    private fun readImport(name: String): String? = File(imported, name).takeIf { it.isFile }?.readText()

    private fun readPack(name: String): String? = pushed?.let { File(it, name) }?.takeIf { it.isFile }?.readText()
        ?: runCatching { context.assets.open("pack/$name").use { it.readBytes().decodeToString() } }.getOrNull()

    companion object {
        const val CONTENT = "content.json"
        const val FACES = "faces.json"

        /** Films the website has but does not name in its content yet. */
        const val REELS = "reels.json"

        /** Members of traditions the website does not name yet, with the reason for each. */
        const val MEMBERS = "traditions.json"

        /** Who is connected with whom, and where they stand. */
        const val SKY = "constellation.json"

        /** The rooms around the tablet. Private: copied by hand, never published. */
        const val MUSEUM = "museum.json"

        /** Who stands in which vitrine, as the website last said. */
        const val POSITIONS = "positions.json"

        /** The pictures of an import that could not be fetched or read, one in each line. */
        const val UNUSABLE = "unusable.txt"
    }
}
