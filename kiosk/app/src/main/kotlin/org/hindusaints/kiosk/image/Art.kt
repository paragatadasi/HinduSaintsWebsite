package org.hindusaints.kiosk.image

import android.content.res.AssetManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Shader
import android.os.Build
import org.hindusaints.kiosk.core.Json
import org.hindusaints.kiosk.core.asMap
import org.hindusaints.kiosk.core.asNumber

/** The paintings behind everything. Loaded once, kept for good. */
class Art(private val assets: AssetManager) {
    @Volatile var river: Bitmap? = null
        private set
    @Volatile var sky: Bitmap? = null
        private set
    @Volatile var moon: Bitmap? = null
        private set
    @Volatile var halo: Bitmap? = null
        private set
    @Volatile var india: Bitmap? = null
        private set
    @Volatile var emblem: Bitmap? = null
        private set
    @Volatile var map = MapFrame(1080f, 952f, 1.6756f, -64.8f, -56.9f)
        private set

    /** Soft round light, tinted and scaled wherever something glows. */
    val glow: Bitmap = Bitmap.createBitmap(256, 256, Bitmap.Config.ARGB_8888).also { bitmap ->
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.DITHER_FLAG)
        paint.shader = RadialGradient(128f, 128f, 128f, intArrayOf(0xFFFFE2A6.toInt(), 0x9EFFC766.toInt(), 0x3DF1B545, 0x00F1B545), floatArrayOf(0f, 0.2f, 0.5f, 1f), Shader.TileMode.CLAMP)
        Canvas(bitmap).drawCircle(128f, 128f, 128f, paint)
    }

    /** In the order the visitor sees them. */
    fun load() {
        river = read("river.jpg")
        emblem = read("emblem.webp")
        sky = read("sky.jpg")
        moon = read("moon.webp")
        halo = read("halo.webp")
        india = read("india.webp")
        runCatching {
            val frame = Json.parse(assets.open("art/map.json").use { it.readBytes().decodeToString() }).asMap()
            fun number(name: String) = frame[name].asNumber()!!
            map = MapFrame(number("width"), number("height"), number("scale"), number("offsetX"), number("offsetY"))
        }
    }

    /** The emblem for painting into other pictures, which hardware bitmaps do not allow. */
    fun readEmblem(): Bitmap? = read("emblem.webp", hardware = false)

    private fun read(name: String, hardware: Boolean = Images.HARDWARE): Bitmap? = runCatching {
        val options = BitmapFactory.Options()
        if (hardware && Build.VERSION.SDK_INT >= 28) options.inPreferredConfig = Bitmap.Config.HARDWARE
        assets.open("art/$name").use { BitmapFactory.decodeStream(it, null, options) }?.also { it.prepareToDraw() }
    }.getOrNull()
}

/** Places a coordinate on the engraved map, with the projection the website uses for its own. */
class MapFrame(val width: Float, val height: Float, private val scale: Float, private val offsetX: Float, private val offsetY: Float) {
    fun x(longitude: Float) = (40f + (longitude - 67.5f) / 30.5f * 640f) * scale + offsetX
    fun y(latitude: Float) = (40f + (37.6f - latitude) / 31.6f * 560f) * scale + offsetY
}
