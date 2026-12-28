const fs = require('node:fs');
const path = require('node:path');
const {
  withAndroidManifest,
  withDangerousMod,
  withMainActivity,
} = require('@expo/config-plugins');

const PACKAGE_NAME = 'com.ezanvakti.app';
const KOTLIN_SUBDIR = ['java', 'com', 'ezanvakti', 'app', 'ezan'];

const EZAN_DB_READER_KT = `package ${PACKAGE_NAME}.ezan

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import java.io.File
import java.util.Calendar
import java.util.Locale

data class NativeLocation(
    val id: Long,
    val name: String,
    val district: String
) {
    fun displayLabel(): String {
        return if (district.isNotBlank()) "$name / $district" else name
    }
}

data class NativePrayerDay(
    val dateIso: String,
    val hijriDate: String,
    val imsak: String,
    val gunes: String,
    val ogle: String,
    val ikindi: String,
    val aksam: String,
    val yatsi: String
) {
    fun timeFor(key: String): String = when (key) {
        "imsak" -> imsak
        "gunes" -> gunes
        "ogle" -> ogle
        "ikindi" -> ikindi
        "aksam" -> aksam
        "yatsi" -> yatsi
        else -> imsak
    }
}

data class NativeDndRule(
    val prayerKey: String,
    val enabled: Boolean,
    val minutes: Int
)

data class NativeDailyLog(
    val dateIso: String,
    val sabah: Int,
    val ogle: Int,
    val ikindi: Int,
    val aksam: Int,
    val yatsi: Int
) {
    fun isDone(key: String): Boolean = when (key) {
        "sabah" -> sabah == 1
        "ogle" -> ogle == 1
        "ikindi" -> ikindi == 1
        "aksam" -> aksam == 1
        "yatsi" -> yatsi == 1
        else -> false
    }

    fun completedCount(): Int = sabah + ogle + ikindi + aksam + yatsi
}

object EzanDbReader {
    val DAILY_ORDER = listOf("sabah", "ogle", "ikindi", "aksam", "yatsi")
    val PRAYER_ORDER = listOf("imsak", "gunes", "ogle", "ikindi", "aksam", "yatsi")
    val PRAYER_LABELS = mapOf(
        "imsak" to "İmsak",
        "gunes" to "Güneş",
        "ogle" to "Öğle",
        "ikindi" to "İkindi",
        "aksam" to "Akşam",
        "yatsi" to "Yatsı"
    )

    private fun openReadOnly(context: Context): SQLiteDatabase? {
        return try {
            val dbFile = File(context.filesDir, "SQLite/ezan_vakti.db")
            if (!dbFile.exists()) return null
            SQLiteDatabase.openDatabase(
                dbFile.absolutePath,
                null,
                SQLiteDatabase.OPEN_READONLY
            )
        } catch (_: Throwable) {
            null
        }
    }

    private fun openReadWrite(context: Context): SQLiteDatabase? {
        return try {
            val dbFile = File(context.filesDir, "SQLite/ezan_vakti.db")
            if (!dbFile.exists()) return null
            SQLiteDatabase.openDatabase(
                dbFile.absolutePath,
                null,
                SQLiteDatabase.OPEN_READWRITE
            )
        } catch (_: Throwable) {
            null
        }
    }

    fun formatIso(cal: Calendar): String {
        return String.format(
            Locale.US,
            "%04d-%02d-%02d",
            cal.get(Calendar.YEAR),
            cal.get(Calendar.MONTH) + 1,
            cal.get(Calendar.DAY_OF_MONTH)
        )
    }

    fun applyOffset(hhmm: String, offsetMinutes: Int): String {
        val parts = hhmm.trim().split(":")
        val h = parts.getOrNull(0)?.toIntOrNull() ?: 0
        val m = parts.getOrNull(1)?.take(2)?.toIntOrNull() ?: 0
        var total = (h * 60 + m + offsetMinutes) % 1440
        if (total < 0) total += 1440
        return String.format(Locale.US, "%02d:%02d", total / 60, total % 60)
    }

    fun buildCalendarAtTime(baseDay: Calendar, hhmm: String): Calendar {
        val parts = hhmm.trim().split(":")
        val h = parts.getOrNull(0)?.toIntOrNull() ?: 0
        val m = parts.getOrNull(1)?.take(2)?.toIntOrNull() ?: 0
        return (baseDay.clone() as Calendar).apply {
            set(Calendar.HOUR_OF_DAY, h)
            set(Calendar.MINUTE, m)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
    }

    fun getActiveLocation(context: Context): NativeLocation? {
        val db = openReadOnly(context) ?: return null
        return try {
            db.rawQuery(
                "SELECT id, name, district FROM locations WHERE is_active = 1 LIMIT 1",
                null
            ).use { cursor ->
                if (cursor.moveToFirst()) {
                    NativeLocation(
                        id = cursor.getLong(0),
                        name = cursor.getString(1) ?: "",
                        district = cursor.getString(2) ?: ""
                    )
                } else null
            }
        } catch (_: Throwable) {
            null
        } finally {
            try { db.close() } catch (_: Throwable) {}
        }
    }

    fun getMinuteOffset(context: Context): Int {
        val db = openReadOnly(context) ?: return 0
        return try {
            db.rawQuery(
                "SELECT value FROM app_settings WHERE key = 'minute_offset' LIMIT 1",
                null
            ).use { cursor ->
                if (cursor.moveToFirst()) cursor.getString(0)?.toIntOrNull() ?: 0 else 0
            }
        } catch (_: Throwable) {
            0
        } finally {
            try { db.close() } catch (_: Throwable) {}
        }
    }

    fun getPrayerDay(context: Context, locationId: Long, dateIso: String): NativePrayerDay? {
        val db = openReadOnly(context) ?: return null
        return try {
            db.rawQuery(
                """
                SELECT date_iso, hijri_date, imsak, gunes, ogle, ikindi, aksam, yatsi
                FROM prayer_times_cache
                WHERE location_id = ? AND date_iso = ?
                LIMIT 1
                """.trimIndent(),
                arrayOf(locationId.toString(), dateIso)
            ).use { cursor ->
                if (cursor.moveToFirst()) {
                    NativePrayerDay(
                        dateIso = cursor.getString(0) ?: dateIso,
                        hijriDate = cursor.getString(1) ?: "",
                        imsak = cursor.getString(2) ?: "00:00",
                        gunes = cursor.getString(3) ?: "00:00",
                        ogle = cursor.getString(4) ?: "00:00",
                        ikindi = cursor.getString(5) ?: "00:00",
                        aksam = cursor.getString(6) ?: "00:00",
                        yatsi = cursor.getString(7) ?: "00:00"
                    )
                } else null
            }
        } catch (_: Throwable) {
            null
        } finally {
            try { db.close() } catch (_: Throwable) {}
        }
    }

    fun getDndRules(context: Context): List<NativeDndRule> {
        val db = openReadOnly(context) ?: return emptyList()
        val list = mutableListOf<NativeDndRule>()
        return try {
            db.rawQuery(
                "SELECT prayer_key, auto_dnd_enabled, auto_dnd_minutes FROM alarm_rules",
                null
            ).use { cursor ->
                while (cursor.moveToNext()) {
                    list.add(
                        NativeDndRule(
                            prayerKey = cursor.getString(0) ?: "",
                            enabled = cursor.getInt(1) == 1,
                            minutes = cursor.getInt(2).coerceIn(5, 120)
                        )
                    )
                }
            }
            list
        } catch (_: Throwable) {
            emptyList()
        } finally {
            try { db.close() } catch (_: Throwable) {}
        }
    }

    fun getDailyLog(context: Context, dateIso: String): NativeDailyLog {
        val db = openReadOnly(context)
            ?: return NativeDailyLog(dateIso, 0, 0, 0, 0, 0)
        return try {
            db.rawQuery(
                "SELECT sabah, ogle, ikindi, aksam, yatsi FROM daily_prayer_logs WHERE date_iso = ? LIMIT 1",
                arrayOf(dateIso)
            ).use { cursor ->
                if (cursor.moveToFirst()) {
                    NativeDailyLog(
                        dateIso = dateIso,
                        sabah = cursor.getInt(0),
                        ogle = cursor.getInt(1),
                        ikindi = cursor.getInt(2),
                        aksam = cursor.getInt(3),
                        yatsi = cursor.getInt(4)
                    )
                } else {
                    NativeDailyLog(dateIso, 0, 0, 0, 0, 0)
                }
            }
        } catch (_: Throwable) {
            NativeDailyLog(dateIso, 0, 0, 0, 0, 0)
        } finally {
            try { db.close() } catch (_: Throwable) {}
        }
    }

    fun toggleDailyPrayer(context: Context, dateIso: String, prayerKey: String): NativeDailyLog {
        if (!DAILY_ORDER.contains(prayerKey)) {
            return getDailyLog(context, dateIso)
        }
        val db = openReadWrite(context) ?: return getDailyLog(context, dateIso)
        return try {
            val current = db.rawQuery(
                "SELECT sabah, ogle, ikindi, aksam, yatsi FROM daily_prayer_logs WHERE date_iso = ? LIMIT 1",
                arrayOf(dateIso)
            ).use { cursor ->
                if (cursor.moveToFirst()) {
                    NativeDailyLog(
                        dateIso = dateIso,
                        sabah = cursor.getInt(0),
                        ogle = cursor.getInt(1),
                        ikindi = cursor.getInt(2),
                        aksam = cursor.getInt(3),
                        yatsi = cursor.getInt(4)
                    )
                } else {
                    NativeDailyLog(dateIso, 0, 0, 0, 0, 0)
                }
            }

            val updated = NativeDailyLog(
                dateIso = dateIso,
                sabah = if (prayerKey == "sabah") (if (current.sabah == 1) 0 else 1) else current.sabah,
                ogle = if (prayerKey == "ogle") (if (current.ogle == 1) 0 else 1) else current.ogle,
                ikindi = if (prayerKey == "ikindi") (if (current.ikindi == 1) 0 else 1) else current.ikindi,
                aksam = if (prayerKey == "aksam") (if (current.aksam == 1) 0 else 1) else current.aksam,
                yatsi = if (prayerKey == "yatsi") (if (current.yatsi == 1) 0 else 1) else current.yatsi
            )

            db.execSQL(
                """
                INSERT INTO daily_prayer_logs (date_iso, sabah, ogle, ikindi, aksam, yatsi)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(date_iso) DO UPDATE SET
                    sabah = excluded.sabah,
                    ogle = excluded.ogle,
                    ikindi = excluded.ikindi,
                    aksam = excluded.aksam,
                    yatsi = excluded.yatsi
                """.trimIndent(),
                arrayOf(
                    updated.dateIso,
                    updated.sabah,
                    updated.ogle,
                    updated.ikindi,
                    updated.aksam,
                    updated.yatsi
                )
            )
            updated
        } catch (_: Throwable) {
            NativeDailyLog(dateIso, 0, 0, 0, 0, 0)
        } finally {
            try { db.close() } catch (_: Throwable) {}
        }
    }
}
`;

const EZAN_NATIVE_BRIDGE_KT = `package ${PACKAGE_NAME}.ezan

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import android.widget.RemoteViews
import ${PACKAGE_NAME}.MainActivity
import ${PACKAGE_NAME}.R
import java.util.Calendar

data class NextPrayerSnapshot(
    val nextKey: String,
    val nextLabel: String,
    val nextTimeText: String,
    val targetEpochMs: Long,
    val currentKey: String
)

object EzanNativeBridge {
    const val ACTION_WIDGET_REFRESH = "${PACKAGE_NAME}.ACTION_WIDGET_REFRESH"
    const val ACTION_TOGGLE_DAILY = "${PACKAGE_NAME}.ACTION_TOGGLE_DAILY"
    const val ACTION_DND_ON = "${PACKAGE_NAME}.ACTION_DND_ON"
    const val ACTION_DND_OFF = "${PACKAGE_NAME}.ACTION_DND_OFF"
    const val EXTRA_PRAYER_KEY = "prayer_key"
    const val EXTRA_DND_MINUTES = "dnd_minutes"

    private const val REQ_WIDGET_REFRESH = 41001
    private const val REQ_DND_BASE = 42000
    private const val REQ_DAILY_TOGGLE_BASE = 43001

    fun syncWidgetsAndDnd(context: Context) {
        try {
            updateAllWidgets(context)
            scheduleNextWidgetRefresh(context)
            scheduleDndAlarms(context)
        } catch (_: Throwable) {
        }
    }

    private fun resolveNextPrayer(
        today: NativePrayerDay,
        tomorrow: NativePrayerDay?,
        now: Calendar,
        offset: Int
    ): NextPrayerSnapshot {
        val nowMs = now.timeInMillis
        val tomorrowCal = (now.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, 1) }

        for (i in EzanDbReader.PRAYER_ORDER.indices) {
            val key = EzanDbReader.PRAYER_ORDER[i]
            val tStr = EzanDbReader.applyOffset(today.timeFor(key), offset)
            val dt = EzanDbReader.buildCalendarAtTime(now, tStr)
            if (dt.timeInMillis > nowMs) {
                val prevKey = if (i > 0) EzanDbReader.PRAYER_ORDER[i - 1] else "yatsi"
                return NextPrayerSnapshot(
                    nextKey = key,
                    nextLabel = EzanDbReader.PRAYER_LABELS[key] ?: key,
                    nextTimeText = tStr,
                    targetEpochMs = dt.timeInMillis,
                    currentKey = prevKey
                )
            }
        }

        val nextDay = tomorrow ?: today
        val imsakStr = EzanDbReader.applyOffset(nextDay.imsak, offset)
        val imsakDt = EzanDbReader.buildCalendarAtTime(tomorrowCal, imsakStr)
        return NextPrayerSnapshot(
            nextKey = "imsak",
            nextLabel = "İmsak",
            nextTimeText = imsakStr,
            targetEpochMs = imsakDt.timeInMillis,
            currentKey = "yatsi"
        )
    }

    private fun openAppIntent(context: Context): PendingIntent {
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        return PendingIntent.getActivity(
            context,
            40001,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun updateAllWidgets(context: Context) {
        val mgr = AppWidgetManager.getInstance(context)
        val compactIds = mgr.getAppWidgetIds(
            ComponentName(context, CompactPrayerWidgetProvider::class.java)
        )
        val detailedIds = mgr.getAppWidgetIds(
            ComponentName(context, DetailedPrayerWidgetProvider::class.java)
        )
        if (compactIds.isEmpty() && detailedIds.isEmpty()) return

        val loc = EzanDbReader.getActiveLocation(context)
        val offset = EzanDbReader.getMinuteOffset(context)
        val now = Calendar.getInstance()
        val tomorrow = (now.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, 1) }

        val todayDay = loc?.let { EzanDbReader.getPrayerDay(context, it.id, EzanDbReader.formatIso(now)) }
        val tomorrowDay = loc?.let { EzanDbReader.getPrayerDay(context, it.id, EzanDbReader.formatIso(tomorrow)) }
        val snapshot = todayDay?.let { resolveNextPrayer(it, tomorrowDay, now, offset) }
        val launchPi = openAppIntent(context)

        for (widgetId in compactIds) {
            val rv = RemoteViews(context.packageName, R.layout.widget_compact_4x1)
            rv.setOnClickPendingIntent(R.id.widget_compact_root, launchPi)
            rv.setTextViewText(R.id.widget_location, loc?.displayLabel() ?: "Ezan Vakti")
            if (snapshot != null) {
                rv.setTextViewText(
                    R.id.widget_next_label,
                    "\${snapshot.nextLabel} • \${snapshot.nextTimeText}"
                )
                val remaining = (snapshot.targetEpochMs - System.currentTimeMillis()).coerceAtLeast(1000L)
                val base = SystemClock.elapsedRealtime() + remaining
                rv.setChronometer(R.id.widget_countdown, base, null, true)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    rv.setChronometerCountDown(R.id.widget_countdown, true)
                }
            } else {
                rv.setTextViewText(R.id.widget_next_label, "Uygulamayı açın")
                rv.setChronometer(R.id.widget_countdown, SystemClock.elapsedRealtime(), "--:--", false)
            }
            mgr.updateAppWidget(widgetId, rv)
        }

        for (widgetId in detailedIds) {
            val rv = RemoteViews(context.packageName, R.layout.widget_detailed_4x2)
            rv.setOnClickPendingIntent(R.id.widget_detailed_root, launchPi)
            rv.setTextViewText(R.id.widget_d_location, loc?.displayLabel() ?: "Ezan Vakti")
            rv.setTextViewText(R.id.widget_d_hijri, todayDay?.hijriDate ?: "")

            if (todayDay != null && snapshot != null) {
                rv.setTextViewText(
                    R.id.widget_d_next_title,
                    "Sıradaki: \${snapshot.nextLabel} (\${snapshot.nextTimeText})"
                )
                val remaining = (snapshot.targetEpochMs - System.currentTimeMillis()).coerceAtLeast(1000L)
                val base = SystemClock.elapsedRealtime() + remaining
                rv.setChronometer(R.id.widget_d_countdown, base, null, true)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    rv.setChronometerCountDown(R.id.widget_d_countdown, true)
                }

                val mapIds = listOf(
                    Triple("imsak", R.id.w_time_imsak, R.id.w_lbl_imsak),
                    Triple("gunes", R.id.w_time_gunes, R.id.w_lbl_gunes),
                    Triple("ogle", R.id.w_time_ogle, R.id.w_lbl_ogle),
                    Triple("ikindi", R.id.w_time_ikindi, R.id.w_lbl_ikindi),
                    Triple("aksam", R.id.w_time_aksam, R.id.w_lbl_aksam),
                    Triple("yatsi", R.id.w_time_yatsi, R.id.w_lbl_yatsi)
                )
                val accent = 0xFFD4A853.toInt()
                val emerald = 0xFF2E8B6E.toInt()
                val white = 0xFFF2F5F7.toInt()
                val muted = 0xFFA8B7C4.toInt()

                for ((key, timeId, lblId) in mapIds) {
                    rv.setTextViewText(timeId, EzanDbReader.applyOffset(todayDay.timeFor(key), offset))
                    val isCurrent = snapshot.currentKey == key
                    val isNext = snapshot.nextKey == key
                    rv.setTextColor(timeId, when {
                        isCurrent -> accent
                        isNext -> emerald
                        else -> white
                    })
                    rv.setTextColor(lblId, if (isCurrent) accent else muted)
                }
            } else {
                rv.setTextViewText(R.id.widget_d_next_title, "Vakitleri yüklemek için uygulamayı açın")
                rv.setChronometer(R.id.widget_d_countdown, SystemClock.elapsedRealtime(), "--:--", false)
            }
            mgr.updateAppWidget(widgetId, rv)
        }

        updateDailyTrackerWidgets(context)
    }

    fun updateDailyTrackerWidgets(context: Context) {
        val mgr = AppWidgetManager.getInstance(context)
        val ids = mgr.getAppWidgetIds(
            ComponentName(context, DailyTrackerWidgetProvider::class.java)
        )
        if (ids.isEmpty()) return

        val todayIso = EzanDbReader.formatIso(Calendar.getInstance())
        val log = EzanDbReader.getDailyLog(context, todayIso)
        val launchPi = openAppIntent(context)
        val doneCount = log.completedCount()

        val doneText = 0xFFFFFFFF.toInt()
        val idleLabel = 0xFFA8B7C4.toInt()
        val idleIcon = 0xFF6E8090.toInt()

        val cells = listOf(
            Triple("sabah", R.id.w_daily_sabah, Pair(R.id.w_daily_sabah_lbl, R.id.w_daily_sabah_chk)),
            Triple("ogle", R.id.w_daily_ogle, Pair(R.id.w_daily_ogle_lbl, R.id.w_daily_ogle_chk)),
            Triple("ikindi", R.id.w_daily_ikindi, Pair(R.id.w_daily_ikindi_lbl, R.id.w_daily_ikindi_chk)),
            Triple("aksam", R.id.w_daily_aksam, Pair(R.id.w_daily_aksam_lbl, R.id.w_daily_aksam_chk)),
            Triple("yatsi", R.id.w_daily_yatsi, Pair(R.id.w_daily_yatsi_lbl, R.id.w_daily_yatsi_chk))
        )

        for (widgetId in ids) {
            val rv = RemoteViews(context.packageName, R.layout.widget_daily_tracker_4x1)
            rv.setOnClickPendingIntent(R.id.w_daily_header, launchPi)
            rv.setTextViewText(R.id.w_daily_count, "\$doneCount/5")
            rv.setTextColor(
                R.id.w_daily_count,
                if (doneCount == 5) 0xFF2E8B6E.toInt() else 0xFFD4A853.toInt()
            )

            cells.forEachIndexed { idx, (key, containerId, textIds) ->
                val (lblId, chkId) = textIds
                val done = log.isDone(key)
                rv.setInt(
                    containerId,
                    "setBackgroundResource",
                    if (done) R.drawable.widget_pill_done else R.drawable.widget_pill_idle
                )
                rv.setTextViewText(chkId, if (done) "✓" else "○")
                rv.setTextColor(lblId, if (done) doneText else idleLabel)
                rv.setTextColor(chkId, if (done) doneText else idleIcon)

                val toggleIntent = Intent(context, DailyTrackerWidgetProvider::class.java).apply {
                    action = ACTION_TOGGLE_DAILY
                    putExtra(EXTRA_PRAYER_KEY, key)
                }
                val togglePi = PendingIntent.getBroadcast(
                    context,
                    REQ_DAILY_TOGGLE_BASE + idx,
                    toggleIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                rv.setOnClickPendingIntent(containerId, togglePi)
            }

            mgr.updateAppWidget(widgetId, rv)
        }
    }

    private fun scheduleExact(am: AlarmManager, triggerAtMs: Long, pi: PendingIntent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (am.canScheduleExactAlarms()) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
            }
        } else {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
        }
    }

    fun scheduleNextWidgetRefresh(context: Context) {
        val loc = EzanDbReader.getActiveLocation(context) ?: return
        val offset = EzanDbReader.getMinuteOffset(context)
        val now = Calendar.getInstance()
        val tomorrow = (now.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, 1) }
        val todayDay = EzanDbReader.getPrayerDay(context, loc.id, EzanDbReader.formatIso(now)) ?: return
        val tomorrowDay = EzanDbReader.getPrayerDay(context, loc.id, EzanDbReader.formatIso(tomorrow))
        val snapshot = resolveNextPrayer(todayDay, tomorrowDay, now, offset)

        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, EzanBootReceiver::class.java).apply {
            action = ACTION_WIDGET_REFRESH
        }
        val pi = PendingIntent.getBroadcast(
            context,
            REQ_WIDGET_REFRESH,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        scheduleExact(am, snapshot.targetEpochMs + 2500L, pi)
    }

    fun scheduleDndAlarms(context: Context) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val rules = EzanDbReader.getDndRules(context)

        // Cancel existing DND alarms first
        for (i in 0 until 24) {
            val cancelIntent = Intent(context, AutoDndReceiver::class.java)
            val existing = PendingIntent.getBroadcast(
                context,
                REQ_DND_BASE + i,
                cancelIntent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (existing != null) {
                am.cancel(existing)
                existing.cancel()
            }
        }

        val loc = EzanDbReader.getActiveLocation(context) ?: return
        val offset = EzanDbReader.getMinuteOffset(context)
        val now = Calendar.getInstance()
        val nowMs = now.timeInMillis
        val activeRules = rules.filter { it.enabled }.associateBy { it.prayerKey }
        if (activeRules.isEmpty()) return

        var slot = 0
        for (dayOffset in 0..1) {
            val dayCal = (now.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, dayOffset) }
            val dayData = EzanDbReader.getPrayerDay(context, loc.id, EzanDbReader.formatIso(dayCal)) ?: continue

            for (key in EzanDbReader.PRAYER_ORDER) {
                val rule = activeRules[key] ?: continue
                if (slot >= 22) return

                val tStr = EzanDbReader.applyOffset(dayData.timeFor(key), offset)
                val startMs = EzanDbReader.buildCalendarAtTime(dayCal, tStr).timeInMillis
                val endMs = startMs + rule.minutes * 60_000L

                if (startMs > nowMs + 5_000L) {
                    val onIntent = Intent(context, AutoDndReceiver::class.java).apply {
                        action = ACTION_DND_ON
                        putExtra(EXTRA_PRAYER_KEY, key)
                        putExtra(EXTRA_DND_MINUTES, rule.minutes)
                    }
                    val onPi = PendingIntent.getBroadcast(
                        context,
                        REQ_DND_BASE + slot++,
                        onIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                    )
                    scheduleExact(am, startMs, onPi)

                    val offIntent = Intent(context, AutoDndReceiver::class.java).apply {
                        action = ACTION_DND_OFF
                        putExtra(EXTRA_PRAYER_KEY, key)
                    }
                    val offPi = PendingIntent.getBroadcast(
                        context,
                        REQ_DND_BASE + slot++,
                        offIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                    )
                    scheduleExact(am, endMs, offPi)
                }
            }
        }
    }
}
`;

const COMPACT_PROVIDER_KT = `package ${PACKAGE_NAME}.ezan

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context

class CompactPrayerWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        EzanNativeBridge.updateAllWidgets(context)
        EzanNativeBridge.scheduleNextWidgetRefresh(context)
    }

    override fun onEnabled(context: Context) {
        EzanNativeBridge.syncWidgetsAndDnd(context)
    }
}
`;

const DETAILED_PROVIDER_KT = `package ${PACKAGE_NAME}.ezan

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context

class DetailedPrayerWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        EzanNativeBridge.updateAllWidgets(context)
        EzanNativeBridge.scheduleNextWidgetRefresh(context)
    }

    override fun onEnabled(context: Context) {
        EzanNativeBridge.syncWidgetsAndDnd(context)
    }
}
`;

const DAILY_TRACKER_PROVIDER_KT = `package ${PACKAGE_NAME}.ezan

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import java.util.Calendar

class DailyTrackerWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        EzanNativeBridge.updateDailyTrackerWidgets(context)
    }

    override fun onEnabled(context: Context) {
        EzanNativeBridge.updateDailyTrackerWidgets(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == EzanNativeBridge.ACTION_TOGGLE_DAILY) {
            val prayerKey = intent.getStringExtra(EzanNativeBridge.EXTRA_PRAYER_KEY)
            if (!prayerKey.isNullOrBlank()) {
                val todayIso = EzanDbReader.formatIso(Calendar.getInstance())
                EzanDbReader.toggleDailyPrayer(context, todayIso, prayerKey)
                EzanNativeBridge.updateDailyTrackerWidgets(context)
            }
            return
        }
        super.onReceive(context, intent)
    }
}
`;

const AUTO_DND_RECEIVER_KT = `package ${PACKAGE_NAME}.ezan

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class AutoDndReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        try {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (!nm.isNotificationPolicyAccessGranted) return

            when (intent.action) {
                EzanNativeBridge.ACTION_DND_ON -> {
                    nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY)
                }
                EzanNativeBridge.ACTION_DND_OFF -> {
                    nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL)
                }
            }
        } catch (_: Throwable) {
        }
    }
}
`;

const BOOT_RECEIVER_KT = `package ${PACKAGE_NAME}.ezan

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class EzanBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        EzanNativeBridge.syncWidgetsAndDnd(context)
    }
}
`;

const WIDGET_BG_DARK_XML = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#151E26" />
    <corners android:radius="20dp" />
    <stroke android:width="1dp" android:color="#22303C" />
</shape>
`;

const WIDGET_PILL_ACCENT_XML = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#26D4A853" />
    <corners android:radius="10dp" />
</shape>
`;

const WIDGET_PILL_DONE_XML = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#2E8B6E" />
    <corners android:radius="10dp" />
</shape>
`;

const WIDGET_PILL_IDLE_XML = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#1C2732" />
    <corners android:radius="10dp" />
    <stroke android:width="1dp" android:color="#2A3A48" />
</shape>
`;

const LAYOUT_COMPACT_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_compact_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg_dark"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingLeft="16dp"
    android:paddingRight="16dp"
    android:paddingTop="10dp"
    android:paddingBottom="10dp">

    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_weight="1"
        android:orientation="vertical">

        <TextView
            android:id="@+id/widget_location"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:ellipsize="end"
            android:maxLines="1"
            android:text="Ezan Vakti"
            android:textColor="#A8B7C4"
            android:textSize="11sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/widget_next_label"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="2dp"
            android:ellipsize="end"
            android:maxLines="1"
            android:text="Sıradaki vakit"
            android:textColor="#F2F5F7"
            android:textSize="15sp"
            android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:background="@drawable/widget_pill_accent"
        android:paddingLeft="12dp"
        android:paddingRight="12dp"
        android:paddingTop="6dp"
        android:paddingBottom="6dp">

        <Chronometer
            android:id="@+id/widget_countdown"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:countDown="true"
            android:fontFamily="monospace"
            android:textColor="#D4A853"
            android:textSize="18sp"
            android:textStyle="bold" />
    </LinearLayout>
</LinearLayout>
`;

const LAYOUT_DETAILED_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_detailed_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg_dark"
    android:orientation="vertical"
    android:padding="14dp">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal">

        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:orientation="vertical">

            <TextView
                android:id="@+id/widget_d_location"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:ellipsize="end"
                android:maxLines="1"
                android:text="Ezan Vakti"
                android:textColor="#F2F5F7"
                android:textSize="13sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/widget_d_hijri"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:ellipsize="end"
                android:maxLines="1"
                android:text=""
                android:textColor="#A8B7C4"
                android:textSize="11sp" />
        </LinearLayout>

        <Chronometer
            android:id="@+id/widget_d_countdown"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:background="@drawable/widget_pill_accent"
            android:countDown="true"
            android:fontFamily="monospace"
            android:paddingLeft="10dp"
            android:paddingRight="10dp"
            android:paddingTop="4dp"
            android:paddingBottom="4dp"
            android:textColor="#D4A853"
            android:textSize="16sp"
            android:textStyle="bold" />
    </LinearLayout>

    <TextView
        android:id="@+id/widget_d_next_title"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="6dp"
        android:layout_marginBottom="10dp"
        android:text="Sıradaki vakit"
        android:textColor="#2E8B6E"
        android:textSize="12sp"
        android:textStyle="bold" />

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="horizontal">

        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
            <TextView android:id="@+id/w_lbl_imsak" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="İMS" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_time_imsak" android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginTop="2dp" android:text="--:--" android:textColor="#F2F5F7" android:textSize="13sp" android:textStyle="bold" />
        </LinearLayout>

        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
            <TextView android:id="@+id/w_lbl_gunes" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="GÜN" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_time_gunes" android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginTop="2dp" android:text="--:--" android:textColor="#F2F5F7" android:textSize="13sp" android:textStyle="bold" />
        </LinearLayout>

        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
            <TextView android:id="@+id/w_lbl_ogle" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="ÖĞL" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_time_ogle" android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginTop="2dp" android:text="--:--" android:textColor="#F2F5F7" android:textSize="13sp" android:textStyle="bold" />
        </LinearLayout>

        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
            <TextView android:id="@+id/w_lbl_ikindi" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="İKN" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_time_ikindi" android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginTop="2dp" android:text="--:--" android:textColor="#F2F5F7" android:textSize="13sp" android:textStyle="bold" />
        </LinearLayout>

        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
            <TextView android:id="@+id/w_lbl_aksam" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="AKŞ" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_time_aksam" android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginTop="2dp" android:text="--:--" android:textColor="#F2F5F7" android:textSize="13sp" android:textStyle="bold" />
        </LinearLayout>

        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:orientation="vertical">
            <TextView android:id="@+id/w_lbl_yatsi" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="YAT" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_time_yatsi" android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginTop="2dp" android:text="--:--" android:textColor="#F2F5F7" android:textSize="13sp" android:textStyle="bold" />
        </LinearLayout>
    </LinearLayout>
</LinearLayout>
`;

const WIDGET_INFO_4X1_XML = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="56dp"
    android:targetCellWidth="4"
    android:targetCellHeight="1"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_compact_4x1"
    android:resizeMode="horizontal"
    android:widgetCategory="home_screen" />
`;

const WIDGET_INFO_4X2_XML = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_detailed_4x2"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
`;

const LAYOUT_DAILY_TRACKER_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_daily_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg_dark"
    android:orientation="vertical"
    android:gravity="center_vertical"
    android:paddingLeft="12dp"
    android:paddingRight="12dp"
    android:paddingTop="8dp"
    android:paddingBottom="8dp">

    <LinearLayout
        android:id="@+id/w_daily_header"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:layout_marginBottom="6dp">

        <TextView
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:text="Günlük Namaz Takibi"
            android:textColor="#A8B7C4"
            android:textSize="11sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/w_daily_count"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="0/5"
            android:fontFamily="monospace"
            android:textColor="#D4A853"
            android:textSize="12sp"
            android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="horizontal">

        <LinearLayout android:id="@+id/w_daily_sabah" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginRight="4dp" android:background="@drawable/widget_pill_idle" android:gravity="center" android:orientation="vertical" android:paddingTop="5dp" android:paddingBottom="5dp">
            <TextView android:id="@+id/w_daily_sabah_lbl" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="SAB" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_daily_sabah_chk" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="○" android:textColor="#6E8090" android:textSize="12sp" android:textStyle="bold" />
        </LinearLayout>

        <LinearLayout android:id="@+id/w_daily_ogle" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginRight="4dp" android:background="@drawable/widget_pill_idle" android:gravity="center" android:orientation="vertical" android:paddingTop="5dp" android:paddingBottom="5dp">
            <TextView android:id="@+id/w_daily_ogle_lbl" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="ÖĞL" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_daily_ogle_chk" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="○" android:textColor="#6E8090" android:textSize="12sp" android:textStyle="bold" />
        </LinearLayout>

        <LinearLayout android:id="@+id/w_daily_ikindi" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginRight="4dp" android:background="@drawable/widget_pill_idle" android:gravity="center" android:orientation="vertical" android:paddingTop="5dp" android:paddingBottom="5dp">
            <TextView android:id="@+id/w_daily_ikindi_lbl" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="İKN" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_daily_ikindi_chk" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="○" android:textColor="#6E8090" android:textSize="12sp" android:textStyle="bold" />
        </LinearLayout>

        <LinearLayout android:id="@+id/w_daily_aksam" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginRight="4dp" android:background="@drawable/widget_pill_idle" android:gravity="center" android:orientation="vertical" android:paddingTop="5dp" android:paddingBottom="5dp">
            <TextView android:id="@+id/w_daily_aksam_lbl" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="AKŞ" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_daily_aksam_chk" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="○" android:textColor="#6E8090" android:textSize="12sp" android:textStyle="bold" />
        </LinearLayout>

        <LinearLayout android:id="@+id/w_daily_yatsi" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:background="@drawable/widget_pill_idle" android:gravity="center" android:orientation="vertical" android:paddingTop="5dp" android:paddingBottom="5dp">
            <TextView android:id="@+id/w_daily_yatsi_lbl" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="YAT" android:textColor="#A8B7C4" android:textSize="10sp" android:textStyle="bold" />
            <TextView android:id="@+id/w_daily_yatsi_chk" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="○" android:textColor="#6E8090" android:textSize="12sp" android:textStyle="bold" />
        </LinearLayout>
    </LinearLayout>
</LinearLayout>
`;

const WIDGET_INFO_DAILY_4X1_XML = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="56dp"
    android:targetCellWidth="4"
    android:targetCellHeight="1"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_daily_tracker_4x1"
    android:resizeMode="horizontal"
    android:widgetCategory="home_screen" />
`;

function writeFileEnsureDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function withEzanNativeFiles(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const mainRoot = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main');
      const ktDir = path.join(mainRoot, ...KOTLIN_SUBDIR);

      writeFileEnsureDir(path.join(ktDir, 'EzanDbReader.kt'), EZAN_DB_READER_KT);
      writeFileEnsureDir(path.join(ktDir, 'EzanNativeBridge.kt'), EZAN_NATIVE_BRIDGE_KT);
      writeFileEnsureDir(
        path.join(ktDir, 'CompactPrayerWidgetProvider.kt'),
        COMPACT_PROVIDER_KT
      );
      writeFileEnsureDir(
        path.join(ktDir, 'DetailedPrayerWidgetProvider.kt'),
        DETAILED_PROVIDER_KT
      );
      writeFileEnsureDir(
        path.join(ktDir, 'DailyTrackerWidgetProvider.kt'),
        DAILY_TRACKER_PROVIDER_KT
      );
      writeFileEnsureDir(path.join(ktDir, 'AutoDndReceiver.kt'), AUTO_DND_RECEIVER_KT);
      writeFileEnsureDir(path.join(ktDir, 'EzanBootReceiver.kt'), BOOT_RECEIVER_KT);

      const resDir = path.join(mainRoot, 'res');
      writeFileEnsureDir(path.join(resDir, 'drawable', 'widget_bg_dark.xml'), WIDGET_BG_DARK_XML);
      writeFileEnsureDir(
        path.join(resDir, 'drawable', 'widget_pill_accent.xml'),
        WIDGET_PILL_ACCENT_XML
      );
      writeFileEnsureDir(
        path.join(resDir, 'drawable', 'widget_pill_done.xml'),
        WIDGET_PILL_DONE_XML
      );
      writeFileEnsureDir(
        path.join(resDir, 'drawable', 'widget_pill_idle.xml'),
        WIDGET_PILL_IDLE_XML
      );
      writeFileEnsureDir(
        path.join(resDir, 'layout', 'widget_compact_4x1.xml'),
        LAYOUT_COMPACT_XML
      );
      writeFileEnsureDir(
        path.join(resDir, 'layout', 'widget_detailed_4x2.xml'),
        LAYOUT_DETAILED_XML
      );
      writeFileEnsureDir(
        path.join(resDir, 'layout', 'widget_daily_tracker_4x1.xml'),
        LAYOUT_DAILY_TRACKER_XML
      );
      writeFileEnsureDir(path.join(resDir, 'xml', 'widget_info_4x1.xml'), WIDGET_INFO_4X1_XML);
      writeFileEnsureDir(path.join(resDir, 'xml', 'widget_info_4x2.xml'), WIDGET_INFO_4X2_XML);
      writeFileEnsureDir(
        path.join(resDir, 'xml', 'widget_info_daily_4x1.xml'),
        WIDGET_INFO_DAILY_4X1_XML
      );

      return modConfig;
    },
  ]);
}

function upsertReceiver(app, receiverObj) {
  if (!Array.isArray(app.receiver)) {
    app.receiver = [];
  }
  const targetName = receiverObj.$['android:name'];
  app.receiver = app.receiver.filter((r) => r?.$?.['android:name'] !== targetName);
  app.receiver.push(receiverObj);
}

function withEzanManifestReceivers(config) {
  return withAndroidManifest(config, (modConfig) => {
    const app = modConfig.modResults.manifest.application?.[0];
    if (!app) return modConfig;

    upsertReceiver(app, {
      $: {
        'android:name': '.ezan.CompactPrayerWidgetProvider',
        'android:exported': 'true',
        'android:label': 'Ezan Vakti (4x1)',
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }],
        },
      ],
      'meta-data': [
        {
          $: {
            'android:name': 'android.appwidget.provider',
            'android:resource': '@xml/widget_info_4x1',
          },
        },
      ],
    });

    upsertReceiver(app, {
      $: {
        'android:name': '.ezan.DetailedPrayerWidgetProvider',
        'android:exported': 'true',
        'android:label': 'Ezan Vakti (4x2)',
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }],
        },
      ],
      'meta-data': [
        {
          $: {
            'android:name': 'android.appwidget.provider',
            'android:resource': '@xml/widget_info_4x2',
          },
        },
      ],
    });

    upsertReceiver(app, {
      $: {
        'android:name': '.ezan.DailyTrackerWidgetProvider',
        'android:exported': 'true',
        'android:label': 'Ezan Vakti - Günlük Takip (4x1)',
      },
      'intent-filter': [
        {
          action: [
            { $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } },
            { $: { 'android:name': `${PACKAGE_NAME}.ACTION_TOGGLE_DAILY` } },
          ],
        },
      ],
      'meta-data': [
        {
          $: {
            'android:name': 'android.appwidget.provider',
            'android:resource': '@xml/widget_info_daily_4x1',
          },
        },
      ],
    });

    upsertReceiver(app, {
      $: {
        'android:name': '.ezan.AutoDndReceiver',
        'android:exported': 'false',
      },
    });

    upsertReceiver(app, {
      $: {
        'android:name': '.ezan.EzanBootReceiver',
        'android:exported': 'true',
      },
      'intent-filter': [
        {
          action: [
            { $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } },
            { $: { 'android:name': 'android.intent.action.TIME_SET' } },
            { $: { 'android:name': 'android.intent.action.TIMEZONE_CHANGED' } },
            { $: { 'android:name': 'android.intent.action.DATE_CHANGED' } },
            { $: { 'android:name': `${PACKAGE_NAME}.ACTION_WIDGET_REFRESH` } },
          ],
        },
      ],
    });

    return modConfig;
  });
}

function withEzanMainActivityHook(config) {
  return withMainActivity(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    if (contents.includes('EzanNativeBridge.syncWidgetsAndDnd')) {
      return modConfig;
    }

    const importLine = `import ${PACKAGE_NAME}.ezan.EzanNativeBridge`;
    if (!contents.includes(importLine)) {
      contents = contents.replace(
        /(package\s+[\w.]+)/,
        `$1\n\n${importLine}`
      );
    }

    const onStopSnippet = `
  override fun onStop() {
    super.onStop()
    EzanNativeBridge.syncWidgetsAndDnd(applicationContext)
  }
`;
    const lastBrace = contents.lastIndexOf('}');
    if (lastBrace !== -1) {
      contents = contents.slice(0, lastBrace) + onStopSnippet + '}\n';
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

function withEzanNativeFeatures(config) {
  let out = config;
  out = withEzanNativeFiles(out);
  out = withEzanManifestReceivers(out);
  out = withEzanMainActivityHook(out);
  return out;
}

module.exports = withEzanNativeFeatures;
