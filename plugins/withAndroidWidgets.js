const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo-config-plugins');

const PACKAGE_NAME = 'com.mornix.app';
const WIDGET_PKG = `${PACKAGE_NAME}.widget`;
const ALARM_PKG = `${PACKAGE_NAME}.alarm`;

const WIDGET_STRINGS = [
  {
    name: 'mornix_widget_clock_desc',
    value: 'Live Mornix clock, next alarm countdown, weather, streak & quick actions.',
  },
  {
    name: 'mornix_widget_quick_desc',
    value: 'Compact Liquid Glass dock with live clock and customizable action button.',
  },
  {
    name: 'mornix_widget_weather_desc',
    value: '2x2 Liquid Glass widget showing live weather, streak, and next alarm.',
  },
  {
    name: 'mornix_widget_actions_desc',
    value: 'Real 1-tap home screen controls: Focus, instant 20m Power Nap, and + Alarm.',
  },
  {
    name: 'mornix_widget_streak_desc',
    value: '2x2 Wake-Up Streak, on-time rate, active alarms & next ring countdown.',
  },
];

// Shared Kotlin helper so all 5 widgets stay in sync with user customization & real data.
const WIDGET_HELPER_KT = `package ${WIDGET_PKG}

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.widget.RemoteViews
import ${PACKAGE_NAME}.R

object MornixWidgetHelper {
  const val PREFS_NAME = "mornix_widget_prefs"

  fun getBgDrawable(context: Context): Int {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    return when (prefs.getString("bg_theme", "obsidian")) {
      "aurora" -> R.drawable.mornix_widget_bg_aurora
      "sunset" -> R.drawable.mornix_widget_bg_sunset
      "emerald" -> R.drawable.mornix_widget_bg_emerald
      "midnight" -> R.drawable.mornix_widget_bg_midnight
      else -> R.drawable.mornix_widget_glass_bg
    }
  }

  fun getAccentColor(context: Context, fallback: Int = Color.parseColor("#5B9DFF")): Int {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val hex = prefs.getString("accent_hex", null)?.trim()
    return try {
      if (!hex.isNullOrEmpty()) Color.parseColor(hex) else fallback
    } catch (_: Exception) {
      fallback
    }
  }

  fun openRoutePendingIntent(context: Context, routeUri: String, requestCode: Int): PendingIntent {
    val deepIntent = Intent(Intent.ACTION_VIEW, Uri.parse(routeUri)).apply {
      setPackage(context.packageName)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    val chosen = if (deepIntent.resolveActivity(context.packageManager) != null) {
      deepIntent
    } else {
      launchIntent ?: deepIntent
    }
    return PendingIntent.getActivity(
      context,
      requestCode,
      chosen,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  fun actionBroadcastPendingIntent(context: Context, action: String, requestCode: Int): PendingIntent {
    val intent = Intent(context, MornixWidgetActionReceiver::class.java).apply {
      this.action = action
    }
    return PendingIntent.getBroadcast(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  fun applyBg(context: Context, views: RemoteViews, rootId: Int) {
    try {
      views.setInt(rootId, "setBackgroundResource", getBgDrawable(context))
    } catch (_: Exception) {
    }
  }
}
`;

// Real home-screen broadcast receiver for buttons that work WITHOUT opening the app!
const ACTION_RECEIVER_KT = `package ${WIDGET_PKG}

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.Toast
import ${ALARM_PKG}.MornixAlarmReceiver
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MornixWidgetActionReceiver : BroadcastReceiver() {
  companion object {
    const val ACTION_NAP_20 = "com.mornix.app.widget.ACTION_NAP_20"
    const val ACTION_REFRESH = "com.mornix.app.widget.ACTION_REFRESH"
  }

  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      ACTION_NAP_20 -> {
        val triggerMs = System.currentTimeMillis() + 20 * 60_000L
        val alarmId = "widget_nap_\${System.currentTimeMillis()}"
        val receiverIntent = Intent(context, MornixAlarmReceiver::class.java).apply {
          putExtra("alarmId", alarmId)
          putExtra("label", "20m Power Nap")
          putExtra("soundRes", "mixkit_morning_clock_alarm_1003")
          putExtra("snoozeMinutes", 3)
          putExtra("hasChallenge", false)
        }
        val pi = PendingIntent.getBroadcast(
          context,
          alarmId.hashCode(),
          receiverIntent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
        if (am != null) {
          try {
            am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerMs, pi), pi)
          } catch (_: SecurityException) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMs, pi)
          }
          val fmt = SimpleDateFormat("h:mm a", Locale.getDefault()).format(Date(triggerMs))
          context.getSharedPreferences(MornixWidgetHelper.PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putLong("pending_nap_20_at", triggerMs)
            .putString("next_alarm_label", "$fmt · Power Nap")
            .putString("next_alarm_time", fmt)
            .putString("next_alarm_sub", "Power Nap · in 20m")
            .apply()
          refreshAll(context)
          Toast.makeText(context, "Power Nap set for $fmt", Toast.LENGTH_SHORT).show()
        }
      }
      ACTION_REFRESH -> {
        refreshAll(context)
        Toast.makeText(context, "Mornix widgets synced", Toast.LENGTH_SHORT).show()
      }
    }
  }

  private fun refreshAll(context: Context) {
    val mgr = AppWidgetManager.getInstance(context)
    val providers = listOf(
      MornixClockWidgetProvider::class.java,
      MornixQuickWidgetProvider::class.java,
      MornixWeatherWidgetProvider::class.java,
      MornixQuickActionsWidgetProvider::class.java,
      MornixStreakWidgetProvider::class.java
    )
    for (cls in providers) {
      val cn = ComponentName(context, cls)
      val ids = mgr.getAppWidgetIds(cn)
      if (ids != null && ids.isNotEmpty()) {
        val update = Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).apply {
          component = cn
          putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
        }
        context.sendBroadcast(update)
      }
    }
  }
}
`;

// 1) 4x2 Liquid Clock, Next Alarm, Weather, Streak & Quick Actions
const CLOCK_WIDGET_PROVIDER_KT = `package ${WIDGET_PKG}

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.view.View
import android.widget.RemoteViews
import ${PACKAGE_NAME}.R

class MornixClockWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, mgr: AppWidgetManager, ids: IntArray) {
    for (id in ids) updateWidget(context, mgr, id)
  }

  companion object {
    fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
      val views = RemoteViews(context.packageName, R.layout.mornix_widget_clock)
      val prefs = context.getSharedPreferences(MornixWidgetHelper.PREFS_NAME, Context.MODE_PRIVATE)
      val accent = MornixWidgetHelper.getAccentColor(context)

      MornixWidgetHelper.applyBg(context, views, R.id.mornix_widget_clock_root)

      val nextAlarm = prefs.getString("next_alarm_label", null)?.trim()
      val nextSub = prefs.getString("next_alarm_sub", null)?.trim()
      val showCountdown = prefs.getBoolean("show_countdown", true)
      val showWeather = prefs.getBoolean("show_weather", true)
      val showStreak = prefs.getBoolean("show_streak", true)

      val statusText = when {
        !nextAlarm.isNullOrEmpty() && showCountdown && !nextSub.isNullOrEmpty() -> "\u25CF $nextSub"
        !nextAlarm.isNullOrEmpty() -> "\u25CF $nextAlarm"
        else -> "\u25CF No alarm armed"
      }
      views.setTextViewText(R.id.mornix_widget_alarm_status, statusText)
      views.setTextColor(R.id.mornix_widget_alarm_status, accent)

      val temp = prefs.getString("weather_temp", "")?.trim() ?: ""
      if (showWeather && temp.isNotEmpty()) {
        views.setViewVisibility(R.id.mornix_widget_weather_pill, View.VISIBLE)
        val cond = prefs.getString("weather_condition", "")?.trim() ?: ""
        views.setTextViewText(
          R.id.mornix_widget_weather_pill,
          if (cond.isNotEmpty()) "$temp · $cond" else temp
        )
      } else {
        views.setViewVisibility(R.id.mornix_widget_weather_pill, View.GONE)
      }

      val streak = prefs.getString("streak_label", "")?.trim() ?: ""
      if (showStreak && streak.isNotEmpty()) {
        views.setViewVisibility(R.id.mornix_widget_streak_pill, View.VISIBLE)
        views.setTextViewText(R.id.mornix_widget_streak_pill, "\uD83D\uDD25 $streak")
      } else {
        views.setViewVisibility(R.id.mornix_widget_streak_pill, View.GONE)
      }

      views.setOnClickPendingIntent(
        R.id.mornix_widget_clock_root,
        MornixWidgetHelper.openRoutePendingIntent(context, "mornix://alarms", 4101)
      )
      views.setOnClickPendingIntent(
        R.id.mornix_widget_clock_add,
        MornixWidgetHelper.openRoutePendingIntent(context, "mornix://set-alarm", 4102)
      )
      views.setOnClickPendingIntent(
        R.id.mornix_widget_clock_nap,
        MornixWidgetHelper.actionBroadcastPendingIntent(
          context,
          MornixWidgetActionReceiver.ACTION_NAP_20,
          4103
        )
      )

      mgr.updateAppWidget(appWidgetId, views)
    }
  }
}
`;

// 2) 4x1 Compact Quick Dock with customizable button
const QUICK_WIDGET_PROVIDER_KT = `package ${WIDGET_PKG}

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.widget.RemoteViews
import ${PACKAGE_NAME}.R

class MornixQuickWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, mgr: AppWidgetManager, ids: IntArray) {
    for (id in ids) updateWidget(context, mgr, id)
  }

  companion object {
    fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
      val views = RemoteViews(context.packageName, R.layout.mornix_widget_quick)
      val prefs = context.getSharedPreferences(MornixWidgetHelper.PREFS_NAME, Context.MODE_PRIVATE)
      val accent = MornixWidgetHelper.getAccentColor(context)

      MornixWidgetHelper.applyBg(context, views, R.id.mornix_widget_quick_root)

      val actionLabel = prefs.getString("quick_action_label", "+ Alarm") ?: "+ Alarm"
      val actionUrl = prefs.getString("quick_action_url", "mornix://set-alarm") ?: "mornix://set-alarm"
      val activeCount = prefs.getInt("active_count", 0)
      val nextTime = prefs.getString("next_alarm_time", "")?.trim() ?: ""

      val subLine = when {
        nextTime.isNotEmpty() -> "Next $nextTime"
        activeCount > 0 -> "$activeCount active"
        else -> "Mornix Ready"
      }
      views.setTextViewText(R.id.mornix_widget_quick_sub, subLine)
      views.setTextColor(R.id.mornix_widget_quick_sub, accent)
      views.setTextViewText(R.id.mornix_widget_quick_add, actionLabel)

      views.setOnClickPendingIntent(
        R.id.mornix_widget_quick_root,
        MornixWidgetHelper.openRoutePendingIntent(context, "mornix://alarms", 4121)
      )

      val actionPending = if (actionUrl == "action://nap20") {
        MornixWidgetHelper.actionBroadcastPendingIntent(
          context,
          MornixWidgetActionReceiver.ACTION_NAP_20,
          4122
        )
      } else {
        MornixWidgetHelper.openRoutePendingIntent(context, actionUrl, 4123)
      }
      views.setOnClickPendingIntent(R.id.mornix_widget_quick_add, actionPending)

      mgr.updateAppWidget(appWidgetId, views)
    }
  }
}
`;

// 3) 2x2 Weather + Next Alarm
const WEATHER_WIDGET_PROVIDER_KT = `package ${WIDGET_PKG}

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.widget.RemoteViews
import ${PACKAGE_NAME}.R

class MornixWeatherWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, mgr: AppWidgetManager, ids: IntArray) {
    for (id in ids) updateWidget(context, mgr, id)
  }

  companion object {
    fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
      val views = RemoteViews(context.packageName, R.layout.mornix_widget_weather)
      val prefs = context.getSharedPreferences(MornixWidgetHelper.PREFS_NAME, Context.MODE_PRIVATE)
      val accent = MornixWidgetHelper.getAccentColor(context)

      MornixWidgetHelper.applyBg(context, views, R.id.mornix_ww_root)

      val temp = prefs.getString("weather_temp", "--°")?.ifEmpty { "--°" } ?: "--°"
      val cond = prefs.getString("weather_condition", "Tap to sync")?.ifEmpty { "Tap to sync" } ?: "Tap to sync"
      val city = prefs.getString("weather_city", "")?.trim() ?: ""
      val nextAlarm = prefs.getString("next_alarm_time", "")?.trim() ?: ""
      val streak = prefs.getString("streak_label", "Mornix")?.ifEmpty { "Mornix" } ?: "Mornix"

      views.setTextViewText(R.id.mornix_ww_temp, temp)
      views.setTextViewText(R.id.mornix_ww_cond, if (city.isNotEmpty()) "$cond · $city" else cond)
      views.setTextViewText(
        R.id.mornix_ww_alarm,
        if (nextAlarm.isNotEmpty()) "\u23F0 $nextAlarm" else "\u23F0 No alarm"
      )
      views.setTextViewText(R.id.mornix_ww_streak, "\uD83D\uDD25 $streak")
      views.setTextColor(R.id.mornix_ww_streak, accent)

      views.setOnClickPendingIntent(
        R.id.mornix_ww_root,
        MornixWidgetHelper.openRoutePendingIntent(context, "mornix://sleep", 4201)
      )
      mgr.updateAppWidget(appWidgetId, views)
    }
  }
}
`;

// 4) 4x1 Real Quick Actions Bar: Focus, Instant 20m Nap, + Alarm
const QUICK_ACTIONS_WIDGET_PROVIDER_KT = `package ${WIDGET_PKG}

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.widget.RemoteViews
import ${PACKAGE_NAME}.R

class MornixQuickActionsWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, mgr: AppWidgetManager, ids: IntArray) {
    for (id in ids) updateWidget(context, mgr, id)
  }

  companion object {
    fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
      val views = RemoteViews(context.packageName, R.layout.mornix_widget_actions)
      MornixWidgetHelper.applyBg(context, views, R.id.mornix_wa_root)

      views.setOnClickPendingIntent(
        R.id.mornix_wa_focus,
        MornixWidgetHelper.openRoutePendingIntent(context, "mornix://focus", 4301)
      )
      views.setOnClickPendingIntent(
        R.id.mornix_wa_nap,
        MornixWidgetHelper.actionBroadcastPendingIntent(
          context,
          MornixWidgetActionReceiver.ACTION_NAP_20,
          4302
        )
      )
      views.setOnClickPendingIntent(
        R.id.mornix_wa_alarm,
        MornixWidgetHelper.openRoutePendingIntent(context, "mornix://set-alarm", 4303)
      )
      mgr.updateAppWidget(appWidgetId, views)
    }
  }
}
`;

// 5) 2x2 Wake-Up Streak & Stats Card
const STREAK_WIDGET_PROVIDER_KT = `package ${WIDGET_PKG}

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.widget.RemoteViews
import ${PACKAGE_NAME}.R

class MornixStreakWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, mgr: AppWidgetManager, ids: IntArray) {
    for (id in ids) updateWidget(context, mgr, id)
  }

  companion object {
    fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
      val views = RemoteViews(context.packageName, R.layout.mornix_widget_streak)
      val prefs = context.getSharedPreferences(MornixWidgetHelper.PREFS_NAME, Context.MODE_PRIVATE)
      val accent = MornixWidgetHelper.getAccentColor(context)

      MornixWidgetHelper.applyBg(context, views, R.id.mornix_ws_root)

      val streak = prefs.getString("streak_label", "0d")?.ifEmpty { "0d" } ?: "0d"
      val onTime = prefs.getString("on_time_rate", "—")?.ifEmpty { "—" } ?: "—"
      val activeCount = prefs.getInt("active_count", 0)
      val nextTime = prefs.getString("next_alarm_time", "")?.trim() ?: ""

      views.setTextViewText(R.id.mornix_ws_value, streak.replace(" streak", ""))
      views.setTextColor(R.id.mornix_ws_value, accent)
      views.setTextViewText(R.id.mornix_ws_ontime, "$onTime on time")
      views.setTextViewText(
        R.id.mornix_ws_next,
        if (nextTime.isNotEmpty()) "\u23F0 $nextTime · $activeCount armed"
        else "$activeCount armed"
      )

      views.setOnClickPendingIntent(
        R.id.mornix_ws_root,
        MornixWidgetHelper.openRoutePendingIntent(context, "mornix://stats", 4401)
      )
      mgr.updateAppWidget(appWidgetId, views)
    }
  }
}
`;

function makeGlassBg(startColor, centerColor, endColor, rimColor = '#66FFFFFF') {
  return `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item>
    <shape android:shape="rectangle">
      <corners android:radius="28dp" />
      <gradient
        android:angle="270"
        android:startColor="${rimColor}"
        android:centerColor="#22C9D8FF"
        android:endColor="#12FFFFFF" />
    </shape>
  </item>
  <item android:top="1dp" android:left="1dp" android:right="1dp" android:bottom="1dp">
    <shape android:shape="rectangle">
      <corners android:radius="27dp" />
      <gradient
        android:angle="315"
        android:startColor="${startColor}"
        android:centerColor="${centerColor}"
        android:endColor="${endColor}" />
    </shape>
  </item>
  <item android:top="1dp" android:left="1dp" android:right="1dp" android:bottom="60dp">
    <shape android:shape="rectangle">
      <corners
        android:topLeftRadius="27dp"
        android:topRightRadius="27dp"
        android:bottomLeftRadius="0dp"
        android:bottomRightRadius="0dp" />
      <gradient
        android:angle="270"
        android:startColor="#29FFFFFF"
        android:endColor="#00FFFFFF" />
    </shape>
  </item>
</layer-list>
`;
}

const GLASS_BG_XML = makeGlassBg('#E8121622', '#E00C0F18', '#EB07090F');
const AURORA_BG_XML = makeGlassBg('#E8102044', '#E00A142E', '#EB070D20', '#7778B8FF');
const SUNSET_BG_XML = makeGlassBg('#E8331B12', '#E024120C', '#EB140A08', '#77FFB074');
const EMERALD_BG_XML = makeGlassBg('#E80E2B22', '#E0091E18', '#EB061310', '#7768E3B5');
const MIDNIGHT_BG_XML = makeGlassBg('#F0060608', '#EE030305', '#F4000000', '#44FFFFFF');

const QUICK_BG_XML = makeGlassBg('#E8111934', '#DE0B1022', '#EA090D1A');

const GLASS_PILL_XML = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"
  android:shape="rectangle">
  <corners android:radius="999dp" />
  <solid android:color="#24FFFFFF" />
  <stroke android:width="1dp" android:color="#40FFFFFF" />
</shape>
`;

const ACCENT_PILL_XML = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item>
    <shape android:shape="rectangle">
      <corners android:radius="999dp" />
      <gradient
        android:angle="270"
        android:startColor="#99CBE0FF"
        android:endColor="#444A6CF7" />
    </shape>
  </item>
  <item android:top="1dp" android:left="1dp" android:right="1dp" android:bottom="1dp">
    <shape android:shape="rectangle">
      <corners android:radius="999dp" />
      <gradient
        android:angle="0"
        android:startColor="#3B82F6"
        android:endColor="#0A84FF" />
    </shape>
  </item>
</layer-list>
`;

const CLOCK_LAYOUT_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:id="@+id/mornix_widget_clock_root"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:background="@drawable/mornix_widget_glass_bg"
  android:gravity="center_vertical"
  android:orientation="vertical"
  android:padding="16dp">

  <LinearLayout
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:orientation="horizontal"
    android:gravity="center_vertical">

    <TextClock
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:format12Hour="EEE, MMM d"
      android:format24Hour="EEE, MMM d"
      android:textColor="#B8FFFFFF"
      android:textSize="12sp"
      android:textStyle="bold" />

    <TextView
      android:layout_width="0dp"
      android:layout_height="wrap_content"
      android:layout_weight="1" />

    <TextView
      android:id="@+id/mornix_widget_weather_pill"
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:textColor="#FFFFFF"
      android:textSize="11sp"
      android:textStyle="bold"
      android:paddingHorizontal="8dp"
      android:paddingVertical="3dp"
      android:background="@drawable/mornix_widget_glass_pill"
      android:visibility="gone" />

    <TextView
      android:id="@+id/mornix_widget_streak_pill"
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:layout_marginStart="5dp"
      android:textColor="#FFD580"
      android:textSize="11sp"
      android:textStyle="bold"
      android:paddingHorizontal="8dp"
      android:paddingVertical="3dp"
      android:background="@drawable/mornix_widget_glass_pill"
      android:visibility="gone" />
  </LinearLayout>

  <TextClock
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:format12Hour="h:mm a"
    android:format24Hour="HH:mm"
    android:textColor="#FFFFFF"
    android:textSize="40sp"
    android:textStyle="bold"
    android:includeFontPadding="false"
    android:layout_marginTop="2dp" />

  <TextView
    android:id="@+id/mornix_widget_alarm_status"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="\u25CF No alarm armed"
    android:textColor="#5B9DFF"
    android:textSize="12.5sp"
    android:textStyle="bold"
    android:maxLines="1"
    android:ellipsize="end"
    android:layout_marginTop="2dp" />

  <LinearLayout
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:orientation="horizontal"
    android:layout_marginTop="10dp">

    <TextView
      android:id="@+id/mornix_widget_clock_add"
      android:layout_width="0dp"
      android:layout_height="34dp"
      android:layout_weight="1"
      android:gravity="center"
      android:text="+ Alarm"
      android:textColor="#FFFFFF"
      android:textSize="12sp"
      android:textStyle="bold"
      android:layout_marginEnd="6dp"
      android:background="@drawable/mornix_widget_accent_pill" />

    <TextView
      android:id="@+id/mornix_widget_clock_nap"
      android:layout_width="0dp"
      android:layout_height="34dp"
      android:layout_weight="1"
      android:gravity="center"
      android:text="20m Nap"
      android:textColor="#FFFFFF"
      android:textSize="12sp"
      android:textStyle="bold"
      android:background="@drawable/mornix_widget_glass_pill" />
  </LinearLayout>
</LinearLayout>
`;

const QUICK_LAYOUT_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:id="@+id/mornix_widget_quick_root"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:background="@drawable/mornix_widget_quick_bg"
  android:gravity="center_vertical"
  android:orientation="horizontal"
  android:paddingHorizontal="16dp"
  android:paddingVertical="10dp">

  <LinearLayout
    android:layout_width="0dp"
    android:layout_height="wrap_content"
    android:layout_weight="1"
    android:orientation="vertical">

    <TextClock
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:format12Hour="h:mm a"
      android:format24Hour="HH:mm"
      android:textColor="#FFFFFF"
      android:textSize="22sp"
      android:textStyle="bold"
      android:includeFontPadding="false" />

    <TextView
      android:id="@+id/mornix_widget_quick_sub"
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:text="Mornix Ready"
      android:textColor="#5B9DFF"
      android:textSize="11sp"
      android:textStyle="bold"
      android:maxLines="1"
      android:ellipsize="end" />
  </LinearLayout>

  <TextView
    android:id="@+id/mornix_widget_quick_add"
    android:layout_width="wrap_content"
    android:layout_height="38dp"
    android:gravity="center"
    android:paddingHorizontal="16dp"
    android:text="+ Alarm"
    android:textColor="#FFFFFF"
    android:textSize="12.5sp"
    android:textStyle="bold"
    android:background="@drawable/mornix_widget_accent_pill" />
</LinearLayout>
`;

const WEATHER_LAYOUT_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:id="@+id/mornix_ww_root"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:orientation="vertical"
  android:gravity="center_vertical"
  android:padding="15dp"
  android:background="@drawable/mornix_widget_glass_bg">

  <TextView
    android:id="@+id/mornix_ww_streak"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="Mornix"
    android:textColor="#5B9DFF"
    android:textSize="11sp"
    android:textStyle="bold"
    android:maxLines="1" />

  <TextView
    android:id="@+id/mornix_ww_temp"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="--°"
    android:textColor="#FFFFFF"
    android:textSize="36sp"
    android:textStyle="bold"
    android:includeFontPadding="false"
    android:layout_marginTop="2dp" />

  <TextView
    android:id="@+id/mornix_ww_cond"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="Tap to sync"
    android:textColor="#CCFFFFFF"
    android:textSize="11.5sp"
    android:maxLines="1"
    android:ellipsize="end" />

  <TextView
    android:id="@+id/mornix_ww_alarm"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="\u23F0 No alarm"
    android:textColor="#FFFFFF"
    android:textSize="11sp"
    android:textStyle="bold"
    android:paddingHorizontal="10dp"
    android:paddingVertical="4dp"
    android:layout_marginTop="10dp"
    android:maxLines="1"
    android:ellipsize="end"
    android:background="@drawable/mornix_widget_glass_pill" />
</LinearLayout>
`;

const ACTIONS_LAYOUT_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:id="@+id/mornix_wa_root"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:orientation="horizontal"
  android:gravity="center"
  android:padding="10dp"
  android:background="@drawable/mornix_widget_quick_bg">

  <TextView
    android:id="@+id/mornix_wa_focus"
    android:layout_width="0dp"
    android:layout_height="40dp"
    android:layout_weight="1"
    android:gravity="center"
    android:text="Focus"
    android:textColor="#FFFFFF"
    android:textSize="12.5sp"
    android:textStyle="bold"
    android:layout_marginEnd="6dp"
    android:background="@drawable/mornix_widget_glass_pill" />

  <TextView
    android:id="@+id/mornix_wa_nap"
    android:layout_width="0dp"
    android:layout_height="40dp"
    android:layout_weight="1"
    android:gravity="center"
    android:text="20m Nap"
    android:textColor="#FFFFFF"
    android:textSize="12.5sp"
    android:textStyle="bold"
    android:layout_marginEnd="6dp"
    android:background="@drawable/mornix_widget_accent_pill" />

  <TextView
    android:id="@+id/mornix_wa_alarm"
    android:layout_width="0dp"
    android:layout_height="40dp"
    android:layout_weight="1"
    android:gravity="center"
    android:text="+ Alarm"
    android:textColor="#FFFFFF"
    android:textSize="12.5sp"
    android:textStyle="bold"
    android:background="@drawable/mornix_widget_glass_pill" />
</LinearLayout>
`;

const STREAK_LAYOUT_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:id="@+id/mornix_ws_root"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:orientation="vertical"
  android:gravity="center_vertical"
  android:padding="15dp"
  android:background="@drawable/mornix_widget_glass_bg">

  <TextView
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="WAKE STREAK"
    android:textColor="#99FFFFFF"
    android:textSize="10sp"
    android:textStyle="bold" />

  <TextView
    android:id="@+id/mornix_ws_value"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="0d"
    android:textColor="#5B9DFF"
    android:textSize="38sp"
    android:textStyle="bold"
    android:includeFontPadding="false"
    android:layout_marginTop="2dp" />

  <TextView
    android:id="@+id/mornix_ws_ontime"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="— on time"
    android:textColor="#E6FFFFFF"
    android:textSize="12sp"
    android:textStyle="bold"
    android:maxLines="1" />

  <TextView
    android:id="@+id/mornix_ws_next"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="0 armed"
    android:textColor="#B8FFFFFF"
    android:textSize="11sp"
    android:paddingHorizontal="9dp"
    android:paddingVertical="3dp"
    android:layout_marginTop="9dp"
    android:maxLines="1"
    android:ellipsize="end"
    android:background="@drawable/mornix_widget_glass_pill" />
</LinearLayout>
`;

function makeWidgetInfoXml(descKey, layoutName, minW, minH, cellW, cellH, resize = 'horizontal|vertical') {
  return `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
  android:description="@string/${descKey}"
  android:initialLayout="@layout/${layoutName}"
  android:minWidth="${minW}dp"
  android:minHeight="${minH}dp"
  android:previewLayout="@layout/${layoutName}"
  android:resizeMode="${resize}"
  android:targetCellWidth="${cellW}"
  android:targetCellHeight="${cellH}"
  android:updatePeriodMillis="1800000"
  android:widgetCategory="home_screen" />
`;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function mergeWidgetStrings(valuesDir) {
  fs.mkdirSync(valuesDir, { recursive: true });
  const stringsPath = path.join(valuesDir, 'strings.xml');
  const existing = fs.existsSync(stringsPath) ? fs.readFileSync(stringsPath, 'utf8') : '';

  const additions = WIDGET_STRINGS.filter(
    (entry) => !existing.includes(`name="${entry.name}"`)
  );
  if (additions.length === 0) return;

  const lines = additions
    .map((entry) => `    <string name="${entry.name}">${escapeXml(entry.value)}</string>`)
    .join('\n');

  if (existing && existing.includes('</resources>')) {
    fs.writeFileSync(
      stringsPath,
      existing.replace('</resources>', `${lines}\n</resources>`),
      'utf8'
    );
  } else {
    const fresh = `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${lines}\n</resources>\n`;
    fs.writeFileSync(stringsPath, fresh, 'utf8');
  }
}

function upsertWidgetReceiver(app, { name, label, resource }) {
  app.receiver = Array.isArray(app.receiver) ? app.receiver : [];
  if (app.receiver.some((r) => r.$?.['android:name'] === name)) return;
  app.receiver.push({
    $: { 'android:name': name, 'android:label': label, 'android:exported': 'true' },
    'intent-filter': [
      { action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] },
    ],
    'meta-data': [
      { $: { 'android:name': 'android.appwidget.provider', 'android:resource': resource } },
    ],
  });
}

/**
 * Expo Config Plugin adding 5 real, customizable Apple Liquid Glass Android
 * home-screen widgets with instant native broadcast actions (+20m Power Nap,
 * Focus, + Alarm, Sync) and 1-tap pinning support.
 */
module.exports = function withAndroidWidgets(config) {
  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (!app) return mod;

    app.receiver = Array.isArray(app.receiver) ? app.receiver : [];
    if (!app.receiver.some((r) => r.$?.['android:name'] === '.widget.MornixWidgetActionReceiver')) {
      app.receiver.push({
        $: { 'android:name': '.widget.MornixWidgetActionReceiver', 'android:exported': 'false' },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'com.mornix.app.widget.ACTION_NAP_20' } },
              { $: { 'android:name': 'com.mornix.app.widget.ACTION_REFRESH' } },
            ],
          },
        ],
      });
    }

    upsertWidgetReceiver(app, {
      name: '.widget.MornixClockWidgetProvider',
      label: 'Mornix Clock & Alarm',
      resource: '@xml/mornix_clock_widget_info',
    });
    upsertWidgetReceiver(app, {
      name: '.widget.MornixQuickWidgetProvider',
      label: 'Mornix Quick Dock',
      resource: '@xml/mornix_quick_widget_info',
    });
    upsertWidgetReceiver(app, {
      name: '.widget.MornixWeatherWidgetProvider',
      label: 'Mornix Weather & Alarm',
      resource: '@xml/mornix_weather_widget_info',
    });
    upsertWidgetReceiver(app, {
      name: '.widget.MornixQuickActionsWidgetProvider',
      label: 'Mornix Quick Actions',
      resource: '@xml/mornix_actions_widget_info',
    });
    upsertWidgetReceiver(app, {
      name: '.widget.MornixStreakWidgetProvider',
      label: 'Mornix Wake Streak',
      resource: '@xml/mornix_streak_widget_info',
    });

    return mod;
  });

  config = withDangerousMod(config, [
    'android',
    async (mod) => {
      const mainDir = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main');
      const widgetDir = path.join(mainDir, 'java', ...PACKAGE_NAME.split('.'), 'widget');
      const resDir = path.join(mainDir, 'res');
      const drawableDir = path.join(resDir, 'drawable');
      const layoutDir = path.join(resDir, 'layout');
      const xmlDir = path.join(resDir, 'xml');
      const valuesDir = path.join(resDir, 'values');

      fs.mkdirSync(widgetDir, { recursive: true });
      fs.mkdirSync(drawableDir, { recursive: true });
      fs.mkdirSync(layoutDir, { recursive: true });
      fs.mkdirSync(xmlDir, { recursive: true });

      fs.writeFileSync(path.join(widgetDir, 'MornixWidgetHelper.kt'), WIDGET_HELPER_KT, 'utf8');
      fs.writeFileSync(path.join(widgetDir, 'MornixWidgetActionReceiver.kt'), ACTION_RECEIVER_KT, 'utf8');
      fs.writeFileSync(path.join(widgetDir, 'MornixClockWidgetProvider.kt'), CLOCK_WIDGET_PROVIDER_KT, 'utf8');
      fs.writeFileSync(path.join(widgetDir, 'MornixQuickWidgetProvider.kt'), QUICK_WIDGET_PROVIDER_KT, 'utf8');
      fs.writeFileSync(path.join(widgetDir, 'MornixWeatherWidgetProvider.kt'), WEATHER_WIDGET_PROVIDER_KT, 'utf8');
      fs.writeFileSync(path.join(widgetDir, 'MornixQuickActionsWidgetProvider.kt'), QUICK_ACTIONS_WIDGET_PROVIDER_KT, 'utf8');
      fs.writeFileSync(path.join(widgetDir, 'MornixStreakWidgetProvider.kt'), STREAK_WIDGET_PROVIDER_KT, 'utf8');

      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_glass_bg.xml'), GLASS_BG_XML, 'utf8');
      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_bg_aurora.xml'), AURORA_BG_XML, 'utf8');
      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_bg_sunset.xml'), SUNSET_BG_XML, 'utf8');
      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_bg_emerald.xml'), EMERALD_BG_XML, 'utf8');
      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_bg_midnight.xml'), MIDNIGHT_BG_XML, 'utf8');
      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_quick_bg.xml'), QUICK_BG_XML, 'utf8');
      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_glass_pill.xml'), GLASS_PILL_XML, 'utf8');
      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_accent_pill.xml'), ACCENT_PILL_XML, 'utf8');

      fs.writeFileSync(path.join(layoutDir, 'mornix_widget_clock.xml'), CLOCK_LAYOUT_XML, 'utf8');
      fs.writeFileSync(path.join(layoutDir, 'mornix_widget_quick.xml'), QUICK_LAYOUT_XML, 'utf8');
      fs.writeFileSync(path.join(layoutDir, 'mornix_widget_weather.xml'), WEATHER_LAYOUT_XML, 'utf8');
      fs.writeFileSync(path.join(layoutDir, 'mornix_widget_actions.xml'), ACTIONS_LAYOUT_XML, 'utf8');
      fs.writeFileSync(path.join(layoutDir, 'mornix_widget_streak.xml'), STREAK_LAYOUT_XML, 'utf8');

      fs.writeFileSync(path.join(xmlDir, 'mornix_clock_widget_info.xml'), makeWidgetInfoXml('mornix_widget_clock_desc', 'mornix_widget_clock', 250, 128, 4, 2), 'utf8');
      fs.writeFileSync(path.join(xmlDir, 'mornix_quick_widget_info.xml'), makeWidgetInfoXml('mornix_widget_quick_desc', 'mornix_widget_quick', 250, 62, 4, 1, 'horizontal'), 'utf8');
      fs.writeFileSync(path.join(xmlDir, 'mornix_weather_widget_info.xml'), makeWidgetInfoXml('mornix_widget_weather_desc', 'mornix_widget_weather', 128, 128, 2, 2), 'utf8');
      fs.writeFileSync(path.join(xmlDir, 'mornix_actions_widget_info.xml'), makeWidgetInfoXml('mornix_widget_actions_desc', 'mornix_widget_actions', 250, 58, 4, 1, 'horizontal'), 'utf8');
      fs.writeFileSync(path.join(xmlDir, 'mornix_streak_widget_info.xml'), makeWidgetInfoXml('mornix_widget_streak_desc', 'mornix_widget_streak', 128, 128, 2, 2), 'utf8');

      mergeWidgetStrings(valuesDir);
      return mod;
    },
  ]);

  return config;
};
