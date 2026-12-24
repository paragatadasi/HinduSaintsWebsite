package org.hindusaints.kiosk.content

import org.hindusaints.kiosk.gallery.Traditions
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class EraTest {
    /** Saints who were born and died in the same year. */
    private fun saints(vararg years: Int?) = Archive.read(
        years.withIndex().joinToString(prefix = """{"format": 1, "saints": [""", postfix = "]}") { (index, year) -> """{"id": "$index", "name": "$index", "born": $year, "samadhi": $year}""" }
    ).saints

    @Test fun `a tradition says from when until when its saints lived`() {
        assertEquals(16 to 20, Traditions.span(saints(1931, 1534, null, 1640)))
        assertEquals(-6 to 21, Traditions.span(saints(-530, 2004)))
        assertEquals(19 to 19, Traditions.span(saints(1836, 1851)))
    }

    @Test fun `it says nothing when too little is known`() {
        assertNull(Traditions.span(saints(1836, null)))
        assertNull(Traditions.span(saints(null, null)))
    }
}
