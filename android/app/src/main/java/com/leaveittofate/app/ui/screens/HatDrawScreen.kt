package com.leaveittofate.app.ui.screens

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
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
fun HatDrawScreen(
    options: List<String>,
    onWinnerSelected: (String) -> Unit,
    onTick: () -> Unit,
    onOpenOptions: () -> Unit
) {
    var phase by remember { mutableStateOf("idle") } // idle | shaking | emerging | locked
    var displayIndex by remember { mutableIntStateOf(0) }
    var lockedWinner by remember { mutableStateOf<String?>(null) }

    val hatShake = remember { Animatable(0f) }
    val ticketOffsetY = remember { Animatable(0f) }
    val ticketScale = remember { Animatable(1f) }
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val isCompact = LocalToolFullscreen.current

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
                    text = "Add entries to draw from the hat",
                    style = MaterialTheme.typography.headlineMedium,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Your saved options list feeds directly into Hat Draw.",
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

    fun startDraw() {
        if (phase == "shaking" || phase == "emerging" || options.isEmpty()) return
        val winnerIdx = RandomizerEngine.pickRandomIndex(options.size)
        val winner = options[winnerIdx]
        if (options.size == 1) {
            lockedWinner = winner
            phase = "locked"
            onWinnerSelected(winner)
            return
        }

        phase = "shaking"
        lockedWinner = null
        val delays = listOf(55L, 65L, 80L, 95L, 115L, 135L, 165L, 200L, 240L)

        scope.launch {
            // Shake the hat while mixing slips
            val shakeJob = launch {
                while (phase == "shaking") {
                    hatShake.animateTo(-7f, tween(90))
                    hatShake.animateTo(7f, tween(90))
                }
                hatShake.animateTo(0f, tween(120))
            }

            delays.forEach { stepMs ->
                delay(stepMs)
                val next = RandomizerEngine.pickRandomIndex(options.size)
                displayIndex = if (next == displayIndex) (displayIndex + 1) % options.size else next
                onTick()
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            }

            // Pull the winning slip upward out of the hat brim
            phase = "emerging"
            displayIndex = winnerIdx
            lockedWinner = winner
            ticketOffsetY.snapTo(90f)
            ticketScale.snapTo(0.72f)
            launch {
                ticketOffsetY.animateTo(
                    targetValue = 0f,
                    animationSpec = tween(420, easing = CubicBezierEasing(0.16f, 1f, 0.3f, 1f))
                )
            }
            ticketScale.animateTo(
                targetValue = 1f,
                animationSpec = tween(420, easing = CubicBezierEasing(0.16f, 1f, 0.3f, 1f))
            )

            shakeJob.cancel()
            hatShake.snapTo(0f)
            phase = "locked"
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            onWinnerSelected(winner)
        }
    }

    val currentText = lockedWinner ?: options[displayIndex % options.size]
    val isDrawing = phase == "shaking" || phase == "emerging"

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 22.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(112.dp),
                    contentAlignment = Alignment.Center
                ) {
                    if (phase == "idle") {
                        Text(
                            text = if (isCompact) "${options.size}" else "${options.size} paper slips inside the hat",
                            style = if (isCompact) MaterialTheme.typography.headlineSmall else MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    } else {
                        Card(
                            modifier = Modifier
                                .fillMaxWidth(0.88f)
                                .graphicsLayer {
                                    translationY = ticketOffsetY.value
                                    scaleX = ticketScale.value
                                    scaleY = ticketScale.value
                                },
                            shape = RoundedCornerShape(18.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 16.dp, vertical = 16.dp),
                                horizontalAlignment = Alignment.CenterHorizontally
                            ) {
                                Text(
                                    text = when (phase) {
                                        "shaking" -> "MIXING SLIPS..."
                                        "emerging" -> "PULLING WINNER..."
                                        else -> "DRAWN FROM HAT"
                                    },
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.primary
                                )
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(
                                    text = currentText,
                                    style = MaterialTheme.typography.headlineMedium,
                                    fontWeight = FontWeight.ExtraBold,
                                    textAlign = TextAlign.Center,
                                    color = MaterialTheme.colorScheme.onSurface
                                )
                            }
                        }
                    }
                }

                // Animated Top Hat Illustration
                Canvas(
                    modifier = Modifier
                        .width(196.dp)
                        .height(118.dp)
                        .graphicsLayer {
                            rotationZ = hatShake.value
                        }
                ) {
                    val w = size.width
                    val h = size.height
                    // Brim
                    drawOval(
                        color = Color(0xFF181B22),
                        topLeft = Offset(w * 0.04f, h * 0.08f),
                        size = Size(w * 0.92f, h * 0.24f)
                    )
                    // Dark opening
                    drawOval(
                        color = Color(0xFF090A0D),
                        topLeft = Offset(w * 0.22f, h * 0.12f),
                        size = Size(w * 0.56f, h * 0.14f)
                    )
                    // Crown
                    val crown = Path().apply {
                        moveTo(w * 0.22f, h * 0.22f)
                        lineTo(w * 0.27f, h * 0.88f)
                        quadraticTo(w * 0.5f, h * 0.96f, w * 0.73f, h * 0.88f)
                        lineTo(w * 0.78f, h * 0.22f)
                        close()
                    }
                    drawPath(crown, color = Color(0xFF0F172A))

                    // Cobalt Gaming Ribbon Band
                    val band = Path().apply {
                        moveTo(w * 0.23f, h * 0.34f)
                        lineTo(w * 0.77f, h * 0.34f)
                        lineTo(w * 0.76f, h * 0.48f)
                        lineTo(w * 0.24f, h * 0.48f)
                        close()
                    }
                    drawPath(band, color = Color(0xFF3B82F6))
                }
            }
        }

        Spacer(modifier = Modifier.height(22.dp))

        if (isCompact) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { startDraw() },
                    enabled = !isDrawing,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = "Draw")
                }
                OutlinedIconButton(
                    onClick = {
                        if (!isDrawing) {
                            phase = "idle"
                            lockedWinner = null
                        }
                    },
                    enabled = !isDrawing && phase != "idle",
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset")
                }
            }
        } else {
            Button(
                onClick = { startDraw() },
                enabled = !isDrawing,
                modifier = Modifier.height(52.dp)
            ) {
                Text(text = if (isDrawing) "Drawing from Hat..." else "Draw from Hat")
            }
        }
    }
}
