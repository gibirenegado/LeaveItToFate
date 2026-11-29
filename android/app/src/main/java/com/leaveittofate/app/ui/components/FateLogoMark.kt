package com.leaveittofate.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

@Composable
fun FateLogoMark(
    size: Dp = 36.dp,
    modifier: Modifier = Modifier
) {
    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        val cx = w / 2f
        val cy = h / 2f

        val hex = Path().apply {
            moveTo(w * 0.50f, h * 0.05f)
            lineTo(w * 0.90f, h * 0.27f)
            lineTo(w * 0.90f, h * 0.73f)
            lineTo(w * 0.50f, h * 0.95f)
            lineTo(w * 0.10f, h * 0.73f)
            lineTo(w * 0.10f, h * 0.27f)
            close()
        }

        drawPath(
            path = hex,
            brush = Brush.linearGradient(
                colors = listOf(Color(0xFF0F172A), Color(0xFF1E3A8A)),
                start = Offset(0f, 0f),
                end = Offset(w, h)
            )
        )
        drawPath(
            path = hex,
            color = Color(0xFF38BDF8).copy(alpha = 0.75f),
            style = Stroke(width = w * 0.045f)
        )

        drawCircle(
            color = Color(0xFF38BDF8).copy(alpha = 0.45f),
            radius = w * 0.25f,
            center = Offset(cx, cy),
            style = Stroke(width = w * 0.03f)
        )

        // Compass Spokes
        drawLine(
            color = Color(0xFF60A5FA).copy(alpha = 0.55f),
            start = Offset(cx, h * 0.20f),
            end = Offset(cx, h * 0.80f),
            strokeWidth = w * 0.035f,
            cap = StrokeCap.Round
        )
        drawLine(
            color = Color(0xFF22D3EE).copy(alpha = 0.55f),
            start = Offset(w * 0.20f, cy),
            end = Offset(w * 0.80f, cy),
            strokeWidth = w * 0.035f,
            cap = StrokeCap.Round
        )

        // Top Fate Pointer Diamond
        val pointer = Path().apply {
            moveTo(cx, h * 0.13f)
            lineTo(w * 0.57f, h * 0.27f)
            lineTo(cx, h * 0.34f)
            lineTo(w * 0.43f, h * 0.27f)
            close()
        }
        drawPath(pointer, color = Color(0xFF22D3EE))

        // Center Core
        drawCircle(
            color = Color(0xFFF8FAFC),
            radius = w * 0.085f,
            center = Offset(cx, cy)
        )
        drawCircle(
            color = Color(0xFF3B82F6),
            radius = w * 0.045f,
            center = Offset(cx, cy)
        )
    }
}
