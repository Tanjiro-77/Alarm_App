const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withDangerousMod,
  withMainActivity,
  withMainApplication,
} = require('expo/config-plugins');

const EXTRA_PERMISSIONS = [
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
  'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.WAKE_LOCK',
  'android.permission.USE_FULL_SCREEN_INTENT',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.VIBRATE',
];

const PACKAGE_NAME = 'com.mornix.app';
const ALARM_PKG = `${PACKAGE_NAME}.alarm`;

const RECEIVER_KT = `package ${ALARM_PKG}

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

class MornixAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val alarmId = intent.getStringExtra("alarmId") ?: "alarm"
    val label = intent.getStringExtra("label") ?: "Mornix Alarm"
    val soundRes = intent.getStringExtra("soundRes") ?: "mixkit_morning_clock_alarm_1003"
    val snoozeMinutes = intent.getIntExtra("snoozeMinutes", 5)
    val hasChallenge = intent.getBooleanExtra("hasChallenge", false)
    val serviceIntent = Intent(context, MornixAlarmService::class.java).apply {
      putExtra("alarmId", alarmId)
      putExtra("label", label)
      putExtra("soundRes", soundRes)
      putExtra("snoozeMinutes", snoozeMinutes)
      putExtra("hasChallenge", hasChallenge)
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      context.startForegroundService(serviceIntent)
    } else {
      context.startService(serviceIntent)
    }
  }
}
`;

const BOOT_RECEIVER_KT = `package ${ALARM_PKG}

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.json.JSONArray

/**
 * Fires after device reboot / time change and immediately re-schedules every persisted
 * alarm with AlarmManager.setAlarmClock so alarms never miss even before opening Mornix.
 */
class MornixBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    if (
      action == Intent.ACTION_BOOT_COMPLETED ||
      action == Intent.ACTION_TIME_CHANGED ||
      action == Intent.ACTION_TIMEZONE_CHANGED ||
      action == "android.intent.action.QUICKBOOT_POWERON"
    ) {
      val prefs = context.getSharedPreferences("mornix_alarm_prefs", Context.MODE_PRIVATE)
      prefs.edit().putBoolean("needs_resync", true).apply()

      val json = prefs.getString("alarms_json", null) ?: return
      val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
      val now = System.currentTimeMillis()
      try {
        val arr = JSONArray(json)
        for (i in 0 until arr.length()) {
          val obj = arr.optJSONObject(i) ?: continue
          val alarmId = obj.optString("alarmId", "")
          val triggerMs = obj.optLong("triggerAtMs", 0L)
          if (alarmId.isEmpty() || triggerMs <= now) continue
          val receiverIntent = Intent(context, MornixAlarmReceiver::class.java).apply {
            putExtra("alarmId", alarmId)
            putExtra("label", obj.optString("label", "Mornix Alarm"))
            putExtra("soundRes", obj.optString("soundRes", "mixkit_morning_clock_alarm_1003"))
            putExtra("snoozeMinutes", obj.optInt("snoozeMinutes", 5).coerceAtLeast(1))
            putExtra("hasChallenge", obj.optBoolean("hasChallenge", false))
          }
          val pi = PendingIntent.getBroadcast(
            context,
            alarmId.hashCode(),
            receiverIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
          )
          try {
            am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerMs, pi), pi)
          } catch (_: SecurityException) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMs, pi)
          }
        }
      } catch (_: Exception) {
        // Fallback: JS will resync when app opens via needs_resync flag
      }
    }
  }
}
`;

const SERVICE_KT = `package ${ALARM_PKG}

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/**
 * Native foreground alarm playback service that loops audio + vibration strictly on
 * STREAM_ALARM until the user explicitly taps Snooze or Stop.
 */
class MornixAlarmService : Service() {
  private var mediaPlayer: MediaPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var vibrator: Vibrator? = null

  companion object {
    const val CHANNEL_ID = "mornix_native_alarm_fg_v2"
    const val NOTIFICATION_ID = 90421
    const val ACTION_STOP = "com.mornix.app.ACTION_STOP_ALARM"
    const val ACTION_SNOOZE = "com.mornix.app.ACTION_SNOOZE_ALARM"
    @Volatile var isRinging: Boolean = false
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val action = intent?.action
    if (action == ACTION_STOP) {
      stopSelf()
      return START_NOT_STICKY
    }

    if (action == ACTION_SNOOZE) {
      val alarmId = intent.getStringExtra("alarmId") ?: "alarm"
      val label = intent.getStringExtra("label") ?: "Mornix Alarm"
      val soundRes = intent.getStringExtra("soundRes") ?: "mixkit_morning_clock_alarm_1003"
      val snoozeMinutes = intent.getIntExtra("snoozeMinutes", 5).coerceAtLeast(1)
      val hasChallenge = intent.getBooleanExtra("hasChallenge", false)
      scheduleSnooze(alarmId, label, soundRes, snoozeMinutes, hasChallenge)
      stopSelf()
      return START_NOT_STICKY
    }

    val alarmId = intent?.getStringExtra("alarmId") ?: "alarm"
    val label = intent?.getStringExtra("label") ?: "Mornix Alarm"
    val soundRes = intent?.getStringExtra("soundRes") ?: ""
    val snoozeMinutes = intent?.getIntExtra("snoozeMinutes", 5)?.coerceAtLeast(1) ?: 5
    val hasChallenge = intent?.getBooleanExtra("hasChallenge", false) ?: false

    isRinging = true
    ensureChannel()
    acquireWakeLock()

    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)?.apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      putExtra("alarmId", alarmId)
      putExtra("fromAlarm", true)
    }
    val fullScreenPending = PendingIntent.getActivity(
      this,
      alarmId.hashCode(),
      launchIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val snoozeIntent = Intent(this, MornixAlarmService::class.java).apply {
      this.action = ACTION_SNOOZE
      putExtra("alarmId", alarmId)
      putExtra("label", label)
      putExtra("soundRes", soundRes)
      putExtra("snoozeMinutes", snoozeMinutes)
      putExtra("hasChallenge", hasChallenge)
    }
    val snoozePending = PendingIntent.getService(
      this,
      (alarmId + "_snooze").hashCode(),
      snoozeIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val stopPending = if (hasChallenge) {
      // Never allow notification shade stop to bypass a wake-up challenge.
      fullScreenPending
    } else {
      val stopIntent = Intent(this, MornixAlarmService::class.java).apply {
        this.action = ACTION_STOP
      }
      PendingIntent.getService(
        this,
        (alarmId + "_stop").hashCode(),
        stopIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      Notification.Builder(this)
    }

    val notification = builder
      .setContentTitle(label)
      .setContentText(
        if (hasChallenge) "Complete your wake-up mission to stop"
        else "Alarm ringing — tap Snooze or Stop"
      )
      .setSmallIcon(applicationInfo.icon)
      .setCategory(Notification.CATEGORY_ALARM)
      .setOngoing(true)
      .setAutoCancel(false)
      .setFullScreenIntent(fullScreenPending, true)
      .setContentIntent(fullScreenPending)
      .addAction(0, "Snooze " + snoozeMinutes + "m", snoozePending)
      .addAction(0, if (hasChallenge) "Open Mission" else "Stop", stopPending)
      .build()

    startForeground(NOTIFICATION_ID, notification)
    startAlarmLoop(soundRes)
    startVibrationLoop()
    return START_STICKY
  }

  private fun scheduleSnooze(
    alarmId: String,
    label: String,
    soundRes: String,
    snoozeMinutes: Int,
    hasChallenge: Boolean
  ) {
    val am = getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val triggerAt = System.currentTimeMillis() + snoozeMinutes * 60_000L
    val receiverIntent = Intent(this, MornixAlarmReceiver::class.java).apply {
      putExtra("alarmId", alarmId)
      putExtra("label", label)
      putExtra("soundRes", soundRes)
      putExtra("snoozeMinutes", snoozeMinutes)
      putExtra("hasChallenge", hasChallenge)
    }
    val pi = PendingIntent.getBroadcast(
      this,
      (alarmId + "_snooze_fire").hashCode(),
      receiverIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    try {
      val info = AlarmManager.AlarmClockInfo(triggerAt, pi)
      am.setAlarmClock(info, pi)
    } catch (_: SecurityException) {
      am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
    }
  }

  private fun acquireWakeLock() {
    if (wakeLock?.isHeld == true) return
    val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return
    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Mornix::AlarmWakeLock").apply {
      setReferenceCounted(false)
      acquire()
    }
  }

  private fun startAlarmLoop(soundRes: String) {
    try {
      mediaPlayer?.release()
      val cleanName = soundRes.substringBeforeLast('.').lowercase()
      val resId = if (cleanName.isNotEmpty()) {
        resources.getIdentifier(cleanName, "raw", packageName)
      } else {
        0
      }
      val uri: Uri = if (resId != 0) {
        Uri.parse("android.resource://$packageName/$resId")
      } else {
        RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
          ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
      }
      mediaPlayer = MediaPlayer().apply {
        setAudioAttributes(
          AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        )
        setDataSource(this@MornixAlarmService, uri)
        isLooping = true
        prepare()
        start()
      }
    } catch (_: Exception) {
      // Fallback to default system alarm ringtone
      try {
        val fallback = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) ?: return
        mediaPlayer = MediaPlayer().apply {
          setAudioAttributes(
            AudioAttributes.Builder()
              .setUsage(AudioAttributes.USAGE_ALARM)
              .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
              .build()
          )
          setDataSource(this@MornixAlarmService, fallback)
          isLooping = true
          prepare()
          start()
        }
      } catch (_: Exception) {
      }
    }
  }

  private fun startVibrationLoop() {
    try {
      vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        vm?.defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
      }
      val pattern = longArrayOf(0, 600, 350, 600, 500)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        vibrator?.vibrate(VibrationEffect.createWaveform(pattern, 0))
      } else {
        @Suppress("DEPRECATION")
        vibrator?.vibrate(pattern, 0)
      }
    } catch (_: Exception) {
    }
  }

  private fun ensureChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    if (nm.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Alarm Ringing (Continuous)",
      NotificationManager.IMPORTANCE_HIGH
    ).apply {
      description = "Rings continuously on the alarm stream until snoozed or stopped"
      setBypassDnd(true)
      setSound(null, null) // MediaPlayer handles continuous looping audio
      enableVibration(false) // Service handles continuous vibration loop
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    nm.createNotificationChannel(channel)
  }

  override fun onDestroy() {
    isRinging = false
    try {
      mediaPlayer?.stop()
      mediaPlayer?.release()
    } catch (_: Exception) {
    } finally {
      mediaPlayer = null
    }
    try {
      vibrator?.cancel()
    } catch (_: Exception) {
    } finally {
      vibrator = null
    }
    try {
      if (wakeLock?.isHeld == true) wakeLock?.release()
    } catch (_: Exception) {
    } finally {
      wakeLock = null
    }
    super.onDestroy()
  }
}
`;

const WAKEUP_CHECK_RECEIVER_KT = `package ${ALARM_PKG}

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

/**
 * Fires after an alarm is dismissed when Wake-Up Check (Anti-Oversleep) is enabled.
 * Posts a high-priority "Still awake?" notification and schedules an automatic re-ring
 * 90 seconds later unless the user taps "I'm Awake".
 */
class MornixWakeUpCheckReceiver : BroadcastReceiver() {
  companion object {
    const val CHANNEL_ID = "mornix_wakeup_check_v1"
    const val NOTIFICATION_ID = 90455
    const val ACTION_CHECK = "com.mornix.app.ACTION_WAKEUP_CHECK"
    const val ACTION_AWAKE = "com.mornix.app.ACTION_IM_AWAKE"
    const val ACTION_RERING = "com.mornix.app.ACTION_WAKEUP_RERING"
  }

  override fun onReceive(context: Context, intent: Intent) {
    val alarmId = intent.getStringExtra("alarmId") ?: "alarm"
    val label = intent.getStringExtra("label") ?: "Mornix Alarm"
    val soundRes = intent.getStringExtra("soundRes") ?: "mixkit_alert_alarm_1005"
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager

    when (intent.action) {
      ACTION_AWAKE -> {
        nm?.cancel(NOTIFICATION_ID)
        val reringIntent = Intent(context, MornixWakeUpCheckReceiver::class.java).apply {
          action = ACTION_RERING
        }
        val pi = PendingIntent.getBroadcast(
          context,
          (alarmId + "_rering").hashCode(),
          reringIntent,
          PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pi != null) {
          am?.cancel(pi)
          pi.cancel()
        }
        return
      }
      ACTION_RERING -> {
        nm?.cancel(NOTIFICATION_ID)
        val serviceIntent = Intent(context, MornixAlarmService::class.java).apply {
          putExtra("alarmId", alarmId)
          putExtra("label", "$label (Wake Check)")
          putExtra("soundRes", soundRes)
          putExtra("snoozeMinutes", 3)
          putExtra("hasChallenge", false)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          context.startForegroundService(serviceIntent)
        } else {
          context.startService(serviceIntent)
        }
        return
      }
    }

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm != null) {
      if (nm.getNotificationChannel(CHANNEL_ID) == null) {
        val ch = NotificationChannel(
          CHANNEL_ID,
          "Wake-Up Check",
          NotificationManager.IMPORTANCE_HIGH
        ).apply {
          description = "Anti-oversleep confirmation after dismissing an alarm"
          setBypassDnd(true)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
        nm.createNotificationChannel(ch)
      }
    }

    val awakeIntent = Intent(context, MornixWakeUpCheckReceiver::class.java).apply {
      action = ACTION_AWAKE
      putExtra("alarmId", alarmId)
    }
    val awakePi = PendingIntent.getBroadcast(
      context,
      (alarmId + "_awake").hashCode(),
      awakeIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(context, CHANNEL_ID)
    } else {
      Notification.Builder(context)
    }
    val notif = builder
      .setContentTitle("Still awake?")
      .setContentText("Tap I'm Awake within 90s or $label will ring again.")
      .setSmallIcon(context.applicationInfo.icon)
      .setCategory(Notification.CATEGORY_ALARM)
      .setOngoing(true)
      .setAutoCancel(true)
      .setContentIntent(awakePi)
      .addAction(0, "I'm Awake", awakePi)
      .build()
    nm?.notify(NOTIFICATION_ID, notif)

    // Schedule loud re-ring in 90 seconds if ignored
    if (am != null) {
      val reringIntent = Intent(context, MornixWakeUpCheckReceiver::class.java).apply {
        action = ACTION_RERING
        putExtra("alarmId", alarmId)
        putExtra("label", label)
        putExtra("soundRes", soundRes)
      }
      val reringPi = PendingIntent.getBroadcast(
        context,
        (alarmId + "_rering").hashCode(),
        reringIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      val triggerAt = System.currentTimeMillis() + 90_000L
      try {
        am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerAt, reringPi), reringPi)
      } catch (_: SecurityException) {
        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, reringPi)
      }
    }
  }
}
`;

const QUICK_TILE_SERVICE_KT = `package ${ALARM_PKG}

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/**
 * Android Quick Settings Tile so users can jump straight to Mornix Alarms
 * or start a 20m Power Nap from the notification shade.
 */
class MornixQuickTileService : TileService() {
  override fun onStartListening() {
    super.onStartListening()
    val prefs = getSharedPreferences("mornix_widget_prefs", MODE_PRIVATE)
    val nextAlarm = prefs.getString("next_alarm_label", null)?.trim()
    qsTile?.apply {
      state = if (!nextAlarm.isNullOrEmpty()) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
      label = "Mornix"
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        subtitle = if (!nextAlarm.isNullOrEmpty()) nextAlarm else "Open Alarms"
      }
      updateTile()
    }
  }

  override fun onClick() {
    super.onClick()
    val launch = packageManager.getLaunchIntentForPackage(packageName)?.apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    } ?: Intent(Intent.ACTION_VIEW, Uri.parse("mornix://alarms")).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      val pi = android.app.PendingIntent.getActivity(
        this,
        7421,
        launch,
        android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE
      )
      startActivityAndCollapse(pi)
    } else {
      @Suppress("DEPRECATION")
      startActivityAndCollapse(launch)
    }
  }
}
`;

const MODULE_KT = `package ${ALARM_PKG}

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONArray
import org.json.JSONObject

class MornixAlarmModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {

  private val prefs = ctx.getSharedPreferences("mornix_alarm_prefs", Context.MODE_PRIVATE)

  override fun getName(): String = "MornixAlarmModule"

  @ReactMethod
  fun scheduleAlarm(
    alarmId: String,
    triggerAtMs: Double,
    label: String,
    soundRes: String,
    snoozeMinutes: Int,
    hasChallenge: Boolean
  ) {
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val triggerMs = triggerAtMs.toLong()
    if (triggerMs <= System.currentTimeMillis()) return

    val intent = Intent(ctx, MornixAlarmReceiver::class.java).apply {
      putExtra("alarmId", alarmId)
      putExtra("label", label)
      putExtra("soundRes", soundRes)
      putExtra("snoozeMinutes", snoozeMinutes.coerceAtLeast(1))
      putExtra("hasChallenge", hasChallenge)
    }
    val pi = PendingIntent.getBroadcast(
      ctx,
      alarmId.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    try {
      val info = AlarmManager.AlarmClockInfo(triggerMs, pi)
      am.setAlarmClock(info, pi)
    } catch (_: SecurityException) {
      am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMs, pi)
    }

    val ids = prefs.getStringSet("scheduled_ids", emptySet())?.toMutableSet() ?: mutableSetOf()
    ids.add(alarmId)
    prefs.edit().putStringSet("scheduled_ids", ids).apply()

    // Persist alarm payload so MornixBootReceiver can reschedule immediately on reboot.
    try {
      val existingRaw = prefs.getString("alarms_json", "[]") ?: "[]"
      val arr = JSONArray(existingRaw)
      val next = JSONArray()
      for (i in 0 until arr.length()) {
        val obj = arr.optJSONObject(i) ?: continue
        if (obj.optString("alarmId") != alarmId) next.put(obj)
      }
      next.put(JSONObject().apply {
        put("alarmId", alarmId)
        put("triggerAtMs", triggerMs)
        put("label", label)
        put("soundRes", soundRes)
        put("snoozeMinutes", snoozeMinutes.coerceAtLeast(1))
        put("hasChallenge", hasChallenge)
      })
      prefs.edit().putString("alarms_json", next.toString()).apply()
    } catch (_: Exception) {
    }
  }

  @ReactMethod
  fun cancelAlarm(alarmId: String) {
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    for (suffix in listOf("", "_snooze_fire")) {
      val intent = Intent(ctx, MornixAlarmReceiver::class.java)
      val pi = PendingIntent.getBroadcast(
        ctx,
        (alarmId + suffix).hashCode(),
        intent,
        PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
      )
      if (pi != null) {
        am.cancel(pi)
        pi.cancel()
      }
    }
    val ids = prefs.getStringSet("scheduled_ids", emptySet())?.toMutableSet() ?: mutableSetOf()
    ids.remove(alarmId)
    prefs.edit().putStringSet("scheduled_ids", ids).apply()
    try {
      val existingRaw = prefs.getString("alarms_json", "[]") ?: "[]"
      val arr = JSONArray(existingRaw)
      val next = JSONArray()
      for (i in 0 until arr.length()) {
        val obj = arr.optJSONObject(i) ?: continue
        if (obj.optString("alarmId") != alarmId) next.put(obj)
      }
      prefs.edit().putString("alarms_json", next.toString()).apply()
    } catch (_: Exception) {
    }
  }

  @ReactMethod
  fun cancelAllAlarms() {
    val ids = prefs.getStringSet("scheduled_ids", emptySet())?.toSet() ?: emptySet()
    for (id in ids) {
      cancelAlarm(id)
    }
    prefs.edit().remove("scheduled_ids").remove("alarms_json").apply()
  }

  @ReactMethod
  fun setVolumeButtonAction(mode: String) {
    prefs.edit().putString("volume_action", mode).apply()
  }

  @ReactMethod
  fun getVolumeButtonAction(promise: Promise) {
    promise.resolve(prefs.getString("volume_action", "snooze") ?: "snooze")
  }

  @ReactMethod
  fun consumeNeedsResync(promise: Promise) {
    val needed = prefs.getBoolean("needs_resync", false)
    if (needed) prefs.edit().putBoolean("needs_resync", false).apply()
    promise.resolve(needed)
  }

  @ReactMethod
  fun syncWidgetSnapshot(nextAlarmLabel: String) {
    syncWidgetRichSnapshot(nextAlarmLabel, "", "", "")
  }

  @ReactMethod
  fun syncWidgetRichSnapshot(
    nextAlarmLabel: String,
    weatherTemp: String,
    weatherCondition: String,
    streakLabel: String
  ) {
    try {
      val wPrefs = ctx.getSharedPreferences("mornix_widget_prefs", Context.MODE_PRIVATE)
      val editor = wPrefs.edit().putString("next_alarm_label", nextAlarmLabel)
      if (weatherTemp.isNotEmpty()) editor.putString("weather_temp", weatherTemp)
      if (weatherCondition.isNotEmpty()) editor.putString("weather_condition", weatherCondition)
      if (streakLabel.isNotEmpty()) editor.putString("streak_label", streakLabel)
      editor.apply()

      val mgr = AppWidgetManager.getInstance(ctx)
      val providers = listOf(
        "com.mornix.app.widget.MornixClockWidgetProvider",
        "com.mornix.app.widget.MornixQuickWidgetProvider",
        "com.mornix.app.widget.MornixWeatherWidgetProvider",
        "com.mornix.app.widget.MornixQuickActionsWidgetProvider",
        "com.mornix.app.widget.MornixStreakWidgetProvider"
      )
      for (className in providers) {
        try {
          val cn = ComponentName(ctx, className)
          val ids = mgr.getAppWidgetIds(cn)
          if (ids != null && ids.isNotEmpty()) {
            val updateIntent = Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).apply {
              component = cn
              putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
            }
            ctx.sendBroadcast(updateIntent)
          }
        } catch (_: Exception) {
        }
      }
    } catch (_: Exception) {
    }
  }

  private fun widgetProviderMap(): Map<String, String> = mapOf(
    "clock" to "com.mornix.app.widget.MornixClockWidgetProvider",
    "quick" to "com.mornix.app.widget.MornixQuickWidgetProvider",
    "weather" to "com.mornix.app.widget.MornixWeatherWidgetProvider",
    "actions" to "com.mornix.app.widget.MornixQuickActionsWidgetProvider",
    "streak" to "com.mornix.app.widget.MornixStreakWidgetProvider"
  )

  private fun broadcastAllWidgets() {
    val mgr = AppWidgetManager.getInstance(ctx)
    for (className in widgetProviderMap().values) {
      try {
        val cn = ComponentName(ctx, className)
        val ids = mgr.getAppWidgetIds(cn)
        if (ids != null && ids.isNotEmpty()) {
          val updateIntent = Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).apply {
            component = cn
            putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
          }
          ctx.sendBroadcast(updateIntent)
        }
      } catch (_: Exception) {
      }
    }
  }

  @ReactMethod
  fun syncWidgetConfig(payloadJson: String) {
    try {
      val obj = JSONObject(payloadJson)
      val wPrefs = ctx.getSharedPreferences("mornix_widget_prefs", Context.MODE_PRIVATE)
      val editor = wPrefs.edit()
      val keys = obj.keys()
      while (keys.hasNext()) {
        val key = keys.next()
        when (val value = obj.opt(key)) {
          is Boolean -> editor.putBoolean(key, value)
          is Int -> editor.putInt(key, value)
          is Long -> editor.putLong(key, value)
          is Double -> editor.putInt(key, value.toInt())
          is String -> editor.putString(key, value)
        }
      }
      editor.apply()
      broadcastAllWidgets()
    } catch (_: Exception) {
    }
  }

  @ReactMethod
  fun pinWidget(widgetKey: String, promise: Promise) {
    try {
      if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.O) {
        promise.resolve(false)
        return
      }
      val className = widgetProviderMap()[widgetKey]
      if (className == null) {
        promise.resolve(false)
        return
      }
      val mgr = AppWidgetManager.getInstance(ctx)
      if (!mgr.isRequestPinAppWidgetSupported) {
        promise.resolve(false)
        return
      }
      val cn = ComponentName(ctx, className)
      val requested = mgr.requestPinAppWidget(cn, null, null)
      promise.resolve(requested)
    } catch (_: Exception) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun getInstalledWidgetCounts(promise: Promise) {
    try {
      val mgr = AppWidgetManager.getInstance(ctx)
      val map = com.facebook.react.bridge.Arguments.createMap()
      for ((key, className) in widgetProviderMap()) {
        val cn = ComponentName(ctx, className)
        val ids = mgr.getAppWidgetIds(cn)
        map.putInt(key, ids?.size ?: 0)
      }
      promise.resolve(map)
    } catch (_: Exception) {
      promise.resolve(com.facebook.react.bridge.Arguments.createMap())
    }
  }

  @ReactMethod
  fun consumePendingNativeNap(promise: Promise) {
    try {
      val wPrefs = ctx.getSharedPreferences("mornix_widget_prefs", Context.MODE_PRIVATE)
      val triggerAt = wPrefs.getLong("pending_nap_20_at", 0L)
      if (triggerAt > 0L) {
        wPrefs.edit().remove("pending_nap_20_at").apply()
      }
      promise.resolve(triggerAt.toDouble())
    } catch (_: Exception) {
      promise.resolve(0.0)
    }
  }

  @ReactMethod
  fun scheduleWakeUpCheck(alarmId: String, label: String, soundRes: String, delaySeconds: Int) {
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val triggerMs = System.currentTimeMillis() + delaySeconds.coerceAtLeast(30) * 1000L
    val intent = Intent(ctx, MornixWakeUpCheckReceiver::class.java).apply {
      action = MornixWakeUpCheckReceiver.ACTION_CHECK
      putExtra("alarmId", alarmId)
      putExtra("label", label)
      putExtra("soundRes", soundRes)
    }
    val pi = PendingIntent.getBroadcast(
      ctx,
      (alarmId + "_wkcheck").hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    try {
      am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerMs, pi), pi)
    } catch (_: SecurityException) {
      am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMs, pi)
    }
  }

  @ReactMethod
  fun cancelWakeUpCheck(alarmId: String) {
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    for (pair in listOf(
      Pair("_wkcheck", MornixWakeUpCheckReceiver.ACTION_CHECK),
      Pair("_rering", MornixWakeUpCheckReceiver.ACTION_RERING)
    )) {
      val intent = Intent(ctx, MornixWakeUpCheckReceiver::class.java).apply { action = pair.second }
      val pi = PendingIntent.getBroadcast(
        ctx,
        (alarmId + pair.first).hashCode(),
        intent,
        PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
      )
      if (pi != null) {
        am.cancel(pi)
        pi.cancel()
      }
    }
  }

  @ReactMethod
  fun stopRinging() {
    try {
      val stopIntent = Intent(ctx, MornixAlarmService::class.java).apply {
        action = MornixAlarmService.ACTION_STOP
      }
      ctx.stopService(stopIntent)
    } catch (_: Exception) {
    }
  }

  @ReactMethod
  fun isNativeAlarmRinging(promise: Promise) {
    promise.resolve(MornixAlarmService.isRinging)
  }
}
`;

const PACKAGE_KT = `package ${ALARM_PKG}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class MornixAlarmPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(MornixAlarmModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

/**
 * Expo Config Plugin that adds a true native Android AlarmManager + ForegroundService
 * continuous looping alarm engine (with JS bridge) so alarms ring continuously on
 * STREAM_ALARM until the user explicitly taps Snooze or Stop.
 */
module.exports = function withNativeAlarmEngine(config) {
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    if (!manifest['uses-permission']) {
      manifest['uses-permission'] = [];
    }
    const existing = new Set(
      manifest['uses-permission'].map((p) => p.$?.['android:name']).filter(Boolean)
    );
    for (const perm of EXTRA_PERMISSIONS) {
      if (!existing.has(perm)) {
        manifest['uses-permission'].push({ $: { 'android:name': perm } });
      }
    }

    const app = manifest.application?.[0];
    if (!app) return mod;

    app.receiver = Array.isArray(app.receiver) ? app.receiver : [];
    const hasAlarmReceiver = app.receiver.some(
      (r) => r.$?.['android:name'] === '.alarm.MornixAlarmReceiver'
    );
    if (!hasAlarmReceiver) {
      app.receiver.push({
        $: {
          'android:name': '.alarm.MornixAlarmReceiver',
          'android:enabled': 'true',
          'android:exported': 'false',
        },
      });
    }

    const hasBootReceiver = app.receiver.some(
      (r) => r.$?.['android:name'] === '.alarm.MornixBootReceiver'
    );
    if (!hasBootReceiver) {
      app.receiver.push({
        $: {
          'android:name': '.alarm.MornixBootReceiver',
          'android:enabled': 'true',
          'android:exported': 'true',
        },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } },
              { $: { 'android:name': 'android.intent.action.TIME_CHANGED' } },
              { $: { 'android:name': 'android.intent.action.TIMEZONE_CHANGED' } },
              { $: { 'android:name': 'android.intent.action.QUICKBOOT_POWERON' } },
            ],
          },
        ],
      });
    }

    app.service = Array.isArray(app.service) ? app.service : [];
    const hasService = app.service.some(
      (s) => s.$?.['android:name'] === '.alarm.MornixAlarmService'
    );
    if (!hasService) {
      app.service.push({
        $: {
          'android:name': '.alarm.MornixAlarmService',
          'android:enabled': 'true',
          'android:exported': 'false',
          'android:foregroundServiceType': 'mediaPlayback',
        },
      });
    }

    const hasWakeCheckReceiver = app.receiver.some(
      (r) => r.$?.['android:name'] === '.alarm.MornixWakeUpCheckReceiver'
    );
    if (!hasWakeCheckReceiver) {
      app.receiver.push({
        $: {
          'android:name': '.alarm.MornixWakeUpCheckReceiver',
          'android:enabled': 'true',
          'android:exported': 'false',
        },
      });
    }

    const hasTileService = app.service.some(
      (s) => s.$?.['android:name'] === '.alarm.MornixQuickTileService'
    );
    if (!hasTileService) {
      app.service.push({
        $: {
          'android:name': '.alarm.MornixQuickTileService',
          'android:label': 'Mornix',
          'android:icon': '@mipmap/ic_launcher',
          'android:permission': 'android.permission.BIND_QUICK_SETTINGS_TILE',
          'android:exported': 'true',
        },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'android.service.quicksettings.action.QS_TILE' } },
            ],
          },
        ],
      });
    }

    return mod;
  });

  // Intercept physical Volume keys & allow lock-screen alarm wake in MainActivity.kt
  config = withMainActivity(config, (mod) => {
    if (mod.modResults.language !== 'kt') return mod;
    let contents = mod.modResults.contents;
    if (contents.includes('mornix_alarm_prefs')) return mod;

    const requiredImports = [
      'import android.content.Context',
      'import android.content.Intent',
      'import android.os.Build',
      'import android.view.KeyEvent',
      'import android.view.WindowManager',
      `import ${ALARM_PKG}.MornixAlarmService`,
    ];
    const missingImports = requiredImports.filter((imp) => !contents.includes(imp));
    if (missingImports.length > 0) {
      contents = contents.replace(
        /package [^\r\n]+/,
        (m) => `${m}\n${missingImports.join('\n')}`
      );
    }

    // Add lock-screen wake support on alarm launch
    const lockScreenSnippet = `
    if (intent?.getBooleanExtra("fromAlarm", false) == true) {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
        setShowWhenLocked(true)
        setTurnScreenOn(true)
      } else {
        @Suppress("DEPRECATION")
        window.addFlags(
          WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        )
      }
      window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }`;

    if (contents.includes('super.onCreate(null)')) {
      contents = contents.replace(
        'super.onCreate(null)',
        `super.onCreate(null)${lockScreenSnippet}`
      );
    } else if (contents.includes('super.onCreate(savedInstanceState)')) {
      contents = contents.replace(
        'super.onCreate(savedInstanceState)',
        `super.onCreate(savedInstanceState)${lockScreenSnippet}`
      );
    }

    // Add physical volume button hook right before final closing brace of MainActivity
    const keyDownMethod = `
  override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
    if (
      MornixAlarmService.isRinging &&
      (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN)
    ) {
      val prefs = getSharedPreferences("mornix_alarm_prefs", Context.MODE_PRIVATE)
      when (prefs.getString("volume_action", "snooze") ?: "snooze") {
        "ignore" -> return true
        "silence" -> {
          val stopIntent = Intent(this, MornixAlarmService::class.java).apply {
            action = MornixAlarmService.ACTION_STOP
          }
          startService(stopIntent)
          return true
        }
        else -> {
          val snoozeIntent = Intent(this, MornixAlarmService::class.java).apply {
            action = MornixAlarmService.ACTION_SNOOZE
            putExtra("alarmId", intent?.getStringExtra("alarmId") ?: "alarm")
            putExtra("snoozeMinutes", 5)
          }
          startService(snoozeIntent)
          return true
        }
      }
    }
    return super.onKeyDown(keyCode, event)
  }
`;
    const lastBrace = contents.lastIndexOf('}');
    if (lastBrace > 0) {
      contents = `${contents.slice(0, lastBrace)}${keyDownMethod}\n}\n`;
    }
    mod.modResults.contents = contents;
    return mod;
  });

  config = withMainApplication(config, (mod) => {
    let contents = mod.modResults.contents;
    if (contents.includes('MornixAlarmPackage')) {
      return mod;
    }
    const importLine = `import ${ALARM_PKG}.MornixAlarmPackage`;
    if (mod.modResults.language === 'kt') {
      if (!contents.includes(importLine)) {
        contents = contents.replace(
          /package [^\r\n]+/,
          (match) => `${match}\n${importLine}`
        );
      }
      contents = contents.replace(
        /PackageList\(this\)\.packages\.apply\s*\{/,
        (match) => `${match}\n        add(MornixAlarmPackage())`
      );
    } else {
      const javaImport = `${importLine};`;
      if (!contents.includes(javaImport)) {
        contents = contents.replace(
          /package [^\r\n]+;/,
          (match) => `${match}\n${javaImport}`
        );
      }
      contents = contents.replace(
        /new PackageList\(this\)\.getPackages\(\);/,
        (match) => `${match}\n      packages.add(new MornixAlarmPackage());`
      );
    }
    mod.modResults.contents = contents;
    return mod;
  });

  config = withDangerousMod(config, [
    'android',
    async (mod) => {
      const targetDir = path.join(
        mod.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'java',
        ...PACKAGE_NAME.split('.'),
        'alarm'
      );
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'MornixAlarmReceiver.kt'), RECEIVER_KT, 'utf8');
      fs.writeFileSync(path.join(targetDir, 'MornixBootReceiver.kt'), BOOT_RECEIVER_KT, 'utf8');
      fs.writeFileSync(path.join(targetDir, 'MornixAlarmService.kt'), SERVICE_KT, 'utf8');
      fs.writeFileSync(path.join(targetDir, 'MornixWakeUpCheckReceiver.kt'), WAKEUP_CHECK_RECEIVER_KT, 'utf8');
      fs.writeFileSync(path.join(targetDir, 'MornixQuickTileService.kt'), QUICK_TILE_SERVICE_KT, 'utf8');
      fs.writeFileSync(path.join(targetDir, 'MornixAlarmModule.kt'), MODULE_KT, 'utf8');
      fs.writeFileSync(path.join(targetDir, 'MornixAlarmPackage.kt'), PACKAGE_KT, 'utf8');
      return mod;
    },
  ]);

  return config;
};
