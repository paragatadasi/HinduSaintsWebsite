package org.hindusaints.kiosk.content

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

const val SAMPLE = """{
  "format": 1, "version": "v1", "site": "https://example.org",
  "saints": [
    {"id": "buddha", "name": "Buddha", "born": -563, "samadhi": -483, "places": []},
    {"id": "kabir", "name": "Kabīr Das", "sortName": "Kabir Das", "dates": "1398–1518", "born": 1398, "samadhi": 1518, "portrait": {"src": "/media/kabir.jpg", "focus": {"x": 40, "y": 20}}, "places": [{"id": "varanasi", "name": "Varanasi"}]},
    {"id": "mira", "name": "Mīrā Bāī", "sortName": "Mira Bai", "born": 1498, "samadhi": 1547, "portrait": {"src": "/media/mira.jpg"}, "places": [{"id": "merta", "name": "Merta"}], "related": [{"id": "kabir"}, {"id": "ravidas", "as": "Guru"}, {"id": "hidden", "as": "Friend"}]},
    {"id": "nobody", "name": "Known By Name Only"},
    {"id": "ravidas", "name": "Ravidas", "samadhi": 1520, "portrait": {"src": "/media/ravidas.jpg"}, "places": [{"id": "varanasi", "name": "Varanasi"}]}
  ],
  "traditions": [{"id": "bhakti", "name": "Bhakti", "saints": ["kabir", "mira"]}, {"id": "empty", "name": "Empty", "saints": ["hidden"]}],
  "places": [{"id": "varanasi", "name": "Varanasi", "scope": "city", "latitude": 25.3, "longitude": 83.0, "saints": ["kabir", "ravidas"]}, {"id": "nowhere", "name": "Nowhere", "saints": ["mira"]}],
  "posts": [
    {"id": "new", "url": "https://www.instagram.com/p/new/", "slides": ["/media/m1.jpg", "/media/m2.jpg"], "saints": ["mira"]},
    {"id": "old", "caption": "Ten\nWhat a guru is", "slides": ["/media/g1.jpg"], "saints": []},
    {"id": "gone", "slides": [], "saints": ["kabir"]}
  ]
}"""

fun sample(without: Set<String> = emptySet()) = Archive.read(SAMPLE, without)

class ArchiveTest {
    private val archive = sample()
    private fun names(typed: String) = archive.find(typed).map { it.id }

    @Test
    fun readsPostsUnderTheirEarlierName() {
        val archive = Archive.read(SAMPLE.replace("\"posts\": [", "\"stories\": ["))
        assertEquals(listOf("new", "old"), archive.posts.map { it.id })
    }

    @Test fun `keeps what can be shown and drops what cannot`() {
        assertEquals(listOf("new", "old"), archive.posts.map { it.id })
        assertEquals(listOf("varanasi"), archive.places.map { it.id })
        assertEquals(listOf("bhakti"), archive.traditions.map { it.id })
        assertEquals("What a guru is", archive.post("old")!!.title)
        assertEquals("new", archive.saint("mira")!!.post!!.id)
        assertNull(archive.saint("kabir")!!.post)
    }

    @Test fun `the app adds films and members, and the website has the last word`() {
        val reels = """{"stories": [{"id": "reel", "postedAt": "2999-01-01", "title": "A film", "slides": ["/art/films/a.webp"], "video": "/media/a.mp4", "saints": ["mira", "gone"]}]}"""
        val members = """{"traditions": [{"id": "bhakti", "name": "Bhakti", "saints": {"kabir": "why", "gone": "why"}}, {"id": "newer", "name": "Newer", "saints": {"mira": "why"}}, {"id": "empty", "name": "Empty", "saints": {"gone": "why"}}]}"""
        val more = Archive.read(SAMPLE, reels = reels, members = members)
        assertEquals(listOf("reel", "new", "old"), more.posts.map { it.id })
        assertEquals("A film", more.posts[0].title)
        assertEquals(listOf("reel"), more.saint("mira")!!.reels.map { it.id })
        assertEquals("new", more.saint("mira")!!.post!!.id)
        assertEquals(listOf("bhakti", "newer"), more.traditions.map { it.id })
        assertEquals(setOf("mira", "kabir"), more.traditions[0].saints.map { it.id }.toSet())
        assertEquals(archive.traditions[0].saints.map { it.id }, Archive.read(SAMPLE, reels = "broken", members = "[]").traditions[0].saints.map { it.id })
        // Two names for one tradition: everybody stands under the one that stays. Without that one, nothing changes.
        val two = SAMPLE.replace("\"traditions\": [", "\"traditions\": [{\"id\": \"other\", \"name\": \"Other\", \"saints\": [\"kabir\"]}, ")
        val one = Archive.read(two, members = """{"same": {"other": "bhakti"}}""")
        assertEquals(listOf("bhakti"), one.traditions.map { it.id })
        assertEquals(setOf("mira", "kabir"), one.traditions[0].saints.map { it.id }.toSet())
        assertEquals(2, Archive.read(two, members = """{"same": {"other": "gone"}}""").traditions.size)
        val told = Archive.read(SAMPLE, reels = reels.replace("\"reel\"", "\"old\""))
        assertEquals(1, told.posts.count { it.id == "old" })
    }

    @Test fun `a picture that cannot be fetched leaves no empty page`() {
        val less = sample(setOf("/media/m2.jpg", "/media/g1.jpg", "/media/mira.jpg"))
        assertEquals(listOf("/media/m1.jpg"), less.post("new")!!.slides)
        assertNull(less.post("old"))
        assertNull(less.saint("mira")!!.portrait)
    }

    @Test fun `a newer reel comes beside the post and does not take its place`() {
        val reel = """{"id": "reel", "slides": ["/media/r.jpg"], "video": "/media/r.mp4", "saints": ["mira", "kabir"]},"""
        val archive = Archive.read(SAMPLE.replace("\"posts\": [", "\"posts\": [$reel"))
        assertEquals("new", archive.saint("mira")!!.post!!.id)
        assertEquals(listOf("reel"), archive.saint("mira")!!.reels.map { it.id })
        assertNull(archive.saint("kabir")!!.post)
        assertEquals(listOf("reel"), archive.saint("kabir")!!.reels.map { it.id })
        assertEquals(listOf("/media/r.mp4"), archive.films())
        assertEquals("film/", filmOf("/media/r.mp4").take(5))
    }

    @Test fun `content for a later app is refused as such`() {
        assertThrows(UnknownFormat::class.java) { Archive.read(SAMPLE.replace("\"format\": 1", "\"format\": 2")) }
        assertThrows(UnknownFormat::class.java) { Archive.read("""{"error": "Try again"}""") }
    }

    @Test fun `centuries count from one on both sides`() {
        assertEquals(-6, archive.saint("buddha")!!.century)
        assertEquals(15, archive.saint("kabir")!!.century)
        assertEquals(16, archive.saint("mira")!!.century)
        assertNull(archive.saint("nobody")!!.century)
        fun century(year: Int) = Archive.read("""{"format": 1, "saints": [{"id": "a", "name": "A", "born": $year, "samadhi": $year}]}""").saints.single().century
        assertEquals(listOf(-2, -1, -1, 1, 1, 2), listOf(-101, -100, -1, 1, 100, 101).map(::century))
    }

    @Test fun `relationships come first and say what they are`() {
        val kin = archive.saint("mira")!!.kin
        assertEquals(Reason(Tie.KNOWN, "Guru"), kin.first { it.saint.id == "ravidas" }.reason)
        assertEquals("ravidas", kin.first().saint.id)
        // Listed as related without a role: the reason is what they share, never a guess.
        assertEquals(Reason(Tie.TRADITION), kin.first { it.saint.id == "kabir" }.reason)
        assertEquals(Reason(Tie.PLACE, "Varanasi"), archive.saint("kabir")!!.kin.first { it.saint.id == "ravidas" }.reason)
    }

    @Test fun `nobody is a dead end and nobody meets themselves`() {
        for (saint in archive.saints) {
            assertTrue(saint.id, saint.kin.isNotEmpty())
            assertTrue(saint.id, saint.kin.none { it.saint === saint })
        }
        assertTrue(archive.saint("nobody")!!.kin.all { it.reason == null })
    }

    @Test fun `finds names without accents, by any word, then by place`() {
        assertEquals(listOf("mira"), names("mira"))
        assertEquals(listOf("mira"), names("bai m"))
        assertEquals(listOf("kabir", "ravidas"), names("varan"))
        assertEquals(archive.saints.size, names("").size)
        assertTrue(names("xyz").isEmpty())
    }

    @Test fun `every letter offered leads to somebody and no other does`() {
        for (typed in listOf("", "k", "ka", "mira", "mira ", "v", "known by")) {
            val offered = archive.nextLetters(typed)
            for (letter in 'a'..'z') assertEquals("$typed + $letter", names(typed + letter).isNotEmpty(), letter in offered)
        }
    }

    @Test fun `files are named as the pack builder names them`() {
        assertEquals("slide/23e3455918df28d9.jpg", fileOf(Role.SLIDE, "/media/media/2026-07-28/mira bai.jpg"))
    }
}

class MissingTest {
    private val archive = sample()
    private val portraits = listOf("/media/kabir.jpg", "/media/mira.jpg", "/media/ravidas.jpg")
    private val all = archive.images().map { (role, src) -> fileOf(role, src) }.toSet()
    private val faces = mapOf("/media/kabir.jpg" to floatArrayOf(0f, 0f, 1f, 1f, 40f, 20f), "/media/mira.jpg" to floatArrayOf(0f, 0f, 1f, 1f, 50f, 30f), "/media/ravidas.jpg" to floatArrayOf(0f, 0f, 1f, 1f, 50f, 30f)).mapKeys { keyOf(it.key) }

    @Test fun `nothing is fetched when everything is there`() = assertTrue(missing(archive, faces) { it in all }.isEmpty())

    @Test fun `an empty tablet fetches each picture once, for all its uses`() {
        val jobs = missing(archive, emptyMap()) { false }
        assertEquals(6, jobs.size)
        assertEquals(setOf(Role.COVER, Role.SLIDE), jobs.first { it.src == "/media/m1.jpg" }.roles)
        for (src in portraits) assertEquals(setOf(Role.HERO, Role.FACE), jobs.first { it.src == src }.roles)
    }

    @Test fun `only the picture that is gone is fetched`() {
        val job = missing(archive, faces) { it in all && it != fileOf(Role.SLIDE, "/media/m2.jpg") }.single()
        assertEquals("/media/m2.jpg", job.src)
        assertEquals(setOf(Role.SLIDE), job.roles)
    }

    @Test fun `a portrait is cut again when an editor moves its middle`() {
        val moved = faces + (keyOf("/media/kabir.jpg") to floatArrayOf(0f, 0f, 1f, 1f, 60f, 20f))
        val job = missing(archive, moved) { it in all }.single()
        assertEquals("/media/kabir.jpg", job.src)
        assertEquals(setOf(Role.HERO, Role.FACE), job.roles)
        assertEquals(40f, job.focus!![0])
    }
}
