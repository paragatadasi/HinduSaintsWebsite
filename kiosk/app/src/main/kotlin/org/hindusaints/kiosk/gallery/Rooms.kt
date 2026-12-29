package org.hindusaints.kiosk.gallery

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PathMeasure
import android.graphics.RectF
import android.text.TextUtils
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Area
import org.hindusaints.kiosk.content.Guest
import org.hindusaints.kiosk.content.Landmark
import org.hindusaints.kiosk.content.Museum
import org.hindusaints.kiosk.content.Region
import org.hindusaints.kiosk.content.Saint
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
import org.hindusaints.kiosk.core.drawTextRight
import org.hindusaints.kiosk.core.fit
import org.hindusaints.kiosk.core.fittingText
import org.hindusaints.kiosk.core.follow
import org.hindusaints.kiosk.core.ramp
import org.hindusaints.kiosk.core.spoken
import org.hindusaints.kiosk.core.withAlpha
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.stage.Stop
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

/**
 * The rooms around the tablet, seen from above, and beside them the map of India. A finger on the plan opens
 * the nearest vitrine, a finger on a name a whole region. Their saints come out of the vitrines as covers at
 * hand height, and the towns behind them light up on the map. The pilgrimage route leads through the aisles
 * from south to north, and draws the same way across India.
 */
class Rooms(gallery: Gallery, private val museum: Museum) : Arrangement(gallery) {
    private val tray = Tray(gallery)

    /** The side of a square on the plan. */
    private val cell get() = min(PLAN / museum.columns, (tray.top - WORDS - PLAN_TOP) / museum.rows)

    private val india = gallery.stage.art.map
    private val scale = MAP / india.width
    private val legendTop = TOP + india.height * scale + 54f
    private val pitch get() = min(47f, (tray.top - WORDS - legendTop) / museum.regions.size)

    private val homes = arrayOfNulls<Vitrine>(saints.size)
    private var region: Region? = null
    private var vitrine: Vitrine? = null
    private var name: TextBlock? = null
    private var caption = ""

    /** The shelf of somebody whose page led here. */
    private var shelf: String? = null

    /** Somebody without a page who was looked for by name. */
    private var guest: Guest? = null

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

    /** How far the walk has come, counted in stops. At -1 it stands at the tablet, and [walking] is false. */
    private var walking = false
    private var stop = -1
    private var walked = -1f

    /** From the last stop the way goes on into the cave, one step further than the stops. [entering] runs from 0 to 1 meanwhile. */
    private var inside = false
    private var entering = -1f
    private var entered = 0f
    private val aisles by lazy { Trail(museum.route.map { it.way }, 0f, museum.routeEnd) }
    private val journey by lazy { Trail(museum.route.map { listOf(x(it.site), y(it.site)) }, 0.13f) }
    private val part = Path()
    private val head = FloatArray(2)
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }

    /** The shortest way from the tablet to the chosen vitrine. */
    private val direct = PathMeasure()
    private var directed = false
    private val invitation = Type.italic(31f)

    /** A line through all stops, and how long it is at each of them. [bend] curves the legs a little, and [end] goes on behind the last one. */
    private class Trail(stops: List<List<Float>>, bend: Float, end: List<Float> = emptyList()) {
        private val whole = Path()
        private val marks = FloatArray(stops.size)
        private val measure = PathMeasure()

        init {
            var x = stops[0][0]
            var y = stops[0][1]
            whole.moveTo(x, y)
            stops.forEachIndexed { index, points ->
                for ((toX, toY) in points.chunked(2)) {
                    if (toX == x && toY == y) continue
                    whole.quadTo((x + toX) / 2 + (toY - y) * bend, (y + toY) / 2 - (toX - x) * bend, toX, toY)
                    x = toX
                    y = toY
                }
                measure.setPath(whole, false)
                marks[index] = measure.length
            }
            for ((toX, toY) in end.chunked(2)) whole.lineTo(toX, toY)
            measure.setPath(whole, false)
        }

        private fun length(at: Float): Float {
            if (at <= 0f) return marks[0] * (at + 1f).coerceAtLeast(0f)
            val last = marks.size - 1
            if (at > last) return marks[last] + (measure.length - marks[last]) * (at - last).coerceAtMost(1f)
            val before = at.toInt().coerceAtMost(marks.size - 1)
            return marks[before] + (marks[min(before + 1, marks.size - 1)] - marks[before]) * (at - before)
        }

        fun cut(from: Float, to: Float, into: Path) {
            into.rewind()
            measure.getSegment(length(from), length(to), into, true)
        }

        fun all(into: Path) {
            into.rewind()
            measure.getSegment(0f, measure.length, into, true)
        }

        fun point(at: Float, into: FloatArray) = measure.getPosTan(length(at), into, null)
    }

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
        leave()
        choose(museum.regions.first(), null, animate = false)
        for (each in museum.vitrines) {
            strength[each.index] = wanted(each)
            glow[each.index] = 0f
        }
        for (site in museum.sites) light[site.index] = wanted(site)
    }

    override fun speak() = describe()

    private fun choose(region: Region?, vitrine: Vitrine?, animate: Boolean = true, first: Saint? = null, guest: Guest? = null) {
        if (region === this.region && vitrine === this.vitrine) return
        this.guest = guest
        this.region = region
        this.vitrine = vitrine
        val shown = listOfNotNull(first) + (vitrine?.saints ?: region?.saints.orEmpty())
        shelf = first?.let { vitrine?.shelves?.get(it) }
        lead(vitrine.takeIf { !walking || aside })
        others = (listOfNotNull(guest?.name) + vitrine?.others.orEmpty().filter { it != guest?.name }).map { TextUtils.ellipsize(it, person, COLUMN - 30f, TextUtils.TruncateAt.END).toString() }
        val columns = (others.size + LINES - 1) / LINES
        tray.show(shown.map { it.index }.distinct(), animate, if (columns == 0) 0f else columns * COLUMN + if (shown.isEmpty()) 0f else 30f)
        labels = name(vitrine?.sites.orEmpty())
        named = if (animate) 0f else 1f
        describe()
        if (animate) gallery.stage.tick(vitrine?.index ?: (museum.vitrines.size + (region?.index ?: 0)))
        Frame.wake()
    }

    /** Shows a saint in their vitrine, and the way there. */
    override fun point(saint: Saint) {
        val home = homes[saint.index] ?: return
        leave()
        vitrine = null
        choose(home.region, home, first = saint)
    }

    /** The same for somebody who is only a name here. */
    override fun point(guest: Guest) {
        leave()
        vitrine = null
        choose(guest.vitrine.region, guest.vitrine, guest = guest)
    }

    private fun lead(to: Vitrine?) {
        val corners = to?.let(museum::way).orEmpty()
        directed = corners.size >= 4
        if (!directed) return
        val way = Path()
        way.moveTo(corners[0], corners[1])
        for ((x, y) in corners.drop(2).chunked(2)) way.lineTo(x, y)
        direct.setPath(way, false)
    }

    private fun leave() {
        walking = false
        stop = -1
        walked = -1f
        stay()
    }

    /** Whoever turns to something else on the way into the cave stays outside. */
    private fun stay() {
        inside = false
        entering = -1f
    }

    /** At the last stop, the arrow forward and a touch on the cave walk the rest of the way. Its end opens the page. */
    private val gate get() = walking && !aside && stop == museum.route.size - 1 && museum.routeEnd.isNotEmpty() && hermit != null && cave != null && gallery.stage.art.cave != null

    private fun enter() {
        if (entering >= 0f) return
        if (inside) return meet()
        inside = true
        entering = 0f
        entered = walked
        Frame.wake()
    }

    /** He grows out of the cave, unless the visitor has opened something else meanwhile. */
    private fun meet() {
        val drawing = gallery.stage.art.cave ?: return
        if (gallery.stage.trail.current !is Stop.Gallery) return
        layCave(cave ?: return, drawing.width / drawing.height.toFloat())
        gallery.stage.open(Stop.Person(hermit ?: return), Gallery.stamp(area.centerX(), area.centerY(), CAVE_STAMP))
    }

    /** Somebody looks into a vitrine beside the way. The first step back leads to the stop they left. */
    private val aside get() = walking && vitrine !== museum.route[stop].vitrine
    private val back get() = if (aside || inside) stop else stop - 1

    /** Walks on to a stop, or back to one. Whoever touches a vitrine on the way continues from there. */
    private fun walk(to: Int) {
        val next = museum.route.getOrNull(to) ?: return
        walking = true
        stop = to
        stay()
        choose(next.vitrine.region, next.vitrine)
        Frame.wake()
    }

    private fun touch(vitrine: Vitrine) {
        val on = if (walking) museum.route.indexOfFirst { it.vitrine === vitrine } else -1
        if (on >= 0) return walk(on)
        stay()
        choose(vitrine.region, vitrine)
    }

    private fun describe() {
        val vitrine = vitrine
        val region = region
        val numbered = vitrine?.let { Words[R.string.vitrine, it.number] }
        name = fittingText(guest?.name ?: vitrine?.title ?: region?.name ?: numbered.orEmpty(), wordsWide, 58f, 30f, 1, spacing = 1.04f) { Type.serif(it) }
        val count = vitrine?.everybody ?: region?.vitrines.orEmpty().sumOf { it.everybody }
        caption = listOfNotNull(
            numbered ?: region?.let { Words.count(R.plurals.vitrines, it.vitrines.size) },
            region?.name?.takeIf { guest != null || vitrine?.title != null },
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
        if (entering >= 0f) {
            entering += Frame.step / ENTER
            walked = entered + (stop + 1 - entered) * ramp(entering, 0f, 1f)
            busy = true
            // He appears just before the line comes to rest, so the two are one movement.
            if (entering >= 0.93f) {
                entering = -1f
                walked = stop + 1f
                meet()
            }
        } else if (walking) {
            val goal = if (inside) stop + 1f else stop.toFloat()
            val left = goal - walked
            if (left != 0f) {
                walked = if (abs(left) < 0.004f) goal else walked + left * follow(5f)
                busy = true
            }
        }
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

    private fun lay(part: Area) = area.set(Screen.EDGE + part.left * cell, PLAN_TOP + part.top * cell, Screen.EDGE + (part.left + part.wide) * cell, PLAN_TOP + (part.top + part.high) * cell)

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
        if (walking) drawAisles(canvas, if (aside) alpha * 0.4f else alpha)
        if (directed) drawWay(canvas, alpha)
        val left = LEGEND_LEFT
        for (each in museum.regions) {
            val middle = legendTop + (each.index + 0.5f) * pitch
            val on = each === region
            paint.color = tint(each).withAlpha(alpha * if (on) 1f else 0.6f)
            canvas.drawRect(left, middle - 8f, left + 16f, middle + 8f, paint)
            canvas.drawText(each.name, left + 34f, middle + 9.5f, (if (on) leaning else upright).apply { color = (if (on) Palette.CLAY else Palette.INK).withAlpha(alpha) })
        }
        shelf?.let {
            val said = Words[R.string.shelf, it]
            canvas.drawText(said, SHELVES_LEFT, legendTop + 30f, note.fit(said, Screen.WIDTH - 20f - SHELVES_LEFT, 31f).apply { color = Palette.CLAY.withAlpha(alpha) })
            area.set(SHELVES_LEFT, legendTop + 52f, SHELVES_LEFT + 128f, legendTop + 262f)
            Shelves.draw(canvas, area, it, alpha)
        }
        name?.let {
            it.draw(canvas, Screen.EDGE, tray.top - 24f - it.height, alpha)
            canvas.drawText(caption, Screen.EDGE + 2f, tray.top - 38f - it.height, note.fit(caption, Screen.WIDTH - 2 * Screen.EDGE, 31f).apply { color = Palette.CLAY.withAlpha(alpha) })
        }
        drawOthers(canvas, alpha)
        drawSteps(canvas, alpha)
    }

    /** The whole way stands there faintly, and turns red as far as it has been walked. */
    private fun drawAisles(canvas: Canvas, alpha: Float) {
        canvas.save()
        canvas.translate(Screen.EDGE, PLAN_TOP)
        canvas.scale(cell, cell)
        aisles.all(part)
        canvas.drawPath(part, line.apply { strokeWidth = 2f / cell; color = Palette.CLAY.withAlpha(alpha * 0.3f) })
        aisles.cut(-1f, walked, part)
        canvas.drawPath(part, line.apply { strokeWidth = 3.4f / cell; color = Palette.SUN.withAlpha(alpha) })
        aisles.point(walked, head)
        paint.color = Palette.SUN.withAlpha(alpha)
        canvas.drawCircle(head[0], head[1], 7f / cell, paint)
        canvas.restore()
    }

    /** Grows from the tablet to the vitrine. */
    private fun drawWay(canvas: Canvas, alpha: Float) {
        val far = direct.length * named.coerceIn(0f, 1f)
        part.rewind()
        direct.getSegment(0f, far, part, true)
        direct.getPosTan(far, head, null)
        canvas.save()
        canvas.translate(Screen.EDGE, PLAN_TOP)
        canvas.scale(cell, cell)
        canvas.drawPath(part, line.apply { strokeWidth = 3.4f / cell; color = Palette.SUN.withAlpha(alpha) })
        paint.color = Palette.SUN.withAlpha(alpha)
        canvas.drawCircle(head[0], head[1], 7f / cell, paint)
        canvas.restore()
    }

    /** At hand height, at the end of the line with the name. */
    private fun drawSteps(canvas: Canvas, alpha: Float) {
        if (museum.route.isEmpty()) return
        val right = Screen.WIDTH - Screen.EDGE
        val y = stepsY
        if (!walking) {
            val text = Words[R.string.pilgrimage]
            invitation.fit(text, STEPS - 62f, 31f).color = Palette.CLAY.withAlpha(alpha)
            canvas.drawTextRight(text, right - 52f, y + 10f, invitation)
            Cover.drawArrow(canvas, right, y, 36f, Palette.CLAY.withAlpha(alpha), 2.6f)
            return
        }
        Cover.drawArrow(canvas, right - STEPS + 34f, y, -40f, Palette.CLAY.withAlpha(alpha * if (back >= 0) 1f else 0.25f), 2.8f)
        Cover.drawArrow(canvas, right - 10f, y, 40f, Palette.CLAY.withAlpha(alpha * if (stop < museum.route.size - 1 || gate) 1f else 0.25f), 2.8f)
        val middle = right - STEPS / 2 + 12f
        canvas.drawTextCentred("${stop + 1} / ${museum.route.size}", middle, y - 1f, invitation.apply { textSize = 31f; color = Palette.INK.withAlpha(alpha) })
        val stops = Words[R.string.pilgrimage_stops]
        canvas.drawTextCentred(stops, middle, y + 28f, invitation.fit(stops, STEPS - 126f, 24f).apply { color = Palette.CLAY.withAlpha(alpha) })
    }

    private val stepsY get() = tray.top - 62f
    private val wordsWide get() = Screen.WIDTH - 2 * Screen.EDGE - if (museum.route.isEmpty()) 0f else STEPS + 30f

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
        others.forEachIndexed { index, name ->
            person.color = (if (guest != null && index == 0) Palette.SUN else Palette.SOFT).withAlpha(alpha)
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
        if (walking) {
            // The map ends at the last stop: the cave belongs to the rooms.
            val walked = min(walked, museum.route.size - 1f)
            // What lies far behind fades, or the many legs would cover the map.
            for ((back, strong) in TRACES) {
                journey.cut(max(0f, walked - back), walked, part)
                canvas.drawPath(part, line.apply { strokeWidth = 1.8f; color = Palette.CLAY.withAlpha(alpha * strong) })
            }
            journey.cut(max(0f, walked - 1f), walked, part)
            canvas.drawPath(part, line.apply { strokeWidth = 3f; color = Palette.SUN.withAlpha(alpha) })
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
            canvas.drawCircle(area.left + Museum.HERE * cell, area.centerY(), 8f, paint)
            canvas.drawText(name, area.left + 26f, area.centerY() + 8f, small.fit(name, area.width() - 26f, 24f).apply { color = Palette.CLAY.withAlpha(alpha) })
            return
        }
        val drawing = gallery.stage.art.cave?.takeIf { mark.cave }
        small.color = Palette.SOFT.withAlpha(alpha)
        if (drawing == null) return canvas.drawTextCentred(mark.name, area.centerX(), area.centerY() + 8f, small.fit(mark.name, area.width(), 24f))
        picture.alpha = (255 * alpha).toInt()
        layCave(mark, drawing.width / drawing.height.toFloat())
        canvas.drawBitmap(drawing, null, area, picture)
    }

    /** The cave stands above the plan, higher than its place on it, and may begin right below the title. */
    private fun layCave(mark: Landmark, shape: Float) {
        lay(mark.area)
        val middle = area.centerX()
        val foot = PLAN_TOP + (mark.area.top + mark.area.high) * cell + 14f
        val wide = (foot - CAVE_TOP) * shape
        area.set(middle - wide / 2, CAVE_TOP, middle + wide / 2, foot)
    }

    /** Who lives in the cave. Nothing says that a touch opens his page: whoever touches him finds out. */
    private val hermit = saints.firstOrNull { it.id == HERMIT }
    private val cave = museum.landmarks.firstOrNull { it.cave }

    private fun tint(region: Region?) = if (region == null) Palette.SOFT else Palette.REGIONS[region.index % Palette.REGIONS.size]

    override fun grip(x: Float, y: Float): Grip? {
        if (y > Screen.waysTop) return null
        if (y > tray.top - 20f) return tray.grip(x)
        val steps = Screen.WIDTH - Screen.EDGE - STEPS
        if (museum.route.isNotEmpty() && x > steps - 20f && abs(y - stepsY) < 46f) {
            val forward = !walking || x > steps + STEPS / 2
            if (!walking) area.set(steps - 14f, stepsY - 42f, Screen.WIDTH - 20f, stepsY + 42f)
            else if (forward) area.set(steps + STEPS - 100f, stepsY - 42f, Screen.WIDTH - 20f, stepsY + 42f)
            else area.set(steps - 20f, stepsY - 42f, steps + 90f, stepsY + 42f)
            return gallery.stage.ripples.on(area, x, y, grip = object : Grip() {
                override fun tap(x: Float, y: Float) = if (forward && gate) enter() else walk(if (!walking) 0 else if (forward) stop + 1 else back)
            })
        }
        if (x > MAP_LEFT - 20f) {
            if (shelf != null && x > SHELVES_LEFT - 10f) return null
            if (y < legendTop || y > legendTop + pitch * museum.regions.size) return null
            val touched = museum.regions[((y - legendTop) / pitch).toInt().coerceIn(museum.regions.indices)]
            area.set(LEGEND_LEFT - 14f, legendTop + touched.index * pitch, Screen.WIDTH, legendTop + (touched.index + 1) * pitch)
            return gallery.stage.ripples.on(area, x, y, grip = object : Grip() {
                override fun tap(x: Float, y: Float) {
                    leave()
                    choose(touched, null)
                }
            })
        }
        val drawing = gallery.stage.art.cave
        if (cave != null && hermit != null && drawing != null) {
            layCave(cave, drawing.width / drawing.height.toFloat())
            if (y > area.top - 10f && y < area.bottom - 4f && x > area.left && x < area.right) {
                return gallery.stage.ripples.on(area, x, y, grip = object : Grip() {
                    override fun tap(x: Float, y: Float) = if (gate) enter() else gallery.stage.open(Stop.Person(hermit))
                })
            }
        }
        if (y < PLAN_TOP - 20f || y > PLAN_TOP + museum.rows * cell + 20f) return null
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
        found?.let { touch(it) }
    }

    private companion object {
        const val TOP = 200f

        /** The plan begins lower than the map, so there is room for the cave. */
        const val PLAN_TOP = 246f
        const val CAVE_TOP = 166f

        /** Seconds from the last stop into the cave, and how wide the page is that grows out of it. */
        const val ENTER = 1.6f
        const val CAVE_STAMP = 74f
        const val HERMIT = "mahavatar-kriya-babaji"

        /** The plan takes the left half, the map and the names of the regions the right one. */
        const val PLAN = 470f
        const val MAP_LEFT = 578f
        const val MAP = 470f
        const val LEGEND_LEFT = 612f
        const val SHELVES_LEFT = 884f

        /** Room for the name of what is chosen, between the plan and the covers. */
        const val WORDS = 184f
        const val REACH = 34f

        /** How wide the way into the walk is, and later its arrows. */
        const val STEPS = 330f

        /** How many stops back a trace on the map reaches, and how strong it is. */
        val TRACES = listOf(100f to 0.3f, 4f to 0.2f)

        /** Two towns share a line up to this width. */
        const val PAIR = 226f

        /** The names of those without a page stand in columns of this width. */
        const val COLUMN = 420f
        const val LINES = 5
        const val LINE = 42f
    }
}
