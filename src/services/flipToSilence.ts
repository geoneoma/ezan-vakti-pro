import { Accelerometer } from 'expo-sensors';
import { Platform } from 'react-native';

let subscription: { remove: () => void } | null = null;
let consecutiveFaceDownCount = 0;

export function stopFlipToSilenceWatcher(): void {
  if (subscription) {
    try {
      subscription.remove();
    } catch {
      // Ignore cleanup errors
    }
    subscription = null;
  }
  consecutiveFaceDownCount = 0;
}

/**
 * Watches the accelerometer while audio is playing.
 * Calls `onFlip` and stops watching after 2 consecutive face-down samples (z < -0.78).
 */
export function startFlipToSilenceWatcher(onFlip: () => void): void {
  stopFlipToSilenceWatcher();
  if (Platform.OS === 'web') return;

  try {
    Accelerometer.setUpdateInterval(150);
    subscription = Accelerometer.addListener(({ z }) => {
      if (z < -0.78) {
        consecutiveFaceDownCount += 1;
        if (consecutiveFaceDownCount >= 2) {
          stopFlipToSilenceWatcher();
          onFlip();
        }
      } else {
        consecutiveFaceDownCount = 0;
      }
    });
  } catch {
    stopFlipToSilenceWatcher();
  }
}
