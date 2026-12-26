package org.hindusaints.kiosk.system

import android.os.Handler
import android.os.Looper
import android.text.format.DateFormat
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.stage.Stage
import org.hindusaints.kiosk.stage.Stop
import org.hindusaints.kiosk.stage.View
import java.util.Date
import kotlin.math.roundToInt

/** Walks through the busiest moments of the screen and times every picture it draws, so a tablet can be judged from afar. */
class Speed(private val stage: Stage, private val done: (String) -> Unit) {
    private val main = Handler(Looper.getMainLooper())
    private val times = ArrayList<Int>()

    fun start() {
        val archive = stage.archive ?: return done("Nothing to measure yet")
        val told = archive.saints.filter { it.post != null && it.kin.isNotEmpty() }.ifEmpty { archive.saints }
        val saint = told[told.size / 3]
        val walk = listOf<() -> Unit>(
            { stage.begin() },
            {
                Frame.watch = { times.add(it) }
                stage.gallery.spin(6)
            },
            { stage.open(Stop.Gallery(View.TIME)) },
            { stage.open(Stop.Person(saint), stage.gallery.origin(saint)) },
            { saint.post?.let { stage.open(Stop.Reading(it)) } },
            { stage.back() },
            { stage.back() },
            { stage.open(Stop.Gallery(View.PLACES)) },
            { stage.open(Stop.Gallery(View.TRADITIONS)) },
            { stage.open(Stop.Gallery(View.CONSTELLATION)) },
            { stage.open(Stop.Gallery(View.CONSTELLATION, archive.sky?.lives?.maxByOrNull { it.value.stars.size }?.key)) },
            { stage.open(Stop.Shelf()) },
            { stage.home() },
            { stage.gallery.spin(-6) },
            {
                Frame.watch = null
                stage.rest()
                done(report())
            }
        )
        walk.forEachIndexed { index, step -> main.postDelayed(step, if (index == 0) 0L else 700L + index * 1700L) }
    }

    private fun report(): String {
        if (times.isEmpty()) return "Nothing was drawn"
        val sorted = times.sorted()
        val usual = sorted[sorted.size / 2]
        val late = 100f * times.count { it > usual * 1.5f } / times.size
        val rate = 1000f * times.size / times.sum()
        return "Speed: ${rate.roundToInt()} pictures a second in motion, ${"%.1f".format(late)} of 100 late, slowest ${sorted.last()} ms (${DateFormat.format("d MMMM HH:mm", Date())})"
    }
}
