package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.text.TextUtils
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Area
import org.hindusaints.kiosk.content.Landmark
import org.hindusaints.kiosk.content.Museum
import org.hindusaints.kiosk.content.Region
import org.hindusaints.kiosk.content.Site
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
 * The rooms around the tablet, seen from above, and beside them the map of India. A finger on the plan opens
 * the nearest vitrine, a finger on a name a whole region. Their saints come out of the vitrines as covers at
 * hand height, and the towns behind them light up on the map.
 */
class Rooms(gallery: Gallery, private val museum: Museum) : Arrangement(gallery) {
    private val tray = Tray(gallery)

    /** The side of a square on the plan. */
    private val cell get() = min(PLAN / museum.columns, (tray.top - WORDS - TOP) / museum.rows)

    private val india = gallery.stage.art.map
    private val scale = MAP / india.width
    private val legendTop = TOP + india.height * scale + 54f
    private val pitch get() = min(47f, (tray.top - WORDS - legendTop) / museum.regions.size)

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

    /** The same for the towns, and the names of those that belong to the chosen vitrine. */
    private val light = FloatArray(museum.sites.size)
    private var labels = emptyList<Label>()
    private var named = 1f

    private class Label(val text: String, val x: Float, val y: Float, val fromX: Float, val fromY: Float, val toX: Float)

    private val title by spoken { Words.heading(R.string.museum_title) }
    private val upright = Type.serif(29f)
    private val leaning = Type.italic(29f)
    private val small = Type.italic(24f)
    private val number = Type.serif(20f)
    private val town = Type.italic(23f)
    private val picture = Paint(Paint.FILTER_BITMAP_FLAG)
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
        for (site in museum.sites) light[site.index] = wanted(site)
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
        labels = name(vitrine?.sites.orEmpty())
        named = if (animate) 0f else 1f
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

    private fun wanted(site: Site) = if (site in (vitrine?.sites ?: region?.sites.orEmpty())) 1f else 0f

    override fun step() {
        tray.step()
        var busy = false
        for (each in museum.vitrines) {
            busy = near(strength, each.index, wanted(each)) or busy
            busy = near(glow, each.index, if (each === vitrine) 1f else 0f) or busy
        }
        for (site in museum.sites) busy = near(light, site.index, wanted(site)) or busy
        if (named < 1f) {
            named = min(1f, named + (1.02f - named) * follow(11f))
            busy = true
        }
        if (busy) Frame.wake()
    }

    private fun x(site: Site) = MAP_LEFT + india.x(site.longitude) * scale
    private fun y(site: Site) = TOP + india.y(site.latitude) * scale

    /** Names beside their towns, none on top of another. Towns that share a spot at this size share a line. */
    private fun name(sites: List<Site>): List<Label> {
        val spots = ArrayList<MutableList<Site>>()
        for (site in sites.sortedBy { y(it) }) (spots.firstOrNull { hypot(x(it[0]) - x(site), y(it[0]) - y(site)) < 11f } ?: ArrayList<Site>().also { spots += it }).add(site)
        val taken = spots.mapTo(ArrayList()) { RectF(x(it[0]) - 9f, y(it[0]) - 9f, x(it[0]) + 9f, y(it[0]) + 9f) }
        val lines = spots.flatMap { spot ->
            spot.chunked(2).flatMap { pair ->
                val both = pair.joinToString(" · ") { it.name }
                if (town.measureText(both) < PAIR) listOf(spot[0] to both) else pair.map { it to it.name }
            }
        }
        return lines.sortedBy { y(it.first) }.map { (site, text) ->
            val wide = town.measureText(text)
            // A name goes to the side where no other town is, or it would seem to belong to that one.
            fun crowded(right: Boolean) = sites.any { it !== site && (x(it) > x(site)) == right && abs(x(it) - x(site)) < 60f && abs(y(it) - y(site)) < 18f }
            val places = (0..14).flatMap { step -> listOf(step * 12f, -step * 12f) }.flatMap { away -> listOf(true, false).map { right -> right to away } }
                .sortedBy { (right, away) -> abs(away) + if (crowded(right)) 50f else 0f }
            val fits = places.map { (right, away) ->
                val left = if (right) x(site) + 17f else x(site) - 17f - wide
                RectF(left, y(site) + away - 13f, left + wide, y(site) + away + 13f)
            }.filter { it.left > MAP_LEFT - 40f && it.right < Screen.WIDTH - 24f && it.top > TOP - 10f && it.bottom < legendTop - 24f }
            val box = fits.firstOrNull { box -> taken.none { RectF.intersects(it, box) } } ?: fits.firstOrNull() ?: RectF(MAP_LEFT, y(site) - 13f, MAP_LEFT + wide, y(site) + 13f)
            taken += box
            Label(text, box.left, box.bottom - 5f, x(site), y(site), if (box.left > x(site)) box.left - 4f else box.right + 4f)
        }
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
        spot.set(area.centerX(), area.centerY(), 22f, 0f)
    }

    private fun lay(part: Area) = area.set(Screen.EDGE + part.left * cell, TOP + part.top * cell, Screen.EDGE + (part.left + part.wide) * cell, TOP + (part.top + part.high) * cell)

    override fun under(canvas: Canvas) {
        val alpha = shown.value
        if (alpha <= 0.004f) return
        title.draw(canvas, Screen.EDGE, 142f, alpha)
        for (mark in museum.landmarks) drawLandmark(canvas, mark, alpha)
        drawMap(canvas, alpha)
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
            canvas.drawTextCentred(each.number, area.centerX(), area.centerY() + 7f, number)
        }
        val left = LEGEND_LEFT
        for (each in museum.regions) {
            val middle = legendTop + (each.index + 0.5f) * pitch
            val on = each === region
            paint.color = tint(each).withAlpha(alpha * if (on) 1f else 0.6f)
            canvas.drawRect(left, middle - 8f, left + 16f, middle + 8f, paint)
            canvas.drawText(each.name, left + 34f, middle + 9.5f, (if (on) leaning else upright).apply { color = (if (on) Palette.CLAY else Palette.INK).withAlpha(alpha) })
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

    private fun drawMap(canvas: Canvas, alpha: Float) {
        gallery.stage.art.india?.let {
            picture.alpha = (255 * alpha).toInt()
            area.set(MAP_LEFT, TOP, MAP_LEFT + MAP, TOP + india.height * scale)
            canvas.drawBitmap(it, null, area, picture)
        }
        for (site in museum.sites) {
            val on = light[site.index]
            paint.color = Palette.SOFT.withAlpha(alpha * 0.34f * (1f - on))
            canvas.drawCircle(x(site), y(site), 2.6f, paint)
            if (on <= 0f) continue
            val color = if (vitrine != null) Palette.SUN else tint(region)
            paint.color = color.withAlpha(alpha * on * 0.18f)
            canvas.drawCircle(x(site), y(site), 13f * on, paint)
            paint.color = color.withAlpha(alpha * on)
            canvas.drawCircle(x(site), y(site), 5.4f * on, paint)
        }
        val seen = alpha * named.coerceIn(0f, 1f)
        for (label in labels) {
            if (abs(label.y - 8f - label.fromY) > 14f) {
                paint.color = Palette.CLAY.withAlpha(seen * 0.5f)
                paint.strokeWidth = 1.4f
                canvas.drawLine(label.fromX, label.fromY, label.toX, label.y - 8f, paint)
            }
            canvas.drawText(label.text, label.x, label.y, town.apply { color = Palette.INK.withAlpha(seen) })
        }
    }

    private fun drawLandmark(canvas: Canvas, mark: Landmark, alpha: Float) {
        lay(mark.area)
        if (mark.here) {
            val name = Words[R.string.you_are_here]
            paint.color = Palette.SUN.withAlpha(alpha)
            canvas.drawCircle(area.left + 8f, area.centerY(), 8f, paint)
            canvas.drawText(name, area.left + 26f, area.centerY() + 8f, small.fit(name, area.width() - 26f, 24f).apply { color = Palette.CLAY.withAlpha(alpha) })
            return
        }
        val drawing = gallery.stage.art.cave?.takeIf { mark.cave }
        small.color = Palette.SOFT.withAlpha(alpha)
        if (drawing == null) return canvas.drawTextCentred(mark.name, area.centerX(), area.centerY() + 8f, small.fit(mark.name, area.width(), 24f))
        picture.alpha = (255 * alpha).toInt()
        val wide = area.height() * drawing.width / drawing.height
        area.set(area.centerX() - wide / 2, area.top, area.centerX() + wide / 2, area.bottom)
        canvas.drawBitmap(drawing, null, area, picture)
    }

    private fun tint(region: Region?) = if (region == null) Palette.SOFT else Palette.REGIONS[region.index % Palette.REGIONS.size]

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.waysTop) return null
        if (y > tray.top - 20f) return tray.grip(x)
        if (x > MAP_LEFT - 20f) {
            if (y < legendTop || y > legendTop + pitch * museum.regions.size) return null
            val touched = museum.regions[((y - legendTop) / pitch).toInt().coerceIn(museum.regions.indices)]
            area.set(LEGEND_LEFT - 14f, legendTop + touched.index * pitch, Screen.WIDTH, legendTop + (touched.index + 1) * pitch)
            return gallery.stage.ripples.on(area, x, y, grip = object : Grip() {
                override fun tap(x: Float, y: Float) = choose(touched, null)
            })
        }
        if (y < TOP - 20f || y > TOP + museum.rows * cell + 20f) return null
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
        const val TOP = 200f

        /** The plan takes the left half, the map and the names of the regions the right one. */
        const val PLAN = 470f
        const val MAP_LEFT = 578f
        const val MAP = 470f
        const val LEGEND_LEFT = 612f

        /** Room for the name of what is chosen, between the plan and the covers. */
        const val WORDS = 184f
        const val REACH = 34f

        /** Two towns share a line up to this width. */
        const val PAIR = 226f

        /** The names of those without a page stand in columns of this width. */
        const val COLUMN = 420f
        const val LINES = 5
        const val LINE = 42f
    }
}
