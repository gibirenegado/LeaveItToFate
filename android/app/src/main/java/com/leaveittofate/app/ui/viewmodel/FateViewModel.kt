package com.leaveittofate.app.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.leaveittofate.app.audio.SoundFeedbackManager
import com.leaveittofate.app.data.FatePreferencesRepository
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.BulkImportResult
import com.leaveittofate.app.model.ListToolId
import com.leaveittofate.app.model.PersistedAppState
import com.leaveittofate.app.model.PresetList
import com.leaveittofate.app.model.RandomizerMode
import com.leaveittofate.app.model.ThemePreference
import com.leaveittofate.app.model.ToolListConfig
import com.leaveittofate.app.model.toListToolId
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class WinnerAnnouncement(
    val winner: String,
    val mode: RandomizerMode,
    val eliminated: Boolean
)

class FateViewModel(application: Application) : AndroidViewModel(application) {

    private val repository = FatePreferencesRepository(application.applicationContext)
    val soundManager = SoundFeedbackManager(application.applicationContext)

    val persistedState: StateFlow<PersistedAppState> = repository.stateFlow
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = PersistedAppState(
                toolOptions = RandomizerEngine.defaultToolOptions(),
                muted = false,
                theme = ThemePreference.DARK,
                history = emptyList()
            )
        )

    private val _activeTool = MutableStateFlow<RandomizerMode?>(null)
    val activeTool: StateFlow<RandomizerMode?> = _activeTool.asStateFlow()

    private val _loadingTool = MutableStateFlow<RandomizerMode?>(null)
    val loadingTool: StateFlow<RandomizerMode?> = _loadingTool.asStateFlow()

    private val _winnerAnnouncement = MutableStateFlow<WinnerAnnouncement?>(null)
    val winnerAnnouncement: StateFlow<WinnerAnnouncement?> = _winnerAnnouncement.asStateFlow()

    private val _confettiBurstId = MutableStateFlow(0)
    val confettiBurstId: StateFlow<Int> = _confettiBurstId.asStateFlow()

    private var openToolJob: Job? = null

    init {
        viewModelScope.launch {
            persistedState.collect { state ->
                soundManager.setMuted(state.muted)
            }
        }
    }

    fun openTool(mode: RandomizerMode) {
        openToolJob?.cancel()
        _activeTool.value = null
        _loadingTool.value = mode
        openToolJob = viewModelScope.launch {
            delay(650L)
            _loadingTool.value = null
            _activeTool.value = mode
        }
    }

    fun backToHub() {
        openToolJob?.cancel()
        _loadingTool.value = null
        _activeTool.value = null
    }

    private fun updateToolConfig(toolId: ListToolId, transform: (ToolListConfig) -> ToolListConfig) {
        val currentMap = persistedState.value.toolOptions.toMutableMap()
        val existing = currentMap[toolId] ?: ToolListConfig(options = emptyList(), eliminationMode = false)
        currentMap[toolId] = transform(existing)
        viewModelScope.launch {
            repository.saveToolOptions(currentMap)
        }
    }

    fun addOption(toolId: ListToolId, item: String) {
        updateToolConfig(toolId) { config ->
            config.copy(options = config.options + item)
        }
    }

    fun importOptions(toolId: ListToolId, rawText: String, replace: Boolean): BulkImportResult {
        val existing = persistedState.value.toolOptions[toolId]?.options ?: emptyList()
        val result = RandomizerEngine.parseBulkOptions(
            rawText = rawText,
            existing = if (replace) emptyList() else existing
        )
        if (result.addedCount > 0 || replace) {
            updateToolConfig(toolId) { config ->
                config.copy(options = result.nextOptions)
            }
        }
        return result
    }

    fun removeOptionAt(toolId: ListToolId, index: Int) {
        updateToolConfig(toolId) { config ->
            if (index !in config.options.indices) config
            else config.copy(options = config.options.toMutableList().apply { removeAt(index) })
        }
    }

    fun clearOptions(toolId: ListToolId) {
        updateToolConfig(toolId) { config ->
            config.copy(options = emptyList())
        }
    }

    fun loadPreset(toolId: ListToolId, preset: PresetList) {
        updateToolConfig(toolId) { config ->
            config.copy(options = preset.items)
        }
    }

    fun toggleEliminationMode(toolId: ListToolId, enabled: Boolean) {
        updateToolConfig(toolId) { config ->
            config.copy(eliminationMode = enabled)
        }
    }

    fun updateExclusions(nextExclusions: List<Pair<String, String>>) {
        viewModelScope.launch {
            repository.saveExclusions(nextExclusions)
        }
    }

    fun toggleMuted() {
        val next = !persistedState.value.muted
        soundManager.setMuted(next)
        viewModelScope.launch {
            repository.saveMuted(next)
        }
    }

    fun toggleTheme() {
        val next = if (persistedState.value.theme == ThemePreference.DARK) {
            ThemePreference.LIGHT
        } else {
            ThemePreference.DARK
        }
        viewModelScope.launch {
            repository.saveTheme(next)
        }
    }

    fun recordResult(mode: RandomizerMode, result: String, detail: String? = null) {
        val currentHistory = persistedState.value.history
        val entry = RandomizerEngine.createHistoryEntry(mode = mode, result = result, detail = detail)
        val updated = RandomizerEngine.prependHistory(currentHistory, entry)
        viewModelScope.launch {
            repository.saveHistory(updated)
        }
    }

    fun handleWinnerPicked(
        mode: RandomizerMode,
        winner: String,
        showDialog: Boolean,
        triggerConfetti: Boolean
    ) {
        soundManager.playWin()
        if (triggerConfetti) {
            _confettiBurstId.value = _confettiBurstId.value + 1
        }
        val state = persistedState.value
        val toolId = mode.toListToolId()
        val toolConfig = toolId?.let { state.toolOptions[it] }
        val eliminated = toolConfig?.eliminationMode ?: false
        val nextOptions = if (toolConfig != null) {
            RandomizerEngine.applyElimination(toolConfig.options, winner, eliminated)
        } else {
            emptyList()
        }

        val entry = RandomizerEngine.createHistoryEntry(
            mode = mode,
            result = winner,
            detail = if (eliminated) "Eliminated from list" else null
        )
        val nextHistory = RandomizerEngine.prependHistory(state.history, entry)

        viewModelScope.launch {
            if (eliminated && toolId != null && toolConfig != null) {
                val updatedMap = state.toolOptions.toMutableMap()
                updatedMap[toolId] = toolConfig.copy(options = nextOptions)
                repository.saveToolOptions(updatedMap)
            }
            repository.saveHistory(nextHistory)
        }

        if (showDialog) {
            _winnerAnnouncement.value = WinnerAnnouncement(
                winner = winner,
                mode = mode,
                eliminated = eliminated
            )
        }
    }

    fun dismissWinnerDialog() {
        _winnerAnnouncement.value = null
    }

    fun clearHistory() {
        viewModelScope.launch {
            repository.saveHistory(emptyList())
        }
    }

    override fun onCleared() {
        super.onCleared()
        openToolJob?.cancel()
        soundManager.release()
    }
}
