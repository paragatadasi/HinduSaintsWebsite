package org.hindusaints.kiosk.content

import android.content.Context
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

    fun archive(): Archive? {
        // An import that turned out unreadable must not blank the screen: fall back to the pack.
        for (source in listOf<() -> InputStream?>({ File(imported, CONTENT).takeIf { it.isFile }?.let(::FileInputStream) }, { pushed?.let { File(it, CONTENT) }?.takeIf { it.isFile }?.let(::FileInputStream) }, { runCatching { context.assets.open("pack/$CONTENT") }.getOrNull() })) {
            val archive = runCatching { source()?.use { Archive.read(it.readBytes().decodeToString()) } }.getOrNull()
            if (archive != null && archive.saints.isNotEmpty()) return archive
        }
        return null
    }

    /** Where the face sits inside each portrait: left, top, width and height as fractions. */
    fun faces(): Map<String, FloatArray> {
        val found = HashMap<String, FloatArray>()
        for (folder in listOf(null, imported)) {
            val text = runCatching { (if (folder == null) openPack(FACES) else File(folder, FACES).takeIf { it.isFile }?.let(::FileInputStream))?.use { it.readBytes().decodeToString() } }.getOrNull() ?: continue
            runCatching {
                Json.parse(text).asMap().forEach { (key, value) ->
                    val box = value.asList().mapNotNull { it.asNumber() }
                    if (box.size == 4) found[key] = box.toFloatArray()
                }
            }
        }
        return found
    }

    private fun openPack(name: String): InputStream? = pushed?.let { File(it, name) }?.takeIf { it.isFile }?.let(::FileInputStream) ?: runCatching { context.assets.open("pack/$name") }.getOrNull()

    companion object {
        const val CONTENT = "content.json"
        const val FACES = "faces.json"
    }
}
