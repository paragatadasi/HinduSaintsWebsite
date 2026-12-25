package org.hindusaints.kiosk.core

import android.content.Context
import android.content.res.Configuration
import android.content.res.Resources
import android.text.format.DateFormat
import org.hindusaints.kiosk.R
import org.hindusaints.kiosk.content.Reason
import org.hindusaints.kiosk.content.Tie
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone
import kotlin.math.abs
import kotlin.properties.ReadOnlyProperty

/**
 * The languages a visitor can choose, each called what its speakers call it. The texts are in
 * res/values-<code>/words.xml. A new language needs that file and a line here.
 */
enum class Language(val code: String, val title: String, tag: String = code, val indic: Boolean = false, private val ready: Boolean = true) {
    ENGLISH("en", "English", "en-GB"),
    GERMAN("de", "Deutsch"),
    FRENCH("fr", "Français"),
    SPANISH("es", "Español"),
    ITALIAN("it", "Italiano"),
    PORTUGUESE("pt", "Português", "pt-PT"),
    DUTCH("nl", "Nederlands"),
    POLISH("pl", "Polski"),
    CZECH("cs", "Čeština"),
    RUSSIAN("ru", "Русский"),
    HINDI("hi", "हिन्दी", indic = true),
    BENGALI("bn", "বাংলা", indic = true),
    MARATHI("mr", "मराठी", indic = true),
    TELUGU("te", "తెలుగు", indic = true),
    TAMIL("ta", "தமிழ்", indic = true),
    GUJARATI("gu", "ગુજરાતી", indic = true),
    KANNADA("kn", "ಕನ್ನಡ", indic = true),
    MALAYALAM("ml", "മലയാളം", indic = true),
    // Translated, but nobody who speaks them has read them yet. Without "ready = false" visitors can choose them.
    PUNJABI("pa", "ਪੰਜਾਬੀ", indic = true, ready = false),
    ODIA("or", "ଓଡ଼ିଆ", indic = true, ready = false);

    val locale: Locale = Locale.forLanguageTag(tag)

    /** The same digits in every language, because years and numbers of vitrines are also written in the rooms. */
    val dates: Locale = Locale.forLanguageTag("$tag-u-nu-latn")

    companion object {
        /** Those that visitors and staff can choose. */
        val offered = entries.filter { it.ready }

        fun of(code: String?) = offered.firstOrNull { it.code == code } ?: ENGLISH
    }
}

/** What visitors read, in the language that was chosen. Names and texts about the saints come from the archive. */
object Words {
    private class Book(val language: Language, val texts: Resources, val centuries: Centuries)

    private lateinit var context: Context

    // Covers are printed on other threads and need the words too, so all of it changes at once.
    @Volatile private lateinit var book: Book

    /** Goes up with every change of language, so what was made of words knows when to be made again. */
    @Volatile var edition = 0
        private set

    val language get() = book.language

    fun load(context: Context, language: Language) {
        this.context = context
        use(language)
    }

    fun use(language: Language) {
        val texts = texts(language)
        fun text(id: Int) = texts.getText(id).toString()
        book = Book(language, texts, Centuries(texts.getBoolean(R.bool.roman_centuries), text(R.string.century), text(R.string.century_odd), text(R.string.era_one), text(R.string.era_range), text(R.string.bce)))
        edition += 1
    }

    private fun texts(language: Language) = context.createConfigurationContext(Configuration(context.resources.configuration).apply { setLocale(language.locale) }).resources

    /** One text in every language, in the order of [Language]. */
    fun everywhere(id: Int): List<String> = Language.offered.map { texts(it).getText(id).toString() }

    // Filled in here and not by Android, which would write Marathi and Bengali numbers in other digits.
    operator fun get(id: Int, vararg with: Any): String = book.texts.getText(id).toString().let { if (with.isEmpty()) it else it.format(Locale.ROOT, *with) }
    fun count(id: Int, number: Int): String = book.texts.getQuantityText(id, number).toString().format(Locale.ROOT, number)

    /** A title in two voices. */
    fun heading(id: Int, size: Float = 96f, room: Float = Screen.WIDTH - 2 * Screen.EDGE): Heading = get(id).split('|').let { Heading(it[0], it.getOrElse(1) { "" }, size, room) }
    fun pair(id: Int): Pair<String, String> = get(id).split('|').let { it[0] to it.getOrElse(1) { "" } }

    val centuries get() = book.centuries

    /** "25 July 2026", or without the day "July 2026". */
    fun date(year: Int, month: Int, day: Int?): String {
        val locale = book.language.dates
        val zone = TimeZone.getTimeZone("UTC")
        val moment = Calendar.getInstance(zone).apply {
            clear()
            set(year, month - 1, day ?: 1)
        }
        return SimpleDateFormat(DateFormat.getBestDateTimePattern(locale, if (day == null) "MMMMyyyy" else "dMMMMyyyy"), locale).apply { timeZone = zone }.format(moment.time)
    }

    /** The website writes "Born 1936" where only one year is known. */
    fun dates(written: String): String = when {
        written.startsWith(BORN) -> get(R.string.born, written.removePrefix(BORN))
        written.startsWith(SAMADHI) -> get(R.string.samadhi, written.removePrefix(SAMADHI))
        else -> written
    }

    /** Whether [dates] changes anything. */
    fun translates(written: String?) = written != null && (written.startsWith(BORN) || written.startsWith(SAMADHI))

    fun reason(reason: Reason): String = when (reason.tie) {
        Tie.TRADITION -> get(R.string.same_tradition)
        Tie.PLACE -> get(R.string.also_in, reason.detail.orEmpty())
        Tie.ERA -> get(R.string.same_era)
        // A word the website has added since stays as it was written.
        Tie.KNOWN -> roles[reason.detail]?.let { get(it) } ?: reason.detail.orEmpty()
    }

    private val roles = mapOf(
        "Guru" to R.string.guru, "Disciple" to R.string.disciple, "Associated" to R.string.associated, "Incarnation" to R.string.incarnation,
        "Lineage" to R.string.lineage, "Influence" to R.string.influence, "Husband" to R.string.husband, "Wife" to R.string.wife,
        "Contemporary" to R.string.contemporary, "Related" to R.string.related, "Household" to R.string.household, "Family" to R.string.family,
        "Child" to R.string.child, "Parent" to R.string.parent, "Son" to R.string.son, "Daughter" to R.string.daughter,
        "Father" to R.string.father, "Mother" to R.string.mother
    )

    private const val BORN = "Born "
    private const val SAMADHI = "Samadhi "
}

/** Something made of words. It is made again when the language has changed. */
fun <T : Any> spoken(make: () -> T): ReadOnlyProperty<Any?, T> {
    var edition = -1
    var made: T? = null
    return ReadOnlyProperty { _, _ ->
        if (edition != Words.edition || made == null) {
            edition = Words.edition
            made = make()
        }
        made!!
    }
}

/**
 * How a language counts centuries: "15th century", "XVe siècle", "siglo XV". [form] is what stands before the
 * number, right behind it, and after it. [odd] lists the endings that differ, as in "1=st;2=nd".
 * [early] is what stands before or after a century before the common era: "6th century BCE", "ई.पू. 6ठी सदी".
 */
class Centuries(private val roman: Boolean, form: String, odd: String, private val one: String, private val range: String, early: String) {
    private val parts = form.split('|')
    private val endings = odd.split(';').filter { '=' in it }.associate { it.substringBefore('=').toInt() to it.substringAfter('=') }

    private val sooner = early.substringBefore('|')
    private val later = early.substringAfter('|')

    val before get() = parts[0]
    val after get() = parts[2]

    fun number(century: Int) = abs(century).let { if (roman) roman(it) else "$it" }

    /** What stands right behind the number, which is negative before the common era. */
    fun ending(century: Int) = (endings[abs(century)] ?: parts[1])
    fun sooner(century: Int) = if (century < 0) sooner else ""
    fun later(century: Int) = if (century < 0) later else ""

    private fun named(century: Int) = number(century) + ending(century)

    /** When the saints of a tradition lived. */
    fun era(first: Int, last: Int): String = when {
        first == last -> one.format(Locale.ROOT, sooner(first) + named(first)) + later(first)
        // With both of them before the common era, saying so once at the end is enough.
        last < 0 -> range.format(Locale.ROOT, sooner + named(first), named(last)) + later
        else -> range.format(Locale.ROOT, sooner(first) + named(first) + later(first), named(last))
    }

    private fun roman(number: Int): String {
        var left = number
        return buildString { for ((value, letters) in ROMAN) while (left >= value) { append(letters); left -= value } }
    }

    private companion object {
        val ROMAN = listOf(10 to "X", 9 to "IX", 5 to "V", 4 to "IV", 1 to "I")
    }
}
