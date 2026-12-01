package com.leaveittofate.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.ValidationOutcome
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun NumberRangeScreen(
    onResult: (result: String, detail: String) -> Unit,
    onRollSound: () -> Unit
) {
    var minInput by remember { mutableStateOf("1") }
    var maxInput by remember { mutableStateOf("100") }
    var rangeResult by remember { mutableStateOf<Int?>(null) }
    var rangeError by remember { mutableStateOf<String?>(null) }
    var cycling by remember { mutableStateOf(false) }

    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val isCompact = LocalToolFullscreen.current

    fun generateNumber() {
        if (cycling) return
        when (val validation = RandomizerEngine.validateRange(minInput, maxInput)) {
            is ValidationOutcome.Invalid -> {
                rangeError = validation.error
            }
            is ValidationOutcome.Valid -> {
                rangeError = null
                val (min, max) = validation.value
                val picked = RandomizerEngine.randomIntInRange(min, max)
                cycling = true
                onRollSound()
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)

                scope.launch {
                    repeat(22) {
                        rangeResult = RandomizerEngine.randomIntInRange(min, max)
                        delay(35L)
                    }
                    onRollSound()
                    delay(90L)
                    rangeResult = RandomizerEngine.randomIntInRange(min, max)
                    delay(130L)
                    rangeResult = picked
                    cycling = false
                    haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                    onResult(picked.toString(), "Range $min to $max")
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
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedTextField(
                value = minInput,
                enabled = !cycling,
                onValueChange = {
                    minInput = it
                    rangeError = null
                },
                label = { Text(if (isCompact) "Min" else "Minimum") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                modifier = Modifier.weight(1f)
            )
            OutlinedTextField(
                value = maxInput,
                enabled = !cycling,
                onValueChange = {
                    maxInput = it
                    rangeError = null
                },
                label = { Text(if (isCompact) "Max" else "Maximum") },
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

        Spacer(modifier = Modifier.height(22.dp))

        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
            border = BorderStroke(
                1.5.dp,
                if (cycling) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.outline
            )
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(152.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = rangeResult?.toString() ?: "?",
                        style = MaterialTheme.typography.headlineLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = if (cycling) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.onSurface
                    )
                    if (cycling && !isCompact) {
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Cycling numbers...",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(24.dp))

        if (isCompact) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { generateNumber() },
                    enabled = !cycling,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = "Generate")
                }
                OutlinedIconButton(
                    onClick = {
                        if (!cycling) {
                            rangeResult = null
                            rangeError = null
                        }
                    },
                    enabled = !cycling && rangeResult != null,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset")
                }
            }
        } else {
            Button(
                onClick = { generateNumber() },
                enabled = !cycling,
                modifier = Modifier.height(52.dp)
            ) {
                Text(if (cycling) "Cycling..." else "Generate Number")
            }
        }
    }
}
