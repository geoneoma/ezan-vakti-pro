import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { PrayerKey, SoundType } from '../types/models';
import { startFlipToSilenceWatcher, stopFlipToSilenceWatcher } from './flipToSilence';

const BUNDLED_SOUNDS: Record<'ezan_chime' | 'soft_bell' | 'pre_alert', number> = {
  ezan_chime: require('../../assets/sounds/ezan_chime.wav'),
  soft_bell: require('../../assets/sounds/soft_bell.wav'),
  pre_alert: require('../../assets/sounds/pre_alert.wav'),
};

let activePlayer: AudioPlayer | null = null;

export interface PickedAudioResult {
  uri: string;
  name: string;
}

/**
 * Lets user choose an MP3/audio file from device storage and copies it into
 * app document storage so it remains available offline.
 */
export async function pickCustomAudio(prayerKey: PrayerKey): Promise<PickedAudioResult | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['audio/*', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const rawName = asset.name || `ozel_${prayerKey}.mp3`;
  const safeExtMatch = rawName.match(/\.(mp3|wav|m4a|ogg|aac)$/i);
  const ext = safeExtMatch ? safeExtMatch[0].toLowerCase() : '.mp3';

  try {
    const soundsDir = new Directory(Paths.document, 'custom_sounds');
    if (!soundsDir.exists) {
      soundsDir.create({ intermediates: true, idempotent: true });
    }
    const targetFile = new File(soundsDir, `custom_${prayerKey}_${Date.now()}${ext}`);
    const sourceFile = new File(asset.uri);
    sourceFile.copy(targetFile);
    return {
      uri: targetFile.uri,
      name: rawName,
    };
  } catch {
    return {
      uri: asset.uri,
      name: rawName,
    };
  }
}

export function stopPreview(): void {
  stopFlipToSilenceWatcher();
  if (activePlayer) {
    try {
      activePlayer.pause();
      activePlayer.remove();
    } catch {
      // Ignore cleanup errors
    }
    activePlayer = null;
  }
}

export async function previewSound(
  soundType: SoundType | 'pre_alert',
  customUri?: string | null,
  flipToSilenceEnabled = false,
  onFlippedStop?: () => void
): Promise<boolean> {
  stopPreview();

  if (soundType === 'silent' || soundType === 'default') {
    return false;
  }

  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
    });

    let player: AudioPlayer | null = null;
    if (soundType === 'custom' && customUri) {
      player = createAudioPlayer({ uri: customUri });
    } else if (soundType === 'ezan_chime' || soundType === 'soft_bell' || soundType === 'pre_alert') {
      player = createAudioPlayer(BUNDLED_SOUNDS[soundType]);
    } else {
      player = createAudioPlayer(BUNDLED_SOUNDS.ezan_chime);
    }

    activePlayer = player;
    player.play();

    if (flipToSilenceEnabled) {
      startFlipToSilenceWatcher(() => {
        stopPreview();
        onFlippedStop?.();
      });
    }

    return true;
  } catch {
    stopPreview();
    return false;
  }
}
