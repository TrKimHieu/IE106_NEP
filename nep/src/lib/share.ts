import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import { Share, type ViewInstance } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Shares the card as an image; falls back to plain text if capture or sharing is unavailable (web, some Expo Go builds). */
export async function shareCard(ref: RefObject<ViewInstance | null>, fallbackText: string): Promise<void> {
  try {
    if (!ref.current || !(await Sharing.isAvailableAsync())) throw new Error('unavailable');
    const uri = await captureRef(ref, { format: 'png', quality: 1 });
    await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Chia sẻ thành quả' });
  } catch {
    await Share.share({ message: fallbackText }).catch(() => {});
  }
}
