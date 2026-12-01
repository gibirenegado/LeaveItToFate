package com.leaveittofate.app.ui.screens

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch
import kotlin.math.floor

@Composable
fun SpinWheelScreen(
    options: List<String>,
    onWinnerSelected: (String) -> Unit,
    onTick: () -> Unit,
    onOpenOptions: () -> Unit
) {
    val rotation = remember { Animatable(0f) }
    var spinning by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val pointerColor = MaterialTheme.colorScheme.onSurface
    val surfaceColor = MaterialTheme.colorScheme.surface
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
                    text = "Your options list is empty",
                    style = MaterialTheme.typography.headlineMedium,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Add at least one option or load a preset to spin the wheel.",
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

    fun triggerSpin() {
        if (spinning || options.isEmpty()) return
        val winningIndex = RandomizerEngine.pickRandomIndex(options.size)
        val winner = options[winningIndex]
        val startAngle = rotation.value
        val targetAngle = RandomizerEngine.calculateWheelTargetAngle(
            currentRotation = startAngle,
            winningIndex = winningIndex,
            sliceCount = options.size,
            extraSpins = 5
        )
        val sliceAngle = 360f / options.size.toFloat()

        spinning = true
        val tickJob = scope.launch {
            snapshotFlow { floor((rotation.value / sliceAngle).toDouble()).toInt() }
                .distinctUntilChanged()
                .collect {
                    if (spinning) {
                        onTick()
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    }
                }
        }

        scope.launch {
            try {
                rotation.animateTo(
                    targetValue = targetAngle,
                    animationSpec = tween(
                        durationMillis = 4000,
                        easing = CubicBezierEasing(0.16f, 1f, 0.3f, 1f)
                    )
                )
            } finally {
                spinning = false
                tickJob.cancel()
            }
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            onWinnerSelected(winner)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Box(
            modifier = Modifier
                .widthIn(max = 360.dp)
                .fillMaxWidth()
                .aspectRatio(1f)
                .padding(8.dp),
            contentAlignment = Alignment.Center
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                val radius = (size.minDimension / 2f) - 18f
                val center = Offset(size.width / 2f, size.height / 2f)
                val sliceAngle = 360f / options.size.toFloat()

                rotate(degrees = rotation.value, pivot = center) {
                    if (options.size == 1) {
                        val color = RandomizerEngine.SLICE_PALETTE[0]
                        drawCircle(
                            color = Color(color.backgroundArgb),
                            radius = radius,
                            center = center
                        )
                        drawContext.canvas.nativeCanvas.apply {
                            val paint = Paint().apply {
                                isAntiAlias = true
                                this.color = color.foregroundArgb.toInt()
                                textSize = 42f
                                textAlign = Paint.Align.CENTER
                                typeface = Typeface.DEFAULT_BOLD
                            }
                            val text = options[0].take(18)
                            drawText(text, center.x, center.y - radius * 0.45f, paint)
                        }
                    } else {
                        options.forEachIndexed { idx, label ->
                            val paletteColor = RandomizerEngine.SLICE_PALETTE[idx % RandomizerEngine.SLICE_PALETTE.size]
                            val startSweep = -90f + idx * sliceAngle
                            drawArc(
                                color = Color(paletteColor.backgroundArgb),
                                startAngle = startSweep,
                                sweepAngle = sliceAngle,
                                useCenter = true,
                                topLeft = Offset(center.x - radius, center.y - radius),
                                size = Size(radius * 2f, radius * 2f)
                            )
                            drawArc(
                                color = Color.White.copy(alpha = 0.4f),
                                startAngle = startSweep,
                                sweepAngle = sliceAngle,
                                useCenter = true,
                                topLeft = Offset(center.x - radius, center.y - radius),
                                size = Size(radius * 2f, radius * 2f),
                                style = Stroke(width = 3f)
                            )

                            val midAngle = idx * sliceAngle + sliceAngle / 2f
                            rotate(degrees = midAngle, pivot = center) {
                                drawContext.canvas.nativeCanvas.apply {
                                    val paint = Paint().apply {
                                        isAntiAlias = true
                                        color = paletteColor.foregroundArgb.toInt()
                                        textSize = when {
                                            options.size > 12 -> 24f
                                            options.size > 8 -> 28f
                                            options.size > 5 -> 33f
                                            else -> 38f
                                        }
                                        textAlign = Paint.Align.CENTER
                                        typeface = Typeface.DEFAULT_BOLD
                                    }
                                    val maxChars = if (options.size > 10) 11 else 14
                                    val displayLabel = if (label.length > maxChars) label.take(maxChars - 1) + "…" else label
                                    val anchorY = if (options.size == 2) center.y - radius * 0.52f else center.y - radius * 0.58f
                                    val baselineY = anchorY - (paint.descent() + paint.ascent()) / 2f
                                    if (options.size == 2) {
                                        drawText(displayLabel, center.x, baselineY, paint)
                                    } else {
                                        save()
                                        val textRotate = if (midAngle < 180f) -90f else 90f
                                        rotate(textRotate, center.x, anchorY)
                                        drawText(displayLabel, center.x, baselineY, paint)
                                        restore()
                                    }
                                }
                            }
                        }
                    }
                }

                // Center hub
                drawCircle(
                    color = surfaceColor,
                    radius = 30f,
                    center = center
                )
                drawCircle(
                    color = pointerColor.copy(alpha = 0.2f),
                    radius = 30f,
                    center = center,
                    style = Stroke(width = 4f)
                )

                // Top Fixed Pointer
                val pointerPath = Path().apply {
                    moveTo(center.x, center.y - radius + 16f)
                    lineTo(center.x - 18f, center.y - radius - 18f)
                    lineTo(center.x + 18f, center.y - radius - 18f)
                    close()
                }
                drawPath(path = pointerPath, color = pointerColor)
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        if (isCompact) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { triggerSpin() },
                    enabled = !spinning,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = "Spin")
                }
                OutlinedIconButton(
                    onClick = {
                        if (!spinning) {
                            scope.launch { rotation.animateTo(0f) }
                        }
                    },
                    enabled = !spinning,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset")
                }
            }
        } else {
            Button(
                onClick = { triggerSpin() },
                enabled = !spinning,
                modifier = Modifier.height(52.dp)
            ) {
                Text(text = if (spinning) "Spinning..." else "Spin the Wheel")
            }

            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "${options.size} equal slices · 5 rotations",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}
