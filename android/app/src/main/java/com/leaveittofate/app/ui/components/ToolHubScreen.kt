package com.leaveittofate.app.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.model.ListToolId
import com.leaveittofate.app.model.RandomizerMode
import com.leaveittofate.app.model.ToolListConfig
import com.leaveittofate.app.model.toListToolId

@Composable
fun ToolHubScreen(
    toolOptions: Map<ListToolId, ToolListConfig>,
    onSelectTool: (RandomizerMode) -> Unit
) {
    LazyVerticalGrid(
        columns = GridCells.Adaptive(minSize = 158.dp),
        contentPadding = PaddingValues(bottom = 20.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item(span = { GridItemSpan(maxLineSpan) }) {
            Column(modifier = Modifier.padding(top = 4.dp, bottom = 6.dp)) {
                Text(
                    text = "CHOOSE YOUR DECISION ARENA",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.secondary
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Pick a Randomizer Tool",
                    style = MaterialTheme.typography.headlineMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = "Wheel, Hat, Cards, and Teams keep their own lists; Horse Race and Secret Pairer share one participant list.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        items(RandomizerMode.entries, key = { it.name }) { mode ->
            val listToolId = mode.toListToolId()
            val countLabel = if (listToolId != null) {
                val count = toolOptions[listToolId]?.options?.size ?: 0
                if (listToolId == ListToolId.SHARED) "$count shared items" else "$count items saved"
            } else {
                "Instant arena"
            }

            ToolHubCard(
                mode = mode,
                countLabel = countLabel,
                onClick = { onSelectTool(mode) }
            )
        }
    }
}

@Composable
private fun ToolHubCard(
    mode: RandomizerMode,
    countLabel: String,
    onClick: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(22.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(92.dp)
                    .clip(RoundedCornerShape(16.dp))
                    .background(
                        Brush.linearGradient(
                            colors = listOf(
                                MaterialTheme.colorScheme.surfaceVariant,
                                MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f)
                            )
                        )
                    ),
                contentAlignment = Alignment.Center
            ) {
                when (mode) {
                    RandomizerMode.WHEEL -> MiniWheelArt()
                    RandomizerMode.HAT -> MiniHatArt()
                    RandomizerMode.COIN -> MiniCoinArt()
                    RandomizerMode.DICE -> MiniDiceArt()
                    RandomizerMode.RANGE -> MiniRangeArt()
                    RandomizerMode.LOTTO -> MiniLottoArt()
                    RandomizerMode.HORSE -> MiniHorseArt()
                    RandomizerMode.BOTTLE -> MiniBottleArt()
                    RandomizerMode.PAIRER -> MiniPairerArt()
                    RandomizerMode.COLOR -> MiniColorArt()
                    RandomizerMode.FINGERS -> MiniFingersArt()
                    RandomizerMode.CARDS -> MiniCardArt()
                    RandomizerMode.TEAMS -> MiniTeamArt()
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            Text(
                text = mode.title,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.ExtraBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = mode.tagline,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )

            Spacer(modifier = Modifier.height(10.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = countLabel,
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.secondary
                )
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.ArrowForward,
                    contentDescription = "Open ${mode.title}",
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(18.dp)
                )
            }
        }
    }
}

@Composable
private fun MiniWheelArt() {
    val transition = rememberInfiniteTransition(label = "hubWheel")
    val spin by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(tween(4500, easing = LinearEasing)),
        label = "hubWheelSpin"
    )
    val colors = listOf(
        Color(0xFF2563EB),
        Color(0xFF06B6D4),
        Color(0xFF4F46E5),
        Color(0xFF10B981),
        Color(0xFF7C3AED),
        Color(0xFF0284C7)
    )
    Canvas(modifier = Modifier.size(64.dp)) {
        val r = size.minDimension * 0.43f
        val c = Offset(size.width / 2f, size.height / 2f + 2f)
        rotate(spin, c) {
            colors.forEachIndexed { idx, clr ->
                drawArc(
                    color = clr,
                    startAngle = -90f + idx * 60f,
                    sweepAngle = 60f,
                    useCenter = true,
                    topLeft = Offset(c.x - r, c.y - r),
                    size = Size(r * 2f, r * 2f)
                )
            }
        }
        drawCircle(color = Color(0xFF0F172A), radius = r * 0.25f, center = c)
        val ptr = Path().apply {
            moveTo(c.x, c.y - r + 5f)
            lineTo(c.x - 6f, c.y - r - 6f)
            lineTo(c.x + 6f, c.y - r - 6f)
            close()
        }
        drawPath(ptr, Color(0xFF22D3EE))
    }
}

@Composable
private fun MiniHatArt() {
    val transition = rememberInfiniteTransition(label = "hubHat")
    val bob by transition.animateFloat(
        initialValue = -4f,
        targetValue = 4f,
        animationSpec = infiniteRepeatable(tween(1400), RepeatMode.Reverse),
        label = "hatBob"
    )
    Canvas(
        modifier = Modifier
            .size(68.dp)
            .graphicsLayer { translationY = bob }
    ) {
        val w = size.width
        val h = size.height
        // Rising Slip
        drawRoundRect(
            color = Color(0xFFE0F2FE),
            topLeft = Offset(w * 0.34f, h * 0.08f),
            size = Size(w * 0.32f, h * 0.28f),
            cornerRadius = CornerRadius(6f, 6f)
        )
        // Crown
        drawRoundRect(
            color = Color(0xFF0F172A),
            topLeft = Offset(w * 0.24f, h * 0.30f),
            size = Size(w * 0.52f, h * 0.50f),
            cornerRadius = CornerRadius(8f, 8f)
        )
        // Cobalt Ribbon
        drawRect(
            color = Color(0xFF3B82F6),
            topLeft = Offset(w * 0.24f, h * 0.62f),
            size = Size(w * 0.52f, h * 0.11f)
        )
        // Brim
        drawRoundRect(
            color = Color(0xFF1E293B),
            topLeft = Offset(w * 0.10f, h * 0.74f),
            size = Size(w * 0.80f, h * 0.12f),
            cornerRadius = CornerRadius(12f, 12f)
        )
    }
}

@Composable
private fun MiniCoinArt() {
    val transition = rememberInfiniteTransition(label = "hubCoin")
    val rotY by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(tween(3200, easing = LinearEasing)),
        label = "coinTurn"
    )
    Canvas(
        modifier = Modifier
            .size(62.dp)
            .graphicsLayer {
                rotationY = rotY
                cameraDistance = 8f * density
            }
    ) {
        val r = size.minDimension * 0.44f
        val c = Offset(size.width / 2f, size.height / 2f)
        drawCircle(
            brush = Brush.linearGradient(listOf(Color(0xFFF1F5F9), Color(0xFF94A3B8))),
            radius = r,
            center = c
        )
        drawCircle(
            color = Color(0xFF334155),
            radius = r * 0.82f,
            center = c,
            style = Stroke(width = 2.5f)
        )
        drawCircle(
            color = Color(0xFF2563EB).copy(alpha = 0.85f),
            radius = r * 0.28f,
            center = c
        )
    }
}

@Composable
private fun MiniDiceArt() {
    val transition = rememberInfiniteTransition(label = "hubDice")
    val tilt by transition.animateFloat(
        initialValue = -10f,
        targetValue = 10f,
        animationSpec = infiniteRepeatable(tween(1500), RepeatMode.Reverse),
        label = "diceTilt"
    )
    Canvas(
        modifier = Modifier
            .size(58.dp)
            .graphicsLayer { rotationZ = tilt }
    ) {
        val pad = size.minDimension * 0.12f
        val box = size.minDimension - pad * 2f
        drawRoundRect(
            color = Color(0xFFF8FAFC),
            topLeft = Offset(pad, pad),
            size = Size(box, box),
            cornerRadius = CornerRadius(14f, 14f)
        )
        drawRoundRect(
            color = Color(0xFF3B82F6),
            topLeft = Offset(pad, pad),
            size = Size(box, box),
            cornerRadius = CornerRadius(14f, 14f),
            style = Stroke(width = 3f)
        )
        val pipColor = Color(0xFF0F172A)
        val p1 = Offset(pad + box * 0.28f, pad + box * 0.28f)
        val p2 = Offset(pad + box * 0.72f, pad + box * 0.28f)
        val p3 = Offset(pad + box * 0.50f, pad + box * 0.50f)
        val p4 = Offset(pad + box * 0.28f, pad + box * 0.72f)
        val p5 = Offset(pad + box * 0.72f, pad + box * 0.72f)
        listOf(p1, p2, p3, p4, p5).forEach {
            drawCircle(color = pipColor, radius = 4.2f, center = it)
        }
    }
}

@Composable
private fun MiniRangeArt() {
    val transition = rememberInfiniteTransition(label = "hubRange")
    val pulse by transition.animateFloat(
        initialValue = 0.92f,
        targetValue = 1.08f,
        animationSpec = infiniteRepeatable(tween(1200), RepeatMode.Reverse),
        label = "rangePulse"
    )
    Canvas(
        modifier = Modifier
            .size(72.dp)
            .graphicsLayer {
                scaleX = pulse
                scaleY = pulse
            }
    ) {
        drawRoundRect(
            color = Color(0xFF1E293B),
            topLeft = Offset(size.width * 0.06f, size.height * 0.28f),
            size = Size(size.width * 0.24f, size.height * 0.44f),
            cornerRadius = CornerRadius(10f, 10f)
        )
        drawRoundRect(
            color = Color(0xFF2563EB),
            topLeft = Offset(size.width * 0.34f, size.height * 0.20f),
            size = Size(size.width * 0.32f, size.height * 0.60f),
            cornerRadius = CornerRadius(14f, 14f)
        )
        drawRoundRect(
            color = Color(0xFF1E293B),
            topLeft = Offset(size.width * 0.70f, size.height * 0.28f),
            size = Size(size.width * 0.24f, size.height * 0.44f),
            cornerRadius = CornerRadius(10f, 10f)
        )
    }
}

@Composable
private fun MiniLottoArt() {
    val transition = rememberInfiniteTransition(label = "hubLotto")
    val bob by transition.animateFloat(
        initialValue = -4f,
        targetValue = 4f,
        animationSpec = infiniteRepeatable(tween(1300), RepeatMode.Reverse),
        label = "lottoBob"
    )
    val ballColors = listOf(
        Color(0xFF2563EB),
        Color(0xFF22D3EE),
        Color(0xFF6366F1),
        Color(0xFF10B981)
    )
    Canvas(modifier = Modifier.size(84.dp)) {
        val r = size.height * 0.16f
        val yBase = size.height * 0.50f
        ballColors.forEachIndexed { idx, clr ->
            val cx = size.width * (0.16f + idx * 0.225f)
            val cy = yBase + if (idx % 2 == 0) bob else -bob
            drawCircle(color = clr, radius = r, center = Offset(cx, cy))
            drawCircle(
                color = Color.White.copy(alpha = 0.5f),
                radius = r,
                center = Offset(cx, cy),
                style = Stroke(width = 2f)
            )
        }
    }
}

@Composable
private fun MiniCardArt() {
    val transition = rememberInfiniteTransition(label = "hubCard")
    val flip by transition.animateFloat(
        initialValue = -18f,
        targetValue = 18f,
        animationSpec = infiniteRepeatable(tween(1800), RepeatMode.Reverse),
        label = "cardTilt"
    )
    Canvas(modifier = Modifier.size(66.dp)) {
        drawRoundRect(
            color = Color(0xFF1E293B),
            topLeft = Offset(size.width * 0.16f, size.height * 0.18f),
            size = Size(size.width * 0.42f, size.height * 0.64f),
            cornerRadius = CornerRadius(10f, 10f)
        )
        rotate(flip, Offset(size.width * 0.62f, size.height * 0.5f)) {
            drawRoundRect(
                color = Color(0xFF2563EB),
                topLeft = Offset(size.width * 0.40f, size.height * 0.14f),
                size = Size(size.width * 0.42f, size.height * 0.68f),
                cornerRadius = CornerRadius(10f, 10f)
            )
            drawRoundRect(
                color = Color(0xFF60A5FA),
                topLeft = Offset(size.width * 0.40f, size.height * 0.14f),
                size = Size(size.width * 0.42f, size.height * 0.68f),
                cornerRadius = CornerRadius(10f, 10f),
                style = Stroke(width = 2.5f)
            )
        }
    }
}

@Composable
private fun MiniTeamArt() {
    val transition = rememberInfiniteTransition(label = "hubTeam")
    val shift by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1500), RepeatMode.Reverse),
        label = "teamSwap"
    )
    Canvas(modifier = Modifier.size(68.dp)) {
        val barW = size.width * 0.64f
        val barH = size.height * 0.18f
        val x1 = size.width * (0.10f + shift * 0.14f)
        val x2 = size.width * (0.26f - shift * 0.14f)
        drawRoundRect(
            color = Color(0xFF3B82F6),
            topLeft = Offset(x1, size.height * 0.18f),
            size = Size(barW, barH),
            cornerRadius = CornerRadius(8f, 8f)
        )
        drawRoundRect(
            color = Color(0xFF06B6D4),
            topLeft = Offset(x2, size.height * 0.44f),
            size = Size(barW, barH),
            cornerRadius = CornerRadius(8f, 8f)
        )
        drawRoundRect(
            color = Color(0xFF10B981),
            topLeft = Offset(x1, size.height * 0.70f),
            size = Size(barW, barH),
            cornerRadius = CornerRadius(8f, 8f)
        )
    }
}

@Composable
private fun MiniHorseArt() {
    val transition = rememberInfiniteTransition(label = "hubHorse")
    val stride by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1100), RepeatMode.Reverse),
        label = "horseStride"
    )
    Canvas(modifier = Modifier.size(width = 88.dp, height = 56.dp)) {
        drawRoundRect(
            color = Color(0xFF0D3B26),
            topLeft = Offset.Zero,
            size = size,
            cornerRadius = CornerRadius(12f, 12f)
        )
        val laneColors = listOf(Color(0xFF3B82F6), Color(0xFF22D3EE), Color(0xFFF59E0B))
        laneColors.forEachIndexed { idx, clr ->
            val y = size.height * (0.22f + idx * 0.28f)
            val x = size.width * (0.15f + (if (idx == 0) stride else 1f - stride) * 0.45f)
            drawRoundRect(
                color = clr,
                topLeft = Offset(x, y - 5f),
                size = Size(20f, 10f),
                cornerRadius = CornerRadius(5f, 5f)
            )
        }
    }
}

@Composable
private fun MiniBottleArt() {
    val transition = rememberInfiniteTransition(label = "hubBottle")
    val rot by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(tween(4200, easing = LinearEasing)),
        label = "bottleSpin"
    )
    Canvas(modifier = Modifier.size(64.dp)) {
        val c = Offset(size.width / 2f, size.height / 2f)
        drawCircle(
            color = Color(0xFF334155),
            radius = size.minDimension * 0.46f,
            center = c,
            style = Stroke(width = 2.5f)
        )
        rotate(rot, c) {
            drawRoundRect(
                color = Color(0xFF22D3EE),
                topLeft = Offset(c.x - 4f, c.y - 24f),
                size = Size(8f, 6f),
                cornerRadius = CornerRadius(2f, 2f)
            )
            drawRoundRect(
                color = Color(0xFF0F766E),
                topLeft = Offset(c.x - 9f, c.y - 18f),
                size = Size(18f, 38f),
                cornerRadius = CornerRadius(6f, 6f)
            )
        }
    }
}

@Composable
private fun MiniPairerArt() {
    val transition = rememberInfiniteTransition(label = "hubPairer")
    val bob by transition.animateFloat(
        initialValue = -3f,
        targetValue = 3f,
        animationSpec = infiniteRepeatable(tween(1200), RepeatMode.Reverse),
        label = "pairBob"
    )
    Canvas(modifier = Modifier.size(72.dp)) {
        drawRoundRect(
            color = Color(0xFF2563EB),
            topLeft = Offset(size.width * 0.10f, size.height * 0.25f + bob),
            size = Size(size.width * 0.34f, size.height * 0.50f),
            cornerRadius = CornerRadius(10f, 10f)
        )
        drawRoundRect(
            color = Color(0xFF06B6D4),
            topLeft = Offset(size.width * 0.56f, size.height * 0.25f - bob),
            size = Size(size.width * 0.34f, size.height * 0.50f),
            cornerRadius = CornerRadius(10f, 10f)
        )
    }
}

@Composable
private fun MiniColorArt() {
    val transition = rememberInfiniteTransition(label = "hubColor")
    val shift by transition.animateFloat(
        initialValue = -3f,
        targetValue = 3f,
        animationSpec = infiniteRepeatable(tween(1300), RepeatMode.Reverse),
        label = "colorWave"
    )
    val hexColors = listOf(
        Color(0xFF2563EB),
        Color(0xFF06B6D4),
        Color(0xFF7C3AED),
        Color(0xFF10B981),
        Color(0xFFF59E0B)
    )
    Canvas(modifier = Modifier.size(width = 86.dp, height = 56.dp)) {
        val barW = size.width * 0.15f
        hexColors.forEachIndexed { idx, clr ->
            val x = size.width * (0.06f + idx * 0.18f)
            val y = size.height * 0.16f + if (idx % 2 == 0) shift else -shift
            drawRoundRect(
                color = clr,
                topLeft = Offset(x, y),
                size = Size(barW, size.height * 0.68f),
                cornerRadius = CornerRadius(6f, 6f)
            )
        }
    }
}

@Composable
private fun MiniFingersArt() {
    val transition = rememberInfiniteTransition(label = "hubFingers")
    val pulse by transition.animateFloat(
        initialValue = 1.0f,
        targetValue = 1.35f,
        animationSpec = infiniteRepeatable(tween(900), RepeatMode.Reverse),
        label = "fingerPulse"
    )
    Canvas(modifier = Modifier.size(width = 86.dp, height = 56.dp)) {
        drawRoundRect(
            color = Color(0xFF060A14),
            topLeft = Offset.Zero,
            size = size,
            cornerRadius = CornerRadius(12f, 12f)
        )
        val spots = listOf(
            Triple(0.22f, 0.30f, Color(0xFF2563EB)),
            Triple(0.75f, 0.28f, Color(0xFF06B6D4)),
            Triple(0.35f, 0.72f, Color(0xFF7C3AED)),
            Triple(0.76f, 0.72f, Color(0xFF10B981))
        )
        spots.forEachIndexed { idx, (xf, yf, clr) ->
            val center = Offset(size.width * xf, size.height * yf)
            if (idx == 1) {
                drawCircle(
                    color = Color(0xFFFACC15).copy(alpha = 0.45f),
                    radius = 12f * pulse,
                    center = center
                )
            }
            drawCircle(color = clr, radius = 9f, center = center)
            drawCircle(
                color = if (idx == 1) Color(0xFFFACC15) else Color.White.copy(alpha = 0.75f),
                radius = 9f,
                center = center,
                style = Stroke(width = 2f)
            )
        }
    }
}
