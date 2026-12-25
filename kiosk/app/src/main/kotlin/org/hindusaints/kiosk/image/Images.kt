package org.hindusaints.kiosk.image

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.Process
import org.hindusaints.kiosk.content.Library
import org.hindusaints.kiosk.content.Role
import org.hindusaints.kiosk.content.fileOf
import org.hindusaints.kiosk.core.Frame
import java.util.concurrent.PriorityBlockingQueue
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit

/** How a picture is prepared, and how many of each stay in memory. */
enum class Look(val role: Role?, val kept: Int) {
    HERO(Role.HERO, 4),
    /** The same in a few dots. Drawn large, they are the portrait behind frosted glass. */
    MIST(Role.HERO, 6),
    SLIDE(Role.SLIDE, 8),
    COVER(Role.COVER, 72),
    /** A slide at a quarter of its size, for the strip of pages. */
    PAGE(Role.SLIDE, 60),
    /** A face alone, in the colours of its cover. */
    FACE(Role.FACE, 40),

    /** A saint's cover with everything on it, large and small, and its words alone. These go by the saint's id. */
    CARD(null, 14),
    SMALL(null, 64),
    WORDS(null, 8),

    /** The square code of an address, to take away on a phone. */
    CODE(null, 6)
}

/**
 * Pictures, ready to draw. Everything is decoded away from the main thread; until a picture is
 * ready, [get] returns null and the caller draws what it already has. Main thread only.
 */
class Images(private val library: Library) {
    /** The covers of the archive on the screen. Set together with it. */
    @Volatile var covers: Covers? = null

    private class Load(val look: Look, val src: String, val order: Long, val urgent: Boolean, val run: (Load) -> Unit) : Runnable, Comparable<Load> {
        @Volatile var wantedAt = System.nanoTime()

        override fun run() = run(this)

        override fun compareTo(other: Load): Int = when {
            urgent != other.urgent -> if (urgent) -1 else 1
            // Newest first: what the visitor looks at now matters more than what scrolled by.
            else -> other.order.compareTo(order)
        }
    }

    private val main = Handler(Looper.getMainLooper())
    private val ready = Look.entries.associateWith { LinkedHashMap<String, Bitmap>(32, 0.75f, true) }
    private val loading = HashMap<String, Load>()
    private val missing = HashSet<String>()
    private var orders = 0L

    @Suppress("UNCHECKED_CAST")
    private val workers = ThreadPoolExecutor(WORKERS, WORKERS, 1, TimeUnit.SECONDS, PriorityBlockingQueue<Load>() as PriorityBlockingQueue<Runnable>) { task ->
        Thread({
            // A touch below the drawing thread, without falling into the group Android starves.
            Process.setThreadPriority(Process.THREAD_PRIORITY_DEFAULT + 2 * Process.THREAD_PRIORITY_LESS_FAVORABLE)
            task.run()
        }, "pictures")
    }

    /**
     * The picture if it is ready. Otherwise it starts loading; the stage draws again when it arrives.
     * [src] is the public path of a picture, or a saint's id for a cover.
     */
    fun get(look: Look, src: String?, urgent: Boolean = false): Bitmap? {
        if (src == null) return null
        ready.getValue(look)[src]?.let { return it }
        val key = look.name + src
        if (key in missing) return null
        val running = loading[key]
        if (running != null) {
            running.wantedAt = System.nanoTime()
            if (!urgent || running.urgent) return null
            workers.queue.remove(running)
        }
        val load = Load(look, src, orders++, urgent, ::load)
        loading[key] = load
        workers.execute(load)
        return null
    }

    fun peek(look: Look, src: String?): Bitmap? = if (src == null) null else ready.getValue(look)[src]

    /** Forgets everything, for example when new content has been imported. */
    fun clear() {
        ready.values.forEach { it.clear() }
        missing.clear()
    }

    /** Forgets the printed covers of these saints, because something else is to be written on them. */
    fun reprint(ids: List<String>) {
        for (look in Look.entries) if (look.role == null && look != Look.CODE) for (id in ids) {
            ready.getValue(look).remove(id)
            loading.remove(look.name + id)?.let { workers.queue.remove(it) }
        }
    }

    fun trim() {
        Look.entries.forEach { look -> trim(ready.getValue(look), look.kept / 2) }
    }

    private fun load(load: Load) {
        val key = load.look.name + load.src
        // Scrolled past before its turn came. Whoever still wants it asks again.
        if (!load.urgent && System.nanoTime() - load.wantedAt > STALE) {
            main.post { if (loading[key] === load) loading.remove(key) }
            return
        }
        val bitmap = runCatching { decode(load.look, load.src) }.getOrNull()
        main.post {
            // Somebody asked again since, or it was printed in another language.
            if (loading[key] !== load) return@post
            loading.remove(key)
            if (bitmap == null) missing.add(key) else {
                val kept = ready.getValue(load.look)
                kept[load.src] = bitmap
                trim(kept, load.look.kept)
                Frame.wake()
            }
        }
    }

    private fun trim(kept: LinkedHashMap<String, Bitmap>, limit: Int) {
        val oldest = kept.entries.iterator()
        while (kept.size > limit && oldest.hasNext()) {
            oldest.next()
            oldest.remove()
        }
    }

    private fun decode(look: Look, src: String): Bitmap? {
        val role = look.role ?: return if (look == Look.CODE) Qr.print(src) else covers?.print(look, src)?.let(::settle)
        val options = BitmapFactory.Options()
        if (look == Look.PAGE) options.inSampleSize = 4
        if (look == Look.MIST) options.inSampleSize = 32
        if (HARDWARE) options.inPreferredConfig = Bitmap.Config.HARDWARE
        return library.open(fileOf(role, src))?.use { BitmapFactory.decodeStream(it, null, options) }?.also { it.prepareToDraw() }
    }

    /** Moves a printed cover into the graphics memory, so drawing it for the first time costs no more than later. */
    private fun settle(cover: Bitmap): Bitmap {
        val moved = if (HARDWARE && cover.config == Bitmap.Config.ARGB_8888) cover.copy(Bitmap.Config.HARDWARE, false) else null
        if (moved != null) cover.recycle()
        return (moved ?: cover).also { it.prepareToDraw() }
    }

    companion object {
        /** From Android 9 pictures can go straight to the graphics memory from a background thread. */
        val HARDWARE = Build.VERSION.SDK_INT >= 28
        private const val STALE = 600_000_000L
        private val WORKERS = (Runtime.getRuntime().availableProcessors() - 2).coerceIn(1, 3)
    }
}
