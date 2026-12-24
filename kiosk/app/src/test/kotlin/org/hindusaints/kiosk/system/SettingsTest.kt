package org.hindusaints.kiosk.system

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SettingsTest {
    @Test fun `the night goes past midnight`() {
        assertEquals(listOf(21, 22, 23, 0, 1, 2, 3, 4, 5, 6), (0..23).filter { Settings.isNight(it, 21, 7) }.sortedBy { (it + 12) % 24 })
        assertEquals(listOf(1, 2, 3, 4), (0..23).filter { Settings.isNight(it, 1, 5) })
        assertTrue((0..23).none { Settings.isNight(it, 7, 7) })
    }

    @Test fun `only encrypted websites, or one on the developer's computer`() {
        for (good in listOf("https://hindusaints.org", " https://staging.example.org:8443/ ", "http://10.0.2.2:3977", "http://localhost:3000")) assertTrue(good, Settings.isServer(good))
        for (bad in listOf("", "hindusaints.org", "http://hindusaints.org", "https://", "https://a.org/path", "http://localhost.evil.org", "javascript:alert(1)")) assertFalse(bad, Settings.isServer(bad))
    }
}
