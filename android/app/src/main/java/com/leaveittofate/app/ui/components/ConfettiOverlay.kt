package com.leaveittofate.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import com.leaveittofate.app.logic.RandomizerEngine
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

private data class ConfettiPiece(
    var xRatio: Float,
    var yRatio: Float,
    var vx: Float,
    var vy: Float,
    val sizeDp: Float,
    val color: Color,
    var rotation: Float,
    val vr: Float
)

@Composable
fun ConfettiOverlay(burstId: Int, modifier: Modifier = Modifier) {
    var active by remember { mutableStateOf(false) }
    var pieces by remember { mutableStateOf<List<ConfettiPiece>>(emptyList()) }
    var frameTick by remember { mutableLongStateOf(0L) }

    LaunchedEffect(burstId) {
        if (burstId <= 0) return@LaunchedEffect
        pieces = List(70) { idx ->
            val angle = (Random.nextFloat() * 0.7f - 0.35f - 0.5f) * PI.toFloat()
            val speed = 0.008f + Random.nextFloat() * 0.014f
            ConfettiPiece(
                xRatio = 0.5f + (Random.nextFloat() - 0.5f) * 0.2f,
                yRatio = 0.42f,
                vx = cos(angle) * speed + (Random.nextFloat() - 0.5f) * 0.004f,
                vy = sin(angle) * speed - Random.nextFloat() * 0.005f,
                sizeDp = 7f + Random.nextFloat() * 6f,
                color = Color(RandomizerEngine.SLICE_PALETTE[idx % RandomizerEngine.SLICE_PALETTE.size].backgroundArgb),
                rotation = Random.nextFloat() * 360f,
                vr = (Random.nextFloat() - 0.5f) * 12f
            )
        }
        active = true
        val startNanos = System.nanoTime()
        while (active) {
            withFrameNanos { now ->
                val elapsedMs = (now - startNanos) / 1_000_000L
                pieces.forEach { p ->
                    p.xRatio += p.vx
                    p.yRatio += p.vy
                    p.vy += 0.00045f
                    p.vx *= 0.99f
                    p.rotation += p.vr
                }
                frameTick = now
                if (elapsedMs > 2200L) {
                    active = false
                }
            }
        }
    }

    if (!active) return

    Canvas(modifier = modifier.fillMaxSize()) {
        // Read frameTick to trigger redraw per frame
        val tick = frameTick
        if (tick >= 0L) {
            pieces.forEach { p ->
                val px = p.xRatio * size.width
                val py = p.yRatio * size.height
                if (py < size.height + 40f) {
                    val s = p.sizeDp * density
                    rotate(degrees = p.rotation, pivot = Offset(px, py)) {
                        drawRect(
                            color = p.color,
                            topLeft = Offset(px - s / 2f, py - s / 3f),
                            size = Size(s, s * 0.65f)
                        )
                    }
                }
            }
        }
    }
}
