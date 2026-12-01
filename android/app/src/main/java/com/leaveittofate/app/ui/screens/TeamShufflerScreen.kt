package com.leaveittofate.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Shuffle
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun TeamShufflerScreen(
    options: List<String>,
    onShuffleComplete: (summary: String, detail: String) -> Unit,
    onTickSound: () -> Unit,
    onShuffleSound: () -> Unit,
    onOpenOptions: () -> Unit
) {
    var isOrderMode by remember { mutableStateOf(true) }
    var teamCount by remember { mutableIntStateOf(2) }
    var shuffling by remember { mutableStateOf(false) }
    var orderedList by remember { mutableStateOf(RandomizerEngine.fisherYatesShuffle(options)) }
    var teams by remember { mutableStateOf(RandomizerEngine.splitIntoTeams(options, 2)) }
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val isCompact = LocalToolFullscreen.current

    LaunchedEffect(options, teamCount) {
        orderedList = RandomizerEngine.fisherYatesShuffle(options)
        teams = RandomizerEngine.splitIntoTeams(options, teamCount)
    }

    if (options.isEmpty()) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            if (isCompact) {
                FilledIconButton(
                    onClick = onOpenOptions,
                    modifier = Modifier.size(48.dp)
                ) {
                    Icon(Icons.Default.List, contentDescription = "Options")
                }
            } else {
                Text(
                    text = "Add participants or items to shuffle",
                    style = MaterialTheme.typography.headlineMedium,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Add names or items to generate a random order or split into balanced teams.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(16.dp))
                OutlinedButton(onClick = onOpenOptions) {
                    Text("Manage Options")
                }
            }
        }
        return
    }

    fun runShuffle() {
        if (shuffling) return
        shuffling = true
        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)

        scope.launch {
            // ~2.5-second animated shuffling sequence showing names visibly reordering
            repeat(19) {
                onTickSound()
                if (isOrderMode) {
                    orderedList = RandomizerEngine.fisherYatesShuffle(options)
                } else {
                    teams = RandomizerEngine.splitIntoTeams(options, teamCount)
                }
                delay(130L)
            }

            onShuffleSound()
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            shuffling = false

            if (isOrderMode) {
                val next = RandomizerEngine.fisherYatesShuffle(options)
                orderedList = next
                val preview = next.take(3).joinToString(", ") + if (next.size > 3) " +${next.size - 3}" else ""
                onShuffleComplete(preview, "Random order (${next.size} items)")
            } else {
                val nextTeams = RandomizerEngine.splitIntoTeams(options, teamCount)
                teams = nextTeams
                val detail = nextTeams.mapIndexed { i, t -> "T${i + 1}: ${t.size}" }.joinToString(" · ")
                onShuffleComplete("$teamCount teams generated", detail)
            }
        }
    }

    Column(
        modifier = Modifier.fillMaxSize(),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        SingleChoiceSegmentedButtonRow(
            modifier = if (isCompact) Modifier else Modifier.fillMaxWidth()
        ) {
            SegmentedButton(
                selected = isOrderMode,
                enabled = !shuffling,
                onClick = { isOrderMode = true },
                shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2)
            ) {
                Text(if (isCompact) "Order" else "Random Order")
            }
            SegmentedButton(
                selected = !isOrderMode,
                enabled = !shuffling,
                onClick = { isOrderMode = false },
                shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2)
            ) {
                Text(if (isCompact) "Teams" else "Split into Teams")
            }
        }

        Spacer(modifier = Modifier.height(10.dp))

        if (!isOrderMode) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = if (isCompact) Arrangement.Center else Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (!isCompact) {
                    Text(
                        text = "Teams",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    (2..6).forEach { n ->
                        FilterChip(
                            selected = teamCount == n,
                            enabled = !shuffling,
                            onClick = { teamCount = n },
                            label = { Text(n.toString()) }
                        )
                    }
                }
            }
            Spacer(modifier = Modifier.height(10.dp))
        }

        if (isCompact) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { runShuffle() },
                    enabled = !shuffling,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Shuffle, contentDescription = "Shuffle")
                }
                OutlinedIconButton(
                    onClick = {
                        if (!shuffling) {
                            orderedList = options
                            teams = RandomizerEngine.splitIntoTeams(options, teamCount)
                        }
                    },
                    enabled = !shuffling,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset")
                }
            }
        } else {
            Button(
                onClick = { runShuffle() },
                enabled = !shuffling,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
            ) {
                Text(
                    text = if (shuffling) "Shuffling Names..." else "Shuffle Now",
                    maxLines = 1,
                    fontWeight = FontWeight.Bold
                )
            }

            if (shuffling) {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = if (isOrderMode) "Shuffling names into order..." else "Shuffling names into $teamCount teams...",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.secondary
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (isOrderMode) {
            LazyColumn(
                contentPadding = PaddingValues(bottom = 16.dp),
                modifier = Modifier
                    .fillMaxSize()
                    .graphicsLayer { alpha = if (shuffling) 0.85f else 1f }
            ) {
                itemsIndexed(orderedList) { index, item ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 12.dp, horizontal = 4.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "${(index + 1).toString().padStart(2, '0')}.",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Text(
                            text = item,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                    if (index < orderedList.lastIndex) {
                        HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.6f))
                    }
                }
            }
        } else {
            LazyColumn(
                contentPadding = PaddingValues(bottom = 16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier
                    .fillMaxSize()
                    .graphicsLayer { alpha = if (shuffling) 0.85f else 1f }
            ) {
                itemsIndexed(teams) { teamIndex, members ->
                    val palette = RandomizerEngine.SLICE_PALETTE[teamIndex % RandomizerEngine.SLICE_PALETTE.size]
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                    ) {
                        Column(modifier = Modifier.fillMaxWidth()) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(Color(palette.backgroundArgb))
                                    .padding(horizontal = 16.dp, vertical = 10.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "Team ${teamIndex + 1}",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = Color(palette.foregroundArgb)
                                )
                                Text(
                                    text = "${members.size} members",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = Color(palette.foregroundArgb).copy(alpha = 0.9f)
                                )
                            }
                            if (members.isEmpty()) {
                                Text(
                                    text = "No members assigned",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(16.dp)
                                )
                            } else {
                                Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) {
                                    members.forEachIndexed { mIdx, member ->
                                        Text(
                                            text = member,
                                            style = MaterialTheme.typography.bodyMedium,
                                            fontWeight = FontWeight.Medium,
                                            modifier = Modifier.padding(vertical = 6.dp)
                                        )
                                        if (mIdx < members.lastIndex) {
                                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.4f))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
