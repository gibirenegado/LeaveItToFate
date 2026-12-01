package com.leaveittofate.app.ui.components

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.BulkImportResult
import com.leaveittofate.app.model.PresetList
import com.leaveittofate.app.model.ValidationOutcome

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun OptionsBottomSheet(
    toolTitle: String,
    options: List<String>,
    eliminationMode: Boolean,
    showEliminationToggle: Boolean,
    onAddOption: (String) -> Unit,
    onImportOptions: (rawText: String, replace: Boolean) -> BulkImportResult,
    onRemoveOption: (Int) -> Unit,
    onClearOptions: () -> Unit,
    onLoadPreset: (PresetList) -> Unit,
    onToggleElimination: (Boolean) -> Unit,
    onDismiss: () -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val context = LocalContext.current

    var draft by remember { mutableStateOf("") }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var importNotice by remember { mutableStateOf<String?>(null) }
    var showBulkPaste by remember { mutableStateOf(false) }
    var bulkDraft by remember { mutableStateOf("") }

    val filePickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        if (uri != null) {
            try {
                val text = context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() } ?: ""
                val result = onImportOptions(text, false)
                errorMessage = null
                importNotice = if (result.addedCount > 0) {
                    "Uploaded ${result.addedCount} items (${result.skippedCount} skipped)."
                } else {
                    "No new valid items found in file."
                }
            } catch (_: Exception) {
                errorMessage = "Could not read that file. Use a .txt or .csv list."
            }
        }
    }

    fun submitDraft() {
        importNotice = null
        when (val result = RandomizerEngine.validateOptionInput(draft, options)) {
            is ValidationOutcome.Invalid -> errorMessage = result.error
            is ValidationOutcome.Valid -> {
                errorMessage = null
                onAddOption(result.value)
                draft = ""
            }
        }
    }

    fun handleBulkApply(replace: Boolean) {
        val result = onImportOptions(bulkDraft, replace)
        if (result.addedCount == 0 && !replace) {
            errorMessage = "No new valid options found to add."
            return
        }
        errorMessage = null
        importNotice = if (replace) {
            "Replaced list with ${result.addedCount} items."
        } else {
            "Added ${result.addedCount} items (${result.skippedCount} skipped)."
        }
        bulkDraft = ""
        showBulkPaste = false
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface
    ) {
        OptionsEditorContent(
            toolTitle = toolTitle,
            showHeaderTitle = true,
            options = options,
            eliminationMode = eliminationMode,
            showEliminationToggle = showEliminationToggle,
            draft = draft,
            onDraftChange = {
                draft = it
                if (errorMessage != null) errorMessage = null
            },
            bulkDraft = bulkDraft,
            onBulkDraftChange = { bulkDraft = it },
            showBulkPaste = showBulkPaste,
            onToggleBulkPaste = { showBulkPaste = !showBulkPaste },
            errorMessage = errorMessage,
            importNotice = importNotice,
            onSubmitDraft = { submitDraft() },
            onUploadFile = { filePickerLauncher.launch("text/*") },
            onBulkApply = { replace -> handleBulkApply(replace) },
            onRemoveOption = onRemoveOption,
            onClearOptions = onClearOptions,
            onLoadPreset = { preset ->
                errorMessage = null
                importNotice = null
                onLoadPreset(preset)
            },
            onToggleElimination = onToggleElimination
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OptionsDialogWindow(
    toolTitle: String,
    options: List<String>,
    eliminationMode: Boolean,
    showEliminationToggle: Boolean,
    onAddOption: (String) -> Unit,
    onImportOptions: (rawText: String, replace: Boolean) -> BulkImportResult,
    onRemoveOption: (Int) -> Unit,
    onClearOptions: () -> Unit,
    onLoadPreset: (PresetList) -> Unit,
    onToggleElimination: (Boolean) -> Unit,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current

    var draft by remember { mutableStateOf("") }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var importNotice by remember { mutableStateOf<String?>(null) }
    var showBulkPaste by remember { mutableStateOf(false) }
    var bulkDraft by remember { mutableStateOf("") }

    val filePickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        if (uri != null) {
            try {
                val text = context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() } ?: ""
                val result = onImportOptions(text, false)
                errorMessage = null
                importNotice = if (result.addedCount > 0) {
                    "Uploaded ${result.addedCount} items (${result.skippedCount} skipped)."
                } else {
                    "No new valid items found in file."
                }
            } catch (_: Exception) {
                errorMessage = "Could not read that file. Use a .txt or .csv list."
            }
        }
    }

    fun submitDraft() {
        importNotice = null
        when (val result = RandomizerEngine.validateOptionInput(draft, options)) {
            is ValidationOutcome.Invalid -> errorMessage = result.error
            is ValidationOutcome.Valid -> {
                errorMessage = null
                onAddOption(result.value)
                draft = ""
            }
        }
    }

    fun handleBulkApply(replace: Boolean) {
        val result = onImportOptions(bulkDraft, replace)
        if (result.addedCount == 0 && !replace) {
            errorMessage = "No new valid options found to add."
            return
        }
        errorMessage = null
        importNotice = if (replace) {
            "Replaced list with ${result.addedCount} items."
        } else {
            "Added ${result.addedCount} items (${result.skippedCount} skipped)."
        }
        bulkDraft = ""
        showBulkPaste = false
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 24.dp)
                .heightIn(max = 640.dp),
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(start = 20.dp, end = 8.dp, top = 12.dp, bottom = 4.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "$toolTitle Options",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close options")
                    }
                }
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .verticalScroll(rememberScrollState())
                ) {
                    OptionsEditorContent(
                        toolTitle = toolTitle,
                        showHeaderTitle = false,
                        options = options,
                        eliminationMode = eliminationMode,
                        showEliminationToggle = showEliminationToggle,
                        draft = draft,
                        onDraftChange = {
                            draft = it
                            if (errorMessage != null) errorMessage = null
                        },
                        bulkDraft = bulkDraft,
                        onBulkDraftChange = { bulkDraft = it },
                        showBulkPaste = showBulkPaste,
                        onToggleBulkPaste = { showBulkPaste = !showBulkPaste },
                        errorMessage = errorMessage,
                        importNotice = importNotice,
                        onSubmitDraft = { submitDraft() },
                        onUploadFile = { filePickerLauncher.launch("text/*") },
                        onBulkApply = { replace -> handleBulkApply(replace) },
                        onRemoveOption = onRemoveOption,
                        onClearOptions = onClearOptions,
                        onLoadPreset = { preset ->
                            errorMessage = null
                            importNotice = null
                            onLoadPreset(preset)
                        },
                        onToggleElimination = onToggleElimination
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun OptionsEditorContent(
    toolTitle: String,
    showHeaderTitle: Boolean,
    options: List<String>,
    eliminationMode: Boolean,
    showEliminationToggle: Boolean,
    draft: String,
    onDraftChange: (String) -> Unit,
    bulkDraft: String,
    onBulkDraftChange: (String) -> Unit,
    showBulkPaste: Boolean,
    onToggleBulkPaste: () -> Unit,
    errorMessage: String?,
    importNotice: String?,
    onSubmitDraft: () -> Unit,
    onUploadFile: () -> Unit,
    onBulkApply: (replace: Boolean) -> Unit,
    onRemoveOption: (Int) -> Unit,
    onClearOptions: () -> Unit,
    onLoadPreset: (PresetList) -> Unit,
    onToggleElimination: (Boolean) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp)
            .padding(bottom = 24.dp)
    ) {
        if (showHeaderTitle) {
            Text(
                text = "$toolTitle Options",
                style = MaterialTheme.typography.headlineMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(modifier = Modifier.height(12.dp))
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = draft,
                onValueChange = onDraftChange,
                modifier = Modifier.weight(1f),
                placeholder = { Text("Add an option...") },
                singleLine = true,
                isError = errorMessage != null,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { onSubmitDraft() })
            )
            Button(
                onClick = onSubmitDraft,
                modifier = Modifier.height(52.dp)
            ) {
                Icon(Icons.Default.Add, contentDescription = "Add option")
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedButton(
                onClick = onUploadFile,
                modifier = Modifier.weight(1f)
            ) {
                Icon(
                    imageVector = Icons.Default.UploadFile,
                    contentDescription = null,
                    modifier = Modifier.padding(end = 6.dp)
                )
                Text("Upload .txt / .csv")
            }
            OutlinedButton(
                onClick = onToggleBulkPaste,
                modifier = Modifier.weight(1f)
            ) {
                Text(if (showBulkPaste) "Hide Bulk Paste" else "Bulk Paste")
            }
        }

        if (showBulkPaste) {
            Spacer(modifier = Modifier.height(10.dp))
            OutlinedTextField(
                value = bulkDraft,
                onValueChange = onBulkDraftChange,
                modifier = Modifier.fillMaxWidth(),
                minLines = 3,
                maxLines = 5,
                placeholder = { Text("Paste names separated by new lines or commas...") }
            )
            Spacer(modifier = Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Button(
                    onClick = { onBulkApply(false) },
                    modifier = Modifier.weight(1f)
                ) {
                    Text("Append List")
                }
                OutlinedButton(
                    onClick = { onBulkApply(true) },
                    modifier = Modifier.weight(1f)
                ) {
                    Text("Replace List")
                }
            }
        }

        if (errorMessage != null) {
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = errorMessage,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.error
            )
        }
        if (importNotice != null) {
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = importNotice,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.secondary
            )
        }

        if (showEliminationToggle) {
            Spacer(modifier = Modifier.height(14.dp))
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Elimination Mode",
                        style = MaterialTheme.typography.titleMedium
                    )
                    Text(
                        text = "Remove each winning item after a round",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Switch(
                    checked = eliminationMode,
                    onCheckedChange = onToggleElimination
                )
            }
        }

        HorizontalDivider(color = MaterialTheme.colorScheme.outline)
        Spacer(modifier = Modifier.height(12.dp))

        Text(
            text = "Quick Presets",
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(modifier = Modifier.height(8.dp))

        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            RandomizerEngine.PRESETS.forEach { preset ->
                OutlinedButton(
                    onClick = { onLoadPreset(preset) }
                ) {
                    Text(preset.name)
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Tool List · ${options.size}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            if (options.isNotEmpty()) {
                TextButton(onClick = onClearOptions) {
                    Icon(
                        Icons.Default.DeleteOutline,
                        contentDescription = null,
                        modifier = Modifier.padding(end = 4.dp)
                    )
                    Text("Clear all")
                }
            }
        }

        if (options.isEmpty()) {
            Text(
                text = "No active options for $toolTitle. Add, upload, or load a preset.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(vertical = 16.dp)
            )
        } else {
            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 220.dp)
            ) {
                itemsIndexed(options) { index, item ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 2.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = item,
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Medium,
                            modifier = Modifier.weight(1f)
                        )
                        IconButton(onClick = { onRemoveOption(index) }) {
                            Icon(
                                Icons.Default.Close,
                                contentDescription = "Remove $item"
                            )
                        }
                    }
                    if (index < options.lastIndex) {
                        HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                    }
                }
            }
        }
    }
}
