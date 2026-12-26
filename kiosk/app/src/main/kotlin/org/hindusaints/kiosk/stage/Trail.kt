package org.hindusaints.kiosk.stage

import org.hindusaints.kiosk.content.Guest
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.content.Post

/** Somewhere the visitor can be. It remembers what they were looking at, so coming back changes nothing. */
sealed class Stop {
    /** Two stops with the same key are the same place. */
    abstract val key: String

    /**
     * [saint] is somebody to point out there, and so is [guest], who has no page. In the constellation it can be a
     * [circle], and [from] is whoever the visitor came from.
     */
    class Gallery(val view: View, val saint: Saint? = null, val guest: Guest? = null, val circle: String? = null, val from: Saint? = null) : Stop() {
        override val key = listOfNotNull("gallery", view, saint?.id, guest?.key, circle, from?.id?.let { "from $it" }).joinToString(":")
    }

    class Person(val saint: Saint) : Stop() {
        override val key = "saint:${saint.id}"
        var scroll = 0f

        /** How far the strip of pages was moved. */
        var pages = 0f
    }

    /** After the last [page] comes the ending. */
    class Reading(val post: Post, var page: Int = 0) : Stop() {
        override val key = "post:${post.id}"
    }

    class Shelf : Stop() {
        override val key = "posts"
        var scroll = 0f
    }
}

/** The ways all saints are laid out. */
enum class View { HOME, TIME, PLACES, TRADITIONS, CONSTELLATION, MUSEUM, FIND }

/**
 * Where the visitor has been. [path] is what the dock shows: each saint and post once, in the order
 * they were first met. Back follows every step, including the ways of looking at all of them.
 */
class Trail(private val home: Stop = Stop.Gallery(View.HOME)) {
    private val seen = ArrayList<Stop>()
    private val people = HashSet<Saint>()
    private val steps = ArrayList<Stop>()

    val path: List<Stop> get() = seen
    var current: Stop = home
        private set
    val canGoBack get() = steps.isNotEmpty()

    /** Where Back leads. */
    val previous: Stop? get() = steps.lastOrNull()

    /** Goes to a stop, or to the same stop as it was left if the visitor has been there. */
    fun go(to: Stop): Stop {
        if (to.key == current.key) return current
        val known = seen.firstOrNull { it.key == to.key } ?: steps.lastOrNull { it.key == to.key && it !is Stop.Reading }
        val stop = known ?: to
        steps.add(current)
        if (steps.size > LONGEST) steps.removeAt(0)
        current = stop
        if (stop in seen) return stop
        if (stop is Stop.Person || stop is Stop.Reading) {
            seen.add(stop)
            if (stop is Stop.Person) people.add(stop.saint)
            if (seen.size > LONGEST) seen.removeAt(0)
        }
        return stop
    }

    fun back(): Stop? {
        val previous = steps.removeLastOrNull() ?: return null
        current = previous
        return previous
    }

    /** Home is a fresh start for Back, but the path stays: it belongs to this visit. */
    fun goHome(): Stop {
        steps.clear()
        current = home
        return home
    }

    fun forget() {
        seen.clear()
        people.clear()
        steps.clear()
        current = home
    }

    fun met(saint: Saint) = saint in people

    private companion object {
        const val LONGEST = 40
    }
}
