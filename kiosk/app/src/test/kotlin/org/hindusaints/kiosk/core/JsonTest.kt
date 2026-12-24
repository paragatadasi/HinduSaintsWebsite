package org.hindusaints.kiosk.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

class JsonTest {
    @Test fun `reads what the website sends`() {
        val row = Json.parse(""" { "name": "M\u012br\u0101 \"B\u0101\u012b\"", "born": -563, "size": 1.5e2, "list": [1, null, true, []], "none": null } """).asMap()
        assertEquals("Mīrā \"Bāī\"", row["name"].asText())
        assertEquals(-563f, row["born"].asNumber())
        assertEquals(150f, row["size"].asNumber())
        assertEquals(listOf(1.0, null, true, emptyList<Any>()), row["list"].asList())
        assertNull(row["none"].asText())
        assertEquals(emptyList<Any>(), row["missing"].asList())
    }

    @Test fun `half a download is never content`() {
        val whole = """{"saints": [{"id": "mira", "born": 1498, "known": true}], "text": "a\n"}"""
        for (length in 0 until whole.length) assertThrows(whole.take(length), IllegalArgumentException::class.java) { Json.parse(whole.take(length)) }
        assertThrows(IllegalArgumentException::class.java) { Json.parse("<!doctype html>") }
        assertThrows(IllegalArgumentException::class.java) { Json.parse("$whole}") }
    }
}
