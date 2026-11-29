package com.leaveittofate.app.ui.screens

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.keyframes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.ValidationOutcome
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DiceNumberScreen(
    onResult: (result: String, detail: String) -> Unit,
    onRollSound: () -> Unit
) {
    var isDiceMode by remember { mutableStateOf(true) }
    var diceCount by remember { mutableIntStateOf(2) }
    var diceValues by remember { mutableStateOf(listOf(4, 6)) }
    var minInput by remember { mutableStateOf("1") }
    var maxInput by remember { mutableStateOf("100") }
    var rangeResult by remember { mutableStateOf<Int?>(null) }
    var rangeError by remember { mutableStateOf<String?>(null) }
    var rolling by remember { mutableStateOf(false) }

    val wobble = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current

    fun updateDiceCount(count: Int) {
        if (rolling) return
        diceCount = count
        diceValues = List(count) { idx -> diceValues.getOrElse(idx) { 1 } }
    }

    fun triggerRoll() {
        if (rolling) return
        if (isDiceMode) {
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

                // Rapidly cycle through changing random dice faces before stopping on finalDice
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
        } else {
            when (val validation = RandomizerEngine.validateRange(minInput, maxInput)) {
                is ValidationOutcome.Invalid -> {
                    rangeError = validation.error
                }
                is ValidationOutcome.Valid -> {
                    rangeError = null
                    val (min, max) = validation.value
                    val picked = RandomizerEngine.randomIntInRange(min, max)
                    rolling = true
                    onRollSound()
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)

                    scope.launch {
                        // Cycle numbers very fast for ~820ms then decelerate before locking
                        repeat(22) {
                            rangeResult = RandomizerEngine.randomIntInRange(min, max)
                            delay(35L)
                        }
                        onRollSound()
                        delay(90L)
                        rangeResult = RandomizerEngine.randomIntInRange(min, max)
                        delay(130L)
                        rangeResult = picked
                        rolling = false
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        onResult(picked.toString(), "Range $min to $max")
                    }
                }
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
            SegmentedButton(
                selected = isDiceMode,
                enabled = !rolling,
                onClick = {
                    isDiceMode = true
                    rangeError = null
                },
                shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2)
            ) {
                Text("Visual Dice (1–6)")
            }
            SegmentedButton(
                selected = !isDiceMode,
                enabled = !rolling,
                onClick = { isDiceMode = false },
                shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2)
            ) {
                Text("Number Range")
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        if (isDiceMode) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Dice:",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                (1..4).forEach { count ->
                    FilterChip(
                        selected = diceCount == count,
                        enabled = !rolling,
                        onClick = { updateDiceCount(count) },
                        label = { Text(count.toString()) }
                    )
                }
            }

            Spacer(modifier = Modifier.height(20.dp))

            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(14.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                diceValues.forEach { value ->
                    DieFaceCard(value = value, wobbleAngle = wobble.value, rolling = rolling)
                }
            }

            Spacer(modifier = Modifier.height(16.dp))
            Text(
                text = if (rolling) "Rolling dice..." else "Total: ${diceValues.sum()}",
                style = MaterialTheme.typography.titleMedium,
                color = if (rolling) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface
            )
        } else {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedTextField(
                    value = minInput,
                    enabled = !rolling,
                    onValueChange = {
                        minInput = it
                        rangeError = null
                    },
                    label = { Text("Minimum") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = maxInput,
                    enabled = !rolling,
                    onValueChange = {
                        maxInput = it
                        rangeError = null
                    },
                    label = { Text("Maximum") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.weight(1f)
                )
            }

            if (rangeError != null) {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = rangeError ?: "",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.error
                )
            }

            Spacer(modifier = Modifier.height(20.dp))

            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(24.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
                border = BorderStroke(
                    1.5.dp,
                    if (rolling) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline
                )
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(140.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = rangeResult?.toString() ?: "?",
                            style = MaterialTheme.typography.headlineLarge,
                            fontWeight = FontWeight.ExtraBold,
                            color = if (rolling) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface
                        )
                        if (rolling) {
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = "Cycling numbers...",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(24.dp))

        Button(
            onClick = { triggerRoll() },
            enabled = !rolling,
            modifier = Modifier.height(52.dp)
        ) {
            val label = when {
                rolling && isDiceMode -> "Rolling..."
                rolling && !isDiceMode -> "Cycling..."
                isDiceMode -> if (diceCount == 1) "Roll Die" else "Roll $diceCount Dice"
                else -> "Generate Number"
            }
            Text(label)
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
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(
            2.dp,
            if (rolling) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline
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
