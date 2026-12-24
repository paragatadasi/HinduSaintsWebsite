package org.hindusaints.kiosk

import android.app.Application
import android.os.Handler
import android.os.Looper
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Library
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.image.Art
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Images
import org.hindusaints.kiosk.sky.Names
import kotlin.concurrent.thread

/** What lives as long as the app: the archive, its pictures and the paintings. */
class KioskApp : Application() {
    lateinit var library: Library
        private set
    lateinit var images: Images
        private set
    lateinit var art: Art
        private set

    private val main = Handler(Looper.getMainLooper())

    class Loaded(val archive: Archive, val atlas: Atlas, val names: Names, val faces: Map<String, FloatArray>)

    override fun onCreate() {
        super.onCreate()
        Type.load(assets)
        library = Library(this)
        images = Images(library)
        art = Art(assets)
        thread(name = "paintings") {
            art.load()
            main.post { Frame.wake() }
        }
    }

    /** Reads the archive away from the main thread. Gives null when there is none on the tablet. */
    fun load(then: (Loaded?) -> Unit) {
        thread(name = "archive") {
            val archive = library.archive()
            val loaded = archive?.let { Loaded(it, Atlas.build(it, library), Names.write(it), library.faces()) }
            main.post { then(loaded) }
        }
    }
}
