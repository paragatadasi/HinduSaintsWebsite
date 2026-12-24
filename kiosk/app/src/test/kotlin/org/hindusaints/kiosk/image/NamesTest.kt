package org.hindusaints.kiosk.image

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NamesTest {
    /** Every letter half as wide as it is high. */
    private fun lines(name: String) = Names.arrange(name) { line, _ -> line.length * 0.5f }
    private fun split(name: String) = lines(name).first

    @Test fun `a short name stays whole`() {
        assertEquals(listOf("Dattatreya"), split("Dattatreya"))
        assertEquals(listOf("Vena Bai"), split("Vena Bai"))
    }

    @Test fun `a longer one becomes two lines of much the same length`() {
        assertEquals(listOf("Sri Neem", "Karoli Baba"), split("Sri Neem Karoli Baba"))
        assertEquals(listOf("Lahiri", "Mahasaya"), split("Lahiri Mahasaya"))
    }

    @Test fun `little words stay with what they belong to`() {
        assertEquals(listOf("Sri Ramdas", "of Bengal"), split("Sri Ramdas of Bengal"))
        assertTrue(split("Sri Shiva Kumar Swami of Siddaganga Mutt").none { it.endsWith(" of") })
        assertTrue(split("Sri Nichidatsu Fujii (Fujii Guruji)").none { it.endsWith("(Fujii") })
    }

    @Test fun `every line fits on the cover, also of the longest names`() {
        for (name in listOf("Shiva", "Sri Padmanabhacharya Ji Phalhari", "Sri Yogiji Maharaj(BAPS-4th Guru after Swaminarayn)", "Swami Purushottamananda Puri of Vasishtha Guha")) {
            val (lines, size) = lines(name)
            assertTrue(lines.size <= 3)
            assertEquals(name, lines.joinToString(" "))
            assertTrue("$lines", lines.all { it.length * 0.5f * size <= 0.8751f })
        }
    }
}
