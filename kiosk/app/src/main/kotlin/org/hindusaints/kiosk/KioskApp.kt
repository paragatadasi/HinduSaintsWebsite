package org.hindusaints.kiosk

import android.app.Application
import android.os.Handler
import android.os.Looper
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Library
import org.hindusaints.kiosk.content.Sync
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.image.Art
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Covers
import org.hindusaints.kiosk.image.Images
import org.hindusaints.kiosk.system.Rescue
import org.hindusaints.kiosk.system.Settings
import kotlin.concurrent.thread

/** What lives as long as the app: the archive, its pictures and the link to the website. */
class KioskApp : Application() {
    lateinit var settings: Settings
        private set
    lateinit var library: Library
        private set
    lateinit var images: Images
        private set
    lateinit var art: Art
        private set
    lateinit var sync: Sync
        private set

    /** The archive on the screen. */
    var shown: Archive? = null

    private val main = Handler(Looper.getMainLooper())

    class Loaded(val archive: Archive, val atlas: Atlas, val covers: Covers, val site: String)

    override fun onCreate() {
        super.onCreate()
        Type.load(assets)
        settings = Settings(this)
        Words.load(this, settings.language)
        library = Library(this)
        if (!BuildConfig.DEBUG) Thread.setDefaultUncaughtExceptionHandler(Rescue(this, library))
        images = Images(library)
        art = Art(assets, fine = resources.displayMetrics.widthPixels > 1400)
        sync = Sync(this, library, settings)
        thread(name = "art") {
            art.load()
            main.post { Frame.wake() }
        }
    }

    /** Reads the archive away from the main thread. Gives null when there is none on the tablet. */
    fun load(then: (Loaded?) -> Unit) {
        thread(name = "archive") {
            val archive = library.archive()
            // A website that does not know its own public address would send phones nowhere.
            val site = archive?.site?.takeIf { it.startsWith("https://") } ?: settings.server
            val loaded = archive?.let {
                val atlas = Atlas.build(it, library)
                Loaded(it, atlas, Covers(it, library, atlas.prints, library.faces()), site)
            }
            main.post { then(loaded) }
        }
    }
}
