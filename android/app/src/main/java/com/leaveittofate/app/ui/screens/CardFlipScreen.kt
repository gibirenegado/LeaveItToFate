package com.leaveittofate.app.ui.screens

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Shuffle
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.ui.components.LocalToolFullscreen

private data class FlipCardState(
    val id: String,
    val label: String,
    val revealed: Boolean,
    val chosen: Boolean,
    val colorIndex: Int
)

private fun buildDeck(options: List<String>): List<FlipCardState> {
    return RandomizerEngine.fisherYatesShuffle(options).mapIndexed { index, label ->
        FlipCardState(
            id = "$index-$label",
            label = label,
            revealed = false,
            chosen = false,
            colorIndex = index % RandomizerEngine.SLICE_PALETTE.size
        )
    }
}

@Composable
fun CardFlipScreen(
    options: List<String>,
    onCardRevealed: (label: String, singlePick: Boolean) -> Unit,
    onFlipSound: () -> Unit,
    onOpenOptions: () -> Unit
) {
    var singlePickMode by remember { mutableStateOf(true) }
    var deck by remember { mutableStateOf(buildDeck(options)) }
    var pickedCardLabel by remember { mutableStateOf<String?>(null) }
    var skipNextReset by remember { mutableStateOf(false) }
    val haptic = LocalHapticFeedback.current
    val isCompact = LocalToolFullscreen.current

    LaunchedEffect(options) {
        if (skipNextReset) {
            skipNextReset = false
        } else {
            deck = buildDeck(options)
            pickedCardLabel = null
        }
    }

    if (options.isEmpty() && deck.isEmpty()) {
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
                    text = "No cards to deal",
                    style = MaterialTheme.typography.headlineMedium,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Add options to deal a face-down deck of mystery cards.",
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

    val allRevealed = deck.all { it.revealed }
    val lockedBySinglePick = singlePickMode && pickedCardLabel != null

    Column(
        modifier = Modifier.fillMaxSize(),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        SingleChoiceSegmentedButtonRow(
            modifier = if (isCompact) Modifier else Modifier.fillMaxWidth()
        ) {
            SegmentedButton(
                selected = singlePickMode,
                onClick = {
                    singlePickMode = true
                    deck = buildDeck(options)
                    pickedCardLabel = null
                },
                shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2)
            ) {
                Text(if (isCompact) "1 Card" else "Click to Open One")
            }
            SegmentedButton(
                selected = !singlePickMode,
                onClick = {
                    singlePickMode = false
                    pickedCardLabel = null
                },
                shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2)
            ) {
                Text(if (isCompact) "Multi" else "Open Multiple")
            }
        }

        Spacer(modifier = Modifier.height(10.dp))

        if (isCompact) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedIconButton(
                    onClick = {
                        onFlipSound()
                        deck = deck.map { it.copy(revealed = true) }
                    },
                    enabled = !allRevealed,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Visibility, contentDescription = "Reveal all")
                }
                FilledIconButton(
                    onClick = {
                        onFlipSound()
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        deck = buildDeck(options)
                        pickedCardLabel = null
                    },
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Shuffle, contentDescription = "Reshuffle")
                }
                OutlinedIconButton(
                    onClick = {
                        deck = deck.map { it.copy(revealed = false, chosen = false) }
                        pickedCardLabel = null
                    },
                    enabled = deck.any { it.revealed } || pickedCardLabel != null,
                    modifier = Modifier.size(44.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset")
                }
            }
        } else {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedButton(
                    onClick = {
                        onFlipSound()
                        deck = deck.map { it.copy(revealed = true) }
                    },
                    enabled = !allRevealed
                ) {
                    Text("Reveal All")
                }
                Button(
                    onClick = {
                        onFlipSound()
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        deck = buildDeck(options)
                        pickedCardLabel = null
                    }
                ) {
                    Text("Reshuffle")
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            Text(
                text = when {
                    lockedBySinglePick -> "Opened $pickedCardLabel · Tap Reshuffle to play again."
                    singlePickMode -> "Tap any card — only the card you tap will open as your pick."
                    else -> "Tap any face-down card to flip it open."
                },
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.fillMaxWidth()
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        LazyVerticalGrid(
            columns = GridCells.Adaptive(minSize = 132.dp),
            contentPadding = PaddingValues(bottom = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.fillMaxSize()
        ) {
            itemsIndexed(deck, key = { _, item -> item.id }) { index, card ->
                MysteryFlipCard(
                    index = index,
                    card = card,
                    dimmed = lockedBySinglePick && !card.revealed,
                    onClick = {
                        if (!card.revealed && !(singlePickMode && pickedCardLabel != null)) {
                            onFlipSound()
                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                            deck = deck.map {
                                if (it.id == card.id) it.copy(revealed = true, chosen = true) else it
                            }
                            if (singlePickMode) {
                                pickedCardLabel = card.label
                            }
                            skipNextReset = true
                            onCardRevealed(card.label, singlePickMode)
                        }
                    }
                )
            }
        }
    }
}

@Composable
private fun MysteryFlipCard(
    index: Int,
    card: FlipCardState,
    dimmed: Boolean,
    onClick: () -> Unit
) {
    val density = LocalDensity.current.density
    val rotation by animateFloatAsState(
        targetValue = if (card.revealed) 180f else 0f,
        animationSpec = tween(durationMillis = 480),
        label = "cardRotation"
    )
    val palette = RandomizerEngine.SLICE_PALETTE[card.colorIndex]
    val showingBack = rotation <= 90f

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .height(124.dp)
            .graphicsLayer {
                rotationY = rotation
                cameraDistance = 12f * density
                alpha = if (dimmed) 0.55f else 1f
            }
            .clickable(enabled = !card.revealed && !dimmed, onClick = onClick),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(
            containerColor = if (showingBack) {
                Color(0xFF0F172A)
            } else {
                Color(palette.backgroundArgb)
            }
        ),
        border = when {
            !showingBack && card.chosen -> BorderStroke(2.5.dp, MaterialTheme.colorScheme.onSurface)
            showingBack -> BorderStroke(1.dp, Color(0xFF1E293B))
            else -> null
        }
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(12.dp)
                .graphicsLayer {
                    if (!showingBack) {
                        rotationY = 180f
                    }
                },
            contentAlignment = Alignment.Center
        ) {
            if (showingBack) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = "#${(index + 1).toString().padStart(2, '0')}",
                        style = MaterialTheme.typography.labelMedium,
                        color = Color.White.copy(alpha = 0.6f)
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "?",
                        style = MaterialTheme.typography.headlineMedium,
                        color = Color.White
                    )
                }
            } else {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    if (card.chosen) {
                        Text(
                            text = "CHOSEN",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(palette.foregroundArgb).copy(alpha = 0.9f)
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                    }
                    Text(
                        text = card.label,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.ExtraBold,
                        color = Color(palette.foregroundArgb),
                        textAlign = TextAlign.Center,
                        maxLines = 3,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }
}
