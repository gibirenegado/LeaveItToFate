package com.leaveittofate.app.logic

import com.leaveittofate.app.model.BulkImportResult
import com.leaveittofate.app.model.HistoryEntry
import com.leaveittofate.app.model.ListToolId
import com.leaveittofate.app.model.PresetList
import com.leaveittofate.app.model.RandomizerMode
import com.leaveittofate.app.model.SlicePaletteColor
import com.leaveittofate.app.model.ToolListConfig
import com.leaveittofate.app.model.ValidationOutcome
import kotlin.math.floor
import kotlin.random.Random

object RandomizerEngine {

    val SLICE_PALETTE: List<SlicePaletteColor> = listOf(
        SlicePaletteColor(0xFF2563EBL, 0xFFFFFFFFL),
        SlicePaletteColor(0xFF06B6D4L, 0xFF042F2EL),
        SlicePaletteColor(0xFF4F46E5L, 0xFFFFFFFFL),
        SlicePaletteColor(0xFF10B981L, 0xFF022C22L),
        SlicePaletteColor(0xFF7C3AEDL, 0xFFFFFFFFL),
        SlicePaletteColor(0xFF0284C7L, 0xFFFFFFFFL),
        SlicePaletteColor(0xFF14B8A6L, 0xFF042F2EL),
        SlicePaletteColor(0xFF3B82F6L, 0xFFFFFFFFL),
        SlicePaletteColor(0xFF6366F1L, 0xFFFFFFFFL),
        SlicePaletteColor(0xFF0D9488L, 0xFFFFFFFFL)
    )

    val PRESETS: List<PresetList> = listOf(
        PresetList(
            id = "lunch",
            name = "Lunch Ideas",
            items = listOf("Ramen", "Tacos", "Mediterranean Bowl", "Wood-Fired Pizza", "Sushi", "Banh Mi")
        ),
        PresetList(
            id = "yes-no",
            name = "Yes / No",
            items = listOf("Yes", "No")
        ),
        PresetList(
            id = "dice-1-6",
            name = "1–6 Dice",
            items = listOf("1", "2", "3", "4", "5", "6")
        ),
        PresetList(
            id = "movie-night",
            name = "Movie Night",
            items = listOf("Sci-Fi Thriller", "Indie Comedy", "Mystery Classic", "Animated Feature", "Documentary", "Action Heist")
        )
    )

    val DEFAULT_OPTIONS: List<String> = PRESETS.first().items

    fun defaultToolOptions(): Map<ListToolId, ToolListConfig> {
        return mapOf(
            ListToolId.WHEEL to ToolListConfig(options = DEFAULT_OPTIONS, eliminationMode = false),
            ListToolId.HAT to ToolListConfig(options = DEFAULT_OPTIONS, eliminationMode = false),
            ListToolId.CARDS to ToolListConfig(options = DEFAULT_OPTIONS, eliminationMode = false),
            ListToolId.TEAMS to ToolListConfig(
                options = listOf("Alex", "Jordan", "Sam", "Taylor", "Riley", "Morgan"),
                eliminationMode = false
            )
        )
    }

    fun pickRandomIndex(length: Int, rng: () -> Double = { Random.nextDouble() }): Int {
        require(length > 0) { "Length must be positive." }
        val clamped = rng().coerceIn(0.0, 0.999999999999)
        return floor(clamped * length).toInt()
    }

    fun <T> fisherYatesShuffle(
        items: List<T>,
        rng: () -> Double = { Random.nextDouble() }
    ): List<T> {
        val copy = items.toMutableList()
        for (i in copy.size - 1 downTo 1) {
            val j = pickRandomIndex(i + 1, rng)
            val tmp = copy[i]
            copy[i] = copy[j]
            copy[j] = tmp
        }
        return copy
    }

    fun calculateWheelTargetAngle(
        currentRotation: Float,
        winningIndex: Int,
        sliceCount: Int,
        extraSpins: Int = 5
    ): Float {
        require(sliceCount > 0) { "Slice count must be positive." }
        require(winningIndex in 0 until sliceCount) { "Winning index out of bounds." }
        require(extraSpins >= 0) { "Extra spins must be non-negative." }

        val sliceAngle = 360f / sliceCount.toFloat()
        val centerAngle = (winningIndex + 0.5f) * sliceAngle
        val desiredMod = ((360f - centerAngle) % 360f + 360f) % 360f
        val currentMod = ((currentRotation % 360f) + 360f) % 360f
        var deltaMod = desiredMod - currentMod
        if (deltaMod <= 0f) {
            deltaMod += 360f
        }
        return currentRotation + extraSpins * 360f + deltaMod
    }

    fun resolveSliceFromAngle(angleDeg: Float, sliceCount: Int): Int {
        require(sliceCount > 0) { "Slice count must be positive." }
        val normalized = ((angleDeg % 360f) + 360f) % 360f
        val pointerAngle = (360f - normalized) % 360f
        val sliceAngle = 360f / sliceCount.toFloat()
        return (floor((pointerAngle / sliceAngle).toDouble()).toInt()) % sliceCount
    }

    fun rollDiceValues(
        count: Int,
        sides: Int = 6,
        rng: () -> Double = { Random.nextDouble() }
    ): List<Int> {
        require(count in 1..12) { "Dice count must be between 1 and 12." }
        require(sides >= 2) { "Dice sides must be at least 2." }
        return List(count) { pickRandomIndex(sides, rng) + 1 }
    }

    fun randomIntInRange(
        min: Int,
        max: Int,
        rng: () -> Double = { Random.nextDouble() }
    ): Int {
        require(min <= max) { "Minimum cannot exceed maximum." }
        val span = max.toLong() - min.toLong() + 1L
        val clamped = rng().coerceIn(0.0, 0.999999999999)
        return (min.toLong() + floor(clamped * span.toDouble()).toLong()).toInt()
    }

    fun <T> splitIntoTeams(
        items: List<T>,
        teamCount: Int,
        rng: () -> Double = { Random.nextDouble() }
    ): List<List<T>> {
        require(teamCount in 2..6) { "Team count must be between 2 and 6." }
        val shuffled = fisherYatesShuffle(items, rng)
        val teams = List(teamCount) { mutableListOf<T>() }
        shuffled.forEachIndexed { index, item ->
            teams[index % teamCount].add(item)
        }
        return teams
    }

    fun validateOptionInput(raw: String, existing: List<String>): ValidationOutcome<String> {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) {
            return ValidationOutcome.Invalid("Enter an option before adding.")
        }
        if (trimmed.length > 80) {
            return ValidationOutcome.Invalid("Options must be 80 characters or fewer.")
        }
        if (existing.any { it.equals(trimmed, ignoreCase = true) }) {
            return ValidationOutcome.Invalid("That option is already in your list.")
        }
        return ValidationOutcome.Valid(trimmed)
    }

    fun parseBulkOptions(rawText: String, existing: List<String>): BulkImportResult {
        val tokens = rawText.split(Regex("[\r\n,;]+"))
        val nextOptions = existing.toMutableList()
        val seen = existing.map { it.lowercase() }.toMutableSet()
        var addedCount = 0
        var skippedCount = 0

        for (token in tokens) {
            val cleaned = token.trim()
            if (cleaned.isEmpty()) {
                continue
            }
            if (cleaned.length > 80) {
                skippedCount += 1
                continue
            }
            val key = cleaned.lowercase()
            if (!seen.add(key)) {
                skippedCount += 1
                continue
            }
            nextOptions.add(cleaned)
            addedCount += 1
        }

        return BulkImportResult(
            nextOptions = nextOptions,
            addedCount = addedCount,
            skippedCount = skippedCount
        )
    }

    fun validateRange(minRaw: String, maxRaw: String): ValidationOutcome<Pair<Int, Int>> {
        val minTrim = minRaw.trim()
        val maxTrim = maxRaw.trim()
        if (minTrim.isEmpty() || maxTrim.isEmpty()) {
            return ValidationOutcome.Invalid("Both minimum and maximum values are required.")
        }
        val min = minTrim.toIntOrNull()
            ?: return ValidationOutcome.Invalid("Minimum and maximum must be whole numbers.")
        val max = maxTrim.toIntOrNull()
            ?: return ValidationOutcome.Invalid("Minimum and maximum must be whole numbers.")
        if (min > max) {
            return ValidationOutcome.Invalid("Minimum cannot be greater than maximum.")
        }
        if (max.toLong() - min.toLong() > 1_000_000_000L) {
            return ValidationOutcome.Invalid("Range span cannot exceed 1,000,000,000.")
        }
        return ValidationOutcome.Valid(min to max)
    }

    fun applyElimination(
        items: List<String>,
        winner: String,
        eliminationEnabled: Boolean
    ): List<String> {
        if (!eliminationEnabled) return items
        val index = items.indexOf(winner)
        if (index == -1) return items
        return items.toMutableList().apply { removeAt(index) }
    }

    fun prependHistory(
        entries: List<HistoryEntry>,
        newEntry: HistoryEntry,
        maxEntries: Int = 100
    ): List<HistoryEntry> {
        require(maxEntries >= 1) { "maxEntries must be at least 1." }
        return (listOf(newEntry) + entries).take(maxEntries)
    }

    fun createHistoryEntry(
        mode: RandomizerMode,
        result: String,
        detail: String? = null,
        timestamp: Long = System.currentTimeMillis(),
        id: String = "$timestamp-${Random.nextInt(1000, 9999)}"
    ): HistoryEntry {
        val trimmed = result.trim()
        require(trimmed.isNotEmpty()) { "History result cannot be empty." }
        return HistoryEntry(
            id = id,
            mode = mode,
            result = trimmed,
            detail = detail,
            timestamp = timestamp
        )
    }
}
