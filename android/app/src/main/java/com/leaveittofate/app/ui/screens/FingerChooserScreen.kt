package com.leaveittofate.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Shuffle
import androidx.compose.material.icons.filled.TouchApp
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.FingerSpotCoord
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.pow
import kotlin.math.roundToInt

private enum class ChooserPhase {
    PLACING,
    READY,
    ROULETTE,
    WINNER
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun FingerChooserScreen(
    onTick: () -> Unit,
    onWinnerPicked: (winnerLabel: String, detail: String) -> Unit
) {
    var playerCount by remember { mutableIntStateOf(4) }
    var spots by remember { mutableStateOf<List<FingerSpotCoord>>(emptyList()) }
    var phase by remember { mutableStateOf(ChooserPhase.PLACING) }
    var litIndex by remember { mutableStateOf<Int?>(null) }
    var winnerIndex by remember { mutableStateOf<Int?>(null) }
    var padSize by remember { mutableStateOf(IntSize.Zero) }

    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    var activeJob by remember { mutableStateOf<Job?>(null) }
    val isCompact = LocalToolFullscreen.current

    DisposableEffect(Unit) {
        onDispose {
            activeJob?.cancel()
        }
    }

    fun resetAll(nextCount: Int = playerCount) {
        activeJob?.cancel()
        playerCount = nextCount.coerceIn(2, 10)
        spots = emptyList()
        phase = ChooserPhase.PLACING
        litIndex = null
        winnerIndex = null
    }

    fun startSpotlight(activeSpots: List<FingerSpotCoord>) {
        if (activeSpots.size < 2) return
        activeJob?.cancel()
        val count = activeSpots.size
        val chosenWinner = RandomizerEngine.pickRandomIndex(count)
        val totalHops = (count * 4 + 6).coerceIn(16, 26)
        val sequence = RandomizerEngine.generateSpotlightSequence(count, chosenWinner, totalHops)

        activeJob = scope.launch {
            phase = ChooserPhase.ROULETTE
            winnerIndex = null
            sequence.forEachIndexed { stepIdx, spotIdx ->
                val progress = stepIdx.toDouble() / (sequence.size - 1).coerceAtLeast(1)
                val stepDelay = (70L + (progress.pow(2.2) * 290.0).roundToInt())
                delay(if (stepIdx == 0) 40L else stepDelay)
                litIndex = spotIdx
                onTick()
                haptic.performHapticFeedback(
                    if (stepIdx == sequence.lastIndex) HapticFeedbackType.LongPress else HapticFeedbackType.TextHandleMove
                )
            }
            winnerIndex = chosenWinner
            phase = ChooserPhase.WINNER
            onWinnerPicked("Player ${chosenWinner + 1}", "$count players")
        }
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Player Count Bar
        Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = if (isCompact) Arrangement.Center else Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (!isCompact) {
                        Text(
                            text = "Players",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(
                            onClick = { resetAll(playerCount - 1) },
                            enabled = phase != ChooserPhase.ROULETTE && playerCount > 2
                        ) {
                            Icon(Icons.Default.Remove, contentDescription = "Decrease players")
                        }
                        Text(
                            text = "$playerCount",
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.ExtraBold,
                            color = MaterialTheme.colorScheme.secondary,
                            modifier = Modifier.padding(horizontal = 8.dp)
                        )
                        IconButton(
                            onClick = { resetAll(playerCount + 1) },
                            enabled = phase != ChooserPhase.ROULETTE && playerCount < 10
                        ) {
                            Icon(Icons.Default.Add, contentDescription = "Increase players")
                        }
                    }
                }

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    listOf(2, 3, 4, 5, 6, 8, 10).forEach { cnt ->
                        FilterChip(
                            selected = playerCount == cnt,
                            enabled = phase != ChooserPhase.ROULETTE,
                            onClick = { resetAll(cnt) },
                            label = { Text("$cnt") }
                        )
                    }
                }
            }
        }

        // Interactive Placement Pad
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(380.dp)
                .clip(RoundedCornerShape(24.dp))
                .background(Color(0xFF060A14))
                .border(1.5.dp, Color(0xFF1E293B), RoundedCornerShape(24.dp))
                .onSizeChanged { padSize = it }
                .pointerInput(phase, playerCount, spots.size, padSize) {
                    detectTapGestures { tapOffset ->
                        if (phase != ChooserPhase.PLACING || spots.size >= playerCount) return@detectTapGestures
                        if (padSize.width <= 0 || padSize.height <= 0) return@detectTapGestures

                        val xFrac = (tapOffset.x / padSize.width.toFloat()).coerceIn(0.10f, 0.90f)
                        val yFrac = (tapOffset.y / padSize.height.toFloat()).coerceIn(0.14f, 0.86f)
                        val nextSpots = spots + FingerSpotCoord(xFrac, yFrac)
                        spots = nextSpots
                        onTick()
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)

                        if (nextSpots.size >= playerCount) {
                            phase = ChooserPhase.READY
                            activeJob?.cancel()
                            activeJob = scope.launch {
                                delay(650L)
                                startSpotlight(nextSpots)
                            }
                        }
                    }
                }
        ) {
            // Subtle dot grid + beam from center to lit spot
            Canvas(modifier = Modifier.fillMaxSize()) {
                val step = 44f
                var gx = step
                while (gx < size.width) {
                    var gy = step
                    while (gy < size.height) {
                        drawCircle(
                            color = Color(0xFF22D3EE).copy(alpha = 0.14f),
                            radius = 1.6f,
                            center = Offset(gx, gy)
                        )
                        gy += step
                    }
                    gx += step
                }

                val currentLit = litIndex
                if (currentLit != null && (phase == ChooserPhase.ROULETTE || phase == ChooserPhase.WINNER)) {
                    spots.getOrNull(currentLit)?.let { spot ->
                        val targetOffset = Offset(spot.xFraction * size.width, spot.yFraction * size.height)
                        val beamColor = if (phase == ChooserPhase.WINNER) Color(0xFFFACC15) else Color(0xFF22D3EE)
                        drawLine(
                            color = beamColor.copy(alpha = if (phase == ChooserPhase.WINNER) 0.9f else 0.65f),
                            start = Offset(size.width / 2f, size.height / 2f),
                            end = targetOffset,
                            strokeWidth = 5f,
                            pathEffect = PathEffect.dashPathEffect(floatArrayOf(12f, 8f))
                        )
                    }
                }
            }

            // Status Pill
            if (!isCompact) {
                Card(
                    modifier = Modifier
                        .align(Alignment.TopCenter)
                        .padding(top = 12.dp, start = 12.dp, end = 12.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = Color(0xDD0F172A))
                ) {
                    Text(
                        text = when (phase) {
                            ChooserPhase.PLACING -> {
                                val left = (playerCount - spots.size).coerceAtLeast(0)
                                "Tap anywhere on pad for Player ${spots.size + 1} ($left left)"
                            }
                            ChooserPhase.READY -> "All $playerCount spots placed — starting spotlight..."
                            ChooserPhase.ROULETTE -> "Spotlight jumping around fingers..."
                            ChooserPhase.WINNER -> "Player ${(winnerIndex ?: 0) + 1} wins!"
                        },
                        style = MaterialTheme.typography.labelMedium,
                        color = Color.White,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
            }

            if (spots.isEmpty()) {
                Column(
                    modifier = Modifier
                        .align(Alignment.Center)
                        .padding(horizontal = 24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Icon(
                        imageVector = Icons.Default.TouchApp,
                        contentDescription = null,
                        tint = Color(0xFF22D3EE),
                        modifier = Modifier.size(40.dp)
                    )
                    if (!isCompact) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = "Tap $playerCount random spots anywhere on the pad",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            textAlign = TextAlign.Center
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Or tap Scatter Randomly below.",
                            style = MaterialTheme.typography.labelMedium,
                            color = Color(0xFF94A3B8),
                            textAlign = TextAlign.Center
                        )
                    }
                }
            }

            // Placed Finger Nodes
            val density = LocalDensity.current
            val nodeDp = 64.dp
            val halfNodePx = with(density) { (nodeDp / 2).toPx() }

            spots.forEachIndexed { idx, spot ->
                val nodeColor = Color(
                    RandomizerEngine.SLICE_PALETTE[idx % RandomizerEngine.SLICE_PALETTE.size].backgroundArgb
                )
                val isLit = litIndex == idx
                val isWinner = phase == ChooserPhase.WINNER && winnerIndex == idx
                val isDimmed = phase == ChooserPhase.WINNER && winnerIndex != idx

                val xPx = (spot.xFraction * padSize.width - halfNodePx).roundToInt()
                val yPx = (spot.yFraction * padSize.height - halfNodePx).roundToInt()

                Box(
                    modifier = Modifier
                        .offset { IntOffset(xPx, yPx) }
                        .size(nodeDp)
                        .scale(
                            when {
                                isWinner -> 1.25f
                                isLit -> 1.14f
                                isDimmed -> 0.88f
                                else -> 1f
                            }
                        )
                        .alpha(if (isDimmed) 0.28f else 1f)
                        .clip(CircleShape)
                        .background(nodeColor)
                        .border(
                            width = if (isWinner || isLit) 4.dp else 2.5.dp,
                            color = when {
                                isWinner -> Color(0xFFFACC15)
                                isLit -> Color(0xFF22D3EE)
                                else -> Color.White.copy(alpha = 0.8f)
                            },
                            shape = CircleShape
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = "P${idx + 1}",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.ExtraBold,
                            color = Color.White
                        )
                        if (isWinner) {
                            Text(
                                text = "WIN",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.ExtraBold,
                                color = Color(0xFFFEF08A)
                            )
                        }
                    }
                }
            }
        }

        // Action Buttons
        if (isCompact) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { startSpotlight(spots) },
                    enabled = phase != ChooserPhase.ROULETTE && spots.size >= 2,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = "Start spotlight")
                }

                OutlinedIconButton(
                    onClick = {
                        activeJob?.cancel()
                        spots = RandomizerEngine.generateScatteredSpots(playerCount)
                        litIndex = null
                        winnerIndex = null
                        phase = ChooserPhase.READY
                        onTick()
                    },
                    enabled = phase != ChooserPhase.ROULETTE,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Shuffle, contentDescription = "Scatter spots")
                }

                OutlinedIconButton(
                    onClick = { resetAll(playerCount) },
                    enabled = phase != ChooserPhase.ROULETTE && spots.isNotEmpty(),
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Clear spots")
                }
            }
        } else {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Button(
                    onClick = { startSpotlight(spots) },
                    enabled = phase != ChooserPhase.ROULETTE && spots.size >= 2,
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.padding(end = 4.dp))
                    Text(if (phase == ChooserPhase.WINNER) "Spin Light Again" else "Start Spotlight")
                }

                OutlinedButton(
                    onClick = {
                        activeJob?.cancel()
                        spots = RandomizerEngine.generateScatteredSpots(playerCount)
                        litIndex = null
                        winnerIndex = null
                        phase = ChooserPhase.READY
                        onTick()
                    },
                    enabled = phase != ChooserPhase.ROULETTE,
                    modifier = Modifier.height(48.dp)
                ) {
                    Icon(Icons.Default.Shuffle, contentDescription = "Scatter spots")
                }

                OutlinedButton(
                    onClick = { resetAll(playerCount) },
                    enabled = phase != ChooserPhase.ROULETTE && spots.isNotEmpty(),
                    modifier = Modifier.height(48.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Clear spots")
                }
            }
        }
    }
}
