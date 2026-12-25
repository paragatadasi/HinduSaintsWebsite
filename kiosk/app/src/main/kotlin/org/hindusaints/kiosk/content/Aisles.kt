package org.hindusaints.kiosk.content

import java.util.PriorityQueue
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max

/**
 * The ways between the vitrines, for leading somebody from the tablet to any of them. It walks along the lines
 * that the edges, middles and gaps of the squares draw across the plan, keeps to the middle of an aisle and
 * would rather go a little further than turn once more. [closed] can be neither entered nor crossed.
 */
class Aisles(private val closed: List<Area>, private val startX: Float, private val startY: Float) {
    private val xs = lines(closed.map { it.left to it.wide }, startX)
    private val ys = lines(closed.map { it.top to it.high }, startY)

    // Each crossing counts twice: once for somebody walking across the plan, once for somebody walking along it.
    private val cost = FloatArray(xs.size * ys.size * 2) { Float.MAX_VALUE }
    private val from = IntArray(cost.size) { -1 }

    init {
        val next = PriorityQueue<Pair<Float, Int>>(compareBy { it.first })
        val start = (ys.closest(startY) * xs.size + xs.closest(startX)) * 2
        for (state in start..start + 1) {
            cost[state] = 0f
            next.add(0f to state)
        }
        while (true) {
            val (spent, state) = next.poll() ?: break
            if (spent > cost[state]) continue
            val column = state / 2 % xs.size
            val row = state / 2 / xs.size
            for ((right, down) in STEPS) {
                val toColumn = column + right
                val toRow = row + down
                if (toColumn !in xs.indices || toRow !in ys.indices) continue
                val x = (xs[column] + xs[toColumn]) / 2
                val y = (ys[row] + ys[toRow]) / 2
                val air = closed.minOf { it.distance(x, y) }
                if (air <= 0f && closed.any { it.holds(x, y) }) continue
                val turned = if (state % 2 == abs(down)) 0f else TURN
                val length = abs(xs[column] - xs[toColumn]) + abs(ys[row] - ys[toRow])
                val total = spent + turned + length * if (air < 0.1f) 8f else if (air < 0.24f) 2f else 1f
                val to = (toRow * xs.size + toColumn) * 2 + abs(down)
                if (total >= cost[to]) continue
                cost[to] = total
                from[to] = state
                next.add(total to to)
            }
        }
    }

    /** The corners of the way to the nearest open side of a vitrine: across, down, across, down. Empty when there is none. */
    fun to(vitrine: Area): List<Float> {
        val middleX = vitrine.left + vitrine.wide / 2
        val middleY = vitrine.top + vitrine.high / 2
        val end = cost.indices.filter { cost[it] < Float.MAX_VALUE }.filter {
            val x = xs[it / 2 % xs.size]
            val y = ys[it / 2 / xs.size]
            val across = max(vitrine.left - x, x - vitrine.left - vitrine.wide)
            val along = max(vitrine.top - y, y - vitrine.top - vitrine.high)
            abs(x - middleX) < CLOSE && along in FRONT || abs(y - middleY) < CLOSE && across in FRONT
        }.minByOrNull { cost[it] } ?: return emptyList()
        val points = generateSequence(end) { from[it].takeIf { before -> before >= 0 } }.map { xs[it / 2 % xs.size] to ys[it / 2 / xs.size] }.toList().asReversed()
        return points.filterIndexed { index, (x, y) ->
            val before = points.getOrNull(index - 1)
            val after = points.getOrNull(index + 1)
            before == null || after == null || !(before.first == x && x == after.first || before.second == y && y == after.second)
        }.flatMap { listOf(it.first, it.second) }
    }

    private companion object {
        /** What a turn costs, in squares walked. */
        const val TURN = 0.4f
        const val CLOSE = 0.02f

        /** In a wide aisle somebody steps up to the vitrine this close. */
        const val STEP_UP = 0.3f

        /** How far from a vitrine somebody stands who looks into it. */
        val FRONT = 0.15f..0.6f
        val STEPS = listOf(1 to 0, -1 to 0, 0 to 1, 0 to -1)

        fun lines(parts: List<Pair<Float, Float>>, start: Float): List<Float> {
            val edges = parts.flatMap { (from, long) -> listOf(from, from + long) }.sorted()
            return (edges + edges.zipWithNext { one, other -> (one + other) / 2 } + parts.flatMap { (from, long) -> listOf(from - STEP_UP, from + long / 2, from + long + STEP_UP) } + start).sorted()
                .fold(ArrayList()) { lines, line -> lines.apply { if (isEmpty() || line - last() > CLOSE / 2) add(line) } }
        }

        fun List<Float>.closest(to: Float) = indices.minByOrNull { abs(this[it] - to) } ?: 0
        fun Area.distance(x: Float, y: Float) = hypot(max(0f, max(left - x, x - left - wide)), max(0f, max(top - y, y - top - high)))
        fun Area.holds(x: Float, y: Float) = x > left + 0.001f && x < left + wide - 0.001f && y > top + 0.001f && y < top + high - 0.001f
    }
}
