package org.hindusaints.kiosk.system

import android.content.Context
import android.content.SharedPreferences
import org.hindusaints.kiosk.core.Language
import java.security.MessageDigest

/** What staff can change. It stays on the tablet and survives updates. */
class Settings(context: Context) {
    private val store: SharedPreferences = context.getSharedPreferences("settings", Context.MODE_PRIVATE)

    /** The website whose archive is shown. */
    var server: String
        get() = store.getString("server", null) ?: SERVER
        set(value) = store.edit().putString("server", value.trim().trimEnd('/')).apply()

    /** Opens the website's list of who stands in which vitrine. It is sent there and shown to nobody. */
    var museumKey: String
        get() = store.getString("museumKey", null).orEmpty()
        set(value) = store.edit().putString("museumKey", value.trim()).apply()

    /** Looks for new content by itself. */
    var automatic: Boolean
        get() = store.getBoolean("automatic", true)
        set(value) = store.edit().putBoolean("automatic", value).apply()

    /** Seconds without a touch before the screen asks whether anybody is still there. */
    var patience: Int
        get() = store.getInt("patience", 90)
        set(value) = store.edit().putInt("patience", value).apply()

    /** The language the screen begins in, for every visitor anew. */
    var language: Language
        get() = Language.of(store.getString("language", null))
        set(value) = store.edit().putString("language", value.code).apply()

    /** Reels are heard as well as seen. */
    var sound: Boolean
        get() = store.getBoolean("sound", true)
        set(value) = store.edit().putBoolean("sound", value).apply()

    /** How far the lower panel sits above the edge of the screen, in units of the layout. */
    var lift: Int
        get() = store.getInt("lift", 110)
        set(value) = store.edit().putInt("lift", value).apply()

    /** The resting screen is off during these hours, in minutes since midnight in the museum. */
    var night: Boolean
        get() = store.getBoolean("night", true)
        set(value) = store.edit().putBoolean("night", value).apply()

    var darkFrom: Int
        get() = store.getInt("darkFrom", 23 * 60)
        set(value) = store.edit().putInt("darkFrom", value).apply()

    var darkTo: Int
        get() = store.getInt("darkTo", 5 * 60 + 30)
        set(value) = store.edit().putInt("darkTo", value).apply()

    /** Opens by itself after a restart. A tablet that is locked to the app always does. */
    var home: Boolean
        get() = store.getBoolean("home", false)
        set(value) = store.edit().putBoolean("home", value).apply()

    /** The last measurement, in words. */
    var speed: String?
        get() = store.getString("speed", null)
        set(value) = store.edit().putString("speed", value).apply()

    /** When the website last answered. */
    var checkedAt: Long
        get() = store.getLong("checkedAt", 0)
        set(value) = store.edit().putLong("checkedAt", value).apply()

    val hasPin get() = store.contains("pin")

    fun choosePin(pin: String) = store.edit().putString("pin", hash(pin)).apply()

    fun forgetPin() = store.edit().remove("pin").apply()

    fun isPin(pin: String) = store.getString("pin", null) == hash(pin)

    private fun hash(pin: String) = MessageDigest.getInstance("SHA-256").digest("hindu-saints:$pin".toByteArray()).joinToString("") { "%02x".format(it) }

    companion object {
        const val SERVER = "https://hindusaints.org"

        /** Whether [minute] falls into the night, which usually goes past midnight. */
        fun isNight(minute: Int, from: Int, to: Int) = if (from <= to) minute in from until to else minute >= from || minute < to

        /** Only encrypted addresses, except for a website on a developer's own computer. */
        fun isServer(address: String) = Regex("https://[A-Za-z0-9.-]+(:\\d+)?/?").matches(address.trim()) || Regex("http://(10\\.0\\.2\\.2|localhost|127\\.0\\.0\\.1)(:\\d+)?/?").matches(address.trim())
    }
}
