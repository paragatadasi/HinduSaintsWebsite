package org.hindusaints.kiosk.stage

import org.hindusaints.kiosk.content.sample
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class TrailTest {
    private val archive = sample()
    private val mira = archive.saint("mira")!!
    private val kabir = archive.saint("kabir")!!
    private val trail = Trail()

    @Test fun `back follows every step, the path shows each saint once`() {
        trail.go(Stop.Person(mira))
        trail.go(Stop.Gallery(View.TIME))
        trail.go(Stop.Person(kabir))
        trail.go(Stop.Person(mira))

        assertEquals(listOf("saint:mira", "saint:kabir"), trail.path.map { it.key })
        assertEquals(listOf("saint:kabir", "gallery:TIME", "saint:mira", "gallery:HOME"), generateSequence { trail.back()?.key }.toList())
        assertNull(trail.back())
    }

    @Test fun `a saint is found again as the visitor left them`() {
        val first = trail.go(Stop.Person(mira)) as Stop.Person
        first.scroll = 640f
        trail.go(Stop.Person(kabir))

        assertSame(first, trail.go(Stop.Person(mira)))
    }

    @Test fun `going to where one already is adds no step`() {
        trail.go(Stop.Person(mira))
        trail.go(Stop.Person(mira))
        trail.back()
        assertFalse(trail.canGoBack)
    }

    @Test fun `home keeps the path of this visit, rest forgets it`() {
        trail.go(Stop.Person(mira))
        trail.goHome()
        assertFalse(trail.canGoBack)
        assertEquals(1, trail.path.size)
        assertTrue(trail.met(mira))

        trail.forget()
        assertTrue(trail.path.isEmpty())
        assertFalse(trail.met(mira))
    }
}
