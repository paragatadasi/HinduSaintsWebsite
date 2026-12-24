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

    @Test fun `a throw past the end comes back to it`() {
        Frame.rest()
        val scroll = Scroll(0f, 500f)
        scroll.position = 450f
        scroll.release(4_000f)
        var furthest = 0f
        repeat(240) {
            frame()
            scroll.step()
            furthest = maxOf(furthest, scroll.position)
            Frame.end()
        }
        assertTrue("went to $furthest", furthest in 500f..800f)
        assertEquals(500f, scroll.position)
        assertFalse(scroll.moving)
    }
}
