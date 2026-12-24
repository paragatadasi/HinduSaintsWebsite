package org.hindusaints.kiosk.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FrameTest {
    private var time = 1_000L

    private fun frame(milliseconds: Long = 16) {
        time += milliseconds
        Frame.begin(time)
    }

    @Test fun `movements stay smooth after months without a restart`() {
        Frame.rest()
        frame()
        // Three months of drawn time, in the longest steps the clock takes.
        val months = 93L * 24 * 60 * 60 * 1000
        repeat((months / 48).toInt()) { frame(48) }
        assertTrue(Frame.now > months)

        val value = Anim(0f)
        value.to(1f, 160f, ease = Ease.linear)
        val seen = List(11) { value.value.also { Frame.end(); frame() } }
        seen.zipWithNext { before, after -> assertEquals(0.1f, after - before, 0.001f) }
        assertFalse(value.running)
        Frame.end()
    }

    @Test fun `a late frame slows a movement instead of making it jump`() {
        Frame.rest()
        frame()
        val value = Anim(0f)
        value.to(1f, 480f, ease = Ease.linear)
        assertEquals(0f, value.value)
        frame(2_000)
        assertEquals(0.1f, value.value, 0.001f)
        Frame.end()
    }

    @Test fun `the screen stops drawing when nothing moves`() {
        Frame.rest()
        frame()
        Anim(0f).to(1f, 100f)
        assertEquals(Frame.Next.SOON, Frame.end())
        repeat(40) { frame(); Frame.end() }
        assertEquals(Frame.Next.NEVER, Frame.end())
    }

    /** Where a spring is after [milliseconds], drawn in steps of [step]. */
    private fun after(milliseconds: Int, step: Long, spring: Spring): Float {
        repeat((milliseconds / step).toInt()) { frame(step); spring.value; Frame.end() }
        return spring.value
    }

    @Test fun `a spring arrives without swinging past its target`() {
        Frame.rest()
        frame()
        val spring = Spring(0f)
        spring.to(1f)
        var before = 0f
        repeat(90) {
            frame()
            val now = spring.value
            assertTrue("$now after $before", now in before..1f)
            before = now
            Frame.end()
        }
        assertTrue(spring.still)
        assertEquals(1f, spring.value)
    }

    @Test fun `a spring moves the same on a slow tablet as on a fast one`() {
        Frame.rest()
        frame()
        val fast = after(160, 8, Spring(0f).apply { to(1f) })
        val slow = after(160, 40, Spring(0f).apply { to(1f) })
        assertEquals(fast, slow, 0.0005f)
    }

    @Test fun `a spring that is turned around keeps its speed`() {
        Frame.rest()
        frame()
        val spring = Spring(0f)
        spring.to(1f)
        after(64, 16, spring)
        val speed = spring.speed
        assertTrue(speed > 0f)
        spring.to(0f)
        assertEquals(speed, spring.speed)
        val turned = spring.value
        frame(4)
        assertTrue("goes on for a moment before it comes back", spring.value > turned)
        Frame.end()
    }
}
