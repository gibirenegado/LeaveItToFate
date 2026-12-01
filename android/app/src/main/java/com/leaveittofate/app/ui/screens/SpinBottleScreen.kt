package com.leaveittofate.app.ui.screens

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.RotateRight
import androidx.compose.material3.Button
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.BottleAngleReadout
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.random.Random

@Composable
fun SpinBottleScreen(
    onTick: () -> Unit,
    onChime: () -> Unit,
    onSpinComplete: (result: String, detail: String) -> Unit
) {
    var useCompassArrow by remember { mutableStateOf(false) }
    var isSpinning by remember { mutableStateOf(false) }
    var readout by remember { mutableStateOf<BottleAngleReadout?>(null) }

    val rotationAnim = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val clockMarks = remember { listOf(12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11) }
    val isCompact = LocalToolFullscreen.current

    fun spinToAngle(targetAngle: Float) {
        if (isSpinning) return
        readout = null
        isSpinning = true
        val formatted = RandomizerEngine.formatBottleAngle(targetAngle)

        scope.launch {
            val tickJob = launch {
                repeat(15) {
                    onTick()
                    delay(220L)
                }
            }
            rotationAnim.animateTo(
                targetValue = targetAngle,
                animationSpec = tween(
                    durationMillis = 4000,
                    easing = CubicBezierEasing(0.12f, 0.88f, 0.2f, 1f)
                )
            )
            tickJob.cancel()
            isSpinning = false
            readout = formatted
            onChime()
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            onSpinComplete(
                "${formatted.clockPosition} o'clock (${formatted.compass})",
                "${formatted.degrees}° angle"
            )
        }
    }

    fun triggerButtonSpin() {
        if (isSpinning) return
        val extraSpins = 6 + RandomizerEngine.pickRandomIndex(4) // 6..9 full rotations
        val randomOffset = Random.nextInt(1, 361).toFloat()
        val target = rotationAnim.value + extraSpins * 360f + randomOffset
        spinToAngle(target)
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        SingleChoiceSegmentedButtonRow(
            modifier = if (isCompact) Modifier else Modifier.fillMaxWidth()
        ) {
            SegmentedButton(
                selected = !useCompassArrow,
                onClick = { useCompassArrow = false },
                shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2)
            ) {
                Text(if (isCompact) "Bottle" else "Classic Bottle")
            }
            SegmentedButton(
                selected = useCompassArrow,
                onClick = { useCompassArrow = true },
                shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2)
            ) {
                Text(if (isCompact) "Arrow" else "Compass Arrow")
            }
        }

        // Circular 360-degree Arena
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxWidth()
                .widthIn(max = 360.dp)
                .aspectRatio(1f)
                .clip(CircleShape)
                .background(MaterialTheme.colorScheme.background)
                .pointerInput(isSpinning) {
                    var totalDx = 0f
                    var totalDy = 0f
                    detectDragGestures(
                        onDragStart = {
                            totalDx = 0f
                            totalDy = 0f
                        },
                        onDrag = { change, dragAmount ->
                            change.consume()
                            totalDx += dragAmount.x
                            totalDy += dragAmount.y
                        },
                        onDragEnd = {
                            val dist = hypot(totalDx, totalDy)
                            if (dist > 24f && !isSpinning) {
                                val extraSpins = 6 + ((dist / 120f).toInt().coerceIn(0, 3))
                                val flickAngle = (atan2(totalDy, totalDx) * 180f / PI.toFloat()) + Random.nextFloat() * 360f
                                val target = rotationAnim.value + extraSpins * 360f + ((flickAngle % 360f) + 360f) % 360f
                                spinToAngle(target)
                            }
                        }
                    )
                },
            contentAlignment = Alignment.Center
        ) {
            val density = LocalDensity.current
            val boxPx = with(density) { maxWidth.toPx() }
            val ringRadiusPx = boxPx * 0.43f
            val outlineColor = MaterialTheme.colorScheme.outline

            Canvas(modifier = Modifier.fillMaxSize()) {
                val center = Offset(size.width / 2f, size.height / 2f)
                drawCircle(
                    color = outlineColor,
                    radius = size.minDimension / 2f - 4f,
                    center = center,
                    style = Stroke(width = 6f)
                )
                drawCircle(
                    color = outlineColor.copy(alpha = 0.55f),
                    radius = boxPx * 0.35f,
                    center = center,
                    style = Stroke(width = 2f)
                )
            }

            // Subtle 12-hour radial ticks around the rim
            clockMarks.forEachIndexed { idx, hour ->
                val angleRad = ((idx * 30.0) - 90.0) * PI / 180.0
                val xOffset = (ringRadiusPx * cos(angleRad)).roundToInt()
                val yOffset = (ringRadiusPx * sin(angleRad)).roundToInt()
                val isCardinal = hour == 12 || hour == 3 || hour == 6 || hour == 9
                val isPointed = readout?.clockPosition == hour

                if (isCardinal || isPointed) {
                    Text(
                        text = "$hour",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = if (isPointed) FontWeight.ExtraBold else FontWeight.Bold,
                        color = if (isPointed) {
                            MaterialTheme.colorScheme.secondary
                        } else {
                            MaterialTheme.colorScheme.onSurfaceVariant
                        },
                        modifier = Modifier.offset { IntOffset(xOffset, yOffset) }
                    )
                } else {
                    Box(
                        modifier = Modifier
                            .offset { IntOffset(xOffset, yOffset) }
                            .size(6.dp)
                            .clip(CircleShape)
                            .background(MaterialTheme.colorScheme.outline)
                    )
                }
            }

            // Center Rotating Bottle or Compass Arrow
            Canvas(modifier = Modifier.size(152.dp)) {
                val c = Offset(size.width / 2f, size.height / 2f)
                rotate(rotationAnim.value, pivot = c) {
                    if (!useCompassArrow) {
                        drawRoundRect(
                            color = Color(0xFF22D3EE),
                            topLeft = Offset(c.x - 8f, 6f),
                            size = Size(16f, 12f),
                            cornerRadius = CornerRadius(4f, 4f)
                        )
                        val bodyPath = Path().apply {
                            moveTo(c.x - 7f, 18f)
                            lineTo(c.x + 7f, 18f)
                            lineTo(c.x + 9f, 46f)
                            lineTo(c.x + 24f, 68f)
                            lineTo(c.x + 24f, size.height - 14f)
                            lineTo(c.x - 24f, size.height - 14f)
                            lineTo(c.x - 24f, 68f)
                            lineTo(c.x - 9f, 46f)
                            close()
                        }
                        drawPath(bodyPath, Color(0xFF0F766E))
                        drawPath(bodyPath, Color(0xFF5EEAD4), style = Stroke(width = 3f))
                        drawRoundRect(
                            color = Color(0xFF0F172A),
                            topLeft = Offset(c.x - 15f, size.height * 0.56f),
                            size = Size(30f, 38f),
                            cornerRadius = CornerRadius(6f, 6f)
                        )
                    } else {
                        val arrowPath = Path().apply {
                            moveTo(c.x, 8f)
                            lineTo(c.x + 22f, 56f)
                            lineTo(c.x + 7f, 56f)
                            lineTo(c.x + 7f, size.height - 20f)
                            lineTo(c.x - 7f, size.height - 20f)
                            lineTo(c.x - 7f, 56f)
                            lineTo(c.x - 22f, 56f)
                            close()
                        }
                        drawPath(arrowPath, Color(0xFF2563EB))
                        drawPath(arrowPath, Color(0xFF22D3EE), style = Stroke(width = 3f))
                        drawCircle(color = Color.White, radius = 8f, center = c)
                    }
                }
            }
        }

        if (isCompact) {
            if (readout != null && !isSpinning) {
                val r = readout!!
                Text(
                    text = "${r.clockPosition} o'clock · ${r.degrees}°",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.secondary
                )
            }
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { triggerButtonSpin() },
                    enabled = !isSpinning,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = "Spin")
                }
                OutlinedIconButton(
                    onClick = {
                        if (!isSpinning) {
                            readout = null
                            scope.launch { rotationAnim.animateTo(0f) }
                        }
                    },
                    enabled = !isSpinning && (readout != null || rotationAnim.value != 0f),
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset")
                }
            }
        } else {
            Text(
                text = when {
                    isSpinning -> "Spinning across the table..."
                    readout != null -> {
                        val r = readout!!
                        "Pointing toward ${r.clockPosition} o'clock · ${r.degrees}° (${r.compass})"
                    }
                    else -> "Gather in a circle — tap Spin or flick the bottle"
                },
                style = MaterialTheme.typography.labelMedium,
                color = if (readout != null) {
                    MaterialTheme.colorScheme.secondary
                } else {
                    MaterialTheme.colorScheme.onSurfaceVariant
                },
                textAlign = TextAlign.Center
            )

            Button(
                onClick = { triggerButtonSpin() },
                enabled = !isSpinning,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
            ) {
                Icon(Icons.Default.RotateRight, contentDescription = null, modifier = Modifier.padding(end = 6.dp))
                Text(if (isSpinning) "Spinning..." else "Spin Bottle (or Swipe)")
            }
        }
    }
}
