const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const PACKAGE_NAME = 'com.mornix.app';
const WIDGET_PKG = `${PACKAGE_NAME}.widget`;

const WIDGET_STRINGS = [
  {
    name: 'mornix_widget_clock_desc',
    value: 'Live Mornix clock and next alarm card with Liquid Glass styling.',
  },
  {
    name: 'mornix_widget_quick_desc',
    value: 'Compact Mornix glass dock with live clock and quick + Alarm action.',
  },
];

const CLOCK_WIDGET_PROVIDER_KT = `package ${WIDGET_PKG}

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import ${PACKAGE_NAME}.R

/**
 * 4x2 Apple Liquid Glass-styled live clock & next alarm widget for Mornix.
 * Uses native TextClock so the system updates time with zero background battery drain.
 */
class MornixClockWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    for (appWidgetId in appWidgetIds) {
      updateWidget(context, appWidgetManager, appWidgetId)
    }
  }

  companion object {
    private const val PREFS_NAME = "mornix_widget_prefs"
    private const val KEY_NEXT_ALARM = "next_alarm_label"
    private const val REQUEST_CODE_OPEN = 4101

    fun updateWidget(
      context: Context,
      appWidgetManager: AppWidgetManager,
      appWidgetId: Int
    ) {
      val views = RemoteViews(context.packageName, R.layout.mornix_widget_clock)

      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      val nextAlarm = prefs.getString(KEY_NEXT_ALARM, null)?.trim()
      val statusText = if (!nextAlarm.isNullOrEmpty()) {
        "\u25CF $nextAlarm"
      } else {
        "\u25CF Tap to view alarms"
      }
      views.setTextViewText(R.id.mornix_widget_alarm_status, statusText)

      val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      } ?: Intent(Intent.ACTION_VIEW, Uri.parse("mornix://")).apply {
        setPackage(context.packageName)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      }

      val pendingIntent = PendingIntent.getActivity(
        context,
        REQUEST_CODE_OPEN,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      views.setOnClickPendingIntent(R.id.mornix_widget_clock_root, pendingIntent)

      appWidgetManager.updateAppWidget(appWidgetId, views)
    }
  }
}
`;

const QUICK_WIDGET_PROVIDER_KT = `package ${WIDGET_PKG}

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import ${PACKAGE_NAME}.R

/**
 * 4x1 compact Liquid Glass dock widget with live clock and glowing + Alarm pill button.
 */
class MornixQuickWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    for (appWidgetId in appWidgetIds) {
      updateWidget(context, appWidgetManager, appWidgetId)
    }
  }

  companion object {
    private const val REQUEST_CODE_OPEN = 4102
    private const val REQUEST_CODE_ADD_ALARM = 4103

    fun updateWidget(
      context: Context,
      appWidgetManager: AppWidgetManager,
      appWidgetId: Int
    ) {
      val views = RemoteViews(context.packageName, R.layout.mornix_widget_quick)

      val openIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      } ?: Intent(Intent.ACTION_VIEW, Uri.parse("mornix://")).apply {
        setPackage(context.packageName)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      }

      val openPending = PendingIntent.getActivity(
        context,
        REQUEST_CODE_OPEN,
        openIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      views.setOnClickPendingIntent(R.id.mornix_widget_quick_root, openPending)

      val addAlarmIntent = Intent(Intent.ACTION_VIEW, Uri.parse("mornix://set-alarm")).apply {
        setPackage(context.packageName)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      }
      val resolvedAddIntent = if (addAlarmIntent.resolveActivity(context.packageManager) != null) {
        addAlarmIntent
      } else {
        openIntent
      }

      val addAlarmPending = PendingIntent.getActivity(
        context,
        REQUEST_CODE_ADD_ALARM,
        resolvedAddIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      views.setOnClickPendingIntent(R.id.mornix_widget_quick_add, addAlarmPending)

      appWidgetManager.updateAppWidget(appWidgetId, views)
    }
  }
}
`;

const GLASS_BG_XML = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <!-- Specular white-tinted glass border -->
  <item>
    <shape android:shape="rectangle">
      <corners android:radius="28dp" />
      <gradient
        android:angle="270"
        android:startColor="#66FFFFFF"
        android:centerColor="#22C9D8FF"
        android:endColor="#12FFFFFF" />
    </shape>
  </item>

  <!-- Deep obsidian-indigo translucent glass body -->
  <item
    android:top="1dp"
    android:left="1dp"
    android:right="1dp"
    android:bottom="1dp">
    <shape android:shape="rectangle">
      <corners android:radius="27dp" />
      <gradient
        android:angle="315"
        android:startColor="#E610172E"
        android:centerColor="#DB0B1022"
        android:endColor="#E6080B16" />
    </shape>
  </item>

  <!-- Delicate top inner specular sheen -->
  <item
    android:top="1dp"
    android:left="1dp"
    android:right="1dp"
    android:bottom="60dp">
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

const QUICK_BG_XML = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <!-- Specular hairline border -->
  <item>
    <shape android:shape="rectangle">
      <corners android:radius="26dp" />
      <gradient
        android:angle="270"
        android:startColor="#60FFFFFF"
        android:centerColor="#20C9D8FF"
        android:endColor="#12FFFFFF" />
    </shape>
  </item>

  <!-- Frosted obsidian-indigo capsule -->
  <item
    android:top="1dp"
    android:left="1dp"
    android:right="1dp"
    android:bottom="1dp">
    <shape android:shape="rectangle">
      <corners android:radius="25dp" />
      <gradient
        android:angle="315"
        android:startColor="#E6111934"
        android:centerColor="#DB0B1022"
        android:endColor="#E6090D1A" />
    </shape>
  </item>

  <!-- Subtle top highlight -->
  <item
    android:top="1dp"
    android:left="1dp"
    android:right="1dp"
    android:bottom="28dp">
    <shape android:shape="rectangle">
      <corners
        android:topLeftRadius="25dp"
        android:topRightRadius="25dp"
        android:bottomLeftRadius="0dp"
        android:bottomRightRadius="0dp" />
      <gradient
        android:angle="270"
        android:startColor="#24FFFFFF"
        android:endColor="#00FFFFFF" />
    </shape>
  </item>
</layer-list>
`;

const GLASS_PILL_XML = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"
  android:shape="rectangle">
  <corners android:radius="999dp" />
  <solid android:color="#228BA5FF" />
  <stroke
    android:width="1dp"
    android:color="#38CFE0FF" />
</shape>
`;

const ACCENT_PILL_XML = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <!-- Soft outer luminous rim -->
  <item>
    <shape android:shape="rectangle">
      <corners android:radius="999dp" />
      <gradient
        android:angle="270"
        android:startColor="#88C5DAFF"
        android:endColor="#444A6CF7" />
    </shape>
  </item>

  <!-- Glowing Mornix indigo-blue pill fill -->
  <item
    android:top="1dp"
    android:left="1dp"
    android:right="1dp"
    android:bottom="1dp">
    <shape android:shape="rectangle">
      <corners android:radius="999dp" />
      <gradient
        android:angle="0"
        android:startColor="#5B8DEF"
        android:endColor="#4666F2" />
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
  android:paddingLeft="18dp"
  android:paddingTop="14dp"
  android:paddingRight="18dp"
  android:paddingBottom="14dp">

  <!-- Top row: brand glass pill + date -->
  <LinearLayout
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:gravity="center_vertical"
    android:orientation="horizontal">

    <TextView
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:background="@drawable/mornix_widget_glass_pill"
      android:fontFamily="sans-serif-medium"
      android:includeFontPadding="false"
      android:paddingLeft="10dp"
      android:paddingTop="4dp"
      android:paddingRight="10dp"
      android:paddingBottom="4dp"
      android:singleLine="true"
      android:text="Mornix \u00B7 Zero Ads"
      android:textColor="#DCE6FF"
      android:textSize="11sp" />

    <TextView
      android:layout_width="0dp"
      android:layout_height="0dp"
      android:layout_weight="1" />

    <TextClock
      android:id="@+id/mornix_widget_date"
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:fontFamily="sans-serif-medium"
      android:format12Hour="EEE, MMM d"
      android:format24Hour="EEE, MMM d"
      android:includeFontPadding="false"
      android:singleLine="true"
      android:textColor="#AEBBE0"
      android:textSize="12sp" />
  </LinearLayout>

  <!-- Center live clock -->
  <LinearLayout
    android:layout_width="match_parent"
    android:layout_height="0dp"
    android:layout_weight="1"
    android:gravity="bottom|start"
    android:orientation="horizontal"
    android:paddingTop="4dp"
    android:paddingBottom="4dp">

    <TextClock
      android:id="@+id/mornix_widget_time"
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:fontFamily="sans-serif-light"
      android:format12Hour="hh:mm"
      android:format24Hour="HH:mm"
      android:includeFontPadding="false"
      android:singleLine="true"
      android:textColor="#F5F7FF"
      android:textSize="44sp" />

    <TextClock
      android:id="@+id/mornix_widget_ampm"
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:layout_marginLeft="6dp"
      android:layout_marginBottom="7dp"
      android:fontFamily="sans-serif-medium"
      android:format12Hour="a"
      android:format24Hour=""
      android:includeFontPadding="false"
      android:singleLine="true"
      android:textColor="#8EA8FF"
      android:textSize="14sp" />
  </LinearLayout>

  <!-- Bottom row: next alarm indicator pill -->
  <LinearLayout
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:gravity="center_vertical"
    android:orientation="horizontal">

    <TextView
      android:id="@+id/mornix_widget_alarm_status"
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:background="@drawable/mornix_widget_glass_pill"
      android:ellipsize="end"
      android:fontFamily="sans-serif-medium"
      android:includeFontPadding="false"
      android:maxLines="1"
      android:paddingLeft="11dp"
      android:paddingTop="5dp"
      android:paddingRight="11dp"
      android:paddingBottom="5dp"
      android:text="\u25CF Tap to view alarms"
      android:textColor="#E6EEFF"
      android:textSize="11sp" />

    <TextView
      android:layout_width="0dp"
      android:layout_height="0dp"
      android:layout_weight="1" />

    <TextView
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:fontFamily="sans-serif-medium"
      android:includeFontPadding="false"
      android:singleLine="true"
      android:text="Open \u2197"
      android:textColor="#9DB4FF"
      android:textSize="11sp" />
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
  android:paddingLeft="16dp"
  android:paddingTop="8dp"
  android:paddingRight="10dp"
  android:paddingBottom="8dp">

  <LinearLayout
    android:layout_width="0dp"
    android:layout_height="wrap_content"
    android:layout_weight="1"
    android:gravity="center_vertical"
    android:orientation="vertical">

    <TextClock
      android:id="@+id/mornix_widget_quick_time"
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:fontFamily="sans-serif-medium"
      android:format12Hour="hh:mm a"
      android:format24Hour="HH:mm"
      android:includeFontPadding="false"
      android:singleLine="true"
      android:textColor="#F5F7FF"
      android:textSize="20sp" />

    <TextView
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:layout_marginTop="2dp"
      android:fontFamily="sans-serif"
      android:includeFontPadding="false"
      android:singleLine="true"
      android:text="Open Mornix"
      android:textColor="#9FB0D8"
      android:textSize="11sp" />
  </LinearLayout>

  <TextView
    android:id="@+id/mornix_widget_quick_add"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:background="@drawable/mornix_widget_accent_pill"
    android:fontFamily="sans-serif-medium"
    android:gravity="center"
    android:includeFontPadding="false"
    android:paddingLeft="16dp"
    android:paddingTop="10dp"
    android:paddingRight="16dp"
    android:paddingBottom="10dp"
    android:singleLine="true"
    android:text="+ Alarm"
    android:textColor="#FFFFFF"
    android:textSize="13sp" />
</LinearLayout>
`;

const CLOCK_WIDGET_INFO_XML = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
  android:description="@string/mornix_widget_clock_desc"
  android:initialLayout="@layout/mornix_widget_clock"
  android:minWidth="250dp"
  android:minHeight="110dp"
  android:previewLayout="@layout/mornix_widget_clock"
  android:resizeMode="horizontal|vertical"
  android:targetCellWidth="4"
  android:targetCellHeight="2"
  android:updatePeriodMillis="1800000"
  android:widgetCategory="home_screen" />
`;

const QUICK_WIDGET_INFO_XML = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
  android:description="@string/mornix_widget_quick_desc"
  android:initialLayout="@layout/mornix_widget_quick"
  android:minWidth="250dp"
  android:minHeight="40dp"
  android:previewLayout="@layout/mornix_widget_quick"
  android:resizeMode="horizontal"
  android:targetCellWidth="4"
  android:targetCellHeight="1"
  android:updatePeriodMillis="1800000"
  android:widgetCategory="home_screen" />
`;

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
  const exists = app.receiver.some((r) => r.$?.['android:name'] === name);
  if (exists) return;

  app.receiver.push({
    $: {
      'android:name': name,
      'android:label': label,
      'android:exported': 'true',
    },
    'intent-filter': [
      {
        action: [
          { $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } },
        ],
      },
    ],
    'meta-data': [
      {
        $: {
          'android:name': 'android.appwidget.provider',
          'android:resource': resource,
        },
      },
    ],
  });
}

/**
 * Expo Config Plugin adding two dependency-free Apple Liquid Glass Android
 * home-screen widgets (4x2 Clock & Next Alarm, 4x1 Quick Pill Dock).
 */
module.exports = function withAndroidWidgets(config) {
  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (!app) return mod;

    upsertWidgetReceiver(app, {
      name: '.widget.MornixClockWidgetProvider',
      label: 'Mornix Clock',
      resource: '@xml/mornix_clock_widget_info',
    });

    upsertWidgetReceiver(app, {
      name: '.widget.MornixQuickWidgetProvider',
      label: 'Mornix Quick Dock',
      resource: '@xml/mornix_quick_widget_info',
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

      fs.writeFileSync(
        path.join(widgetDir, 'MornixClockWidgetProvider.kt'),
        CLOCK_WIDGET_PROVIDER_KT,
        'utf8'
      );
      fs.writeFileSync(
        path.join(widgetDir, 'MornixQuickWidgetProvider.kt'),
        QUICK_WIDGET_PROVIDER_KT,
        'utf8'
      );

      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_glass_bg.xml'), GLASS_BG_XML, 'utf8');
      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_quick_bg.xml'), QUICK_BG_XML, 'utf8');
      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_glass_pill.xml'), GLASS_PILL_XML, 'utf8');
      fs.writeFileSync(path.join(drawableDir, 'mornix_widget_accent_pill.xml'), ACCENT_PILL_XML, 'utf8');

      fs.writeFileSync(path.join(layoutDir, 'mornix_widget_clock.xml'), CLOCK_LAYOUT_XML, 'utf8');
      fs.writeFileSync(path.join(layoutDir, 'mornix_widget_quick.xml'), QUICK_LAYOUT_XML, 'utf8');

      fs.writeFileSync(path.join(xmlDir, 'mornix_clock_widget_info.xml'), CLOCK_WIDGET_INFO_XML, 'utf8');
      fs.writeFileSync(path.join(xmlDir, 'mornix_quick_widget_info.xml'), QUICK_WIDGET_INFO_XML, 'utf8');

      mergeWidgetStrings(valuesDir);

      return mod;
    },
  ]);

  return config;
};
