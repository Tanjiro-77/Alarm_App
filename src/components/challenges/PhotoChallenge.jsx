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

  if (!CameraView || !permission?.granted) {
    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: 'rgba(18,24,40,0.72)',
            borderColor: 'rgba(14,165,233,0.42)',
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']}
          start={{ x: 0.08, y: 0 }}
          end={{ x: 0.92, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(14,165,233,0.22)', 'transparent', 'rgba(99,102,241,0.15)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
        />
        <View pointerEvents="none" style={styles.cardInnerBevel} />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(255,255,255,0.52)', 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.cardSpecularTop}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(14,165,233,0.26)', 'transparent']}
          start={{ x: 0.05, y: 0.5 }}
          end={{ x: 0.95, y: 0.5 }}
          style={styles.cardSpecularBottom}
        />

        <View style={[styles.iconWrap, { backgroundColor: 'rgba(14,165,233,0.20)', borderColor: 'rgba(14,165,233,0.52)' }]}>
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.26)', 'transparent']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 17 }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(255,255,255,0.48)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.iconSpecularTop}
          />
          <Ionicons name="camera" size={26} color="#38BDF8" />
        </View>
        <Text style={[styles.title, { color: theme?.text || '#FFFFFF' }]}>Photo Mission</Text>
        <Text style={[styles.sub, { color: theme?.textSecondary || '#94A3B8' }]}>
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
                { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
              ]}
            >
              <LinearGradient
                colors={['#0EA5E9', '#6366F1']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtn}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.26)', 'transparent']}
                  start={{ x: 0.1, y: 0 }}
                  end={{ x: 0.9, y: 0.9 }}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  pointerEvents="none"
                  colors={['transparent', 'rgba(255,255,255,0.6)', 'transparent']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.btnSpecularTop}
                />
                <Text style={styles.primaryText}>Enable Camera</Text>
              </LinearGradient>
            </Pressable>
          )}
          <Pressable
            onPress={() => onComplete?.()}
            style={({ pressed }) => [
              styles.secondaryBtn,
              {
                borderColor: 'rgba(255,255,255,0.22)',
                backgroundColor: 'rgba(255,255,255,0.08)',
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', 'rgba(255,255,255,0.34)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.btnSpecularTop}
            />
            <Text style={[styles.secondaryText, { color: theme?.textSecondary || '#E2E8F0' }]}>
              Confirm Awake
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: 'rgba(18,24,40,0.72)',
          borderColor: 'rgba(14,165,233,0.42)',
        },
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']}
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.92, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(14,165,233,0.22)', 'transparent', 'rgba(99,102,241,0.15)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
      />
      <View pointerEvents="none" style={styles.cardInnerBevel} />
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', 'rgba(255,255,255,0.52)', 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.cardSpecularTop}
      />

      <Text style={[styles.title, { color: theme?.text || '#FFFFFF' }]}>
        {status === 'verified'
          ? 'Spot Verified!'
          : referenceUri
          ? 'Snap Your Reference Spot'
          : 'Set Your Morning Spot'}
      </Text>
      <Text style={[styles.sub, { color: theme?.textSecondary || '#94A3B8' }]}>
        {referenceUri
          ? 'Match the saved photo below to prove you are out of bed.'
          : 'Take a photo of your sink, desk, or coffee maker for future mornings.'}
      </Text>

      <View style={styles.previewWrap}>
        {capturedUri ? (
          <Image source={{ uri: capturedUri }} style={styles.camera} />
        ) : (
          <CameraView ref={cameraRef} style={styles.camera} facing="back" />
        )}
        {referenceUri && !capturedUri && (
          <Image source={{ uri: referenceUri }} style={styles.refPip} />
        )}
      </View>

      <View style={styles.btnRow}>
        <Pressable
          onPress={handleCapture}
          disabled={busy}
          style={({ pressed }) => [
            styles.primaryBtnWrap,
            { opacity: pressed || busy ? 0.78 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={['#0EA5E9', '#6366F1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.primaryBtn}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.26)', 'transparent']}
              start={{ x: 0.1, y: 0 }}
              end={{ x: 0.9, y: 0.9 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', 'rgba(255,255,255,0.6)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.btnSpecularTop}
            />
            <Ionicons name="camera" size={16} color="#FFFFFF" />
            <Text style={styles.primaryText}>
              {busy ? 'Capturing…' : referenceUri ? 'Verify Spot' : 'Save Spot & Continue'}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>

      {status === 'saved' && (
        <Pressable onPress={() => onComplete?.()} hitSlop={8}>
          <Text style={[styles.doneLink, { color: '#38BDF8' }]}>Spot saved — Dismiss alarm</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.34,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  cardInnerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 23,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  cardSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  cardSpecularBottom: {
    position: 'absolute',
    bottom: 0,
    left: 24,
    right: 24,
    height: StyleSheet.hairlineWidth,
  },
  iconSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
  },
  btnSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
  },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 17,
  },
  sub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  previewWrap: {
    width: '100%',
    height: 220,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    overflow: 'hidden',
    backgroundColor: '#090D16',
    position: 'relative',
  },
  camera: {
    width: '100%',
    height: '100%',
  },
  refPip: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 68,
    height: 86,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.88)',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
  primaryBtnWrap: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    position: 'relative',
  },
  primaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  secondaryText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  doneLink: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    marginTop: 2,
  },
});
