package org.hindusaints.kiosk.sky

import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.ramp
import kotlin.math.PI
import kotlin.math.floor
import kotlin.math.sin

/** While nobody is there, saints cross the night sky above the river, one after another. */
class Procession(sky: Sky) : Arrangement(sky) {
    private val deck = Deck(saints.indices.filter { saints[it].portrait != null }, saints.size)
    private val slots = IntArray(COUNT) { deck.deal(it, -1) }
    private val rounds = IntArray(COUNT) { floor(it / COUNT.toFloat()).toInt() }
    private var travelled = 0.0

    override fun step() {
        travelled += Frame.step / CROSSING
        Frame.drift()
        for (slot in 0 until COUNT) {
            val round = floor(travelled + slot / COUNT.toDouble()).toInt()
            if (round == rounds[slot]) continue
            rounds[slot] = round
            slots[slot] = deck.deal(slot, slots[slot])
            if (slots[slot] >= 0) sky.snap(slots[slot])
        }
    }

    override fun place(saint: Int, spot: Spot) {
        val slot = deck.slotOf(saint)
        if (slot < 0) return rest(saint, spot)
        val along = ((travelled + slot / COUNT.toDouble()) % 1.0).toFloat()
        val lane = slot % 3
        val arch = sin(along * PI.toFloat())
        spot.set(
            -130f + along * 1340f,
            Sky.SKY + HEIGHTS[lane] - arch * 285f + 14f * sin(sky.breath * 0.5 + slot * 1.7).toFloat(),
            SIZES[lane],
            ramp(along, 0.02f, 0.12f) * (1f - ramp(along, 0.88f, 0.98f))
        )
    }

    override fun delay(saint: Int) = 0f

    private companion object {
        const val COUNT = 9
        const val CROSSING = 46f
        val HEIGHTS = floatArrayOf(985f, 865f, 1060f)
        val SIZES = floatArrayOf(92f, 66f, 78f)
    }
}

/** Deals every saint once before anyone comes back, and knows who sits where. */
class Deck(private val members: List<Int>, total: Int) {
    private val order = members.shuffled().toIntArray()
    private val slots = IntArray(total) { -1 }
    private var next = 0

    fun slotOf(saint: Int) = slots[saint]

    /** Gives the slot a new saint and lets the old one go. Returns the old one when nobody else is free. */
    fun deal(slot: Int, old: Int): Int {
        for (attempt in order.indices) {
            val saint = order[next % order.size]
            next += 1
            if (slots[saint] >= 0) continue
            seat(saint, slot, old)
            return saint
        }
        return old
    }

    fun seat(saint: Int, slot: Int, old: Int) {
        if (old >= 0) slots[old] = -1
        slots[saint] = slot
    }
}
