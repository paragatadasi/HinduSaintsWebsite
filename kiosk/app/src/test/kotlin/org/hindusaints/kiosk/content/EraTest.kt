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
        assertEquals("From the 16th\nto the 20th century", Traditions.era(saints(1931, 1534, null, 1640)))
        assertEquals("From the 6th century BCE\nto the 21st century", Traditions.era(saints(-530, 2004)))
        assertEquals("All in the\n19th century", Traditions.era(saints(1836, 1851)))
    }

    @Test fun `it says nothing when too little is known`() {
        assertNull(Traditions.era(saints(1836, null)))
        assertNull(Traditions.era(saints(null, null)))
    }
}
