const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const EXTRA_PERMISSIONS = [
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
  'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.WAKE_LOCK',
  'android.permission.USE_FULL_SCREEN_INTENT',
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
    val label = intent.getStringExtra("label") ?: "Mornix Alarm"
    val soundRes = intent.getStringExtra("soundRes") ?: "mixkit_morning_clock_alarm_1003"
    val serviceIntent = Intent(context, MornixAlarmService::class.java).apply {
      putExtra("label", label)
      putExtra("soundRes", soundRes)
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

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Fires after device reboot / time change so Mornix wakes cleanly to re-sync alarms.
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
      // Launch main app context silently? On Android 10+ we keep this safe by marking resync needed.
      val prefs = context.getSharedPreferences("mornix_alarm_prefs", Context.MODE_PRIVATE)
      prefs.edit().putBoolean("needs_resync", true).apply()
    }
  }
}
`;

const SERVICE_KT = `package ${ALARM_PKG}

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

/**
 * Native foreground alarm playback service that loops audio strictly on STREAM_ALARM
 * so alarms ring reliably even over Silent/DND/locked screens.
 */
class MornixAlarmService : Service() {
  private var mediaPlayer: MediaPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null

  companion object {
    const val CHANNEL_ID = "mornix_native_alarm_fg_v1"
    const val NOTIFICATION_ID = 90421
    const val ACTION_STOP = "com.mornix.app.ACTION_STOP_ALARM"
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      stopSelf()
      return START_NOT_STICKY
    }

    val label = intent?.getStringExtra("label") ?: "Mornix Alarm"
    val soundRes = intent?.getStringExtra("soundRes") ?: ""
    ensureChannel()
    acquireWakeLock()

    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)?.apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    val fullScreenPending = PendingIntent.getActivity(
      this,
      0,
      launchIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val notification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
        .setContentTitle(label)
        .setContentText("Tap to complete your wake-up mission")
        .setSmallIcon(applicationInfo.icon)
        .setCategory(Notification.CATEGORY_ALARM)
        .setOngoing(true)
        .setFullScreenIntent(fullScreenPending, true)
        .setContentIntent(fullScreenPending)
        .build()
    } else {
      Notification.Builder(this)
        .setContentTitle(label)
        .setContentText("Tap to complete your wake-up mission")
        .setSmallIcon(applicationInfo.icon)
        .setOngoing(true)
        .setFullScreenIntent(fullScreenPending, true)
        .setContentIntent(fullScreenPending)
        .build()
    }

    startForeground(NOTIFICATION_ID, notification)
    startAlarmLoop(soundRes)
    return START_STICKY
  }

  private fun acquireWakeLock() {
    if (wakeLock?.isHeld == true) return
    val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return
    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Mornix::AlarmWakeLock").apply {
      acquire(10 * 60 * 1000L)
    }
  }

  private fun startAlarmLoop(soundRes: String) {
    try {
      mediaPlayer?.release()
      val resId = if (soundRes.isNotEmpty()) {
        resources.getIdentifier(soundRes, "raw", packageName)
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
      // Fallback safely without crashing the service
    }
  }

  private fun ensureChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    if (nm.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Native Alarm Engine",
      NotificationManager.IMPORTANCE_HIGH
    ).apply {
      description = "Full-screen lock-screen alarms on the alarm audio stream"
      setBypassDnd(true)
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    nm.createNotificationChannel(channel)
  }

  override fun onDestroy() {
    try {
      mediaPlayer?.stop()
      mediaPlayer?.release()
    } catch (_: Exception) {
    } finally {
      mediaPlayer = null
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

/**
 * Expo Config Plugin that adds native Android AlarmManager / ForegroundService /
 * BootReceiver boilerplate while keeping the project 100% Expo / EAS managed.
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
      (r) => r.$?.['android:name'] === `.alarm.MornixAlarmReceiver`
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
      return mod;
    },
  ]);

  return config;
};
