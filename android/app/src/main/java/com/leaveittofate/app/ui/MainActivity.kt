package com.leaveittofate.app.ui

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.Fullscreen
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.List
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.ListToolId
import com.leaveittofate.app.model.RandomizerMode
import com.leaveittofate.app.model.ThemePreference
import com.leaveittofate.app.model.ToolListConfig
import com.leaveittofate.app.model.toListToolId
import com.leaveittofate.app.ui.components.ConfettiOverlay
import com.leaveittofate.app.ui.components.FateLogoMark
import com.leaveittofate.app.ui.components.HistoryBottomSheet
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import com.leaveittofate.app.ui.components.OptionsBottomSheet
import com.leaveittofate.app.ui.components.OptionsDialogWindow
import com.leaveittofate.app.ui.components.ToolHubScreen
import com.leaveittofate.app.ui.components.ToolLoadingView
import com.leaveittofate.app.ui.components.WinnerDialog
import com.leaveittofate.app.ui.screens.CardFlipScreen
import com.leaveittofate.app.ui.screens.CoinFlipScreen
import com.leaveittofate.app.ui.screens.ColorPickerScreen
import com.leaveittofate.app.ui.screens.DiceRollerScreen
import com.leaveittofate.app.ui.screens.FingerChooserScreen
import com.leaveittofate.app.ui.screens.HatDrawScreen
import com.leaveittofate.app.ui.screens.HorseRaceScreen
import com.leaveittofate.app.ui.screens.NumberRangeScreen
import com.leaveittofate.app.ui.screens.PcsoLottoScreen
import com.leaveittofate.app.ui.screens.SecretPairerScreen
import com.leaveittofate.app.ui.screens.SpinBottleScreen
import com.leaveittofate.app.ui.screens.SpinWheelScreen
import com.leaveittofate.app.ui.screens.TeamShufflerScreen
import com.leaveittofate.app.ui.theme.LeaveItToFateTheme
import com.leaveittofate.app.ui.viewmodel.FateViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            LeaveItToFateApp()
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LeaveItToFateApp(viewModel: FateViewModel = viewModel()) {
    val persisted by viewModel.persistedState.collectAsState()
    val activeTool by viewModel.activeTool.collectAsState()
    val loadingTool by viewModel.loadingTool.collectAsState()
    val winnerAnnouncement by viewModel.winnerAnnouncement.collectAsState()
    val confettiBurstId by viewModel.confettiBurstId.collectAsState()

    var showOptionsSheet by remember { mutableStateOf(false) }
    var showHistorySheet by remember { mutableStateOf(false) }
    var isFullscreen by remember { mutableStateOf(false) }

    val isDark = persisted.theme == ThemePreference.DARK
    val activeListToolId = activeTool?.toListToolId()
    val activeToolConfig = activeListToolId?.let { id ->
        persisted.toolOptions[id] ?: ToolListConfig(options = RandomizerEngine.DEFAULT_OPTIONS)
    }

    BackHandler(enabled = activeTool != null || loadingTool != null) {
        if (isFullscreen) {
            isFullscreen = false
        } else {
            showOptionsSheet = false
            viewModel.backToHub()
        }
    }

    LeaveItToFateTheme(darkTheme = isDark) {
        Box(modifier = Modifier.fillMaxSize()) {
            Scaffold(
                containerColor = MaterialTheme.colorScheme.background,
                topBar = {
                    if (!(isFullscreen && activeTool != null)) {
                        TopAppBar(
                        colors = TopAppBarDefaults.topAppBarColors(
                            containerColor = MaterialTheme.colorScheme.background
                        ),
                        navigationIcon = {
                            if (activeTool != null || loadingTool != null) {
                                IconButton(
                                    onClick = {
                                        showOptionsSheet = false
                                        viewModel.backToHub()
                                    }
                                ) {
                                    Icon(
                                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                        contentDescription = "Back to all tools"
                                    )
                                }
                            } else {
                                Box(modifier = Modifier.padding(start = 12.dp, end = 4.dp)) {
                                    FateLogoMark(size = 34.dp)
                                }
                            }
                        },
                        title = {
                            val currentMode = loadingTool ?: activeTool
                            if (currentMode != null) {
                                Column {
                                    Text(
                                        text = currentMode.title,
                                        style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.ExtraBold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = "Leave it to Fate",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.secondary
                                    )
                                }
                            } else {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Column {
                                        Text(
                                            text = "Leave it to Fate",
                                            style = MaterialTheme.typography.titleMedium,
                                            fontWeight = FontWeight.ExtraBold,
                                            maxLines = 1
                                        )
                                        Text(
                                            text = "Stop overthinking. Let chance decide.",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                            }
                        },
                        actions = {
                            IconButton(onClick = { viewModel.toggleMuted() }) {
                                Icon(
                                    imageVector = if (persisted.muted) {
                                        Icons.AutoMirrored.Filled.VolumeOff
                                    } else {
                                        Icons.AutoMirrored.Filled.VolumeUp
                                    },
                                    contentDescription = if (persisted.muted) "Unmute sound" else "Mute sound"
                                )
                            }
                            IconButton(onClick = { viewModel.toggleTheme() }) {
                                Icon(
                                    imageVector = if (isDark) Icons.Default.LightMode else Icons.Default.DarkMode,
                                    contentDescription = "Toggle theme"
                                )
                            }
                            IconButton(onClick = { showHistorySheet = true }) {
                                Icon(
                                    imageVector = Icons.Default.History,
                                    contentDescription = "History"
                                )
                            }
                            if (activeToolConfig != null) {
                                TextButton(onClick = { showOptionsSheet = true }) {
                                    Icon(
                                        imageVector = Icons.Default.List,
                                        contentDescription = "Tool options",
                                        modifier = Modifier.padding(end = 4.dp)
                                    )
                                    Text("${activeToolConfig.options.size}")
                                }
                            } else {
                                Spacer(modifier = Modifier.width(4.dp))
                            }
                        }
                        )
                    }
                }
            ) { innerPadding ->
                val isToolFullscreen = isFullscreen && activeTool != null
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                        .padding(horizontal = if (isToolFullscreen) 0.dp else 16.dp)
                ) {
                    val currentLoading = loadingTool
                    val currentTool = activeTool

                    if (currentLoading != null) {
                        Card(
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(bottom = 16.dp),
                            shape = RoundedCornerShape(24.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                        ) {
                            ToolLoadingView(toolName = currentLoading.title)
                        }
                    } else if (currentTool == null) {
                        ToolHubScreen(
                            toolOptions = persisted.toolOptions,
                            onSelectTool = { mode ->
                                isFullscreen = false
                                viewModel.openTool(mode)
                            }
                        )
                    } else {
                        val toolOptions = activeToolConfig?.options ?: emptyList()
                        val toolElimination = activeToolConfig?.eliminationMode ?: false

                        Card(
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(bottom = if (isToolFullscreen) 0.dp else 16.dp),
                            shape = RoundedCornerShape(if (isToolFullscreen) 0.dp else 24.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            border = if (isToolFullscreen) null else BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxSize()
                                    .padding(if (isToolFullscreen) 12.dp else 18.dp)
                            ) {
                                if (isToolFullscreen) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.End,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        if (activeToolConfig != null) {
                                            IconButton(onClick = { showOptionsSheet = true }) {
                                                Icon(
                                                    imageVector = Icons.Default.List,
                                                    contentDescription = "Tool options"
                                                )
                                            }
                                        }
                                        IconButton(onClick = { isFullscreen = false }) {
                                            Icon(
                                                imageVector = Icons.Default.Close,
                                                contentDescription = "Exit fullscreen"
                                            )
                                        }
                                    }
                                    Spacer(modifier = Modifier.height(4.dp))
                                } else {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = currentTool.title,
                                                style = MaterialTheme.typography.headlineMedium,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            if (activeListToolId != null) {
                                                val countWord = if (activeListToolId == ListToolId.SHARED) "shared" else "items"
                                                val statusLabel = if (currentTool == RandomizerMode.TEAMS || currentTool == RandomizerMode.PAIRER) {
                                                    "${toolOptions.size} $countWord"
                                                } else {
                                                    "${toolOptions.size} $countWord · Elim ${if (toolElimination) "On" else "Off"}"
                                                }
                                                Text(
                                                    text = statusLabel,
                                                    style = MaterialTheme.typography.labelMedium,
                                                    color = MaterialTheme.colorScheme.secondary
                                                )
                                            }
                                        }

                                        IconButton(onClick = { isFullscreen = true }) {
                                            Icon(
                                                imageVector = Icons.Default.Fullscreen,
                                                contentDescription = "Enter fullscreen"
                                            )
                                        }
                                    }

                                    Spacer(modifier = Modifier.height(12.dp))
                                }

                                CompositionLocalProvider(LocalToolFullscreen provides isToolFullscreen) {
                                    Box(modifier = Modifier.weight(1f)) {
                                        when (currentTool) {
                                        RandomizerMode.WHEEL -> {
                                            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                                SpinWheelScreen(
                                                    options = toolOptions,
                                                    onTick = { viewModel.soundManager.playTick() },
                                                    onWinnerSelected = { winner ->
                                                        viewModel.handleWinnerPicked(
                                                            mode = RandomizerMode.WHEEL,
                                                            winner = winner,
                                                            showDialog = true,
                                                            triggerConfetti = true
                                                        )
                                                    },
                                                    onOpenOptions = { showOptionsSheet = true }
                                                )
                                            }
                                        }
                                        RandomizerMode.HAT -> {
                                            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                                HatDrawScreen(
                                                    options = toolOptions,
                                                    onTick = { viewModel.soundManager.playTick() },
                                                    onWinnerSelected = { winner ->
                                                        viewModel.handleWinnerPicked(
                                                            mode = RandomizerMode.HAT,
                                                            winner = winner,
                                                            showDialog = true,
                                                            triggerConfetti = true
                                                        )
                                                    },
                                                    onOpenOptions = { showOptionsSheet = true }
                                                )
                                            }
                                        }
                                        RandomizerMode.COIN -> {
                                            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                                CoinFlipScreen(
                                                    onFlipSound = { viewModel.soundManager.playFlip() },
                                                    onFlipComplete = { result, detail ->
                                                        viewModel.soundManager.playWin()
                                                        viewModel.recordResult(RandomizerMode.COIN, result, detail)
                                                    }
                                                )
                                            }
                                        }
                                        RandomizerMode.DICE -> {
                                            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                                DiceRollerScreen(
                                                    onRollSound = { viewModel.soundManager.playFlip() },
                                                    onResult = { result, detail ->
                                                        viewModel.soundManager.playWin()
                                                        viewModel.recordResult(RandomizerMode.DICE, result, detail)
                                                    }
                                                )
                                            }
                                        }
                                        RandomizerMode.RANGE -> {
                                            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                                NumberRangeScreen(
                                                    onRollSound = { viewModel.soundManager.playFlip() },
                                                    onResult = { result, detail ->
                                                        viewModel.soundManager.playWin()
                                                        viewModel.recordResult(RandomizerMode.RANGE, result, detail)
                                                    }
                                                )
                                            }
                                        }
                                        RandomizerMode.LOTTO -> {
                                            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                                PcsoLottoScreen(
                                                    onTickSound = { viewModel.soundManager.playTick() },
                                                    onCompleteSound = { viewModel.soundManager.playWin() },
                                                    onResult = { result, detail ->
                                                        viewModel.recordResult(RandomizerMode.LOTTO, result, detail)
                                                    }
                                                )
                                            }
                                        }
                                        RandomizerMode.HORSE -> {
                                            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                                HorseRaceScreen(
                                                    options = toolOptions,
                                                    onQuickAdd = { viewModel.addOption(ListToolId.SHARED, it) },
                                                    onGallopTick = { viewModel.soundManager.playGallopTick() },
                                                    onWinnerSelected = { winner ->
                                                        viewModel.handleWinnerPicked(
                                                            mode = RandomizerMode.HORSE,
                                                            winner = winner,
                                                            showDialog = true,
                                                            triggerConfetti = true
                                                        )
                                                    },
                                                    onOpenOptions = { showOptionsSheet = true }
                                                )
                                            }
                                        }
                                        RandomizerMode.BOTTLE -> {
                                            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                                SpinBottleScreen(
                                                    onTick = { viewModel.soundManager.playTick() },
                                                    onChime = { viewModel.soundManager.playChime() },
                                                    onSpinComplete = { result, detail ->
                                                        viewModel.recordResult(RandomizerMode.BOTTLE, result, detail)
                                                    }
                                                )
                                            }
                                        }
                                        RandomizerMode.PAIRER -> {
                                            SecretPairerScreen(
                                                options = toolOptions,
                                                exclusions = persisted.exclusions,
                                                onQuickAdd = { viewModel.addOption(ListToolId.SHARED, it) },
                                                onUpdateExclusions = { viewModel.updateExclusions(it) },
                                                onPairsGenerated = { count ->
                                                    viewModel.recordResult(
                                                        RandomizerMode.PAIRER,
                                                        "Secret Pairs Drawn",
                                                        "$count participants paired"
                                                    )
                                                },
                                                onFlipSound = { viewModel.soundManager.playFlip() },
                                                onOpenOptions = { showOptionsSheet = true }
                                            )
                                        }
                                        RandomizerMode.COLOR -> {
                                            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                                ColorPickerScreen(
                                                    onRollSound = { viewModel.soundManager.playFlip() },
                                                    onCopySound = { viewModel.soundManager.playTick() },
                                                    onGenerated = { summary, detail ->
                                                        viewModel.soundManager.playChime()
                                                        viewModel.recordResult(RandomizerMode.COLOR, summary, detail)
                                                    }
                                                )
                                            }
                                        }
                                        RandomizerMode.FINGERS -> {
                                            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                                FingerChooserScreen(
                                                    onTick = { viewModel.soundManager.playTick() },
                                                    onWinnerPicked = { winnerLabel, detail ->
                                                        viewModel.soundManager.playWin()
                                                        viewModel.recordResult(RandomizerMode.FINGERS, winnerLabel, detail)
                                                    }
                                                )
                                            }
                                        }
                                        RandomizerMode.CARDS -> {
                                            CardFlipScreen(
                                                options = toolOptions,
                                                onFlipSound = { viewModel.soundManager.playFlip() },
                                                onCardRevealed = { card, singlePick ->
                                                    viewModel.handleWinnerPicked(
                                                        mode = RandomizerMode.CARDS,
                                                        winner = card,
                                                        showDialog = singlePick,
                                                        triggerConfetti = singlePick
                                                    )
                                                },
                                                onOpenOptions = { showOptionsSheet = true }
                                            )
                                        }
                                        RandomizerMode.TEAMS -> {
                                            TeamShufflerScreen(
                                                options = toolOptions,
                                                onTickSound = { viewModel.soundManager.playTick() },
                                                onShuffleSound = { viewModel.soundManager.playWin() },
                                                onShuffleComplete = { summary, detail ->
                                                    viewModel.recordResult(RandomizerMode.TEAMS, summary, detail)
                                                },
                                                onOpenOptions = { showOptionsSheet = true }
                                            )
                                        }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            ConfettiOverlay(burstId = confettiBurstId)

            WinnerDialog(
                announcement = winnerAnnouncement,
                onDismiss = { viewModel.dismissWinnerDialog() }
            )

            if (showOptionsSheet && activeListToolId != null && activeToolConfig != null) {
                if (isFullscreen) {
                    OptionsDialogWindow(
                        toolTitle = activeListToolId.label,
                        options = activeToolConfig.options,
                        eliminationMode = activeToolConfig.eliminationMode,
                        showEliminationToggle = activeTool != RandomizerMode.TEAMS && activeTool != RandomizerMode.PAIRER,
                        onAddOption = { viewModel.addOption(activeListToolId, it) },
                        onImportOptions = { raw, replace -> viewModel.importOptions(activeListToolId, raw, replace) },
                        onRemoveOption = { viewModel.removeOptionAt(activeListToolId, it) },
                        onClearOptions = { viewModel.clearOptions(activeListToolId) },
                        onLoadPreset = { viewModel.loadPreset(activeListToolId, it) },
                        onToggleElimination = { viewModel.toggleEliminationMode(activeListToolId, it) },
                        onDismiss = { showOptionsSheet = false }
                    )
                } else {
                    OptionsBottomSheet(
                        toolTitle = activeListToolId.label,
                        options = activeToolConfig.options,
                        eliminationMode = activeToolConfig.eliminationMode,
                        showEliminationToggle = activeTool != RandomizerMode.TEAMS && activeTool != RandomizerMode.PAIRER,
                        onAddOption = { viewModel.addOption(activeListToolId, it) },
                        onImportOptions = { raw, replace -> viewModel.importOptions(activeListToolId, raw, replace) },
                        onRemoveOption = { viewModel.removeOptionAt(activeListToolId, it) },
                        onClearOptions = { viewModel.clearOptions(activeListToolId) },
                        onLoadPreset = { viewModel.loadPreset(activeListToolId, it) },
                        onToggleElimination = { viewModel.toggleEliminationMode(activeListToolId, it) },
                        onDismiss = { showOptionsSheet = false }
                    )
                }
            }

            if (showHistorySheet) {
                HistoryBottomSheet(
                    history = persisted.history,
                    onClearHistory = { viewModel.clearHistory() },
                    onDismiss = { showHistorySheet = false }
                )
            }
        }
    }
}
