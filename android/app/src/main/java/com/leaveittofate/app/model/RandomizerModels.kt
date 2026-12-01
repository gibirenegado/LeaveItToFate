package com.leaveittofate.app.model

enum class RandomizerMode(val title: String, val tagline: String) {
    WHEEL("Spin the Wheel", "Dynamic equal-slice wheel with precision pointer"),
    HAT("Hat Draw", "Shake the top hat and draw a random paper slip"),
    COIN("Coin Flip", "3D 2018 Philippine 1-Piso Heads or Tails"),
    DICE("Dice Roller", "Roll 1–4 animated 6-sided pip dice with wobble"),
    RANGE("Number Range", "Fast-cycling random integer between Min & Max"),
    LOTTO("PCSO Lotto", "6 lucky sorted numbers for 6/42 up to 6/58"),
    HORSE("Horse Race", "Top-down 2–12 lane turf derby with photo finish"),
    BOTTLE("Spin the Bottle", "Classic 360° circular tabletop spin with swipe flick"),
    PAIRER("Secret Pairer", "Secret Santa derangement with exclusion rules"),
    COLOR("Color Picker", "Harmonious 1 or 5-color palettes with Hex & RGB"),
    FINGERS("Finger Chooser", "Set player count, place spots & let spotlight pick a winner"),
    CARDS("Card Flip", "Face-down mystery deck with one-pick or multi-flip"),
    TEAMS("Team Shuffler", "Animated Fisher-Yates order & balanced team splitter")
}

enum class ListToolId(val key: String, val label: String) {
    SHARED("shared", "Shared Pool"),
    WHEEL("wheel", "Spin the Wheel"),
    HAT("hat", "Hat Draw"),
    CARDS("cards", "Card Flip"),
    TEAMS("teams", "Team Shuffler")
}

fun RandomizerMode.toListToolId(): ListToolId? = when (this) {
    RandomizerMode.HORSE,
    RandomizerMode.PAIRER -> ListToolId.SHARED
    RandomizerMode.WHEEL -> ListToolId.WHEEL
    RandomizerMode.HAT -> ListToolId.HAT
    RandomizerMode.CARDS -> ListToolId.CARDS
    RandomizerMode.TEAMS -> ListToolId.TEAMS
    RandomizerMode.COIN,
    RandomizerMode.DICE,
    RandomizerMode.RANGE,
    RandomizerMode.LOTTO,
    RandomizerMode.BOTTLE,
    RandomizerMode.FINGERS,
    RandomizerMode.COLOR -> null
}

enum class ThemePreference {
    LIGHT,
    DARK
}

data class PresetList(
    val id: String,
    val name: String,
    val items: List<String>
)

data class PcsoLottoGame(
    val id: String,
    val code: String,
    val name: String,
    val maxNumber: Int,
    val pickCount: Int = 6
)

data class SlicePaletteColor(
    val backgroundArgb: Long,
    val foregroundArgb: Long
)

data class ToolListConfig(
    val options: List<String>,
    val eliminationMode: Boolean = false
)

data class BulkImportResult(
    val nextOptions: List<String>,
    val addedCount: Int,
    val skippedCount: Int
)

data class SecretPair(
    val giver: String,
    val recipient: String
)

sealed class PairerResult {
    data class Success(val pairs: List<SecretPair>) : PairerResult()
    data class Error(val message: String) : PairerResult()
}

enum class HarmonyMode(val label: String) {
    RANDOM("Random"),
    COMPLEMENTARY("Complementary"),
    ANALOGOUS("Analogous"),
    TRIADIC("Triadic"),
    PASTEL("Pastel")
}

data class ColorSwatch(
    val hex: String,
    val rgb: String,
    val hsl: String,
    val r: Int,
    val g: Int,
    val b: Int,
    val h: Int,
    val s: Int,
    val l: Int,
    val argb: Long,
    val useDarkText: Boolean
)

data class HistoryEntry(
    val id: String,
    val mode: RandomizerMode,
    val result: String,
    val detail: String? = null,
    val timestamp: Long
)

sealed class ValidationOutcome<out T> {
    data class Valid<T>(val value: T) : ValidationOutcome<T>()
    data class Invalid(val error: String) : ValidationOutcome<Nothing>()
}

data class PersistedAppState(
    val toolOptions: Map<ListToolId, ToolListConfig>,
    val exclusions: List<Pair<String, String>> = emptyList(),
    val muted: Boolean,
    val theme: ThemePreference,
    val history: List<HistoryEntry>
)

data class BottleAngleReadout(
    val degrees: Int,
    val clockPosition: Int,
    val compass: String
)

data class FingerSpotCoord(
    val xFraction: Float,
    val yFraction: Float
)
