package org.hindusaints.kiosk.image

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Rect
import android.media.ExifInterface
import android.media.FaceDetector
import org.hindusaints.kiosk.content.Unusable
import org.hindusaints.kiosk.core.Palette
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.OutputStream
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** A rectangle inside a picture, in its own pixels. */
class Crop(val left: Int, val top: Int, val width: Int, val height: Int)

/** The middle of a face and its size, in pixels. */
class Face(val x: Float, val y: Float, val size: Float)

/** How pictures are cut. The rules and sizes are those of kiosk/content/build-pack.mts. */
object Cutting {
    const val HERO_WIDE = 1080
    const val HERO_HIGH = 1350
    const val FACE = 200
    const val COVER_WIDE = 336
    const val COVER_HIGH = 420
    const val SLIDE_WIDE = 1080

    /** A square around the face. Without one, the full width around the focal point, so nobody loses their head. */
    fun face(face: Face?, width: Int, height: Int, focus: FloatArray): Crop {
        val smallest = min(width, height).toFloat()
        val side = if (face != null) min(face.size * 2.1f, smallest) else smallest
        val x = face?.x ?: (focus[0] / 100f * width)
        val y = if (face != null) face.y + face.size * 0.05f else focus[1] / 100f * height
        return inside(x - side / 2, y - side / 2, side, side, width, height)
    }

    /** Where the round face sits inside the portrait, so one can grow into the other without a jump. */
    fun place(face: Face?, width: Int, height: Int, focus: FloatArray): FloatArray {
        val small = face(face, width, height, focus)
        val large = hero(face, width, height, focus)
        return floatArrayOf(
            (small.left - large.left) / large.width.toFloat(),
            (small.top - large.top) / large.height.toFloat(),
            small.width / large.width.toFloat(),
            small.height / large.height.toFloat()
        )
    }

    /** 4:5, with the face centred a third of the way down so eyes meet the visitor's across every saint. */
    fun hero(face: Face?, width: Int, height: Int, focus: FloatArray): Crop {
        val ratio = HERO_WIDE / HERO_HIGH.toFloat()
        val largest = min(width.toFloat(), height * ratio)
        // Come closer to small faces, but never past the point where the picture turns soft.
        val closest = min(largest, HERO_WIDE / 2.2f)
        val wide = min(largest, if (face != null) max(face.size * 3.4f, closest) else largest)
        val high = wide / ratio
        val x = face?.x ?: (focus[0] / 100f * width)
        val y = face?.y ?: (focus[1] / 100f * height)
        return inside(x - wide / 2, y - high * 0.36f, wide, high, width, height)
    }

    /** The upper part in the shape of a cover. */
    fun cover(width: Int, height: Int): Crop {
        val ratio = COVER_WIDE / COVER_HIGH.toFloat()
        val wide = min(width.toFloat(), height * ratio)
        return inside((width - wide) / 2, 0f, wide, wide / ratio, width, height)
    }

    private fun inside(left: Float, top: Float, wide: Float, high: Float, width: Int, height: Int): Crop {
        val w = floor(wide).toInt().coerceIn(1, width)
        val h = floor(high).toInt().coerceIn(1, height)
        return Crop(left.coerceIn(0f, (width - w).toFloat()).roundToInt(), top.coerceIn(0f, (height - h).toFloat()).roundToInt(), w, h)
    }

    /**
     * Android's own face detector sometimes sees a face in a hand or a fold of cloth, but rarely in
     * the same spot when it looks again. So a face counts when three of four looks agree on it.
     * [focus] is where the website's editors put the middle of the picture: the nearer, the likelier.
     */
    fun agreed(looks: List<List<Face>>, width: Int, height: Int, focus: FloatArray): Face? {
        val reach = min(width, height) / 2f
        fun weight(face: Face): Float {
            val away = hypot(face.x - focus[0] / 100f * width, face.y - focus[1] / 100f * height) / reach
            return face.size * face.size / (1f + away * away)
        }
        fun same(one: Face, other: Face) = hypot(one.x - other.x, one.y - other.y) < one.size * 0.25f && one.size / other.size in 0.75f..1.33f
        return looks.flatten().filter { face -> looks.count { look -> look.any { same(face, it) } } >= 3 }.maxByOrNull(::weight)
    }
}

/** Writes a file and waits until it is really stored, because these tablets get switched off at the wall. */
fun <Result> store(file: File, write: (OutputStream) -> Result): Result = FileOutputStream(file).use { raw ->
    val buffered = raw.buffered()
    write(buffered).also {
        buffered.flush()
        raw.fd.sync()
    }
}

/** A picture as it came from the website, ready to be cut to the sizes the screen draws. */
class Original(private val file: File) {
    private val turn = runCatching {
        when (ExifInterface(file.path).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
            ExifInterface.ORIENTATION_ROTATE_90 -> 90
            ExifInterface.ORIENTATION_ROTATE_180 -> 180
            ExifInterface.ORIENTATION_ROTATE_270 -> 270
            else -> 0
        }
    }.getOrDefault(0)
    private val storedWide: Int
    private val storedHigh: Int

    init {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.path, bounds)
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) throw Unusable()
        storedWide = bounds.outWidth
        storedHigh = bounds.outHeight
    }

    val width get() = if (turn % 180 == 0) storedWide else storedHigh
    val height get() = if (turn % 180 == 0) storedHigh else storedWide

    fun slide(target: File) = write(Crop(0, 0, width, height), Cutting.SLIDE_WIDE, (Cutting.SLIDE_WIDE * height / width.toFloat()).roundToInt().coerceAtLeast(1), 82, target)
    fun cover(target: File) = write(Cutting.cover(width, height), Cutting.COVER_WIDE, Cutting.COVER_HIGH, 82, target)
    fun face(face: Face?, focus: FloatArray, target: File) = write(Cutting.face(face, width, height, focus), Cutting.FACE, Cutting.FACE, 88, target)
    fun hero(face: Face?, focus: FloatArray, target: File) = write(Cutting.hero(face, width, height, focus), Cutting.HERO_WIDE, Cutting.HERO_HIGH, 84, target)

    /** Looks for the saint's face: at two sizes, each time also in the mirror. */
    fun findFace(focus: FloatArray): Face? {
        val picture = read(max(width, height) / 640f)
        val looks = listOf(640f to false, 640f to true, 420f to false, 420f to true).map { (longest, mirrored) ->
            val scale = longest / max(width, height)
            // The detector insists on an even width and on 16-bit colour.
            val wide = (width * scale).roundToInt().coerceAtLeast(2) and 1.inv()
            val high = (height * scale).roundToInt().coerceAtLeast(2)
            val small = Bitmap.createBitmap(wide, high, Bitmap.Config.RGB_565)
            Canvas(small).apply {
                if (mirrored) scale(-1f, 1f, wide / 2f, 0f)
                drawBitmap(picture, null, Rect(0, 0, wide, high), SMOOTH)
            }
            val found = arrayOfNulls<FaceDetector.Face>(6)
            val count = FaceDetector(wide, high, found.size).findFaces(small, found)
            small.recycle()
            val middle = android.graphics.PointF()
            found.take(count).filterNotNull().filter { it.eyesDistance() >= wide * 0.04f }.map {
                it.getMidPoint(middle)
                val x = if (mirrored) wide - middle.x else middle.x
                // Measured on the archive's own portraits: a face is 2.5 times as large as the eyes are apart.
                Face(x / scale, (middle.y + it.eyesDistance() * 0.55f) / scale, it.eyesDistance() * 2.51f / scale)
            }
        }
        picture.recycle()
        return Cutting.agreed(looks, width, height, focus)
    }

    private fun write(crop: Crop, wide: Int, high: Int, quality: Int, target: File) {
        val shrink = crop.width / wide.toFloat()
        val picture = read(shrink)
        val scale = picture.width / width.toFloat()
        val made = Bitmap.createBitmap(wide, high, Bitmap.Config.ARGB_8888)
        val source = Rect((crop.left * scale).roundToInt(), (crop.top * scale).roundToInt(), ((crop.left + crop.width) * scale).roundToInt(), ((crop.top + crop.height) * scale).roundToInt())
        Canvas(made).apply {
            drawColor(Palette.NIGHT)
            drawBitmap(picture, source, Rect(0, 0, wide, high), SMOOTH)
        }
        picture.recycle()
        target.parentFile?.mkdirs()
        val part = File(target.path + ".part")
        val written = store(part) { made.compress(Bitmap.CompressFormat.JPEG, quality, it) }
        made.recycle()
        if (!written || !part.renameTo(target)) throw IOException("Could not store ${target.name}")
    }

    /** The whole picture, upright, at least as large as needed when it is then shrunk by [shrink]. */
    private fun read(shrink: Float): Bitmap {
        val options = BitmapFactory.Options()
        options.inSampleSize = 1
        while (options.inSampleSize * 2 <= shrink || storedWide / options.inSampleSize.toLong() * (storedHigh / options.inSampleSize) > MOST_PIXELS) options.inSampleSize *= 2
        val picture = BitmapFactory.decodeFile(file.path, options) ?: throw Unusable()
        if (turn == 0) return picture
        val upright = Bitmap.createBitmap(picture, 0, 0, picture.width, picture.height, Matrix().apply { postRotate(turn.toFloat()) }, true)
        picture.recycle()
        return upright
    }

    private companion object {
        /** 16 megapixels take 64 MB, which a small tablet can still spare. */
        const val MOST_PIXELS = 16_000_000L
        val SMOOTH = Paint(Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG)
    }
}
