package com.leaveittofate.app.ui.screens

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.keyframes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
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
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DiceRollerScreen(
    onResult: (result: String, detail: String) -> Unit,
    onRollSound: () -> Unit
) {
    var diceCount by remember { mutableIntStateOf(2) }
    var diceValues by remember { mutableStateOf(listOf(4, 6)) }
    var rolling by remember { mutableStateOf(false) }

    val wobble = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val isCompact = LocalToolFullscreen.current

    fun updateDiceCount(count: Int) {
        if (rolling) return
        diceCount = count
        diceValues = List(count) { idx -> diceValues.getOrElse(idx) { 1 } }
    }

    fun rollDice() {
        if (rolling) return
        val finalDice = RandomizerEngine.rollDiceValues(diceCount, 6)
        val sum = finalDice.sum()
        val detail = if (diceCount == 1) "1 die" else "$diceCount dice (${finalDice.joinToString(" + ")})"
        rolling = true
        onRollSound()
        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)

        scope.launch {
            val wobbleJob = launch {
                wobble.animateTo(
                    targetValue = 0f,
                    animationSpec = keyframes {
                        durationMillis = 900
                        0f at 0
                        -14f at 140
                        14f at 280
                        -11f at 440
                        9f at 620
                        -5f at 780
                        0f at 900
                    }
                )
            }

            val stepDelays = listOf(65L, 70L, 80L, 95L, 115L, 140L, 170L)
            stepDelays.forEachIndexed { idx, stepMs ->
                delay(stepMs)
                diceValues = RandomizerEngine.rollDiceValues(diceCount, 6)
                if (idx % 2 == 0) onRollSound()
            }
            delay(160L)
            wobbleJob.join()
            diceValues = finalDice
            rolling = false
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            onResult(sum.toString(), detail)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(if (isCompact) 6.dp else 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (!isCompact) {
                Text(
                    text = "Dice:",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            (1..4).forEach { count ->
                FilterChip(
                    selected = diceCount == count,
                    enabled = !rolling,
                    onClick = { updateDiceCount(count) },
                    label = { Text(count.toString()) }
                )
            }
        }

        Spacer(modifier = Modifier.height(24.dp))

        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            diceValues.forEach { value ->
                DieFaceCard(value = value, wobbleAngle = wobble.value, rolling = rolling)
            }
        }

        Spacer(modifier = Modifier.height(20.dp))
        Text(
            text = when {
                isCompact && rolling -> "..."
                isCompact -> "${diceValues.sum()}"
                rolling -> "Rolling dice..."
                else -> "Total: ${diceValues.sum()}"
            },
            style = MaterialTheme.typography.titleMedium,
            color = if (rolling) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.onSurface
        )

        Spacer(modifier = Modifier.height(24.dp))

        if (isCompact) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { rollDice() },
                    enabled = !rolling,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = "Roll")
                }
                OutlinedIconButton(
                    onClick = {
                        if (!rolling) {
                            diceValues = List(diceCount) { 1 }
                        }
                    },
                    enabled = !rolling,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset")
                }
            }
        } else {
            Button(
                onClick = { rollDice() },
                enabled = !rolling,
                modifier = Modifier.height(52.dp)
            ) {
                Text(
                    when {
                        rolling -> "Rolling..."
                        diceCount == 1 -> "Roll Die"
                        else -> "Roll $diceCount Dice"
                    }
                )
            }
        }
    }
}

@Composable
private fun DieFaceCard(value: Int, wobbleAngle: Float, rolling: Boolean) {
    val pipColor = MaterialTheme.colorScheme.onSurface
    val pips = when (value) {
        1 -> listOf(0.5f to 0.5f)
        2 -> listOf(0.28f to 0.28f, 0.72f to 0.72f)
        3 -> listOf(0.28f to 0.28f, 0.5f to 0.5f, 0.72f to 0.72f)
        4 -> listOf(0.28f to 0.28f, 0.72f to 0.28f, 0.28f to 0.72f, 0.72f to 0.72f)
        5 -> listOf(0.28f to 0.28f, 0.72f to 0.28f, 0.5f to 0.5f, 0.28f to 0.72f, 0.72f to 0.72f)
        else -> listOf(
            0.28f to 0.25f,
            0.72f to 0.25f,
            0.28f to 0.5f,
            0.72f to 0.5f,
            0.28f to 0.75f,
            0.72f to 0.75f
        )
    }

    Card(
        modifier = Modifier
            .size(96.dp)
            .graphicsLayer {
                rotationZ = wobbleAngle
                translationX = wobbleAngle * 0.6f
            },
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
        border = BorderStroke(
            2.dp,
            if (rolling) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.outline
        )
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val pipRadius = size.minDimension * 0.095f
            pips.forEach { (rx, ry) ->
                drawCircle(
                    color = pipColor,
                    radius = pipRadius,
                    center = Offset(size.width * rx, size.height * ry)
                )
            }
        }
    }
}
