import * as Location from 'expo-location';

export interface GpsLocationResult {
  city: string;
  district: string;
  latitude: number;
  longitude: number;
}

export async function fetchCurrentGpsLocation(): Promise<GpsLocationResult> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Konum izni verilmedi. Şehir listesinden manuel seçim yapabilirsiniz.');
  }

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const latitude = pos.coords.latitude;
  const longitude = pos.coords.longitude;

  let city = 'Mevcut Konum';
  let district = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;

  try {
    const geocoded = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (geocoded.length > 0) {
      const place = geocoded[0];
      city = place.region || place.city || place.subregion || 'Mevcut Konum';
      district = place.subregion || place.district || place.city || place.name || district;
      if (district === city && place.district) {
        district = place.district;
      }
    }
  } catch {
    // Reverse geocoding can fail offline; coordinates still work accurately.
  }

  return { city, district, latitude, longitude };
}
