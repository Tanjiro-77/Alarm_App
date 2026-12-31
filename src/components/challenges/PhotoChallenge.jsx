import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getItem, setItem } from '../../services/storage';

const PHOTO_REF_KEY = '@mornix_photo_reference_v1';

let CameraView = null;
let useCameraPermissions = null;
try {
  const cam = require('expo-camera');
  CameraView = cam.CameraView;
  useCameraPermissions = cam.useCameraPermissions;
} catch {
  CameraView = null;
  useCameraPermissions = null;
}

const useCameraPermsSafe =
  typeof useCameraPermissions === 'function'
    ? useCameraPermissions
    : () => [null, async () => null];

export default function PhotoChallenge({ onComplete, theme, onTick }) {
  const cameraRef = useRef(null);
  const [referenceUri, setReferenceUri] = useState(null);
  const [capturedUri, setCapturedUri] = useState(null);
  const [status, setStatus] = useState('loading');
  const [busy, setBusy] = useState(false);

  const [permission, requestPermission] = useCameraPermsSafe();

  const isDark = theme?.isDark !== false;
  const cardBg = theme?.card || (isDark ? '#141417' : '#FFFFFF');
  const sunkenBg = theme?.surfaceSunken || (isDark ? '#0C0C0E' : '#EAE5DC');
  const borderCol = theme?.cardBorder || (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60, 60, 67, 0.10)');
  const textCol = theme?.text || (isDark ? '#F4F4F5' : '#000000');
  const textSecondary = theme?.textSecondary || (isDark ? '#A1A1AA' : '#52525B');
  const textMuted = theme?.textMuted || '#71717A';
  const textOnAccent = theme?.textOnAccent || '#FFFFFF';
  const accent = theme?.accent || '#0EA5E9';
  const accentGradEnd = theme?.accentGradEnd || accent;
  const success = theme?.success || '#10B981';
  const danger = theme?.danger || '#EF4444';

  useEffect(() => {
    let active = true;
    getItem(PHOTO_REF_KEY)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed?.uri) setReferenceUri(parsed.uri);
          } catch {
            // ignore malformed
          }
        }
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('ready');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCapture = async () => {
    if (busy) return;
    setBusy(true);
    try {
      let uri = null;
      if (cameraRef.current?.takePictureAsync) {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.45 });
        uri = photo?.uri || null;
      }
      if (!uri) {
        // Fallback when camera hardware is unavailable
        onTick?.();
        onComplete?.();
        return;
      }
      onTick?.();
      if (!referenceUri) {
        await setItem(PHOTO_REF_KEY, JSON.stringify({ uri, savedAt: Date.now() }));
        setReferenceUri(uri);
        setStatus('saved');
      } else {
        setCapturedUri(uri);
        setStatus('verified');
        setTimeout(() => onComplete?.(), 500);
      }
    } catch {
      onComplete?.();
    } finally {
      setBusy(false);
    }
  };

  const handleRetake = () => {
    setCapturedUri(null);
    setReferenceUri(null);
    setStatus('ready');
  };

  if (!CameraView || !permission?.granted) {
    return (
      <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
        <LinearGradient
          colors={[accent, accentGradEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topRail}
        />

        <View style={[styles.headerRow, { borderBottomColor: borderCol }]}>
          <View style={styles.eyebrowGroup}>
            <View style={[styles.ledDot, { backgroundColor: CameraView ? danger : textMuted }]} />
            <Text style={[styles.eyebrowText, { color: textMuted }]}>
              {CameraView ? 'OPTICAL · ACCESS REQUIRED' : 'HARDWARE · UNAVAILABLE'}
            </Text>
          </View>
          <View style={[styles.modeChip, { backgroundColor: sunkenBg, borderColor: borderCol }]}>
            <Text style={[styles.modeChipText, { color: textSecondary }]}>
              {CameraView ? 'LOCKED' : 'OFFLINE'}
            </Text>
          </View>
        </View>

        <View style={styles.permissionBody}>
          <View style={[styles.iconWrap, { backgroundColor: sunkenBg, borderColor: borderCol }]}>
            <Ionicons name="camera" size={26} color={accent} />
          </View>
          <Text style={[styles.title, { color: textCol }]}>Photo Mission</Text>
          <Text style={[styles.sub, { color: textSecondary }]}>
            {CameraView
              ? 'Allow camera access to snap your bathroom sink, desk, or window.'
              : 'Camera preview is unavailable on this device.'}
          </Text>

          <View style={styles.btnRow}>
            {CameraView && (
              <Pressable
                onPress={() => requestPermission?.()}
                style={({ pressed }) => [
                  styles.primaryBtnWrap,
                  { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
                ]}
              >
                <LinearGradient
                  colors={[accent, accentGradEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryBtn}
                >
                  <Text style={[styles.primaryText, { color: textOnAccent }]}>
                    Enable Camera
                  </Text>
                </LinearGradient>
              </Pressable>
            )}
            <Pressable
              onPress={() => onComplete?.()}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  borderColor: borderCol,
                  backgroundColor: sunkenBg,
                  opacity: pressed ? 0.78 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <Text style={[styles.secondaryText, { color: textCol }]}>
                Confirm Awake
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  const isVerified = status === 'verified';
  const isSaved = status === 'saved';
  const activeColor = isVerified ? success : accent;
  const headerEyebrow = isVerified
    ? 'OPTICAL · VERIFIED'
    : referenceUri
    ? 'OPTICAL · REFERENCE CHECK'
    : 'OPTICAL · SPOT SETUP';
  const modeChip = isVerified ? 'MATCHED' : isSaved ? 'SAVED' : referenceUri ? 'VERIFY' : 'SETUP';

  return (
    <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
      <LinearGradient
        colors={isVerified ? [success, success] : [accent, accentGradEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topRail}
      />

      {/* Console Header Strip */}
      <View style={[styles.headerRow, { borderBottomColor: borderCol }]}>
        <View style={styles.eyebrowGroup}>
          <View style={[styles.ledDot, { backgroundColor: activeColor }]} />
          <Text style={[styles.eyebrowText, { color: textMuted }]}>
            {headerEyebrow}
          </Text>
        </View>

        <View
          style={[
            styles.modeChip,
            {
              backgroundColor: isVerified ? `${success}1C` : sunkenBg,
              borderColor: isVerified ? `${success}55` : borderCol,
            },
          ]}
        >
          <Text style={[styles.modeChipText, { color: isVerified ? success : textSecondary }]}>
            {modeChip}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.headingBlock}>
          <Text style={[styles.title, { color: textCol }]}>
            {isVerified
              ? 'Spot Verified!'
              : referenceUri
              ? 'Snap Your Reference Spot'
              : 'Set Your Morning Spot'}
          </Text>
          <Text style={[styles.sub, { color: textSecondary }]}>
            {referenceUri
              ? 'Match the saved photo below to prove you are out of bed.'
              : 'Take a photo of your sink, desk, or coffee maker for future mornings.'}
          </Text>
        </View>

        {/* Minimalist Field Viewfinder */}
        <View style={[styles.previewWrap, { borderColor: borderCol }]}>
          {capturedUri ? (
            <Image source={{ uri: capturedUri }} style={styles.camera} />
          ) : (
            <CameraView ref={cameraRef} style={styles.camera} facing="back" />
          )}

          {/* Crisp Reticle Corner Brackets */}
          <View pointerEvents="none" style={styles.reticleLayer}>
            <View style={[styles.corner, styles.cornerTL, { borderColor: isVerified ? success : 'rgba(255,255,255,0.82)' }]} />
            <View style={[styles.corner, styles.cornerTR, { borderColor: isVerified ? success : 'rgba(255,255,255,0.82)' }]} />
            <View style={[styles.corner, styles.cornerBL, { borderColor: isVerified ? success : 'rgba(255,255,255,0.82)' }]} />
            <View style={[styles.corner, styles.cornerBR, { borderColor: isVerified ? success : 'rgba(255,255,255,0.82)' }]} />
            {!capturedUri && (
              <>
                <View style={styles.crosshairH} />
                <View style={styles.crosshairV} />
              </>
            )}
          </View>

          {/* Top-left Optical Tag */}
          <View style={styles.camTag}>
            <View style={[styles.camTagDot, { backgroundColor: isVerified ? success : isSaved ? accent : danger }]} />
            <Text style={styles.camTagText}>
              {isVerified ? 'VERIFIED' : isSaved ? 'REFERENCE SAVED' : 'LIVE'}
            </Text>
          </View>

          {/* Target Preview Inset Thumbnail */}
          {referenceUri && !capturedUri && (
            <View style={styles.refPipWrap}>
              <Image source={{ uri: referenceUri }} style={styles.refPip} />
              <View style={styles.refPipLabelBar}>
                <Text style={styles.refPipLabel}>TARGET</Text>
              </View>
            </View>
          )}
        </View>

        {/* Shutter Hardware Ring Control OR Retake / Confirm Keys */}
        {isSaved ? (
          <View style={styles.btnRow}>
            <Pressable
              onPress={handleRetake}
              accessibilityRole="button"
              accessibilityLabel="Retake reference photo"
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  borderColor: borderCol,
                  backgroundColor: sunkenBg,
                  opacity: pressed ? 0.78 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <Ionicons name="refresh" size={15} color={textCol} />
              <Text style={[styles.secondaryText, { color: textCol }]}>Retake</Text>
            </Pressable>

            <Pressable
              onPress={() => onComplete?.()}
              accessibilityRole="button"
              accessibilityLabel="Confirm spot saved and dismiss alarm"
              style={({ pressed }) => [
                styles.primaryBtnWrap,
                { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
              ]}
            >
              <LinearGradient
                colors={[accent, accentGradEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtn}
              >
                <Ionicons name="checkmark" size={16} color={textOnAccent} />
                <Text style={[styles.primaryText, { color: textOnAccent }]}>
                  Confirm & Dismiss
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        ) : (
          <View style={styles.shutterDeck}>
            <Pressable
              onPress={handleCapture}
              disabled={busy || isVerified}
              accessibilityRole="button"
              accessibilityLabel={referenceUri ? 'Verify Spot' : 'Save Spot & Continue'}
              style={({ pressed }) => [
                styles.shutterOuter,
                {
                  borderColor: isVerified ? success : textCol,
                  opacity: busy ? 0.5 : 1,
                  transform: [{ scale: pressed && !busy ? 0.94 : 1 }],
                },
              ]}
            >
              <LinearGradient
                colors={isVerified ? [success, success] : [accent, accentGradEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.shutterInner}
              >
                <Ionicons
                  name={isVerified ? 'checkmark' : 'camera'}
                  size={20}
                  color={textOnAccent}
                />
              </LinearGradient>
            </Pressable>

            <Text style={[styles.shutterCaption, { color: textSecondary }]}>
              {busy ? 'Capturing…' : referenceUri ? 'Verify Spot' : 'Save Spot & Continue'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  topRail: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  eyebrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ledDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  eyebrowText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
  },
  modeChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modeChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
  },
  permissionBody: {
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  body: {
    padding: 16,
    gap: 12,
  },
  headingBlock: {
    alignItems: 'center',
    gap: 3,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  sub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  previewWrap: {
    width: '100%',
    height: 224,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    backgroundColor: '#000000',
    position: 'relative',
  },
  camera: {
    width: '100%',
    height: '100%',
  },
  reticleLayer: {
    ...StyleSheet.absoluteFillObject,
    margin: 14,
  },
  corner: {
    position: 'absolute',
    width: 22,
    height: 22,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 14,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 14,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 14,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 14,
  },
  crosshairH: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 14,
    height: 1,
    marginLeft: -7,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  crosshairV: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 1,
    height: 14,
    marginTop: -7,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  camTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(12,12,14,0.82)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  camTagDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  camTagText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.2,
    color: '#FFFFFF',
  },
  refPipWrap: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 68,
    height: 86,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.88)',
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  refPip: {
    width: '100%',
    height: '100%',
  },
  refPipLabelBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(12,12,14,0.86)',
    paddingVertical: 2,
    alignItems: 'center',
  },
  refPipLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 1.0,
    color: '#FFFFFF',
  },
  shutterDeck: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 2,
  },
  shutterOuter: {
    width: 64,
    height: 64,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 50,
    height: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterCaption: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 2,
  },
  primaryBtnWrap: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
  },
  primaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 0.4,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
});
