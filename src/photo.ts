// Profile photo: pick or take one, crop square, shrink to a small JPEG.
// Kept as a data URI (about 20–40 KB) in saved state, so it survives restarts and app updates without file handling.
import { CameraType, launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync, type ImagePickerOptions } from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'

const SIZE = 320
const OPTIONS: ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 }

export type PhotoResult = { uri: string } | 'cancelled' | 'denied'

export async function getPhoto(from: 'camera' | 'library'): Promise<PhotoResult> {
  if (from === 'camera' && !(await requestCameraPermissionsAsync()).granted) return 'denied'
  const picked = await (from === 'camera' ? launchCameraAsync({ ...OPTIONS, cameraType: CameraType.front }) : launchImageLibraryAsync(OPTIONS))
  if (picked.canceled) return 'cancelled'
  const { uri, width, height } = picked.assets[0]
  const side = Math.min(width, height)
  // The web picker has no crop step, so always crop to the centre square.
  const image = await ImageManipulator.manipulate(uri)
    .crop({ originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side })
    .resize({ width: SIZE, height: SIZE })
    .renderAsync()
  const out = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true })
  return { uri: `data:image/jpeg;base64,${out.base64}` }
}
