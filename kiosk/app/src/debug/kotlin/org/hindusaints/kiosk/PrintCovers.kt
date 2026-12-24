package org.hindusaints.kiosk

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import org.hindusaints.kiosk.image.Covers
import org.hindusaints.kiosk.image.Look
import java.io.File
import kotlin.concurrent.thread

/**
 * Prints the covers of all saints into files, to look at them side by side. Only in builds for development:
 * adb shell am broadcast -n org.hindusaints.kiosk/.PrintCovers
 */
class PrintCovers : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val app = context.applicationContext as KioskApp
        val folder = File(app.filesDir, "covers").apply { deleteRecursively(); mkdirs() }
        app.load { loaded ->
            thread {
                for (saint in loaded?.archive?.saints.orEmpty()) loaded?.covers?.print(Look.SMALL, saint.id)?.let { cover ->
                    val file = File(folder, "%03d %s %s.jpg".format(saint.index, loaded.covers[saint].ground.name.lowercase(), saint.id))
                    val inner = Bitmap.createBitmap(cover, Covers.BORDER, Covers.BORDER, cover.width - 2 * Covers.BORDER, cover.height - 2 * Covers.BORDER)
                    file.outputStream().use { inner.compress(Bitmap.CompressFormat.JPEG, 92, it) }
                }
                File(folder, "done").createNewFile()
            }
        }
    }
}
