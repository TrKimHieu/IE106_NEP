import type { ImagePickerOptions } from 'expo-image-picker';

// Photos are kept inline (data: URI) inside the one `nep:v1` save. Android's AsyncStorage
// cannot read back a value over ~2 MB, so an uncompressed photo could make the next launch
// fail to load and fall back to the seed. Crop + compress, and refuse anything still large.

/** Picker options for a Bảng tin photo: 16:9 crop, strong JPEG compression. */
export const POST_PHOTO_OPTIONS: ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 0.3, base64: true };

/** About 300 KB of image data per photo. */
export const MAX_PHOTO_CHARS = 400_000;

export function photoTooBig(uri: string): boolean {
  return uri.length >= MAX_PHOTO_CHARS;
}
