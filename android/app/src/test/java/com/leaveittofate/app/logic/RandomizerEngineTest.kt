package com.leaveittofate.app.logic

import com.leaveittofate.app.model.ListToolId
import com.leaveittofate.app.model.RandomizerMode
import com.leaveittofate.app.model.ValidationOutcome
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class RandomizerEngineTest {

    @Test
    fun presetsPaletteAndDefaultToolsArePopulated() {
        assertEquals(4, RandomizerEngine.PRESETS.size)
        assertEquals(10, RandomizerEngine.SLICE_PALETTE.size)
        val defaults = RandomizerEngine.defaultToolOptions()
        assertEquals(ListToolId.entries.size, defaults.size)
        assertTrue(defaults[ListToolId.WHEEL]?.options?.isNotEmpty() == true)
        assertTrue(defaults[ListToolId.TEAMS]?.options?.isNotEmpty() == true)
    }

    @Test
    fun pickRandomIndexStaysWithinBounds() {
        assertEquals(0, RandomizerEngine.pickRandomIndex(5) { 0.0 })
        assertEquals(4, RandomizerEngine.pickRandomIndex(5) { 0.99999 })
        assertEquals(4, RandomizerEngine.pickRandomIndex(5) { 1.5 })
        assertEquals(0, RandomizerEngine.pickRandomIndex(5) { -0.5 })
    }

    @Test(expected = IllegalArgumentException::class)
    fun pickRandomIndexRejectsNonPositiveLength() {
        RandomizerEngine.pickRandomIndex(0)
    }

    @Test
    fun fisherYatesShufflePreservesItems() {
        val source = listOf("A", "B", "C", "D")
        val shuffled = RandomizerEngine.fisherYatesShuffle(source) { 0.0 }
        assertEquals(source.sorted(), shuffled.sorted())
        assertEquals(emptyList<String>(), RandomizerEngine.fisherYatesShuffle(emptyList<String>()))
    }

    @Test
    fun wheelTargetAngleAlignsEverySlice() {
        val sliceCount = 6
        var current = 0f
        for (winIdx in 0 until sliceCount) {
            val target = RandomizerEngine.calculateWheelTargetAngle(current, winIdx, sliceCount, 5)
            assertTrue(target > current + 5 * 360f)
            assertEquals(winIdx, RandomizerEngine.resolveSliceFromAngle(target, sliceCount))
            current = target
        }
        val exactMatch = RandomizerEngine.calculateWheelTargetAngle(315f, 0, 4, 5)
        assertEquals(0, RandomizerEngine.resolveSliceFromAngle(exactMatch, 4))
    }

    @Test
    fun rollDiceAndRandomRangeValidateAndCompute() {
        assertEquals(listOf(1, 1, 1), RandomizerEngine.rollDiceValues(3, 6) { 0.0 })
        assertEquals(listOf(6, 6), RandomizerEngine.rollDiceValues(2, 6) { 0.9999 })
        assertEquals(10, RandomizerEngine.randomIntInRange(10, 20) { 0.0 })
        assertEquals(20, RandomizerEngine.randomIntInRange(10, 20) { 0.9999 })
    }

    @Test
    fun splitIntoTeamsDistributesEvenly() {
        val items = listOf("1", "2", "3", "4", "5", "6", "7")
        val teams = RandomizerEngine.splitIntoTeams(items, 3) { 0.5 }
        assertEquals(3, teams.size)
        assertEquals(listOf(3, 2, 2), teams.map { it.size })
    }

    @Test
    fun validationBulkImportAndEliminationWorkAccurately() {
        assertTrue(RandomizerEngine.validateOptionInput("  ", emptyList()) is ValidationOutcome.Invalid)
        assertTrue(RandomizerEngine.validateOptionInput("x".repeat(81), emptyList()) is ValidationOutcome.Invalid)
        assertTrue(RandomizerEngine.validateOptionInput("Ramen", listOf("ramen")) is ValidationOutcome.Invalid)
        assertEquals(ValidationOutcome.Valid("Tacos"), RandomizerEngine.validateOptionInput(" Tacos ", listOf("Ramen")))

        val bulk = RandomizerEngine.parseBulkOptions(
            rawText = " , Alpha, beta\n\nALPHA; Gamma\n${"z".repeat(81)}\nDelta , ",
            existing = listOf("Beta")
        )
        assertEquals(listOf("Beta", "Alpha", "Gamma", "Delta"), bulk.nextOptions)
        assertEquals(3, bulk.addedCount)
        assertEquals(3, bulk.skippedCount)

        assertTrue(RandomizerEngine.validateRange("", "10") is ValidationOutcome.Invalid)
        assertTrue(RandomizerEngine.validateRange("1.5", "10") is ValidationOutcome.Invalid)
        assertTrue(RandomizerEngine.validateRange("20", "10") is ValidationOutcome.Invalid)
        assertTrue(RandomizerEngine.validateRange("0", "1000000001") is ValidationOutcome.Invalid)
        assertEquals(ValidationOutcome.Valid(-5 to 25), RandomizerEngine.validateRange(" -5 ", " 25 "))

        val items = listOf("A", "B", "C")
        assertEquals(items, RandomizerEngine.applyElimination(items, "B", false))
        assertEquals(items, RandomizerEngine.applyElimination(items, "Z", true))
        assertEquals(listOf("A", "C"), RandomizerEngine.applyElimination(items, "B", true))
    }

    @Test
    fun historyHelpersCapAndValidate() {
        val e1 = RandomizerEngine.createHistoryEntry(RandomizerMode.WHEEL, "A", null, 100L, "1")
        val e2 = RandomizerEngine.createHistoryEntry(RandomizerMode.HAT, "B", "detail", 200L, "2")
        val list = RandomizerEngine.prependHistory(listOf(e1), e2, 1)
        assertEquals(listOf(e2), list)
    }
}
