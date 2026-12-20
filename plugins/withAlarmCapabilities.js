const { withAndroidManifest, withInfoPlist, withEntitlementsPlist } = require('expo/config-plugins');

const ANDROID_PERMISSIONS = [
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.USE_FULL_SCREEN_INTENT',
  'android.permission.WAKE_LOCK',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.VIBRATE',
  'android.permission.POST_NOTIFICATIONS',
];

/**
 * Configures native Android & iOS capabilities so scheduled alarms can
 * fire accurately, wake the screen, and ring even when the app is closed.
 * Also adds the NFC reader description/entitlement used by the optional
 * NFC tag dismissal challenge.
 */
module.exports = function withAlarmCapabilities(config) {
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    if (!manifest['uses-permission']) {
      manifest['uses-permission'] = [];
    }

    const existing = new Set(
      manifest['uses-permission'].map((p) => p.$?.['android:name']).filter(Boolean)
    );

    for (const perm of ANDROID_PERMISSIONS) {
      if (!existing.has(perm)) {
        manifest['uses-permission'].push({
          $: { 'android:name': perm },
        });
      }
    }

    const app = manifest.application?.[0];
    if (app && Array.isArray(app.activity)) {
      const mainActivity = app.activity.find(
        (act) => act.$?.['android:name'] === '.MainActivity'
      );
      if (mainActivity && mainActivity.$) {
        mainActivity.$['android:showWhenLocked'] = 'true';
        mainActivity.$['android:turnScreenOn'] = 'true';
      }
    }

    return mod;
  });

  config = withInfoPlist(config, (mod) => {
    const bgModes = Array.isArray(mod.modResults.UIBackgroundModes)
      ? mod.modResults.UIBackgroundModes
      : [];
    if (!bgModes.includes('audio')) {
      bgModes.push('audio');
    }
    mod.modResults.UIBackgroundModes = bgModes;
    mod.modResults.NFCReaderUsageDescription =
      'Allow ByDrop Alarm to scan NFC tags to dismiss wake-up challenges.';
    return mod;
  });

  config = withEntitlementsPlist(config, (mod) => {
    const formats = Array.isArray(mod.modResults['com.apple.developer.nfc.readersession.formats'])
      ? mod.modResults['com.apple.developer.nfc.readersession.formats']
      : [];
    if (!formats.includes('NDEF')) formats.push('NDEF');
    mod.modResults['com.apple.developer.nfc.readersession.formats'] = formats;
    return mod;
  });

  return config;
};
