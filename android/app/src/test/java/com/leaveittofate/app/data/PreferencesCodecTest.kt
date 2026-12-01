package com.leaveittofate.app.data

import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.HistoryEntry
import com.leaveittofate.app.model.ListToolId
import com.leaveittofate.app.model.RandomizerMode
import com.leaveittofate.app.model.ToolListConfig
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PreferencesCodecTest {

    @Test
    fun toolOptionsRoundTripAndMalformedRecovery() {
        val custom = RandomizerEngine.defaultToolOptions().toMutableMap()
        custom[ListToolId.WHEEL] = ToolListConfig(options = listOf("Pizza", "Ramen"), eliminationMode = true)
        custom[ListToolId.TEAMS] = ToolListConfig(options = listOf("Alex", "Sam"), eliminationMode = false)

        val encoded = PreferencesCodec.encodeToolOptions(custom)
        val decoded = PreferencesCodec.decodeToolOptions(encoded)
        assertEquals(listOf("Pizza", "Ramen"), decoded[ListToolId.WHEEL]?.options)
        assertEquals(true, decoded[ListToolId.WHEEL]?.eliminationMode)
        assertEquals(listOf("Alex", "Sam"), decoded[ListToolId.TEAMS]?.options)

        assertEquals(RandomizerEngine.defaultToolOptions(), PreferencesCodec.decodeToolOptions(null))
        assertEquals(RandomizerEngine.defaultToolOptions(), PreferencesCodec.decodeToolOptions("{invalid"))
        val filtered = PreferencesCodec.decodeToolOptions(
            """{"wheel":{"options":[" Valid ","","${"x".repeat(90)}"],"eliminationMode":false}}"""
        )
        assertEquals(listOf("Valid"), filtered[ListToolId.WHEEL]?.options)
    }

    @Test
    fun historyRoundTripAndMalformedRecovery() {
        val entries = listOf(
            HistoryEntry("1", RandomizerMode.WHEEL, "Pizza", "Eliminated", 1000L),
            HistoryEntry("2", RandomizerMode.COIN, "Heads", null, 2000L)
        )
        val encoded = PreferencesCodec.encodeHistory(entries)
        assertEquals(entries, PreferencesCodec.decodeHistory(encoded))

        assertEquals(emptyList<HistoryEntry>(), PreferencesCodec.decodeHistory(null))
        assertEquals(emptyList<HistoryEntry>(), PreferencesCodec.decodeHistory("not-json"))
        val partial = PreferencesCodec.decodeHistory(
            """[{"id":"1","mode":"UNKNOWN","result":"X","timestamp":1},{"id":"2","mode":"DICE","result":"6","timestamp":50}]"""
        )
        assertEquals(1, partial.size)
        assertEquals("6", partial.first().result)
    }

    @Test
    fun formatHistoryTimeFormatsIntervals() {
        val now = 1_700_000_000_000L
        assertEquals("Just now", PreferencesCodec.formatHistoryTime(now - 20_000L, now))
        assertEquals("5m ago", PreferencesCodec.formatHistoryTime(now - 5 * 60_000L, now))
        assertEquals("3h ago", PreferencesCodec.formatHistoryTime(now - 3 * 3_600_000L, now))
        assertTrue(PreferencesCodec.formatHistoryTime(now - 48 * 3_600_000L, now).isNotEmpty())
    }

    @Test
    fun exclusionsRoundTripAndMalformedRecovery() {
        val rules = listOf("Alex" to "Jordan", "Sam" to "Taylor")
        val encoded = PreferencesCodec.encodeExclusions(rules)
        assertEquals(rules, PreferencesCodec.decodeExclusions(encoded))
        assertEquals(emptyList<Pair<String, String>>(), PreferencesCodec.decodeExclusions(null))
        assertEquals(emptyList<Pair<String, String>>(), PreferencesCodec.decodeExclusions("{bad"))
        assertEquals(
            listOf("Alex" to "Sam"),
            PreferencesCodec.decodeExclusions("""[["Alex","Sam"],["Same","same"],["OnlyOne"]]""")
        )
    }
}
