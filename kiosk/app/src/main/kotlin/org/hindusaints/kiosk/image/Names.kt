package org.hindusaints.kiosk.image

import kotlin.math.min

/** How a name is broken into lines on a cover. Sizes are fractions of the cover's width. */
object Names {
    private const val ROOM = 0.824f
    private const val LARGEST = 0.125f
    private const val LARGEST_OF_THREE = 0.1f

    /** How much longer the longest line may become to avoid a break that reads badly. */
    private const val ODD = 1.6f

    /** Below this a second line is not enough. */
    private const val SMALL = 0.092f

    /** [measure] gives the width of a line at size 1. The last of several lines leans. */
    fun arrange(name: String, measure: (line: String, last: Boolean) -> Float): Pair<List<String>, Float> {
        val words = name.trim().split(Regex("\\s+"))
        val one = listOf(words.joinToString(" "))
        val whole = min(LARGEST, ROOM / measure(one[0], false))
        if (words.size == 1 || one[0].length <= 10 && whole >= LARGEST) return one to whole
        val two = best(words, 2, measure)
        val inTwo = min(LARGEST, ROOM / two.second)
        if (inTwo >= SMALL || words.size < 3) return two.first to inTwo
        val three = best(words, 3, measure)
        val inThree = min(LARGEST_OF_THREE, ROOM / three.second)
        return if (inThree > inTwo) three.first to inThree else two.first to inTwo
    }

    /** Of all ways to break the words into [count] lines, the one whose longest line is shortest. */
    private fun best(words: List<String>, count: Int, measure: (String, Boolean) -> Float): Pair<List<String>, Float> {
        var best = listOf(words.joinToString(" "))
        var shortest = Float.MAX_VALUE
        fun go(start: Int, lines: List<String>) {
            val left = count - lines.size
            if (left == 1) {
                val all = lines + words.drop(start).joinToString(" ")
                val longest = all.withIndex().maxOf { (index, line) -> measure(line, index == count - 1) } + if (breaksWell(all)) 0f else ODD
                if (longest < shortest) {
                    shortest = longest
                    best = all
                }
                return
            }
            for (end in start + 1..words.size - left + 1) go(end, lines + words.subList(start, end).joinToString(" "))
        }
        go(0, emptyList())
        return best to best.withIndex().maxOf { (index, line) -> measure(line, index == count - 1) }
    }

    /** "of", "and" and an open bracket belong to what follows them. */
    private fun breaksWell(lines: List<String>) = lines.dropLast(1).none { it.endsWith(" of") || it.endsWith(" and") || it.count { c -> c == '(' } > it.count { c -> c == ')' } }
}
