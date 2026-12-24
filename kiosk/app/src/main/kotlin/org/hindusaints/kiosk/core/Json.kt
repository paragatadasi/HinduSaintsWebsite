package org.hindusaints.kiosk.core

/** Reads JSON into maps, lists, strings, doubles and booleans. Small, quick and free of Android, so tests can run it. */
class Json private constructor(private val text: String) {
    private var at = 0

    private fun value(): Any? {
        space()
        return when (val character = text[at]) {
            '{' -> {
                at += 1
                val map = LinkedHashMap<String, Any?>()
                space()
                if (text[at] == '}') at += 1 else while (true) {
                    space()
                    val key = string()
                    space()
                    expect(':')
                    map[key] = value()
                    if (!more('}')) break
                }
                map
            }
            '[' -> {
                at += 1
                val list = ArrayList<Any?>()
                space()
                if (text[at] == ']') at += 1 else while (true) {
                    list.add(value())
                    if (!more(']')) break
                }
                list
            }
            '"' -> string()
            't' -> word("true", true)
            'f' -> word("false", false)
            'n' -> word("null", null)
            else -> if (character == '-' || character in '0'..'9') number() else fail()
        }
    }

    private fun more(close: Char): Boolean {
        space()
        return when (text[at++]) {
            ',' -> true
            close -> false
            else -> fail()
        }
    }

    private fun string(): String {
        expect('"')
        var start = at
        var built: StringBuilder? = null
        while (true) {
            val character = text[at]
            if (character == '"') {
                val piece = text.substring(start, at)
                at += 1
                return built?.append(piece)?.toString() ?: piece
            }
            if (character == '\\') {
                val builder = built ?: StringBuilder().also { built = it }
                builder.append(text, start, at)
                when (val escape = text[at + 1]) {
                    'n' -> builder.append('\n')
                    't' -> builder.append('\t')
                    'r' -> builder.append('\r')
                    'b' -> builder.append('\b')
                    'f' -> builder.append('\u000C')
                    'u' -> {
                        builder.append(text.substring(at + 2, at + 6).toInt(16).toChar())
                        at += 4
                    }
                    else -> builder.append(escape)
                }
                at += 2
                start = at
            } else at += 1
        }
    }

    private fun number(): Double {
        val start = at
        while (at < text.length && (text[at] in '0'..'9' || text[at] in "+-.eE")) at += 1
        return text.substring(start, at).toDouble()
    }

    private fun <Value> word(word: String, value: Value): Value {
        if (!text.startsWith(word, at)) fail()
        at += word.length
        return value
    }

    private fun space() {
        while (at < text.length && text[at].isWhitespace()) at += 1
        if (at >= text.length) fail()
    }

    private fun expect(character: Char) {
        if (text[at] != character) fail()
        at += 1
    }

    private fun fail(): Nothing = throw IllegalArgumentException("Unexpected JSON at $at")

    companion object {
        /** Throws when the text is not complete JSON, so half a download is never mistaken for content. */
        fun parse(text: String): Any? = try {
            Json(text).run {
                val value = value()
                while (at < text.length) if (!text[at++].isWhitespace()) fail()
                value
            }
        } catch (cut: IndexOutOfBoundsException) {
            throw IllegalArgumentException("Incomplete JSON", cut)
        }
    }
}

@Suppress("UNCHECKED_CAST")
fun Any?.asMap(): Map<String, Any?> = this as? Map<String, Any?> ?: emptyMap()
fun Any?.asList(): List<Any?> = this as? List<Any?> ?: emptyList()
fun Any?.asText(): String? = (this as? String)?.takeIf { it.isNotBlank() }
fun Any?.asNumber(): Float? = (this as? Double)?.toFloat()
