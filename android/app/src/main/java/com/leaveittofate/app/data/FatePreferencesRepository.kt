package com.leaveittofate.app.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.leaveittofate.app.logic.RandomizerEngine
import com.leaveittofate.app.model.HistoryEntry
import com.leaveittofate.app.model.ListToolId
import com.leaveittofate.app.model.PersistedAppState
import com.leaveittofate.app.model.RandomizerMode
import com.leaveittofate.app.model.ThemePreference
import com.leaveittofate.app.model.ToolListConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val Context.fateDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "leave_it_to_fate_prefs"
)

object PreferencesCodec {

    fun encodeToolOptions(toolOptions: Map<ListToolId, ToolListConfig>): String {
        val root = JSONObject()
        ListToolId.entries.forEach { toolId ->
            val config = toolOptions[toolId] ?: return@forEach
            val optionsArray = JSONArray()
            config.options.forEach { optionsArray.put(it) }
            val entryObj = JSONObject().apply {
                put("options", optionsArray)
                put("eliminationMode", config.eliminationMode)
            }
            root.put(toolId.key, entryObj)
        }
        return root.toString()
    }

    fun decodeToolOptions(raw: String?): Map<ListToolId, ToolListConfig> {
        val defaults = RandomizerEngine.defaultToolOptions().toMutableMap()
        if (raw.isNullOrBlank()) return defaults
        return try {
            val root = JSONObject(raw)
            ListToolId.entries.forEach { toolId ->
                val obj = root.optJSONObject(toolId.key) ?: return@forEach
                val array = obj.optJSONArray("options") ?: return@forEach
                val parsed = mutableListOf<String>()
                for (i in 0 until array.length()) {
                    val value = array.optString(i, "").trim()
                    if (value.isNotEmpty() && value.length <= 80) {
                        parsed.add(value)
                    }
                }
                val elim = obj.optBoolean("eliminationMode", false)
                defaults[toolId] = ToolListConfig(options = parsed, eliminationMode = elim)
            }
            defaults
        } catch (_: Exception) {
            RandomizerEngine.defaultToolOptions()
        }
    }

    fun encodeHistory(entries: List<HistoryEntry>): String {
        val array = JSONArray()
        entries.take(100).forEach { entry ->
            val obj = JSONObject().apply {
                put("id", entry.id)
                put("mode", entry.mode.name)
                put("result", entry.result)
                if (entry.detail != null) {
                    put("detail", entry.detail)
                }
                put("timestamp", entry.timestamp)
            }
            array.put(obj)
        }
        return array.toString()
    }

    fun decodeHistory(raw: String?): List<HistoryEntry> {
        if (raw.isNullOrBlank()) return emptyList()
        return try {
            val array = JSONArray(raw)
            val result = mutableListOf<HistoryEntry>()
            for (i in 0 until array.length()) {
                val obj = array.optJSONObject(i) ?: continue
                val id = obj.optString("id", "")
                val modeStr = obj.optString("mode", "")
                val value = obj.optString("result", "")
                val timestamp = obj.optLong("timestamp", -1L)
                val mode = RandomizerMode.entries.firstOrNull { it.name == modeStr }
                if (id.isNotEmpty() && value.isNotEmpty() && timestamp >= 0L && mode != null) {
                    val detail = if (obj.has("detail") && !obj.isNull("detail")) {
                        obj.optString("detail")
                    } else {
                        null
                    }
                    result.add(
                        HistoryEntry(
                            id = id,
                            mode = mode,
                            result = value,
                            detail = detail,
                            timestamp = timestamp
                        )
                    )
                }
            }
            result.take(100)
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun formatHistoryTime(timestamp: Long, now: Long = System.currentTimeMillis()): String {
        val diffSeconds = ((now - timestamp) / 1000L).coerceAtLeast(0L)
        if (diffSeconds < 60L) return "Just now"
        val diffMinutes = diffSeconds / 60L
        if (diffMinutes < 60L) return "${diffMinutes}m ago"
        val diffHours = diffMinutes / 60L
        if (diffHours < 24L) return "${diffHours}h ago"
        val formatter = SimpleDateFormat("MMM d", Locale.US)
        return formatter.format(Date(timestamp))
    }

    fun encodeExclusions(exclusions: List<Pair<String, String>>): String {
        val array = JSONArray()
        exclusions.forEach { (a, b) ->
            val pairArray = JSONArray().apply {
                put(a)
                put(b)
            }
            array.put(pairArray)
        }
        return array.toString()
    }

    fun decodeExclusions(raw: String?): List<Pair<String, String>> {
        if (raw.isNullOrBlank()) return emptyList()
        return try {
            val array = JSONArray(raw)
            val result = mutableListOf<Pair<String, String>>()
            for (i in 0 until array.length()) {
                val pair = array.optJSONArray(i) ?: continue
                if (pair.length() == 2) {
                    val a = pair.optString(0, "").trim()
                    val b = pair.optString(1, "").trim()
                    if (a.isNotEmpty() && b.isNotEmpty() && !a.equals(b, ignoreCase = true)) {
                        result.add(a to b)
                    }
                }
            }
            result
        } catch (_: Exception) {
            emptyList()
        }
    }
}

class FatePreferencesRepository(private val context: Context) {

    private object Keys {
        val TOOL_OPTIONS_JSON = stringPreferencesKey("tool_options_json_v2")
        val EXCLUSIONS_JSON = stringPreferencesKey("exclusions_json_v1")
        val MUTED = booleanPreferencesKey("muted")
        val THEME = stringPreferencesKey("theme")
        val HISTORY_JSON = stringPreferencesKey("history_json")
    }

    val stateFlow: Flow<PersistedAppState> = context.fateDataStore.data
        .catch { exception ->
            if (exception is IOException) {
                emit(emptyPreferences())
            } else {
                throw exception
            }
        }
        .map { prefs ->
            PersistedAppState(
                toolOptions = PreferencesCodec.decodeToolOptions(prefs[Keys.TOOL_OPTIONS_JSON]),
                exclusions = PreferencesCodec.decodeExclusions(prefs[Keys.EXCLUSIONS_JSON]),
                muted = prefs[Keys.MUTED] ?: false,
                theme = if (prefs[Keys.THEME] == ThemePreference.LIGHT.name) {
                    ThemePreference.LIGHT
                } else {
                    ThemePreference.DARK
                },
                history = PreferencesCodec.decodeHistory(prefs[Keys.HISTORY_JSON])
            )
        }

    suspend fun saveToolOptions(toolOptions: Map<ListToolId, ToolListConfig>) {
        context.fateDataStore.edit { prefs ->
            prefs[Keys.TOOL_OPTIONS_JSON] = PreferencesCodec.encodeToolOptions(toolOptions)
        }
    }

    suspend fun saveExclusions(exclusions: List<Pair<String, String>>) {
        context.fateDataStore.edit { prefs ->
            prefs[Keys.EXCLUSIONS_JSON] = PreferencesCodec.encodeExclusions(exclusions)
        }
    }

    suspend fun saveMuted(muted: Boolean) {
        context.fateDataStore.edit { prefs ->
            prefs[Keys.MUTED] = muted
        }
    }

    suspend fun saveTheme(theme: ThemePreference) {
        context.fateDataStore.edit { prefs ->
            prefs[Keys.THEME] = theme.name
        }
    }

    suspend fun saveHistory(history: List<HistoryEntry>) {
        context.fateDataStore.edit { prefs ->
            prefs[Keys.HISTORY_JSON] = PreferencesCodec.encodeHistory(history)
        }
    }
}
