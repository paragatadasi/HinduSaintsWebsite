package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.text.TextUtils
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Area
import org.hindusaints.kiosk.content.Museum
import org.hindusaints.kiosk.content.Region
import org.hindusaints.kiosk.content.Vitrine
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.core.drawTextCentred
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.follow
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

/**
 * The rooms around the tablet, seen from above. A finger on the plan opens the nearest vitrine, a finger on
 * a name a whole region, and their saints come out of the vitrines as covers at hand height.
 */
class Rooms(gallery: Gallery, private val museum: Museum) : Arrangement(gallery) {
    private val tray = Tray(gallery)
    private val across = (Screen.WIDTH - 2 * Screen.EDGE) / museum.columns
    private val down get() = min(across * 0.62f, (tray.top - WORDS - TOP) / museum.rows)

    private val homes = arrayOfNulls<Vitrine>(saints.size)
    private var region: Region? = null
    private var vitrine: Vitrine? = null
    private var name: TextBlock? = null
    private var caption = ""

    /** Who else is in the vitrine, shortened to a column. They have no page, so they are words and not covers. */
    private var others = emptyList<String>()
    private val also = Type.italic(25f)
    private val person = Type.serif(27f)

    /** How strongly each vitrine is printed, and how red it is. */
    private val strength = FloatArray(museum.vitrines.size)
    private val glow = FloatArray(museum.vitrines.size)

    private val title by spoken { Words.heading(R.string.museum_title) }
    private val hint = Type.serif(29f)
    private val upright = Type.serif(31f)
    private val leaning = Type.italic(31f)
    private val small = Type.italic(25f)
    private val number = Type.serif(24f)
    private val note = Type.italic(31f)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val area = RectF()

    init {
        for (vitrine in museum.vitrines) for (saint in vitrine.saints) homes[saint.index] = homes[saint.index] ?: vitrine
    }

    /** Everybody starts where they are standing: at the region nearest to the tablet, which comes first. */
    override fun begin() {
        vitrine = null
        region = null
        choose(museum.regions.first(), null, animate = false)
        for (each in museum.vitrines) {
            strength[each.index] = wanted(each)
            glow[each.index] = 0f
        }
    }

    override fun speak() = describe()

    private fun choose(region: Region?, vitrine: Vitrine?, animate: Boolean = true) {
        if (region === this.region && vitrine === this.vitrine) return
        this.region = region
        this.vitrine = vitrine
        val shown = vitrine?.saints ?: region?.saints.orEmpty()
        others = vitrine?.others.orEmpty().map { TextUtils.ellipsize(it, person, COLUMN - 30f, TextUtils.TruncateAt.END).toString() }
        val columns = (others.size + LINES - 1) / LINES
        tray.show(shown.map { it.index }.distinct(), animate, if (columns == 0) 0f else columns * COLUMN + if (shown.isEmpty()) 0f else 30f)
        describe()
        if (animate) gallery.stage.tick(vitrine?.index ?: (museum.vitrines.size + (region?.index ?: 0)))
        Frame.wake()
    }

    private fun describe() {
        val vitrine = vitrine
        val region = region
        val numbered = vitrine?.let { Words[R.string.vitrine, it.number] }
        name = fittingText(vitrine?.title ?: region?.name ?: numbered.orEmpty(), Screen.WIDTH - 2 * Screen.EDGE, 58f, 38f, 2, spacing = 1.04f) { Type.serif(it) }
        val count = vitrine?.everybody ?: region?.vitrines.orEmpty().sumOf { it.everybody }
        caption = listOfNotNull(
            numbered ?: region?.let { Words.count(R.plurals.vitrines, it.vitrines.size) },
            region?.name?.takeIf { vitrine?.title != null },
            Words.count(R.plurals.saints, count).takeIf { count > 0 }
        ).joinToString("  ·  ")
    }

    private fun wanted(vitrine: Vitrine) = if (vitrine.region != null && vitrine.region === region) 1f else 0f

    override fun step() {
        tray.step()
        var busy = false
        for (each in museum.vitrines) {
            busy = near(strength, each.index, wanted(each)) or busy
            busy = near(glow, each.index, if (each === vitrine) 1f else 0f) or busy
        }
        if (busy) Frame.wake()
    }

    private fun near(values: FloatArray, index: Int, target: Float): Boolean {
        val left = target - values[index]
        if (abs(left) < 0.005f) values[index] = target else values[index] += left * follow(20f)
        return left != 0f
    }

    override fun place(saint: Int, spot: Spot) {
        if (tray.place(saint, spot)) return
        val home = homes[saint] ?: return rest(spot)
        lay(home.area)
        spot.set(area.centerX(), area.centerY(), 26f, 0f)
    }

    private fun lay(part: Area) = area.set(Screen.EDGE + part.left * across, TOP + part.top * down, Screen.EDGE + (part.left + part.wide) * across, TOP + (part.top + part.high) * down)

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        title.draw(canvas, Screen.EDGE, 142f, alpha)
        val how = Words[R.string.museum_hint]
        canvas.drawText(how, Screen.EDGE + 2f, 190f, hint.fit(how, Screen.WIDTH - 2 * Screen.EDGE, 29f).apply { color = Palette.SOFT.withAlpha(alpha) })
        for (mark in museum.landmarks) drawLandmark(canvas, if (mark.here) Words[R.string.you_are_here] else mark.name, mark.area, mark.here, alpha)
        for (each in museum.vitrines) {
            lay(each.area)
            area.inset(2.5f, 2.5f)
            val strong = max(strength[each.index], glow[each.index])
            paint.color = tint(each.region).withAlpha(alpha * (0.17f + 0.83f * strong))
            canvas.drawRect(area, paint)
            if (glow[each.index] > 0f) {
                paint.color = Palette.SUN.withAlpha(alpha * glow[each.index])
                canvas.drawRect(area, paint)
            }
            number.color = (if (strong > 0.5f) Palette.CREAM else Palette.INK).withAlpha(alpha * if (strong > 0.5f) 1f else 0.62f)
            canvas.drawTextCentred(each.number, area.centerX(), area.centerY() + 8.5f, number)
        }
        lay(museum.names)
        val left = area.left
        val top = area.top
        val pitch = area.height() / museum.regions.size
        for (each in museum.regions) {
            val middle = top + (each.index + 0.5f) * pitch
            val on = each === region
            paint.color = tint(each).withAlpha(alpha * if (on) 1f else 0.6f)
            canvas.drawRect(left, middle - 9f, left + 18f, middle + 9f, paint)
            canvas.drawText(each.name, left + 32f, middle + 10f, (if (on) leaning else upright).apply { color = (if (on) Palette.CLAY else Palette.INK).withAlpha(alpha) })
        }
        name?.let {
            it.draw(canvas, Screen.EDGE, tray.top - 24f - it.height, alpha)
            canvas.drawText(caption, Screen.EDGE + 2f, tray.top - 38f - it.height, note.fit(caption, Screen.WIDTH - 2 * Screen.EDGE, 31f).apply { color = Palette.CLAY.withAlpha(alpha) })
        }
        drawOthers(canvas, alpha)
    }

    private fun drawOthers(canvas: Canvas, alpha: Float) {
        if (others.isEmpty()) return
        val covers = vitrine?.saints?.isNotEmpty() == true
        val left = tray.end + if (covers) 14f else 0f
        if (left > Screen.WIDTH) return
        if (covers) {
            paint.color = Palette.LINE.withAlpha(alpha)
            canvas.drawRect(left - 14f, tray.top, left - 12.4f, tray.top + LINES * LINE + 46f, paint)
        }
        val who = Words[if (covers) R.string.also_here else R.string.only_here]
        canvas.drawText(who, left + if (covers) 10f else 0f, tray.top + 24f, also.apply { color = Palette.CLAY.withAlpha(alpha) })
        person.color = Palette.SOFT.withAlpha(alpha)
        others.forEachIndexed { index, name ->
            val x = left + index / LINES * COLUMN + if (covers) 10f else 0f
            if (x < Screen.WIDTH && x > -COLUMN) canvas.drawText(name, x, tray.top + 66f + index % LINES * LINE, person)
        }
    }

    private fun drawLandmark(canvas: Canvas, name: String, part: Area, here: Boolean, alpha: Float) {
        lay(part)
        if (here) {
            paint.color = Palette.SUN.withAlpha(alpha)
            val left = area.centerX() - (small.measureText(name) + 30f) / 2
            canvas.drawCircle(left + 9f, area.centerY(), 9f, paint)
            canvas.drawText(name, left + 30f, area.centerY() + 8f, small.apply { color = Palette.CLAY.withAlpha(alpha) })
        } else canvas.drawTextCentred(name, area.centerX(), area.centerY() + 8f, small.apply { color = Palette.SOFT.withAlpha(alpha) })
    }

    private fun tint(region: Region?) = if (region == null) Palette.SOFT else Palette.REGIONS[region.index % Palette.REGIONS.size]

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.waysTop) return null
        if (y > tray.top - 20f) return tray.grip(x)
        lay(museum.names)
        if (area.contains(x, y)) {
            val pitch = area.height() / museum.regions.size
            val touched = museum.regions[((y - area.top) / pitch).toInt().coerceIn(museum.regions.indices)]
            area.set(area.left - 14f, area.top + touched.index * pitch, Screen.WIDTH, area.top + (touched.index + 1) * pitch)
            return gallery.stage.ripples.on(area, x, y, grip = object : Grip() {
                override fun tap(x: Float, y: Float) = choose(touched, null)
            })
        }
        if (y < TOP - 20f || y > TOP + museum.rows * down + 20f) return null
        return object : Grip() {
            init {
                nearest(x, y)
            }

            override fun drag(x: Float, y: Float, dx: Float, dy: Float) = nearest(x, y)
        }
    }

    /** The vitrine under the finger, or the nearest one beside it. In the middle of a room nothing changes. */
    private fun nearest(x: Float, y: Float) {
        var closest = REACH
        var found: Vitrine? = null
        for (each in museum.vitrines) {
            lay(each.area)
            val distance = hypot(max(0f, max(area.left - x, x - area.right)), max(0f, max(area.top - y, y - area.bottom)))
            if (distance < closest) {
                closest = distance
                found = each
            }
        }
        found?.let { choose(it.region, it) }
    }

    private companion object {
        const val TOP = 226f

        /** Room for the name of what is chosen, between the plan and the covers. */
        const val WORDS = 184f
        const val REACH = 44f

        /** The names of those without a page stand in columns of this width. */
        const val COLUMN = 420f
        const val LINES = 5
        const val LINE = 42f
    }
}
