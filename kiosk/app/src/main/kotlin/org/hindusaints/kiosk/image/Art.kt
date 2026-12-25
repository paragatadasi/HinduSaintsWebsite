package org.hindusaints.kiosk.image

import android.content.res.AssetManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import org.hindusaints.kiosk.core.Json
import org.hindusaints.kiosk.core.asList
import org.hindusaints.kiosk.core.asMap
import org.hindusaints.kiosk.core.asNumber

/** The few pictures that belong to the app itself. Loaded once, kept for good. */
class Art(private val assets: AssetManager, private val fine: Boolean) {
    /** The red sun, with the wear of an old print. */
    @Volatile var sun: Bitmap? = null
        private set
    @Volatile var india: Bitmap? = null
        private set
    @Volatile var emblem: Bitmap? = null
        private set
    /** A figure sitting in a cave, in lines. */
    @Volatile var cave: Bitmap? = null
        private set
    @Volatile var map = MapFrame(1080f, 952f, 1.6756f, -64.8f, -56.9f)
        private set

    /** The pictures made of all the saints, and where each saint is in them: left, top and width in pixels. */
    @Volatile var mosaics: Map<String, Map<String, FloatArray>> = emptyMap()
        private set

    /** In the order the visitor sees them. */
    fun load() {
        emblem = read("emblem.webp")
        sun = read("sun.webp")
        runCatching {
            val frame = Json.parse(assets.open("art/map.json").use { it.readBytes().decodeToString() }).asMap()
            fun number(name: String) = frame[name].asNumber()!!
            map = MapFrame(number("width"), number("height"), number("scale"), number("offsetX"), number("offsetY"))
        }
        runCatching {
            val places = Json.parse(assets.open("mosaic/places.json").use { it.readBytes().decodeToString() }).asMap()
            mosaics = places.mapValues { (_, saints) -> saints.asMap().mapValues { (_, spot) -> spot.asList().map { it.asNumber()!! }.toFloatArray() } }
        }
        // The map is stored for panels with twice the usual number of pixels.
        cave = read("cave.webp")
        india = read("india.webp", if (fine) 1 else 2)
    }

    /** One of [mosaics]. It takes a moment and much memory, so it is read on another thread and never kept here. */
    fun mosaic(name: String) = read("$name.webp", folder = "mosaic")

    private fun read(name: String, shrink: Int = 1, folder: String = "art"): Bitmap? = runCatching {
        val options = BitmapFactory.Options().apply { inSampleSize = shrink }
        if (Images.HARDWARE) options.inPreferredConfig = Bitmap.Config.HARDWARE
        assets.open("$folder/$name").use { BitmapFactory.decodeStream(it, null, options) }?.also { it.prepareToDraw() }
    }.getOrNull()
}

/** Places a coordinate on the map, with the projection the website uses for its own. */
class MapFrame(val width: Float, val height: Float, private val scale: Float, private val offsetX: Float, private val offsetY: Float) {
    fun x(longitude: Float) = (40f + (longitude - 67.5f) / 30.5f * 640f) * scale + offsetX
    fun y(latitude: Float) = (40f + (37.6f - latitude) / 31.6f * 560f) * scale + offsetY
}
