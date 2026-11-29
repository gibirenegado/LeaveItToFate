package com.leaveittofate.app.model

enum class RandomizerMode(val title: String, val tagline: String) {
    WHEEL("Spin the Wheel", "Dynamic equal-slice wheel with precision pointer"),
    HAT("Hat Draw", "Shake the top hat and draw a random paper slip"),
    COIN("Coin Flip", "3D 2018 Philippine 1-Piso Heads or Tails"),
    DICE("Dice & Range", "Animated dice pips and fast-cycling number range"),
    CARDS("Card Flip", "Face-down mystery deck with one-pick or multi-flip"),
    TEAMS("Team Shuffler", "Animated Fisher-Yates order & balanced team splitter")
}

enum class ListToolId(val key: String, val label: String) {
    WHEEL("wheel", "Spin the Wheel"),
    HAT("hat", "Hat Draw"),
    CARDS("cards", "Card Flip"),
    TEAMS("teams", "Team Shuffler")
}

fun RandomizerMode.toListToolId(): ListToolId? = when (this) {
    RandomizerMode.WHEEL -> ListToolId.WHEEL
    RandomizerMode.HAT -> ListToolId.HAT
    RandomizerMode.CARDS -> ListToolId.CARDS
    RandomizerMode.TEAMS -> ListToolId.TEAMS
    RandomizerMode.COIN, RandomizerMode.DICE -> null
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
    val muted: Boolean,
    val theme: ThemePreference,
    val history: List<HistoryEntry>
)
