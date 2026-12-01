package com.leaveittofate.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.HarmonyMode
import com.leaveittofate.app.ui.components.LocalToolFullscreen
import kotlinx.coroutines.delay

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ColorPickerScreen(
    onRollSound: () -> Unit,
    onCopySound: () -> Unit,
    onGenerated: (summary: String, detail: String) -> Unit
) {
    var count by remember { mutableIntStateOf(5) }
    var harmony by remember { mutableStateOf(HarmonyMode.ANALOGOUS) }
    var swatches by remember {
        mutableStateOf(RandomizerEngine.generateColorPalette(5, HarmonyMode.ANALOGOUS))
    }
    val lockedStates = remember { mutableStateListOf(false, false, false, false, false) }
    var toastText by remember { mutableStateOf<String?>(null) }

    val clipboardManager = LocalClipboardManager.current
    val haptic = LocalHapticFeedback.current
    val isCompact = LocalToolFullscreen.current

    LaunchedEffect(toastText) {
        if (toastText != null) {
            delay(2000L)
            toastText = null
        }
    }

    fun generatePalette() {
        onRollSound()
        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        val lockedInput = List(count) { idx ->
            if (lockedStates[idx]) swatches.getOrNull(idx) else null
        }
        val next = RandomizerEngine.generateColorPalette(count, harmony, lockedInput)
        swatches = next
        val summary = next.joinToString(" · ") { it.hex }
        val detail = "${if (count == 1) "Single Swatch" else "5-Color Palette"} · ${harmony.label}"
        onGenerated(summary, detail)
    }

    fun copyCode(value: String) {
        onCopySound()
        clipboardManager.setText(AnnotatedString(value))
        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
        toastText = "Copied $value to clipboard"
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        SingleChoiceSegmentedButtonRow(
            modifier = if (isCompact) Modifier else Modifier.fillMaxWidth()
        ) {
            SegmentedButton(
                selected = count == 1,
                onClick = {
                    count = 1
                    val lock = listOf(if (lockedStates[0]) swatches.firstOrNull() else null)
                    swatches = RandomizerEngine.generateColorPalette(1, harmony, lock)
                },
                shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2)
            ) {
                Text(if (isCompact) "1" else "Single Color")
            }
            SegmentedButton(
                selected = count == 5,
                onClick = {
                    count = 5
                    val locks = List(5) { idx -> if (lockedStates[idx]) swatches.getOrNull(idx) else null }
                    swatches = RandomizerEngine.generateColorPalette(5, harmony, locks)
                },
                shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2)
            ) {
                Text(if (isCompact) "5" else "5-Color Palette")
            }
        }

        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            HarmonyMode.entries.forEach { mode ->
                FilterChip(
                    selected = harmony == mode,
                    onClick = { harmony = mode },
                    label = { Text(mode.label) }
                )
            }
        }

        swatches.forEachIndexed { idx, swatch ->
            val textColor = if (swatch.useDarkText) Color.Black else Color.White
            val chipBg = if (swatch.useDarkText) {
                Color.Black.copy(alpha = 0.10f)
            } else {
                Color.White.copy(alpha = 0.16f)
            }
            val isLocked = lockedStates.getOrElse(idx) { false }

            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(20.dp),
                colors = CardDefaults.cardColors(containerColor = Color(swatch.argb))
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "#${idx + 1} · ${swatch.hex}",
                            style = MaterialTheme.typography.titleLarge,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.ExtraBold,
                            color = textColor,
                            modifier = Modifier.clickable { copyCode(swatch.hex) }
                        )
                        IconButton(
                            onClick = { lockedStates[idx] = !isLocked },
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(chipBg)
                        ) {
                            Icon(
                                imageVector = if (isLocked) Icons.Default.Lock else Icons.Default.LockOpen,
                                contentDescription = if (isLocked) "Unlock swatch" else "Lock swatch",
                                tint = textColor,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        listOf(swatch.hex, swatch.rgb, swatch.hsl).forEach { code ->
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(chipBg)
                                    .clickable { copyCode(code) }
                                    .padding(horizontal = 8.dp, vertical = 7.dp)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(
                                        text = code,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontFamily = FontFamily.Monospace,
                                        fontWeight = FontWeight.Bold,
                                        color = textColor,
                                        maxLines = 1,
                                        modifier = Modifier.weight(1f)
                                    )
                                    Icon(
                                        imageVector = Icons.Default.ContentCopy,
                                        contentDescription = "Copy $code",
                                        tint = textColor.copy(alpha = 0.8f),
                                        modifier = Modifier.size(12.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        if (toastText != null) {
            Card(
                shape = RoundedCornerShape(12.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.secondary)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Default.Check,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.secondary,
                        modifier = Modifier.size(16.dp)
                    )
                    Text(
                        text = toastText ?: "",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(start = 6.dp)
                    )
                }
            }
        }

        if (isCompact) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledIconButton(
                    onClick = { generatePalette() },
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = "Generate")
                }
                OutlinedIconButton(
                    onClick = {
                        for (i in 0..4) lockedStates[i] = false
                        swatches = RandomizerEngine.generateColorPalette(count, harmony)
                    },
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset")
                }
            }
        } else {
            Button(
                onClick = { generatePalette() },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
            ) {
                Icon(Icons.Default.Palette, contentDescription = null, modifier = Modifier.padding(end = 6.dp))
                Text(if (count == 1) "Generate Color" else "Generate Palette")
            }
        }
    }
}
