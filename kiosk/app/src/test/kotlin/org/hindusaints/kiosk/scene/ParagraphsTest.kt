package org.hindusaints.kiosk.scene

import org.junit.Assert.assertEquals
import org.junit.Test

class ParagraphsTest {
    private val long = "A sentence that is long enough to run over more than one line of the page, as those of a paragraph do."

    @Test fun `paragraphs are set apart, however the website wrote them`() {
        assertEquals(listOf(long, "", "The next."), SaintScene.paragraphs("$long\r\nThe next.\r\n"))
        assertEquals(listOf(long, "", "The next."), SaintScene.paragraphs("$long\n\n\n\nThe next."))
    }

    @Test fun `the lines of a verse stay together`() {
        assertEquals(listOf("In that state where one knows nothing,", "this knowledge does not exist."), SaintScene.paragraphs("In that state where one knows nothing,\r\nthis knowledge does not exist."))
    }

    @Test fun `a list inside a sentence gets a line for each entry`() {
        assertEquals(listOf("He left texts like:", "•  the Bijak,", "•  the Sakhi Granth."), SaintScene.paragraphs("He left texts like: - the Bijak, - the Sakhi Granth."))
    }
}
