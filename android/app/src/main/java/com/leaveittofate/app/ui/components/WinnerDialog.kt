package com.leaveittofate.app.ui.components

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.leaveittofate.app.ui.viewmodel.WinnerAnnouncement

@Composable
fun WinnerDialog(
    announcement: WinnerAnnouncement?,
    onDismiss: () -> Unit,
    onAgain: (() -> Unit)? = null
) {
    if (announcement == null) return

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(
                text = "${announcement.mode.title} · Winner",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        },
        text = {
            Column {
                Text(
                    text = announcement.winner,
                    style = MaterialTheme.typography.headlineLarge,
                    fontWeight = FontWeight.ExtraBold,
                    color = MaterialTheme.colorScheme.onSurface
                )
                if (announcement.eliminated) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Elimination Mode removed this item from your active list.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        },
        confirmButton = {
            if (onAgain != null) {
                Button(onClick = {
                    onDismiss()
                    onAgain()
                }) {
                    Text("Pick Again")
                }
            } else {
                Button(onClick = onDismiss) {
                    Text("Done")
                }
            }
        },
        dismissButton = {
            if (onAgain != null) {
                TextButton(onClick = onDismiss) {
                    Text("Done")
                }
            }
        }
    )
}
