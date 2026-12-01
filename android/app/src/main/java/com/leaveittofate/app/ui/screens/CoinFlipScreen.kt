package com.leaveittofate.app.ui.screens

import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

@Composable
fun CoinFlipScreen(
    onFlipComplete: (result: String, detail: String) -> Unit,
    onFlipSound: () -> Unit
) {
    var flipping by remember { mutableStateOf(false) }
    var lastResult by remember { mutableStateOf<String?>(null) }

    val rotationY = remember { Animatable(0f) }
    val scale = remember { Animatable(1f) }
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val density = LocalDensity.current.density
    val isCompact = LocalToolFullscreen.current

    fun flipCoin() {
        if (flipping) return
        val isHeads = RandomizerEngine.pickRandomIndex(2) == 0
        val winnerText = if (isHeads) "Heads" else "Tails"
        val detail = if (isHeads) "1 Piso · José Rizal" else "BSP · Waling-Waling"

        val currentParity = (rotationY.value / 180f).roundToInt() % 2
        val targetParity = if (isHeads) 0 else 1
        val extraHalf = if (currentParity == targetParity) 0f else 180f
        val targetAngle = rotationY.value + 1800f + extraHalf

        flipping = true
        onFlipSound()
        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)

        scope.launch {
            launch {
                scale.animateTo(
                    targetValue = 1f,
                    animationSpec = keyframes {
                        durationMillis = 1400
                        1f at 0
                        1.22f at 480
                        1.08f at 950
                        1f at 1400
                    }
                )
            }
            rotationY.animateTo(
                targetValue = targetAngle,
                animationSpec = tween(
                    durationMillis = 1400,
                    easing = CubicBezierEasing(0.22f, 1f, 0.36f, 1f)
                )
            )
            flipping = false
            lastResult = "$winnerText ($detail)"
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            onFlipComplete(winnerText, detail)
        }
    }

    val normalizedAngle = ((rotationY.value % 360f) + 360f) % 360f
    val showHeads = abs(normalizedAngle - 180f) > 90f

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        if (!isCompact) {
            Text(
                text = "2018 NGC Philippine 1-Piso · Heads vs Tails",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.secondary
            )

            Spacer(modifier = Modifier.height(22.dp))
        }

        Box(
            modifier = Modifier
                .size(236.dp)
                .graphicsLayer {
                    this.rotationY = rotationY.value
                    scaleX = scale.value
                    scaleY = scale.value
                    cameraDistance = 12f * density
                },
            contentAlignment = Alignment.Center
        ) {
            Canvas(
                modifier = Modifier
                    .fillMaxSize()
                    .graphicsLayer {
                        if (!showHeads) {
                            this.rotationY = 180f
                        }
                    }
            ) {
                if (showHeads) {
                    drawOnePisoHeads()
                } else {
                    drawOnePisoTails()
                }
            }
        }

        Spacer(modifier = Modifier.height(26.dp))

        if (isCompact) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { flipCoin() },
                    enabled = !flipping,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = "Flip")
                }
                OutlinedIconButton(
                    onClick = {
                        if (!flipping) {
                            lastResult = null
                            scope.launch { rotationY.animateTo(0f) }
                        }
                    },
                    enabled = !flipping && (lastResult != null || rotationY.value != 0f),
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset")
                }
            }
            if (lastResult != null && !flipping) {
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = if (lastResult!!.startsWith("Heads")) "HEADS" else "TAILS",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = MaterialTheme.colorScheme.secondary
                )
            }
        } else {
            Button(
                onClick = { flipCoin() },
                enabled = !flipping,
                modifier = Modifier.height(52.dp)
            ) {
                Text(text = if (flipping) "Flipping..." else "Flip 1-Piso Coin")
            }

            if (lastResult != null && !flipping) {
                Spacer(modifier = Modifier.height(12.dp))
                Text(
                    text = "Landed on $lastResult",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = MaterialTheme.colorScheme.secondary
                )
            }
        }
    }
}

private fun DrawScope.drawCoinMetallicBase() {
    val cx = size.width / 2f
    val cy = size.height / 2f
    val r = size.minDimension * 0.48f

    // Outer nickel-silver milled rim
    drawCircle(
        brush = Brush.linearGradient(
            colors = listOf(Color(0xFFF8FAFC), Color(0xFF94A3B8), Color(0xFFE2E8F0), Color(0xFF475569)),
            start = Offset(0f, 0f),
            end = Offset(size.width, size.height)
        ),
        radius = r,
        center = Offset(cx, cy)
    )
    drawCircle(
        color = Color(0xFF1E293B),
        radius = r,
        center = Offset(cx, cy),
        style = Stroke(width = r * 0.03f)
    )

    // Inner bright brushed coin field
    drawCircle(
        brush = Brush.radialGradient(
            colors = listOf(Color(0xFFFFFFFF), Color(0xFFE2E8F0), Color(0xFFCBD5E1)),
            center = Offset(cx * 0.85f, cy * 0.8f),
            radius = r * 1.1f
        ),
        radius = r * 0.87f,
        center = Offset(cx, cy)
    )
    drawCircle(
        color = Color(0xFF334155),
        radius = r * 0.87f,
        center = Offset(cx, cy),
        style = Stroke(width = r * 0.022f)
    )
}

private fun DrawScope.drawFourPointStar(center: Offset, starRadius: Float, color: Color) {
    val path = Path().apply {
        moveTo(center.x, center.y - starRadius)
        quadraticTo(center.x, center.y, center.x + starRadius, center.y)
        quadraticTo(center.x, center.y, center.x, center.y + starRadius)
        quadraticTo(center.x, center.y, center.x - starRadius, center.y)
        quadraticTo(center.x, center.y, center.x, center.y - starRadius)
        close()
    }
    drawPath(path, color = color)
    drawPath(path, color = Color(0xFF475569), style = Stroke(width = 1.2f))
}

private fun DrawScope.drawOnePisoHeads() {
    drawCoinMetallicBase()
    val cx = size.width / 2f
    val cy = size.height / 2f
    val r = size.minDimension * 0.48f
    val darkInk = 0xFF1E293B.toInt()

    // Arched "REPUBLIKA NG PILIPINAS" along top
    drawContext.canvas.nativeCanvas.apply {
        val arcPath = android.graphics.Path().apply {
            val arcRadius = r * 0.69f
            addArc(
                RectF(cx - arcRadius, cy - arcRadius, cx + arcRadius, cy + arcRadius),
                195f,
                150f
            )
        }
        val paint = Paint().apply {
            isAntiAlias = true
            color = darkInk
            textSize = r * 0.11f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            letterSpacing = 0.05f
        }
        drawTextOnPath("REPUBLIKA NG PILIPINAS", arcPath, 0f, 0f, paint)
    }

    // José Rizal bust relief portrait (left-center)
    val rx = cx - r * 0.16f
    val ry = cy + r * 0.02f

    // Coat & shoulders
    val shoulders = Path().apply {
        moveTo(rx - r * 0.34f, ry + r * 0.48f)
        quadraticTo(rx - r * 0.25f, ry + r * 0.25f, rx, ry + r * 0.23f)
        quadraticTo(rx + r * 0.28f, ry + r * 0.25f, rx + r * 0.35f, ry + r * 0.45f)
        close()
    }
    drawPath(
        shoulders,
        brush = Brush.linearGradient(listOf(Color(0xFF94A3B8), Color(0xFF64748B)))
    )
    drawPath(shoulders, color = Color(0xFF1E293B), style = Stroke(width = r * 0.018f))

    // White high collar & tie
    val collar = Path().apply {
        moveTo(rx - r * 0.12f, ry + r * 0.22f)
        lineTo(rx, ry + r * 0.33f)
        lineTo(rx + r * 0.12f, ry + r * 0.22f)
        close()
    }
    drawPath(collar, color = Color(0xFFF8FAFC))
    drawPath(collar, color = Color(0xFF1E293B), style = Stroke(width = r * 0.014f))

    // Neck
    drawRect(
        color = Color(0xFFE2C2A4),
        topLeft = Offset(rx - r * 0.07f, ry + r * 0.13f),
        size = Size(r * 0.14f, r * 0.12f)
    )

    // Face oval (stylized relief)
    drawOval(
        brush = Brush.radialGradient(
            colors = listOf(Color(0xFFF6DEC6), Color(0xFFD9AE89)),
            center = Offset(rx + r * 0.02f, ry - r * 0.04f),
            radius = r * 0.28f
        ),
        topLeft = Offset(rx - r * 0.17f, ry - r * 0.27f),
        size = Size(r * 0.34f, r * 0.44f)
    )
    drawOval(
        color = Color(0xFF1E293B),
        topLeft = Offset(rx - r * 0.17f, ry - r * 0.27f),
        size = Size(r * 0.34f, r * 0.44f),
        style = Stroke(width = r * 0.018f)
    )

    // Rizal swept hair
    val hair = Path().apply {
        moveTo(rx - r * 0.18f, ry - r * 0.07f)
        quadraticTo(rx - r * 0.22f, ry - r * 0.33f, rx + r * 0.02f, ry - r * 0.33f)
        quadraticTo(rx + r * 0.21f, ry - r * 0.31f, rx + r * 0.17f, ry - r * 0.11f)
        quadraticTo(rx + r * 0.05f, ry - r * 0.22f, rx - r * 0.08f, ry - r * 0.18f)
        quadraticTo(rx - r * 0.15f, ry - r * 0.14f, rx - r * 0.18f, ry - r * 0.07f)
        close()
    }
    drawPath(hair, color = Color(0xFF475569))
    drawPath(hair, color = Color(0xFF1E293B), style = Stroke(width = r * 0.016f))

    // Eyes, nose, mustache
    drawCircle(Color(0xFF1E293B), radius = r * 0.022f, center = Offset(rx - r * 0.045f, ry - r * 0.06f))
    drawCircle(Color(0xFF1E293B), radius = r * 0.022f, center = Offset(rx + r * 0.075f, ry - r * 0.06f))
    drawLine(
        color = Color(0xFF334155),
        start = Offset(rx + r * 0.02f, ry - r * 0.06f),
        end = Offset(rx + r * 0.025f, ry + r * 0.04f),
        strokeWidth = r * 0.015f,
        cap = StrokeCap.Round
    )
    drawLine(
        color = Color(0xFF334155),
        start = Offset(rx - r * 0.04f, ry + r * 0.08f),
        end = Offset(rx + r * 0.09f, ry + r * 0.08f),
        strokeWidth = r * 0.016f,
        cap = StrokeCap.Round
    )

    // Vertical Divider + "1 PISO" + "2018"
    drawLine(
        color = Color(0xFF334155),
        start = Offset(cx + r * 0.22f, cy - r * 0.45f),
        end = Offset(cx + r * 0.22f, cy + r * 0.36f),
        strokeWidth = r * 0.016f
    )

    drawContext.canvas.nativeCanvas.apply {
        val onePaint = Paint().apply {
            isAntiAlias = true
            color = darkInk
            textSize = r * 0.56f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
        }
        drawText("1", cx + r * 0.46f, cy + r * 0.04f, onePaint)

        val pisoPaint = Paint().apply {
            isAntiAlias = true
            color = darkInk
            textSize = r * 0.16f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            letterSpacing = 0.06f
        }
        drawText("PISO", cx + r * 0.46f, cy + r * 0.22f, pisoPaint)

        val yearPaint = Paint().apply {
            isAntiAlias = true
            color = darkInk
            textSize = r * 0.145f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            letterSpacing = 0.08f
        }
        drawText("2018", cx, cy + r * 0.77f, yearPaint)
    }

    // 4-point NGC Coin Sparkles
    drawFourPointStar(Offset(cx + r * 0.29f, cy - r * 0.50f), r * 0.075f, Color(0xFFFEF08A))
    drawFourPointStar(Offset(cx + r * 0.65f, cy - r * 0.08f), r * 0.06f, Color(0xFFFEF08A))
    drawFourPointStar(Offset(cx - r * 0.46f, cy + r * 0.50f), r * 0.055f, Color(0xFFFEF08A))
}

private fun DrawScope.drawOnePisoTails() {
    drawCoinMetallicBase()
    val cx = size.width / 2f
    val cy = size.height / 2f
    val r = size.minDimension * 0.48f
    val darkInk = 0xFF1E293B.toInt()

    // Arched "BANGKO SENTRAL NG PILIPINAS" top + "WALING-WALING" bottom
    drawContext.canvas.nativeCanvas.apply {
        val topArc = android.graphics.Path().apply {
            val arcRadius = r * 0.69f
            addArc(
                RectF(cx - arcRadius, cy - arcRadius, cx + arcRadius, cy + arcRadius),
                195f,
                150f
            )
        }
        val topPaint = Paint().apply {
            isAntiAlias = true
            color = darkInk
            textSize = r * 0.115f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            letterSpacing = 0.06f
        }
        drawTextOnPath("BANGKO SENTRAL NG PILIPINAS", topArc, 0f, 0f, topPaint)

        val botArc = android.graphics.Path().apply {
            val arcRadius = r * 0.76f
            addArc(
                RectF(cx - arcRadius, cy - arcRadius, cx + arcRadius, cy + arcRadius),
                142f,
                -104f
            )
        }
        val botPaint = Paint().apply {
            isAntiAlias = true
            color = darkInk
            textSize = r * 0.115f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
            letterSpacing = 0.06f
        }
        drawTextOnPath("• WALING-WALING •", botArc, 0f, 0f, botPaint)
    }

    // Upper-left BSP Eagle Seal Circle
    val sealCenter = Offset(cx - r * 0.30f, cy - r * 0.25f)
    val sealR = r * 0.23f
    drawCircle(color = Color(0xFFE2E8F0), radius = sealR, center = sealCenter)
    drawCircle(color = Color(0xFF1E293B), radius = sealR, center = sealCenter, style = Stroke(width = r * 0.015f))
    drawCircle(color = Color(0xFF475569), radius = sealR * 0.70f, center = sealCenter, style = Stroke(width = r * 0.01f))
    // Stylized eagle wings inside seal
    val wing = Path().apply {
        moveTo(sealCenter.x - sealR * 0.45f, sealCenter.y)
        quadraticTo(sealCenter.x, sealCenter.y - sealR * 0.45f, sealCenter.x + sealR * 0.48f, sealCenter.y - sealR * 0.12f)
        quadraticTo(sealCenter.x + sealR * 0.10f, sealCenter.y + sealR * 0.18f, sealCenter.x - sealR * 0.45f, sealCenter.y)
        close()
    }
    drawPath(wing, color = Color(0xFF334155))

    // Center-right Bloomed Waling-Waling Orchid
    val ox = cx + r * 0.16f
    val oy = cy + r * 0.10f
    // Stems / Leaves
    for (angleDeg in listOf(-28f, 24f)) {
        rotate(angleDeg, Offset(ox, oy + r * 0.35f)) {
            drawOval(
                color = Color(0xFF94A3B8),
                topLeft = Offset(ox - r * 0.07f, oy + r * 0.12f),
                size = Size(r * 0.14f, r * 0.36f)
            )
            drawOval(
                color = Color(0xFF1E293B),
                topLeft = Offset(ox - r * 0.07f, oy + r * 0.12f),
                size = Size(r * 0.14f, r * 0.36f),
                style = Stroke(width = r * 0.014f)
            )
        }
    }

    // 5 Orchid Petals arranged radially
    val petalAngles = listOf(-72f, -18f, 40f, 140f, 198f)
    petalAngles.forEachIndexed { idx, deg ->
        val rad = deg * PI / 180.0
        val dist = r * 0.18f
        val px = ox + (cos(rad) * dist).toFloat()
        val py = oy + (sin(rad) * dist).toFloat()
        val petalW = if (idx == 0) r * 0.22f else r * 0.26f
        val petalH = r * 0.28f
        rotate(deg + 90f, Offset(px, py)) {
            drawOval(
                brush = Brush.radialGradient(
                    colors = listOf(Color(0xFFFFFFFF), Color(0xFFD8E1EA)),
                    center = Offset(px, py),
                    radius = petalH
                ),
                topLeft = Offset(px - petalW / 2f, py - petalH / 2f),
                size = Size(petalW, petalH)
            )
            drawOval(
                color = Color(0xFF1E293B),
                topLeft = Offset(px - petalW / 2f, py - petalH / 2f),
                size = Size(petalW, petalH),
                style = Stroke(width = r * 0.015f)
            )
        }
    }

    // Orchid Labellum (center lip)
    drawOval(
        color = Color(0xFFCBD5E1),
        topLeft = Offset(ox - r * 0.11f, oy - r * 0.06f),
        size = Size(r * 0.22f, r * 0.20f)
    )
    drawOval(
        color = Color(0xFF1E293B),
        topLeft = Offset(ox - r * 0.11f, oy - r * 0.06f),
        size = Size(r * 0.22f, r * 0.20f),
        style = Stroke(width = r * 0.016f)
    )
}
