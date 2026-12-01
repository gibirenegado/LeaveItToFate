package com.leaveittofate.app.ui.screens

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.ValidationOutcome
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

private enum class RacePhase {
    IDLE,
    COUNTDOWN,
    RACING,
    FINISHED
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HorseRaceScreen(
    options: List<String>,
    onQuickAdd: (String) -> Unit,
    onGallopTick: () -> Unit,
    onWinnerSelected: (String) -> Unit,
    onOpenOptions: () -> Unit
) {
    val racers = remember(options) { options.take(12) }
    var phase by remember { mutableStateOf(RacePhase.IDLE) }
    var countdown by remember { mutableIntStateOf(3) }
    var positions by remember(racers.size) { mutableStateOf(List(racers.size) { 0f }) }
    var winnerIdx by remember { mutableStateOf<Int?>(null) }
    var quickName by remember { mutableStateOf("") }
    var quickError by remember { mutableStateOf<String?>(null) }

    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    var raceJob by remember { mutableStateOf<Job?>(null) }
    val isCompact = LocalToolFullscreen.current

    DisposableEffect(Unit) {
        onDispose {
            raceJob?.cancel()
        }
    }

    LaunchedEffect(racers) {
        if (phase == RacePhase.IDLE) {
            positions = List(racers.size) { 0f }
            winnerIdx = null
        }
    }

    fun submitQuickAdd() {
        when (val res = RandomizerEngine.validateOptionInput(quickName, options)) {
            is ValidationOutcome.Invalid -> quickError = res.error
            is ValidationOutcome.Valid -> {
                quickError = null
                onQuickAdd(res.value)
                quickName = ""
            }
        }
    }

    fun startRace() {
        if (racers.size < 2 || phase == RacePhase.COUNTDOWN || phase == RacePhase.RACING) return
        raceJob?.cancel()
        winnerIdx = null
        var current = List(racers.size) { 0f }
        positions = current

        raceJob = scope.launch {
            phase = RacePhase.COUNTDOWN
            for (beat in 3 downTo 1) {
                countdown = beat
                onGallopTick()
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                delay(750L)
            }

            phase = RacePhase.RACING
            var tick = 0
            while (current.none { it >= 100f }) {
                tick += 1
                current = RandomizerEngine.stepHorseProgress(current, 100f)
                positions = current
                if (tick % 2 == 0) {
                    onGallopTick()
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                }
                delay(100L)
            }

            val ranked = RandomizerEngine.rankHorseIndices(current)
            val first = ranked.firstOrNull() ?: 0
            winnerIdx = first
            phase = RacePhase.FINISHED
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            racers.getOrNull(first)?.let { onWinnerSelected(it) }
        }
    }

    if (racers.size < 2) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally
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
                    text = "Add at least 2 racers to start",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.ExtraBold,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Horse Race uses your Shared Options List (2–12 lanes).",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(14.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OutlinedTextField(
                        value = quickName,
                        onValueChange = {
                            quickName = it
                            quickError = null
                        },
                        modifier = Modifier.weight(1f),
                        placeholder = { Text("Add racer name...") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                        keyboardActions = KeyboardActions(onDone = { submitQuickAdd() })
                    )
                    Button(onClick = { submitQuickAdd() }, modifier = Modifier.height(52.dp)) {
                        Icon(Icons.Default.Add, contentDescription = "Add racer")
                    }
                }
                if (quickError != null) {
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = quickError ?: "",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.error
                    )
                }
                Spacer(modifier = Modifier.height(12.dp))
                OutlinedButton(onClick = onOpenOptions) {
                    Text("Manage Shared List")
                }
            }
        }
        return
    }

    val rankedIndices = remember(positions) { RandomizerEngine.rankHorseIndices(positions) }
    val topThree = rankedIndices.take(3)

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        if (!isCompact) {
            // Live Top 3 Standings
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                FlowRow(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    topThree.forEachIndexed { place, idx ->
                        val medal = when (place) {
                            0 -> "1st"
                            1 -> "2nd"
                            else -> "3rd"
                        }
                        val clr = Color(RandomizerEngine.SLICE_PALETTE[idx % RandomizerEngine.SLICE_PALETTE.size].backgroundArgb)
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(10.dp)
                                    .clip(CircleShape)
                                    .background(clr)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "$medal · ${racers.getOrElse(idx) { "Lane ${idx + 1}" }}",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }

            // Photo Finish Banner
            if (phase == RacePhase.FINISHED && winnerIdx != null) {
                val winIndex = winnerIdx ?: 0
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.secondary)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.EmojiEvents,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.secondary
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Column {
                            Text(
                                text = "Photo Finish",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.secondary
                            )
                            Text(
                                text = "Lane ${winIndex + 1} · ${racers.getOrElse(winIndex) { "" }} wins!",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.ExtraBold
                            )
                        }
                    }
                }
            }
        }

        // Top-Down Racetrack Card
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(20.dp))
                .background(Color(0xFF0D3B26))
                .padding(10.dp)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                racers.forEachIndexed { idx, name ->
                    val colorArgb = RandomizerEngine.SLICE_PALETTE[idx % RandomizerEngine.SLICE_PALETTE.size].backgroundArgb
                    val horseColor = Color(colorArgb)
                    val targetPct = ((positions.getOrElse(idx) { 0f }) / 100f).coerceIn(0f, 1f)
                    val animPct by animateFloatAsState(
                        targetValue = targetPct,
                        animationSpec = tween(durationMillis = 100, easing = LinearEasing),
                        label = "horsePos$idx"
                    )
                    val isWinner = winnerIdx == idx

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(44.dp)
                            .background(if (isWinner) Color.White.copy(alpha = 0.10f) else Color.Transparent)
                            .padding(horizontal = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(22.dp)
                                .clip(RoundedCornerShape(6.dp))
                                .background(horseColor),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "${idx + 1}",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.ExtraBold,
                                color = Color.White
                            )
                        }
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = name,
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.width(74.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))

                        BoxWithConstraints(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxHeight()
                        ) {
                            val trackWidthPx = constraints.maxWidth.toFloat()
                            val iconSizeDp = 36.dp
                            val iconPx = with(androidx.compose.ui.platform.LocalDensity.current) { iconSizeDp.toPx() }
                            val xOffset = ((trackWidthPx - iconPx) * animPct).coerceAtLeast(0f).roundToInt()

                            // Lane center dashed line + checkered finish strip
                            Canvas(modifier = Modifier.matchParentSize()) {
                                drawLine(
                                    color = Color(0x55A7F3D0),
                                    start = Offset(0f, size.height / 2f),
                                    end = Offset(size.width - 12f, size.height / 2f),
                                    strokeWidth = 2f,
                                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 8f))
                                )
                                val checkW = 10f
                                val rows = 4
                                val cellH = size.height / rows
                                for (r in 0 until rows) {
                                    drawRect(
                                        color = if (r % 2 == 0) Color.White else Color(0xFF0F172A),
                                        topLeft = Offset(size.width - checkW, r * cellH),
                                        size = Size(checkW, cellH)
                                    )
                                }
                            }

                            // Top-view horse avatar
                            Canvas(
                                modifier = Modifier
                                    .offset { IntOffset(xOffset, 0) }
                                    .size(width = iconSizeDp, height = 24.dp)
                                    .align(Alignment.CenterStart)
                            ) {
                                val w = size.width
                                val h = size.height
                                // Body
                                drawOval(
                                    color = horseColor,
                                    topLeft = Offset(w * 0.16f, h * 0.16f),
                                    size = Size(w * 0.56f, h * 0.68f)
                                )
                                // Saddle
                                drawRoundRect(
                                    color = Color(0xFF0F172A),
                                    topLeft = Offset(w * 0.34f, h * 0.25f),
                                    size = Size(w * 0.20f, h * 0.50f),
                                    cornerRadius = CornerRadius(4f, 4f)
                                )
                                // Jockey helmet
                                drawCircle(
                                    color = Color.White,
                                    radius = h * 0.15f,
                                    center = Offset(w * 0.44f, h * 0.50f)
                                )
                                // Head
                                val headPath = Path().apply {
                                    moveTo(w * 0.68f, h * 0.32f)
                                    lineTo(w * 0.96f, h * 0.43f)
                                    lineTo(w * 0.96f, h * 0.57f)
                                    lineTo(w * 0.68f, h * 0.68f)
                                    close()
                                }
                                drawPath(headPath, horseColor)
                            }
                        }
                    }
                    if (idx < racers.lastIndex) {
                        HorizontalDivider(color = Color(0x33A7F3D0))
                    }
                }
            }

            if (phase == RacePhase.COUNTDOWN) {
                Box(
                    modifier = Modifier
                        .matchParentSize()
                        .background(Color(0xAA020617)),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = "GATES OPENING",
                            style = MaterialTheme.typography.labelMedium,
                            color = Color(0xFF22D3EE)
                        )
                        Text(
                            text = "$countdown",
                            style = MaterialTheme.typography.displayLarge,
                            fontWeight = FontWeight.ExtraBold,
                            color = Color.White
                        )
                    }
                }
            }
        }

        // Start / Reset Controls
        if (isCompact) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { startRace() },
                    enabled = phase != RacePhase.COUNTDOWN && phase != RacePhase.RACING,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = "Start race")
                }
                OutlinedIconButton(
                    onClick = {
                        phase = RacePhase.IDLE
                        winnerIdx = null
                        positions = List(racers.size) { 0f }
                    },
                    enabled = phase != RacePhase.COUNTDOWN && phase != RacePhase.RACING && phase != RacePhase.IDLE,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset race")
                }
            }
        } else {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Button(
                    onClick = { startRace() },
                    enabled = phase != RacePhase.COUNTDOWN && phase != RacePhase.RACING,
                    modifier = Modifier
                        .weight(1f)
                        .height(50.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.padding(end = 6.dp))
                    Text(
                        when (phase) {
                            RacePhase.COUNTDOWN -> "Starting in $countdown..."
                            RacePhase.RACING -> "Racing..."
                            RacePhase.FINISHED -> "Race Again"
                            RacePhase.IDLE -> "Start Race"
                        }
                    )
                }
                if (phase == RacePhase.FINISHED) {
                    OutlinedButton(
                        onClick = {
                            phase = RacePhase.IDLE
                            winnerIdx = null
                            positions = List(racers.size) { 0f }
                        },
                        modifier = Modifier.height(50.dp)
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = "Reset")
                    }
                }
            }

            // Quick inline add bar
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = quickName,
                    onValueChange = {
                        quickName = it
                        quickError = null
                    },
                    modifier = Modifier.weight(1f),
                    placeholder = { Text("Quick add racer...") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                    keyboardActions = KeyboardActions(onDone = { submitQuickAdd() })
                )
                OutlinedButton(onClick = { submitQuickAdd() }, modifier = Modifier.height(52.dp)) {
                    Icon(Icons.Default.Add, contentDescription = "Add")
                }
            }
            if (quickError != null) {
                Text(
                    text = quickError ?: "",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.error
                )
            }
        }
    }
}
