package org.hindusaints.kiosk.system

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant

class SettingsTest {
    @Test fun `the night goes past midnight`() {
        assertEquals(listOf(21, 22, 23, 0, 1, 2, 3, 4, 5, 6), (0..23).filter { Settings.isNight(it, 21, 7) }.sortedBy { (it + 12) % 24 })
        assertEquals(listOf(1, 2, 3, 4), (0..23).filter { Settings.isNight(it, 1, 5) })
        assertTrue((0..23).none { Settings.isNight(it, 7, 7) })
    }

    @Test fun `it is dark from eleven to half past five in Germany, in summer and in winter`() {
        fun dark(time: String) = Settings.isNight(Night.minute(Instant.parse(time).toEpochMilli()), 23 * 60, 5 * 60 + 30)
        assertEquals(listOf(false, true, true, false), listOf("2026-12-26T21:59:59Z", "2026-12-26T22:00:00Z", "2026-12-27T04:29:59Z", "2026-12-27T04:30:00Z").map(::dark))
        assertEquals(listOf(false, true, true, false), listOf("2027-07-01T20:59:59Z", "2027-07-01T21:00:00Z", "2027-07-02T03:29:59Z", "2027-07-02T03:30:00Z").map(::dark))
    }

    @Test fun `the next morning comes on the days when the clocks change, too`() {
        fun morning(now: String) = Instant.ofEpochMilli(Night.next(5 * 60 + 30, Instant.parse(now).toEpochMilli())).toString()
        assertEquals("2026-12-27T04:30:00Z", morning("2026-12-26T22:00:05Z"))
        assertEquals("2026-12-27T04:30:00Z", morning("2026-12-27T01:00:00Z"))
        assertEquals("2027-03-28T03:30:00Z", morning("2027-03-27T22:00:05Z"))
        assertEquals("2027-10-31T04:30:00Z", morning("2027-10-30T21:00:05Z"))
    }

    @Test fun `only encrypted websites, or one on the developer's computer`() {
        for (good in listOf("https://hindusaints.org", " https://staging.example.org:8443/ ", "http://10.0.2.2:3977", "http://localhost:3000")) assertTrue(good, Settings.isServer(good))
        for (bad in listOf("", "hindusaints.org", "http://hindusaints.org", "https://", "https://a.org/path", "http://localhost.evil.org", "javascript:alert(1)")) assertFalse(bad, Settings.isServer(bad))
    }
}
