package com.leaveittofate.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PcsoLottoScreen(
    onResult: (result: String, detail: String) -> Unit,
    onTickSound: () -> Unit,
    onCompleteSound: () -> Unit
) {
    var selectedGame by remember { mutableStateOf(RandomizerEngine.PCSO_LOTTO_GAMES.first()) }
    var balls by remember { mutableStateOf<List<Int?>>(List(6) { null }) }
    var lockedCount by remember { mutableIntStateOf(0) }
    var drawing by remember { mutableStateOf(false) }

    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val isCompact = LocalToolFullscreen.current

    val ballBrushes = listOf(
        listOf(Color(0xFF3B82F6), Color(0xFF1D4ED8)) to Color.White,
        listOf(Color(0xFF22D3EE), Color(0xFF0891B2)) to Color(0xFF042F2E),
        listOf(Color(0xFF6366F1), Color(0xFF4338CA)) to Color.White,
        listOf(Color(0xFF34D399), Color(0xFF059669)) to Color(0xFF022C22),
        listOf(Color(0xFF8B5CF6), Color(0xFF6D28D9)) to Color.White,
        listOf(Color(0xFF38BDF8), Color(0xFF0284C7)) to Color(0xFF082F49)
    )

    fun drawNumbers() {
        if (drawing) return
        val finalPick = RandomizerEngine.generateLottoNumbers(selectedGame.maxNumber, selectedGame.pickCount)
        val formatted = finalPick.joinToString(" - ") { it.toString().padStart(2, '0') }

        drawing = true
        lockedCount = 0
        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)

        scope.launch {
            for (step in 1..6) {
                repeat(5) {
                    balls = List(6) { idx ->
                        if (idx < step - 1) finalPick[idx]
                        else RandomizerEngine.randomIntInRange(1, selectedGame.maxNumber)
                    }
                    delay(45L)
                }
                lockedCount = step
                balls = List(6) { idx ->
                    if (idx < step) finalPick[idx] else balls[idx]
                }
                if (step < 6) {
                    onTickSound()
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                }
            }
            balls = finalPick
            drawing = false
            onCompleteSound()
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            onResult(formatted, selectedGame.name)
        }
    }

    val completeFormatted = if (!drawing && balls.all { it != null }) {
        balls.filterNotNull().joinToString(" - ") { it.toString().padStart(2, '0') }
    } else {
        null
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        if (!isCompact) {
            Text(
                text = "SELECT PCSO LOTTO DRAW (6/42 TO 6/58)",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.secondary
            )

            Spacer(modifier = Modifier.height(10.dp))
        }

        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
            verticalArrangement = Arrangement.spacedBy(6.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            RandomizerEngine.PCSO_LOTTO_GAMES.forEach { game ->
                FilterChip(
                    selected = selectedGame.id == game.id,
                    enabled = !drawing,
                    onClick = {
                        selectedGame = game
                        balls = List(6) { null }
                        lockedCount = 0
                    },
                    label = { Text(game.code, fontWeight = FontWeight.Bold) }
                )
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                if (!isCompact) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = selectedGame.name,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = "1–${selectedGame.maxNumber}",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }

                    Spacer(modifier = Modifier.height(18.dp))
                }

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterHorizontally),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    balls.forEachIndexed { idx, value ->
                        val (colors, textColor) = ballBrushes[idx % ballBrushes.size]
                        val isEmpty = value == null
                        Box(
                            modifier = Modifier
                                .size(56.dp)
                                .clip(CircleShape)
                                .then(
                                    if (isEmpty) {
                                        Modifier
                                            .background(MaterialTheme.colorScheme.surface)
                                            .border(1.5.dp, MaterialTheme.colorScheme.outline, CircleShape)
                                    } else {
                                        Modifier
                                            .background(Brush.linearGradient(colors))
                                            .border(1.5.dp, Color.White.copy(alpha = 0.45f), CircleShape)
                                    }
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = value?.toString()?.padStart(2, '0') ?: "--",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.ExtraBold,
                                color = if (isEmpty) MaterialTheme.colorScheme.onSurfaceVariant else textColor
                            )
                        }
                    }
                }

                if (!isCompact) {
                    Spacer(modifier = Modifier.height(18.dp))

                    Text(
                        text = when {
                            drawing -> "Drawing ball ${minOf(lockedCount + 1, 6)} of 6..."
                            completeFormatted != null -> completeFormatted
                            else -> "Tap Generate below for 6 sorted lucky numbers"
                        },
                        style = if (completeFormatted != null) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium,
                        fontWeight = if (completeFormatted != null) FontWeight.ExtraBold else FontWeight.Normal,
                        color = if (drawing) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.onSurface
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(20.dp))

        if (isCompact) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { drawNumbers() },
                    enabled = !drawing,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = "Draw")
                }
                OutlinedIconButton(
                    onClick = {
                        if (!drawing) {
                            balls = List(6) { null }
                            lockedCount = 0
                        }
                    },
                    enabled = !drawing && balls.any { it != null },
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset")
                }
            }
        } else {
            Button(
                onClick = { drawNumbers() },
                enabled = !drawing,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
            ) {
                Text(
                    text = if (drawing) "Drawing Balls..." else "Generate ${selectedGame.code} Pick",
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}
