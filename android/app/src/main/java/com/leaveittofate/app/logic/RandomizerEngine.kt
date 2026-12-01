package com.leaveittofate.app.logic

import com.leaveittofate.app.model.BottleAngleReadout
import com.leaveittofate.app.model.BulkImportResult
import com.leaveittofate.app.model.ColorSwatch
import com.leaveittofate.app.model.FingerSpotCoord
import com.leaveittofate.app.model.HarmonyMode
import com.leaveittofate.app.model.HistoryEntry
import com.leaveittofate.app.model.ListToolId
import com.leaveittofate.app.model.PairerResult
import com.leaveittofate.app.model.PcsoLottoGame
import com.leaveittofate.app.model.PresetList
import com.leaveittofate.app.model.RandomizerMode
import com.leaveittofate.app.model.SecretPair
import com.leaveittofate.app.model.SlicePaletteColor
import com.leaveittofate.app.model.ToolListConfig
import com.leaveittofate.app.model.ValidationOutcome
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.random.Random

object RandomizerEngine {

    val PCSO_LOTTO_GAMES: List<PcsoLottoGame> = listOf(
        PcsoLottoGame("6-42", "6/42", "Lotto 6/42", 42),
        PcsoLottoGame("6-45", "6/45", "Mega Lotto 6/45", 45),
        PcsoLottoGame("6-49", "6/49", "Super Lotto 6/49", 49),
        PcsoLottoGame("6-55", "6/55", "Grand Lotto 6/55", 55),
        PcsoLottoGame("6-58", "6/58", "Ultra Lotto 6/58", 58)
    )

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
            ListToolId.SHARED to ToolListConfig(
                options = listOf("Alex", "Jordan", "Sam", "Taylor", "Casey", "Morgan"),
                eliminationMode = false
            ),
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

    fun generateLottoNumbers(
        maxNumber: Int,
        pickCount: Int = 6,
        rng: () -> Double = { Random.nextDouble() }
    ): List<Int> {
        require(pickCount >= 1) { "Pick count must be at least 1." }
        require(maxNumber >= pickCount) { "Maximum number must be at least equal to pick count." }
        val pool = (1..maxNumber).toList()
        return fisherYatesShuffle(pool, rng).take(pickCount).sorted()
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

    fun stepHorseProgress(
        positions: List<Float>,
        finishLine: Float = 100f,
        rng: () -> Double = { Random.nextDouble() }
    ): List<Float> {
        require(finishLine > 0f) { "Finish line must be positive." }
        return positions.map { pos ->
            if (pos >= finishLine) {
                pos
            } else {
                val eventRoll = rng()
                val strideRoll = rng().toFloat()
                val delta = when {
                    eventRoll > 0.86 -> 2.4f + strideRoll * 1.6f
                    eventRoll < 0.11 -> 0.15f + strideRoll * 0.45f
                    else -> 0.95f + strideRoll * 1.25f
                }
                pos + delta
            }
        }
    }

    fun rankHorseIndices(positions: List<Float>): List<Int> {
        return positions.indices.sortedWith(
            compareByDescending<Int> { positions[it] }.thenBy { it }
        )
    }

    fun calculateBottleTargetAngle(
        currentRotation: Float,
        winningIndex: Int,
        participantCount: Int,
        extraSpins: Int = 7
    ): Float {
        require(participantCount >= 2) { "Participant count must be at least 2." }
        require(winningIndex in 0 until participantCount) { "Winning index out of bounds." }
        require(extraSpins >= 6) { "Extra spins must be at least 6." }

        val seatStep = 360f / participantCount.toFloat()
        val desiredMod = (winningIndex * seatStep) % 360f
        val currentMod = ((currentRotation % 360f) + 360f) % 360f
        var delta = desiredMod - currentMod
        if (delta <= 0f) {
            delta += 360f
        }
        return currentRotation + extraSpins * 360f + delta
    }

    fun resolveBottleWinnerIndex(angleDeg: Float, participantCount: Int): Int {
        require(participantCount >= 2) { "Participant count must be at least 2." }
        val normalized = ((angleDeg % 360f) + 360f) % 360f
        val seatStep = 360f / participantCount.toFloat()
        return (normalized / seatStep).roundToInt() % participantCount
    }

    fun generateSecretPairs(
        participants: List<String>,
        exclusions: List<Pair<String, String>> = emptyList(),
        rng: () -> Double = { Random.nextDouble() }
    ): PairerResult {
        val cleaned = participants.map { it.trim() }.filter { it.isNotEmpty() }
        if (cleaned.size < 3) {
            return PairerResult.Error("Add at least 3 participants to generate Secret Pairs.")
        }

        val blocked = mutableSetOf<String>()
        for ((a, b) in exclusions) {
            val ka = a.trim().lowercase()
            val kb = b.trim().lowercase()
            if (ka.isNotEmpty() && kb.isNotEmpty() && ka != kb) {
                blocked.add("$ka\u0000$kb")
                blocked.add("$kb\u0000$ka")
            }
        }

        val n = cleaned.size
        val normalized = cleaned.map { it.lowercase() }
        val candidatesByGiver = List(n) { gi ->
            val valid = mutableListOf<Int>()
            for (ri in 0 until n) {
                if (gi == ri) continue
                if (blocked.contains("${normalized[gi]}\u0000${normalized[ri]}")) continue
                valid.add(ri)
            }
            fisherYatesShuffle(valid, rng)
        }

        if (candidatesByGiver.any { it.isEmpty() }) {
            return PairerResult.Error(
                "No valid pairing exists with the current exclusion rules. Remove one or more exclusions and try again."
            )
        }

        val giverOrder = (0 until n).sortedBy { candidatesByGiver[it].size }
        val assigned = IntArray(n) { -1 }
        val usedRecipient = BooleanArray(n)
        var steps = 0
        val maxSteps = 50_000

        fun backtrack(depth: Int): Boolean {
            if (depth == n) return true
            steps += 1
            if (steps > maxSteps) return false
            val giverIdx = giverOrder[depth]
            for (recipientIdx in candidatesByGiver[giverIdx]) {
                if (!usedRecipient[recipientIdx]) {
                    usedRecipient[recipientIdx] = true
                    assigned[giverIdx] = recipientIdx
                    if (backtrack(depth + 1)) return true
                    assigned[giverIdx] = -1
                    usedRecipient[recipientIdx] = false
                }
            }
            return false
        }

        if (!backtrack(0)) {
            return PairerResult.Error(
                "No valid pairing exists with the current exclusion rules. Remove one or more exclusions and try again."
            )
        }

        val pairs = cleaned.mapIndexed { idx, giver ->
            SecretPair(giver = giver, recipient = cleaned[assigned[idx]])
        }
        return PairerResult.Success(pairs)
    }

    fun hslToRgb(h: Int, s: Int, l: Int): Triple<Int, Int, Int> {
        val hue = ((h % 360) + 360) % 360
        val sat = s.coerceIn(0, 100) / 100.0
        val light = l.coerceIn(0, 100) / 100.0

        val c = (1.0 - abs(2.0 * light - 1.0)) * sat
        val x = c * (1.0 - abs(((hue / 60.0) % 2.0) - 1.0))
        val m = light - c / 2.0

        val (rp, gp, bp) = when {
            hue < 60 -> Triple(c, x, 0.0)
            hue < 120 -> Triple(x, c, 0.0)
            hue < 180 -> Triple(0.0, c, x)
            hue < 240 -> Triple(0.0, x, c)
            hue < 300 -> Triple(x, 0.0, c)
            else -> Triple(c, 0.0, x)
        }
        return Triple(
            ((rp + m) * 255.0).roundToInt().coerceIn(0, 255),
            ((gp + m) * 255.0).roundToInt().coerceIn(0, 255),
            ((bp + m) * 255.0).roundToInt().coerceIn(0, 255)
        )
    }

    fun rgbToHex(r: Int, g: Int, b: Int): String {
        fun hexByte(v: Int) = v.coerceIn(0, 255).toString(16).padStart(2, '0').uppercase()
        return "#${hexByte(r)}${hexByte(g)}${hexByte(b)}"
    }

    fun shouldUseDarkText(r: Int, g: Int, b: Int): Boolean {
        fun toLinear(channel: Int): Double {
            val c = channel.coerceIn(0, 255) / 255.0
            return if (c <= 0.03928) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4)
        }
        val luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
        return luminance > 0.179
    }

    fun createSwatchFromHsl(h: Int, s: Int, l: Int): ColorSwatch {
        val hue = ((h % 360) + 360) % 360
        val sat = s.coerceIn(0, 100)
        val light = l.coerceIn(0, 100)
        val (r, g, b) = hslToRgb(hue, sat, light)
        val argb = (0xFFL shl 24) or (r.toLong() shl 16) or (g.toLong() shl 8) or b.toLong()
        return ColorSwatch(
            hex = rgbToHex(r, g, b),
            rgb = "rgb($r, $g, $b)",
            hsl = "hsl($hue, $sat%, $light%)",
            r = r,
            g = g,
            b = b,
            h = hue,
            s = sat,
            l = light,
            argb = argb,
            useDarkText = shouldUseDarkText(r, g, b)
        )
    }

    fun generateColorPalette(
        count: Int,
        harmony: HarmonyMode,
        lockedSwatches: List<ColorSwatch?> = emptyList(),
        rng: () -> Double = { Random.nextDouble() }
    ): List<ColorSwatch> {
        val baseHue = floor(rng() * 360.0).toInt()
        val baseSat = if (harmony == HarmonyMode.PASTEL) {
            (52 + rng() * 22).roundToInt()
        } else {
            (58 + rng() * 32).roundToInt()
        }
        val baseLight = if (harmony == HarmonyMode.PASTEL) {
            (76 + rng() * 12).roundToInt()
        } else {
            (36 + rng() * 28).roundToInt()
        }

        if (count == 1) {
            val locked = lockedSwatches.getOrNull(0)
            return listOf(locked ?: createSwatchFromHsl(baseHue, baseSat, baseLight))
        }

        val specs = when (harmony) {
            HarmonyMode.RANDOM -> List(5) {
                Triple(
                    floor(rng() * 360.0).toInt(),
                    (52 + rng() * 38).roundToInt(),
                    (32 + rng() * 36).roundToInt()
                )
            }
            HarmonyMode.COMPLEMENTARY -> {
                val comp = (baseHue + 180) % 360
                listOf(
                    Triple(baseHue, baseSat, (baseLight - 14).coerceAtLeast(24)),
                    Triple(baseHue, baseSat, baseLight),
                    Triple((baseHue + 18) % 360, (baseSat - 10).coerceAtLeast(40), (baseLight + 14).coerceAtMost(78)),
                    Triple(comp, baseSat, baseLight),
                    Triple(comp, (baseSat + 6).coerceAtMost(92), (baseLight - 14).coerceAtLeast(22))
                )
            }
            HarmonyMode.ANALOGOUS -> listOf(-44, -22, 0, 22, 44).mapIndexed { idx, offset ->
                Triple(
                    (baseHue + offset + 360) % 360,
                    (baseSat + if (idx % 2 == 0) 4 else -6).coerceIn(45, 92),
                    (baseLight + (idx - 2) * 7).coerceIn(28, 74)
                )
            }
            HarmonyMode.TRIADIC -> {
                val t1 = (baseHue + 120) % 360
                val t2 = (baseHue + 240) % 360
                listOf(
                    Triple(baseHue, baseSat, baseLight),
                    Triple(baseHue, (baseSat - 14).coerceAtLeast(40), (baseLight + 16).coerceAtMost(76)),
                    Triple(t1, baseSat, baseLight),
                    Triple(t2, baseSat, baseLight),
                    Triple(t2, (baseSat + 4).coerceAtMost(92), (baseLight - 14).coerceAtLeast(24))
                )
            }
            HarmonyMode.PASTEL -> List(5) { i ->
                Triple(
                    (baseHue + i * 38 + floor(rng() * 14.0).toInt()) % 360,
                    (48 + rng() * 26).roundToInt(),
                    (75 + rng() * 13).roundToInt()
                )
            }
        }

        return specs.mapIndexed { idx, (h, s, l) ->
            lockedSwatches.getOrNull(idx) ?: createSwatchFromHsl(h, s, l)
        }
    }

    private val COMPASS_POINTS = listOf("N", "NE", "E", "SE", "S", "SW", "W", "NW")

    fun formatBottleAngle(angleDeg: Float): BottleAngleReadout {
        val degrees = ((((angleDeg % 360f) + 360f) % 360f).roundToInt()) % 360
        val clockPosition = (((degrees / 30.0).roundToInt() + 11) % 12) + 1
        val compass = COMPASS_POINTS[((degrees / 45.0).roundToInt()) % 8]
        return BottleAngleReadout(
            degrees = degrees,
            clockPosition = clockPosition,
            compass = compass
        )
    }

    fun generateSpotlightSequence(
        playerCount: Int,
        winnerIndex: Int,
        totalHops: Int = 20,
        rng: () -> Double = { Random.nextDouble() }
    ): List<Int> {
        require(playerCount >= 2) { "Player count must be at least 2." }
        require(winnerIndex in 0 until playerCount) { "Winner index out of bounds." }
        require(totalHops >= 2) { "Total hops must be at least 2." }

        if (playerCount == 2) {
            return List(totalHops) { step ->
                if ((totalHops - 1 - step) % 2 == 0) winnerIndex else 1 - winnerIndex
            }
        }

        val sequence = mutableListOf<Int>()
        for (step in 0 until totalHops - 1) {
            val prev = if (step > 0) sequence[step - 1] else -1
            val isPenultimate = step == totalHops - 2
            val candidates = mutableListOf<Int>()
            for (idx in 0 until playerCount) {
                if (idx == prev) continue
                if (isPenultimate && idx == winnerIndex) continue
                candidates.add(idx)
            }
            sequence.add(candidates[pickRandomIndex(candidates.size, rng)])
        }
        sequence.add(winnerIndex)
        return sequence
    }

    fun generateScatteredSpots(
        playerCount: Int,
        rng: () -> Double = { Random.nextDouble() }
    ): List<FingerSpotCoord> {
        require(playerCount in 2..12) { "Player count must be between 2 and 12." }

        val spots = mutableListOf<FingerSpotCoord>()
        for (i in 0 until playerCount) {
            var bestCandidate = FingerSpotCoord(0.5f, 0.5f)
            var bestMinDist = -1f

            for (attempt in 0 until 36) {
                val candidate = FingerSpotCoord(
                    xFraction = (0.14f + rng().toFloat() * 0.72f).coerceIn(0.14f, 0.86f),
                    yFraction = (0.16f + rng().toFloat() * 0.68f).coerceIn(0.16f, 0.84f)
                )
                if (spots.isEmpty()) {
                    bestCandidate = candidate
                    break
                }
                val minDist = spots.minOf { existing ->
                    hypot(candidate.xFraction - existing.xFraction, candidate.yFraction - existing.yFraction)
                }
                if (minDist > bestMinDist) {
                    bestMinDist = minDist
                    bestCandidate = candidate
                }
                if (minDist >= 0.20f) {
                    break
                }
            }
            spots.add(bestCandidate)
        }
        return spots
    }
}
