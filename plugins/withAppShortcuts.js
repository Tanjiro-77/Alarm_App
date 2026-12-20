const {
  withAndroidManifest,
  withDangerousMod,
  withInfoPlist,
  withAppDelegate,
} = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const SHORTCUTS = [
  {
    id: 'new-alarm',
    type: 'com.bydrop.alarm.shortcut.NEW_ALARM',
    title: 'New Alarm',
    subtitle: 'Set an alarm quickly',
    iosIcon: 'UIApplicationShortcutIconTypeAdd',
    url: 'bydropalarm://set-alarm',
  },
  {
    id: 'start-timer',
    type: 'com.bydrop.alarm.shortcut.START_TIMER',
    title: 'Start Timer',
    subtitle: 'Open timers',
    iosIcon: 'UIApplicationShortcutIconTypePlay',
    url: 'bydropalarm://timer',
  },
  {
    id: 'focus',
    type: 'com.bydrop.alarm.shortcut.FOCUS',
    title: 'Focus Session',
    subtitle: 'Start a Pomodoro',
    iosIcon: 'UIApplicationShortcutIconTypeAlarm',
    url: 'bydropalarm://focus',
  },
  {
    id: 'stats',
    type: 'com.bydrop.alarm.shortcut.STATS',
    title: 'Wake Stats',
    subtitle: 'View sleep analytics',
    iosIcon: 'UIApplicationShortcutIconTypeSearch',
    url: 'bydropalarm://stats',
  },
];

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildAndroidShortcutsXml() {
  const items = SHORTCUTS.map((shortcut, index) => {
    const rank = index;
    const dataUri = shortcut.url.replace(/^bydropalarm:\/\//, 'bydropalarm://');
    return `    <shortcut
        android:shortcutId="${escapeXml(shortcut.id)}"
        android:enabled="true"
        android:icon="@mipmap/ic_launcher"
        android:shortcutShortLabel="@string/shortcut_${shortcut.id.replace(/-/g, '_')}_short"
        android:shortcutLongLabel="@string/shortcut_${shortcut.id.replace(/-/g, '_')}_long"
        android:rank="${rank}">
      <intent
          android:action="android.intent.action.VIEW"
          android:data="${escapeXml(dataUri)}"
          android:targetClass="com.bydrop.alarm.MainActivity"
          android:targetPackage="com.bydrop.alarm" />
    </shortcut>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
${items}
</shortcuts>
`;
}

function buildAndroidStringsXml() {
  const entries = SHORTCUTS.map((shortcut) => {
    const key = shortcut.id.replace(/-/g, '_');
    return `    <string name="shortcut_${key}_short">${escapeXml(shortcut.title)}</string>
    <string name="shortcut_${key}_long">${escapeXml(shortcut.subtitle)}</string>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
${entries}
</resources>
`;
}

module.exports = function withAppShortcuts(config) {
  config = withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationShortcutItems = SHORTCUTS.map((shortcut) => ({
      UIApplicationShortcutItemType: shortcut.type,
      UIApplicationShortcutItemTitle: shortcut.title,
      UIApplicationShortcutItemSubtitle: shortcut.subtitle,
      UIApplicationShortcutItemIconType: shortcut.iosIcon,
      UIApplicationShortcutItemUserInfo: { url: shortcut.url },
    }));
    return mod;
  });

  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    const app = manifest.application && manifest.application[0];
    if (app) {
      const activities = app.activity || [];
      const mainActivity = activities.find(
        (activity) => activity.$ && activity.$['android:name'] === '.MainActivity'
      );
      if (mainActivity) {
        mainActivity['meta-data'] = mainActivity['meta-data'] || [];
        const hasShortcutsMeta = mainActivity['meta-data'].some(
          (meta) => meta.$ && meta.$['android:name'] === 'android.app.shortcuts'
        );
        if (!hasShortcutsMeta) {
          mainActivity['meta-data'].push({
            $: {
              'android:name': 'android.app.shortcuts',
              'android:resource': '@xml/shortcuts',
            },
          });
        }
      }
    }
    return mod;
  });

  config = withDangerousMod(config, [
    'android',
    async (mod) => {
      const projectRoot = mod.modRequest.platformProjectRoot;
      const resDir = path.join(projectRoot, 'app', 'src', 'main', 'res');
      const xmlDir = path.join(resDir, 'xml');
      const valuesDir = path.join(resDir, 'values');
      fs.mkdirSync(xmlDir, { recursive: true });
      fs.mkdirSync(valuesDir, { recursive: true });
      fs.writeFileSync(path.join(xmlDir, 'shortcuts.xml'), buildAndroidShortcutsXml());

      // Add shortcut label strings without overwriting existing string resources.
      const stringsPath = path.join(valuesDir, 'strings.xml');
      const existing = fs.existsSync(stringsPath) ? fs.readFileSync(stringsPath, 'utf8') : '';
      const additions = SHORTCUTS.filter((shortcut) => {
        const key = shortcut.id.replace(/-/g, '_');
        return !existing.includes(`name="shortcut_${key}_short"`);
      });
      if (additions.length > 0) {
        const block = buildAndroidStringsXml()
          .replace(/^[\s\S]*?<resources>\n?/, '')
          .replace(/<\/resources>\s*$/, '');
        if (existing && existing.includes('</resources>')) {
          fs.writeFileSync(
            stringsPath,
            existing.replace('</resources>', `${block}</resources>`)
          );
        } else {
          fs.writeFileSync(stringsPath, buildAndroidStringsXml());
        }
      }
      return mod;
    },
  ]);

  // iOS: forward shortcut taps to React Native's Linking manager so JS can
  // navigate to the right screen. Cold-start shortcuts are also captured in
  // didFinishLaunchingWithOptions by the same helper.
  config = withAppDelegate(config, (mod) => {
    if (mod.modResults.language !== 'swift') {
      return mod;
    }
    let src = mod.modResults.contents;
    if (src.includes('performActionFor shortcutItem')) {
      return mod;
    }

    const helper = `
  // ByDrop Alarm: forward home-screen quick actions to the JS router.
  private func handleShortcutUrl(_ url: URL) {
    let options: [UIApplication.OpenURLOptionsKey: Any] = [:]
    RCTLinkingManager.application(UIApplication.shared, open: url, options: options)
  }

  public override func application(
    _ application: UIApplication,
    performActionFor shortcutItem: UIApplicationShortcutItem,
    completionHandler: @escaping (Bool) -> Void
  ) {
    if let urlString = shortcutItem.userInfo?["url"] as? String,
       let url = URL(string: urlString) {
      handleShortcutUrl(url)
      completionHandler(true)
      return
    }
    completionHandler(false)
  }
`;

    const didFinishAnchor = 'return super.application(application, didFinishLaunchingWithOptions: launchOptions)';
    if (src.includes(didFinishAnchor)) {
      src = src.replace(
        didFinishAnchor,
        `if let shortcutItem = launchOptions?[.shortcutItem] as? UIApplicationShortcutItem,
       let urlString = shortcutItem.userInfo?["url"] as? String,
       let url = URL(string: urlString) {
      handleShortcutUrl(url)
    }
    ${didFinishAnchor}`
      );
    }

    const lastBrace = src.lastIndexOf('}');
    if (lastBrace !== -1) {
      src = `${src.slice(0, lastBrace)}${helper}${src.slice(lastBrace)}`;
    }
    mod.modResults.contents = src;
    return mod;
  });

  return config;
};

module.exports.SHORTCUTS = SHORTCUTS;
module.exports.buildAndroidShortcutsXml = buildAndroidShortcutsXml;
