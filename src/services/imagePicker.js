import * as ImagePicker from 'expo-image-picker';

// Handles native permissions and picker launch; UI feedback stays in the screen.
export async function pickItemImage(useCamera) {
  const permission = useCamera
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) return { status: 'permission-denied' };

  const result = useCamera
    ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.75 })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });

  if (result.canceled || !result.assets?.[0]?.uri) return { status: 'cancelled' };
  return { status: 'selected', uri: result.assets[0].uri };
}
