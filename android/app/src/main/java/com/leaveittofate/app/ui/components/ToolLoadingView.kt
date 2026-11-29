package com.leaveittofate.app.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

@Composable
fun ToolLoadingView(toolName: String) {
    val transition = rememberInfiniteTransition(label = "miniWheelLoader")
    val angle by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 850, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "wheelSpin"
    )

    val wheelColors = listOf(
        Color(0xFF2563EB),
        Color(0xFF06B6D4),
        Color(0xFF4F46E5),
        Color(0xFF10B981),
        Color(0xFF7C3AED),
        Color(0xFF0284C7)
    )
    val surfaceColor = MaterialTheme.colorScheme.surface
    val pointerColor = MaterialTheme.colorScheme.secondary

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Canvas(modifier = Modifier.size(92.dp)) {
            val radius = size.minDimension * 0.42f
            val center = Offset(size.width / 2f, size.height / 2f + 4f)
            val sliceSweep = 60f

            rotate(degrees = angle, pivot = center) {
                wheelColors.forEachIndexed { idx, color ->
                    drawArc(
                        color = color,
                        startAngle = -90f + idx * sliceSweep,
                        sweepAngle = sliceSweep,
                        useCenter = true,
                        topLeft = Offset(center.x - radius, center.y - radius),
                        size = Size(radius * 2f, radius * 2f)
                    )
                    drawArc(
                        color = Color.White.copy(alpha = 0.25f),
                        startAngle = -90f + idx * sliceSweep,
                        sweepAngle = sliceSweep,
                        useCenter = true,
                        topLeft = Offset(center.x - radius, center.y - radius),
                        size = Size(radius * 2f, radius * 2f),
                        style = Stroke(width = 2f)
                    )
                }
            }

            drawCircle(color = surfaceColor, radius = radius * 0.24f, center = center)
            drawCircle(
                color = pointerColor,
                radius = radius * 0.24f,
                center = center,
                style = Stroke(width = 2.5f)
            )

            // Fixed Top Pointer
            val pointer = Path().apply {
                moveTo(center.x, center.y - radius + 7f)
                lineTo(center.x - 9f, center.y - radius - 10f)
                lineTo(center.x + 9f, center.y - radius - 10f)
                close()
            }
            drawPath(pointer, color = pointerColor)
        }

        Spacer(modifier = Modifier.height(16.dp))

        Text(
            text = "Loading $toolName...",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.onSurface
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = "Spinning up arena...",
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.secondary
        )
    }
}
