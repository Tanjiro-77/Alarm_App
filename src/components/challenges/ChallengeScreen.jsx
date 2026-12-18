import React from 'react';
import { View, StyleSheet } from 'react-native';
import MathChallenge from './MathChallenge';
import MemoryChallenge from './MemoryChallenge';
import ShakeChallenge from './ShakeChallenge';
import QRCodeChallenge from './QRCodeChallenge';
import NFCChallenge from './NFCChallenge';
import BarcodeChallenge from './BarcodeChallenge';
import { getChallengeType } from '../../constants/challenges';

export default function ChallengeScreen({ 
  challengeId = 'none', 
  difficulty, 
  onComplete, 
  theme,
  onTick 
}) {
  const challengeType = getChallengeType(challengeId);

  // No challenge - just return null (handled by slide to dismiss)
  if (challengeId === 'none') {
    return null;
  }

  const baseProps = {
    difficulty: difficulty || challengeType.defaultDifficulty,
    onComplete,
    theme,
    onTick,
  };

  switch (challengeId) {
    case 'math':
      return <MathChallenge {...baseProps} />;
    case 'memory':
      return <MemoryChallenge {...baseProps} />;
    case 'shake':
      return <ShakeChallenge {...baseProps} />;
    case 'qr_code':
      return <QRCodeChallenge {...baseProps} />;
    case 'nfc':
      return <NFCChallenge {...baseProps} />;
    case 'barcode':
      return <BarcodeChallenge {...baseProps} />;
    default:
      return null;
  }
}