package org.hindusaints.kiosk.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.w3c.dom.Element
import java.io.File
import javax.xml.parsers.DocumentBuilderFactory

/** Reads the files the texts are in, so a missing or broken translation is found before a visitor finds it. */
class WordsTest {
    private class Texts(file: File) {
        private val root = DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(file).documentElement
        private fun all(tag: String, within: Element = root) = within.getElementsByTagName(tag).let { found -> (0 until found.length).map { found.item(it) as Element } }
        private fun text(element: Element) = element.textContent.trim().removeSurrounding("\"").replace("\\n", "\n")

        val strings = all("string").associate { it.getAttribute("name") to text(it) }
        val plurals = all("plurals").associate { each -> each.getAttribute("name") to all("item", each).associate { it.getAttribute("quantity") to text(it) } }
        val roman = all("bool").first { it.getAttribute("name") == "roman_centuries" }.textContent.toBoolean()
        fun centuries() = Centuries(roman, strings.getValue("century"), strings.getValue("century_odd"), strings.getValue("era_one"), strings.getValue("era_range"), strings.getValue("bce"))
    }

    private val texts = Language.entries.associateWith { Texts(File("src/main/res/values${if (it == Language.ENGLISH) "" else "-${it.code}"}/words.xml")) }
    private val english = texts.getValue(Language.ENGLISH)
    private val places = Regex("%(\\d\\$)?[sd]")
    private fun placesIn(text: String) = places.findAll(text).map { it.value }.sorted().toList()

    @Test fun `every language says everything, with the same names and numbers in it`() {
        for ((language, own) in texts) {
            assertEquals(language.title, english.strings.keys, own.strings.keys)
            for ((name, text) in own.strings) {
                assertEquals("$language $name", placesIn(english.strings.getValue(name)), placesIn(text))
                assertEquals("$language $name", english.strings.getValue(name).count { it == '|' }, text.count { it == '|' })
                if (name != "century_odd") assertTrue("$language $name", text.isNotBlank())
            }
        }
    }

    @Test fun `every language counts`() {
        for ((language, own) in texts) {
            assertEquals(language.title, english.plurals.keys, own.plurals.keys)
            for ((name, forms) in own.plurals) {
                assertTrue("$language $name", "other" in forms && "one" in forms)
                forms.values.forEach { assertEquals("$language $name", listOf("%d"), placesIn(it)) }
            }
        }
    }

    @Test fun `centuries are written as each language writes them`() {
        fun era(language: Language, first: Int, last: Int) = texts.getValue(language).centuries().era(first, last)
        assertEquals("From the 16th\nto the 20th century", era(Language.ENGLISH, 16, 20))
        assertEquals("From the 6th BCE\nto the 21st century", era(Language.ENGLISH, -6, 21))
        assertEquals("From the 6th\nto the 3rd century BCE", era(Language.ENGLISH, -6, -3))
        assertEquals("All in the\n12th century", era(Language.ENGLISH, 12, 12))
        assertEquals("Du XIVe\nau XIXe siècle", era(Language.FRENCH, 14, 19))
        assertEquals("Del siglo IX\nal siglo XX", era(Language.SPANISH, 9, 20))
        assertEquals("Vom 1. bis\nzum 4. Jahrhundert", era(Language.GERMAN, 1, 4))
        assertEquals("ई.पू. 6ठी से\n21वीं सदी तक", era(Language.HINDI, -6, 21))
        assertEquals("ई.पू. 6ठी से\n3री सदी तक", era(Language.HINDI, -6, -3))
        assertEquals("6ठी से\n15वीं सदी तक", era(Language.HINDI, 6, 15))
    }
}
