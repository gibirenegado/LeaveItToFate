package com.leaveittofate.app.logic

import com.leaveittofate.app.model.HarmonyMode
import com.leaveittofate.app.model.ListToolId
import com.leaveittofate.app.model.PairerResult
import com.leaveittofate.app.model.RandomizerMode
import com.leaveittofate.app.model.ValidationOutcome
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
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
    fun pcsoLottoCovers642Through658WithSortedUniqueNumbers() {
        assertEquals(
            listOf("6/42", "6/45", "6/49", "6/55", "6/58"),
            RandomizerEngine.PCSO_LOTTO_GAMES.map { it.code }
        )
        RandomizerEngine.PCSO_LOTTO_GAMES.forEach { game ->
            val pick = RandomizerEngine.generateLottoNumbers(game.maxNumber, game.pickCount)
            assertEquals(6, pick.size)
            assertEquals(6, pick.toSet().size)
            assertTrue(pick.all { it in 1..game.maxNumber })
            assertEquals(pick.sorted(), pick)
        }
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

    @Test
    fun horseRaceStepAndRankWork() {
        val next = RandomizerEngine.stepHorseProgress(listOf(10f, 50f, 100f), 100f) { 0.5 }
        assertTrue(next[0] > 10f)
        assertTrue(next[1] > 50f)
        assertEquals(100f, next[2], 0.001f)
        assertEquals(listOf(1, 2, 0), RandomizerEngine.rankHorseIndices(listOf(10f, 80f, 80f)))
    }

    @Test
    fun bottleAngleAndClosestSeatMatch() {
        var angle = 0f
        for (i in 0 until 6) {
            val target = RandomizerEngine.calculateBottleTargetAngle(angle, i, 6, 7)
            assertTrue(target >= angle + 7 * 360f)
            assertEquals(i, RandomizerEngine.resolveBottleWinnerIndex(target, 6))
            angle = target
        }
        assertEquals(0, RandomizerEngine.resolveBottleWinnerIndex(350f, 4))
    }

    @Test
    fun secretPairerRespectsExclusionsAndDetectsImpossibleRules() {
        assertTrue(RandomizerEngine.generateSecretPairs(listOf("Alex", "Sam")) is PairerResult.Error)

        val people = listOf("Alex", "Jordan", "Sam", "Taylor", "Casey")
        val exclusions = listOf("Alex" to "Jordan", "Sam" to "Taylor")
        val result = RandomizerEngine.generateSecretPairs(people, exclusions)
        assertTrue(result is PairerResult.Success)
        val pairs = (result as PairerResult.Success).pairs
        assertEquals(people.size, pairs.size)
        assertEquals(people.size, pairs.map { it.recipient }.toSet().size)
        pairs.forEach { assertNotEquals(it.giver, it.recipient) }
        assertNotEquals("Jordan", pairs.first { it.giver == "Alex" }.recipient)

        val impossible = RandomizerEngine.generateSecretPairs(
            listOf("Alex", "Jordan", "Sam"),
            listOf("Alex" to "Jordan", "Alex" to "Sam")
        )
        assertTrue(impossible is PairerResult.Error)
    }

    @Test
    fun colorPaletteRespectsLocksHarmoniesAndContrast() {
        assertEquals("#00FF10", RandomizerEngine.rgbToHex(0, 255, 16))
        assertEquals(true, RandomizerEngine.shouldUseDarkText(255, 255, 255))
        assertEquals(false, RandomizerEngine.shouldUseDarkText(10, 15, 30))

        val locked = RandomizerEngine.createSwatchFromHsl(210, 80, 50)
        HarmonyMode.entries.forEach { harmony ->
            val palette = RandomizerEngine.generateColorPalette(5, harmony, listOf(null, locked))
            assertEquals(5, palette.size)
            assertEquals(locked, palette[1])
        }
        assertEquals(1, RandomizerEngine.generateColorPalette(1, HarmonyMode.PASTEL).size)
    }

    @Test
    fun bottleAngleReadoutFormatsDegreesClockAndCompass() {
        val north = RandomizerEngine.formatBottleAngle(0f)
        assertEquals(0, north.degrees)
        assertEquals(12, north.clockPosition)
        assertEquals("N", north.compass)

        val east = RandomizerEngine.formatBottleAngle(90f)
        assertEquals(90, east.degrees)
        assertEquals(3, east.clockPosition)
        assertEquals("E", east.compass)

        val nw = RandomizerEngine.formatBottleAngle(-45f)
        assertEquals(315, nw.degrees)
        assertEquals(11, nw.clockPosition)
        assertEquals("NW", nw.compass)
    }

    @Test
    fun fingerChooserSpotlightAndScatterStayBoundedAndNonRepeating() {
        val twoSeq = RandomizerEngine.generateSpotlightSequence(2, 1, 8)
        assertEquals(8, twoSeq.size)
        assertEquals(1, twoSeq.last())
        for (i in 1 until twoSeq.size) {
            assertNotEquals(twoSeq[i], twoSeq[i - 1])
        }

        val multiSeq = RandomizerEngine.generateSpotlightSequence(5, 3, 20)
        assertEquals(20, multiSeq.size)
        assertEquals(3, multiSeq.last())
        for (i in 1 until multiSeq.size) {
            assertNotEquals(multiSeq[i], multiSeq[i - 1])
        }

        val spots = RandomizerEngine.generateScatteredSpots(6)
        assertEquals(6, spots.size)
        spots.forEach { coord ->
            assertTrue(coord.xFraction in 0.14f..0.86f)
            assertTrue(coord.yFraction in 0.16f..0.84f)
        }
    }
}
