package com.leaveittofate.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Shuffle
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.PairerResult
import com.leaveittofate.app.model.SecretPair
import com.leaveittofate.app.model.ValidationOutcome
import com.leaveittofate.app.ui.components.LocalToolFullscreen

private sealed class PairRevealDialogState {
    data class Confirm(val pair: SecretPair) : PairRevealDialogState()
    data class Revealed(val pair: SecretPair) : PairRevealDialogState()
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SecretPairerScreen(
    options: List<String>,
    exclusions: List<Pair<String, String>>,
    onQuickAdd: (String) -> Unit,
    onUpdateExclusions: (List<Pair<String, String>>) -> Unit,
    onPairsGenerated: (Int) -> Unit,
    onFlipSound: () -> Unit,
    onOpenOptions: () -> Unit
) {
    var exclusionsEnabled by remember { mutableStateOf(exclusions.isNotEmpty()) }
    var personA by remember { mutableStateOf(options.firstOrNull() ?: "") }
    var personB by remember { mutableStateOf(options.getOrNull(1) ?: "") }
    var menuAExpanded by remember { mutableStateOf(false) }
    var menuBExpanded by remember { mutableStateOf(false) }

    var pairs by remember { mutableStateOf<List<SecretPair>?>(null) }
    val lockedGivers = remember { mutableStateMapOf<String, Boolean>() }
    var dialogState by remember { mutableStateOf<PairRevealDialogState?>(null) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var quickName by remember { mutableStateOf("") }
    var quickError by remember { mutableStateOf<String?>(null) }
    val isCompact = LocalToolFullscreen.current

    LaunchedEffect(options) {
        if (options.size >= 2) {
            if (!options.contains(personA)) personA = options.first()
            if (!options.contains(personB) || personB == personA) {
                personB = options.firstOrNull { it != personA } ?: options[1]
            }
        }
    }

    fun submitQuickAdd() {
        when (val res = RandomizerEngine.validateOptionInput(quickName, options)) {
            is ValidationOutcome.Invalid -> quickError = res.error
            is ValidationOutcome.Valid -> {
                quickError = null
                onQuickAdd(res.value)
                quickName = ""
            }
        }
    }

    fun addExclusionRule() {
        if (personA.isBlank() || personB.isBlank() || personA == personB) {
            errorMessage = "Select two different participants to create an exclusion rule."
            return
        }
        val exists = exclusions.any { (x, y) ->
            (x.equals(personA, ignoreCase = true) && y.equals(personB, ignoreCase = true)) ||
                (x.equals(personB, ignoreCase = true) && y.equals(personA, ignoreCase = true))
        }
        if (exists) {
            errorMessage = "$personA and $personB are already excluded."
            return
        }
        errorMessage = null
        onUpdateExclusions(exclusions + (personA to personB))
    }

    fun generatePairs() {
        val activeRules = if (exclusionsEnabled) exclusions else emptyList()
        when (val result = RandomizerEngine.generateSecretPairs(options, activeRules)) {
            is PairerResult.Error -> {
                errorMessage = result.message
            }
            is PairerResult.Success -> {
                errorMessage = null
                pairs = result.pairs
                lockedGivers.clear()
                dialogState = null
                onFlipSound()
                onPairsGenerated(result.pairs.size)
            }
        }
    }

    if (options.size < 3) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally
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
                    text = "Add at least 3 participants",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.ExtraBold,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Secret Pairer uses your Shared Options List for Secret Santa matching.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(14.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OutlinedTextField(
                        value = quickName,
                        onValueChange = {
                            quickName = it
                            quickError = null
                        },
                        modifier = Modifier.weight(1f),
                        placeholder = { Text("Add participant name...") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                        keyboardActions = KeyboardActions(onDone = { submitQuickAdd() })
                    )
                    Button(onClick = { submitQuickAdd() }, modifier = Modifier.height(52.dp)) {
                        Icon(Icons.Default.Add, contentDescription = "Add")
                    }
                }
                if (quickError != null) {
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = quickError ?: "",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.error
                    )
                }
                Spacer(modifier = Modifier.height(12.dp))
                OutlinedButton(onClick = onOpenOptions) {
                    Text("Manage Shared List")
                }
            }
        }
        return
    }

    val currentPairs = pairs
    if (currentPairs == null) {
        // Setup View
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Card(
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (isCompact) "Exclusions" else "Exclusion Rules",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        if (!isCompact) {
                            Text(
                                text = "Prevent partners or spouses from drawing each other",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    Switch(
                        checked = exclusionsEnabled,
                        onCheckedChange = { exclusionsEnabled = it }
                    )
                }
            }

            if (exclusionsEnabled) {
                Card(
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(modifier = Modifier.weight(1f)) {
                                OutlinedButton(
                                    onClick = { menuAExpanded = true },
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(
                                        text = personA,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                DropdownMenu(
                                    expanded = menuAExpanded,
                                    onDismissRequest = { menuAExpanded = false }
                                ) {
                                    options.forEach { candidate ->
                                        DropdownMenuItem(
                                            text = { Text(candidate) },
                                            onClick = {
                                                personA = candidate
                                                menuAExpanded = false
                                            }
                                        )
                                    }
                                }
                            }
                            Text("↔", fontWeight = FontWeight.Bold)
                            Box(modifier = Modifier.weight(1f)) {
                                OutlinedButton(
                                    onClick = { menuBExpanded = true },
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(
                                        text = personB,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                DropdownMenu(
                                    expanded = menuBExpanded,
                                    onDismissRequest = { menuBExpanded = false }
                                ) {
                                    options.forEach { candidate ->
                                        DropdownMenuItem(
                                            text = { Text(candidate) },
                                            onClick = {
                                                personB = candidate
                                                menuBExpanded = false
                                            }
                                        )
                                    }
                                }
                            }
                        }

                        OutlinedButton(
                            onClick = { addExclusionRule() },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Block Pair")
                        }

                        if (exclusions.isNotEmpty()) {
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                exclusions.forEachIndexed { idx, (a, b) ->
                                    Card(
                                        shape = RoundedCornerShape(12.dp),
                                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(start = 10.dp, end = 4.dp, top = 4.dp, bottom = 4.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = "$a ↔ $b",
                                                style = MaterialTheme.typography.labelMedium,
                                                fontWeight = FontWeight.SemiBold
                                            )
                                            IconButton(
                                                onClick = {
                                                    onUpdateExclusions(exclusions.filterIndexed { i, _ -> i != idx })
                                                    errorMessage = null
                                                },
                                                modifier = Modifier.size(28.dp)
                                            ) {
                                                Icon(
                                                    imageVector = Icons.Default.Close,
                                                    contentDescription = "Remove exclusion",
                                                    modifier = Modifier.size(16.dp)
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            if (errorMessage != null) {
                Text(
                    text = errorMessage ?: "",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.error
                )
            }

            if (isCompact) {
                Box(
                    modifier = Modifier.fillMaxWidth(),
                    contentAlignment = Alignment.Center
                ) {
                    FilledIconButton(
                        onClick = { generatePairs() },
                        modifier = Modifier.size(44.dp)
                    ) {
                        Icon(Icons.Default.Shuffle, contentDescription = "Pair")
                    }
                }
            } else {
                Button(
                    onClick = { generatePairs() },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp)
                ) {
                    Icon(Icons.Default.Shuffle, contentDescription = null, modifier = Modifier.padding(end = 6.dp))
                    Text("Generate Secret Pairs")
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OutlinedTextField(
                        value = quickName,
                        onValueChange = {
                            quickName = it
                            quickError = null
                        },
                        modifier = Modifier.weight(1f),
                        placeholder = { Text("Quick add participant...") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                        keyboardActions = KeyboardActions(onDone = { submitQuickAdd() })
                    )
                    OutlinedButton(onClick = { submitQuickAdd() }, modifier = Modifier.height(52.dp)) {
                        Icon(Icons.Default.Add, contentDescription = "Add")
                    }
                }
                if (quickError != null) {
                    Text(
                        text = quickError ?: "",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.error
                    )
                }
            }
        }
    } else {
        // Pass-and-Play Privacy Grid
        Column(modifier = Modifier.fillMaxSize()) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                val checkedCount = currentPairs.count { lockedGivers[it.giver] == true }
                Text(
                    text = if (isCompact) "$checkedCount/${currentPairs.size}" else "Pass screen · $checkedCount/${currentPairs.size} checked",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.secondary
                )
                if (isCompact) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilledIconButton(
                            onClick = { generatePairs() },
                            modifier = Modifier.size(40.dp)
                        ) {
                            Icon(Icons.Default.Shuffle, contentDescription = "Reshuffle")
                        }
                        OutlinedIconButton(
                            onClick = {
                                pairs = null
                                lockedGivers.clear()
                                dialogState = null
                                errorMessage = null
                            },
                            modifier = Modifier.size(40.dp)
                        ) {
                            Icon(Icons.Default.Refresh, contentDescription = "Reset")
                        }
                    }
                } else {
                    OutlinedButton(
                        onClick = {
                            pairs = null
                            lockedGivers.clear()
                            dialogState = null
                            errorMessage = null
                        }
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.padding(end = 4.dp))
                        Text("Reset Pairs")
                    }
                }
            }

            Spacer(modifier = Modifier.height(10.dp))

            LazyVerticalGrid(
                columns = GridCells.Adaptive(minSize = 148.dp),
                contentPadding = PaddingValues(bottom = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(currentPairs, key = { it.giver }) { pair ->
                    val isLocked = lockedGivers[pair.giver] == true
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(108.dp)
                            .clickable {
                                dialogState = PairRevealDialogState.Confirm(pair)
                            },
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(
                            containerColor = if (isLocked) {
                                MaterialTheme.colorScheme.background
                            } else {
                                MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f)
                            }
                        ),
                        border = BorderStroke(
                            1.dp,
                            if (isLocked) MaterialTheme.colorScheme.outline else MaterialTheme.colorScheme.secondary
                        )
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(12.dp),
                            verticalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = if (isLocked) "Locked" else "Secret Match",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Icon(
                                    imageVector = if (isLocked) Icons.Default.Lock else Icons.Default.Visibility,
                                    contentDescription = null,
                                    tint = if (isLocked) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                            Text(
                                text = "Tap to Reveal ${pair.giver}'s Match",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.ExtraBold,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }
    }

    // Privacy Confirmation & Reveal Dialog
    when (val currentDialog = dialogState) {
        is PairRevealDialogState.Confirm -> {
            AlertDialog(
                onDismissRequest = { dialogState = null },
                title = { Text("Are you ${currentDialog.pair.giver}?") },
                text = { Text("Make sure nobody else is looking before revealing your secret match!") },
                confirmButton = {
                    Button(
                        onClick = {
                            onFlipSound()
                            dialogState = PairRevealDialogState.Revealed(currentDialog.pair)
                        }
                    ) {
                        Text("Reveal My Match")
                    }
                },
                dismissButton = {
                    TextButton(onClick = { dialogState = null }) {
                        Text("Cancel")
                    }
                }
            )
        }
        is PairRevealDialogState.Revealed -> {
            AlertDialog(
                onDismissRequest = {
                    lockedGivers[currentDialog.pair.giver] = true
                    dialogState = null
                },
                title = { Text("${currentDialog.pair.giver}, you are gifting to:") },
                text = {
                    Text(
                        text = currentDialog.pair.recipient,
                        style = MaterialTheme.typography.headlineLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = MaterialTheme.colorScheme.primary
                    )
                },
                confirmButton = {
                    Button(
                        onClick = {
                            lockedGivers[currentDialog.pair.giver] = true
                            dialogState = null
                        }
                    ) {
                        Icon(Icons.Default.VisibilityOff, contentDescription = null, modifier = Modifier.padding(end = 6.dp))
                        Text("Hide & Lock")
                    }
                }
            )
        }
        null -> Unit
    }
}
