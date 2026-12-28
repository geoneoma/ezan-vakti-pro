import { TurkeyCityOption } from '../types/models';

export const DEFAULT_LOCATION: TurkeyCityOption = {
  city: 'İstanbul',
  district: 'Fatih',
  latitude: 41.0151,
  longitude: 28.9795,
};

/**
 * Offline database of all 81 Turkish provinces plus major districts.
 */
export const TURKEY_LOCATIONS: TurkeyCityOption[] = [
  // İstanbul ilçeleri
  { city: 'İstanbul', district: 'Fatih', latitude: 41.0151, longitude: 28.9795 },
  { city: 'İstanbul', district: 'Kadıköy', latitude: 40.9906, longitude: 29.0290 },
  { city: 'İstanbul', district: 'Üsküdar', latitude: 41.0234, longitude: 29.0152 },
  { city: 'İstanbul', district: 'Beşiktaş', latitude: 41.0422, longitude: 29.0067 },
  { city: 'İstanbul', district: 'Beyoğlu', latitude: 41.0369, longitude: 28.9850 },
  { city: 'İstanbul', district: 'Bakırköy', latitude: 40.9800, longitude: 28.8721 },
  { city: 'İstanbul', district: 'Bağcılar', latitude: 41.0390, longitude: 28.8567 },
  { city: 'İstanbul', district: 'Bahçelievler', latitude: 41.0017, longitude: 28.8603 },
  { city: 'İstanbul', district: 'Beylikdüzü', latitude: 41.0015, longitude: 28.6419 },
  { city: 'İstanbul', district: 'Esenyurt', latitude: 41.0343, longitude: 28.6801 },
  { city: 'İstanbul', district: 'Eyüpsultan', latitude: 41.0478, longitude: 28.9339 },
  { city: 'İstanbul', district: 'Kartal', latitude: 40.8886, longitude: 29.1856 },
  { city: 'İstanbul', district: 'Maltepe', latitude: 40.9357, longitude: 29.1551 },
  { city: 'İstanbul', district: 'Pendik', latitude: 40.8794, longitude: 29.2581 },
  { city: 'İstanbul', district: 'Sarıyer', latitude: 41.1669, longitude: 29.0574 },
  { city: 'İstanbul', district: 'Şişli', latitude: 41.0602, longitude: 28.9877 },
  { city: 'İstanbul', district: 'Ümraniye', latitude: 41.0166, longitude: 29.1247 },
  { city: 'İstanbul', district: 'Zeytinburnu', latitude: 40.9944, longitude: 28.9044 },
  { city: 'İstanbul', district: 'Ataşehir', latitude: 40.9923, longitude: 29.1244 },
  { city: 'İstanbul', district: 'Başakşehir', latitude: 41.0931, longitude: 28.8020 },

  // Ankara ilçeleri
  { city: 'Ankara', district: 'Çankaya', latitude: 39.9208, longitude: 32.8541 },
  { city: 'Ankara', district: 'Keçiören', latitude: 39.9980, longitude: 32.8615 },
  { city: 'Ankara', district: 'Yenimahalle', latitude: 39.9692, longitude: 32.8152 },
  { city: 'Ankara', district: 'Mamak', latitude: 39.9260, longitude: 32.9175 },
  { city: 'Ankara', district: 'Etimesgut', latitude: 39.9461, longitude: 32.6694 },
  { city: 'Ankara', district: 'Sincan', latitude: 39.9742, longitude: 32.5819 },
  { city: 'Ankara', district: 'Altındağ', latitude: 39.9489, longitude: 32.8644 },
  { city: 'Ankara', district: 'Gölbaşı', latitude: 39.7916, longitude: 32.8069 },

  // İzmir ilçeleri
  { city: 'İzmir', district: 'Konak', latitude: 38.4192, longitude: 27.1287 },
  { city: 'İzmir', district: 'Bornova', latitude: 38.4622, longitude: 27.2162 },
  { city: 'İzmir', district: 'Karşıyaka', latitude: 38.4602, longitude: 27.1100 },
  { city: 'İzmir', district: 'Buca', latitude: 38.3894, longitude: 27.1753 },
  { city: 'İzmir', district: 'Karabağlar', latitude: 38.3746, longitude: 27.1362 },
  { city: 'İzmir', district: 'Çiğli', latitude: 38.4979, longitude: 27.0630 },

  // Bursa & Antalya & Adana & Konya major districts
  { city: 'Bursa', district: 'Osmangazi', latitude: 40.1885, longitude: 29.0610 },
  { city: 'Bursa', district: 'Nilüfer', latitude: 40.2116, longitude: 28.9436 },
  { city: 'Bursa', district: 'Yıldırım', latitude: 40.1859, longitude: 29.1066 },
  { city: 'Bursa', district: 'İnegöl', latitude: 40.0781, longitude: 29.5133 },
  { city: 'Antalya', district: 'Muratpaşa', latitude: 36.8969, longitude: 30.7133 },
  { city: 'Antalya', district: 'Kepez', latitude: 36.9389, longitude: 30.7069 },
  { city: 'Antalya', district: 'Konyaaltı', latitude: 36.8639, longitude: 30.6377 },
  { city: 'Antalya', district: 'Alanya', latitude: 36.5444, longitude: 31.9954 },
  { city: 'Adana', district: 'Seyhan', latitude: 37.0000, longitude: 35.3213 },
  { city: 'Adana', district: 'Çukurova', latitude: 37.0497, longitude: 35.2800 },
  { city: 'Konya', district: 'Selçuklu', latitude: 37.8746, longitude: 32.4932 },
  { city: 'Konya', district: 'Meram', latitude: 37.8482, longitude: 32.4637 },

  // Remaining 74 provinces (plus remaining majors)
  { city: 'Adıyaman', district: 'Merkez', latitude: 37.7648, longitude: 38.2786 },
  { city: 'Afyonkarahisar', district: 'Merkez', latitude: 38.7507, longitude: 30.5567 },
  { city: 'Ağrı', district: 'Merkez', latitude: 39.7191, longitude: 43.0503 },
  { city: 'Aksaray', district: 'Merkez', latitude: 38.3687, longitude: 34.0370 },
  { city: 'Amasya', district: 'Merkez', latitude: 40.6499, longitude: 35.8353 },
  { city: 'Ardahan', district: 'Merkez', latitude: 41.1105, longitude: 42.7022 },
  { city: 'Artvin', district: 'Merkez', latitude: 41.1828, longitude: 41.8183 },
  { city: 'Aydın', district: 'Efeler', latitude: 37.8444, longitude: 27.8458 },
  { city: 'Balıkesir', district: 'Karesi', latitude: 39.6484, longitude: 27.8826 },
  { city: 'Bartın', district: 'Merkez', latitude: 41.6344, longitude: 32.3375 },
  { city: 'Batman', district: 'Merkez', latitude: 37.8812, longitude: 41.1351 },
  { city: 'Bayburt', district: 'Merkez', latitude: 40.2552, longitude: 40.2249 },
  { city: 'Bilecik', district: 'Merkez', latitude: 40.1451, longitude: 29.9799 },
  { city: 'Bingöl', district: 'Merkez', latitude: 38.8855, longitude: 40.4966 },
  { city: 'Bitlis', district: 'Merkez', latitude: 38.4006, longitude: 42.1095 },
  { city: 'Bolu', district: 'Merkez', latitude: 40.7350, longitude: 31.6061 },
  { city: 'Burdur', district: 'Merkez', latitude: 37.7203, longitude: 30.2908 },
  { city: 'Çanakkale', district: 'Merkez', latitude: 40.1553, longitude: 26.4142 },
  { city: 'Çankırı', district: 'Merkez', latitude: 40.6013, longitude: 33.6134 },
  { city: 'Çorum', district: 'Merkez', latitude: 40.5506, longitude: 34.9556 },
  { city: 'Denizli', district: 'Pamukkale', latitude: 37.7765, longitude: 29.0864 },
  { city: 'Diyarbakır', district: 'Sur', latitude: 37.9144, longitude: 40.2306 },
  { city: 'Diyarbakır', district: 'Bağlar', latitude: 37.9189, longitude: 40.2072 },
  { city: 'Düzce', district: 'Merkez', latitude: 40.8438, longitude: 31.1565 },
  { city: 'Edirne', district: 'Merkez', latitude: 41.6818, longitude: 26.5623 },
  { city: 'Elazığ', district: 'Merkez', latitude: 38.6810, longitude: 39.2264 },
  { city: 'Erzincan', district: 'Merkez', latitude: 39.7500, longitude: 39.5000 },
  { city: 'Erzurum', district: 'Yakutiye', latitude: 39.9043, longitude: 41.2679 },
  { city: 'Eskişehir', district: 'Odunpazarı', latitude: 39.7767, longitude: 30.5206 },
  { city: 'Eskişehir', district: 'Tepebaşı', latitude: 39.7912, longitude: 30.5060 },
  { city: 'Gaziantep', district: 'Şahinbey', latitude: 37.0662, longitude: 37.3833 },
  { city: 'Gaziantep', district: 'Şehitkamil', latitude: 37.0900, longitude: 37.3672 },
  { city: 'Giresun', district: 'Merkez', latitude: 40.9128, longitude: 38.3895 },
  { city: 'Gümüşhane', district: 'Merkez', latitude: 40.4603, longitude: 39.4814 },
  { city: 'Hakkâri', district: 'Merkez', latitude: 37.5833, longitude: 43.7333 },
  { city: 'Hatay', district: 'Antakya', latitude: 36.2023, longitude: 36.1613 },
  { city: 'Hatay', district: 'İskenderun', latitude: 36.5872, longitude: 36.1735 },
  { city: 'Iğdır', district: 'Merkez', latitude: 39.9167, longitude: 44.0333 },
  { city: 'Isparta', district: 'Merkez', latitude: 37.7648, longitude: 30.5566 },
  { city: 'Kahramanmaraş', district: 'Onikişubat', latitude: 37.5858, longitude: 36.9371 },
  { city: 'Karabük', district: 'Merkez', latitude: 41.2061, longitude: 32.6204 },
  { city: 'Karaman', district: 'Merkez', latitude: 37.1759, longitude: 33.2287 },
  { city: 'Kars', district: 'Merkez', latitude: 40.6167, longitude: 43.1000 },
  { city: 'Kastamonu', district: 'Merkez', latitude: 41.3887, longitude: 33.7827 },
  { city: 'Kayseri', district: 'Melikgazi', latitude: 38.7312, longitude: 35.4787 },
  { city: 'Kayseri', district: 'Kocasinan', latitude: 38.7429, longitude: 35.4872 },
  { city: 'Kırıkkale', district: 'Merkez', latitude: 39.8468, longitude: 33.5153 },
  { city: 'Kırklareli', district: 'Merkez', latitude: 41.7333, longitude: 27.2167 },
  { city: 'Kırşehir', district: 'Merkez', latitude: 39.1425, longitude: 34.1709 },
  { city: 'Kilis', district: 'Merkez', latitude: 36.7184, longitude: 37.1212 },
  { city: 'Kocaeli', district: 'İzmit', latitude: 40.7654, longitude: 29.9408 },
  { city: 'Kocaeli', district: 'Gebze', latitude: 40.8028, longitude: 29.4307 },
  { city: 'Kütahya', district: 'Merkez', latitude: 39.4167, longitude: 29.9833 },
  { city: 'Malatya', district: 'Battalgazi', latitude: 38.3552, longitude: 38.3095 },
  { city: 'Manisa', district: 'Şehzadeler', latitude: 38.6191, longitude: 27.4289 },
  { city: 'Mardin', district: 'Artuklu', latitude: 37.3212, longitude: 40.7245 },
  { city: 'Mersin', district: 'Yenişehir', latitude: 36.8121, longitude: 34.6415 },
  { city: 'Mersin', district: 'Tarsus', latitude: 36.9165, longitude: 34.8952 },
  { city: 'Muğla', district: 'Menteşe', latitude: 37.2153, longitude: 28.3636 },
  { city: 'Muğla', district: 'Bodrum', latitude: 37.0344, longitude: 27.4305 },
  { city: 'Muğla', district: 'Fethiye', latitude: 36.6217, longitude: 29.1164 },
  { city: 'Muş', district: 'Merkez', latitude: 38.7432, longitude: 41.5064 },
  { city: 'Nevşehir', district: 'Merkez', latitude: 38.6939, longitude: 34.6857 },
  { city: 'Niğde', district: 'Merkez', latitude: 37.9667, longitude: 34.6833 },
  { city: 'Ordu', district: 'Altınordu', latitude: 40.9839, longitude: 37.8764 },
  { city: 'Osmaniye', district: 'Merkez', latitude: 37.0742, longitude: 36.2478 },
  { city: 'Rize', district: 'Merkez', latitude: 41.0201, longitude: 40.5234 },
  { city: 'Sakarya', district: 'Adapazarı', latitude: 40.7731, longitude: 30.3948 },
  { city: 'Samsun', district: 'İlkadım', latitude: 41.2867, longitude: 36.3300 },
  { city: 'Samsun', district: 'Atakum', latitude: 41.3287, longitude: 36.2797 },
  { city: 'Siirt', district: 'Merkez', latitude: 37.9333, longitude: 41.9500 },
  { city: 'Sinop', district: 'Merkez', latitude: 42.0231, longitude: 35.1531 },
  { city: 'Sivas', district: 'Merkez', latitude: 39.7477, longitude: 37.0179 },
  { city: 'Şanlıurfa', district: 'Haliliye', latitude: 37.1674, longitude: 38.7955 },
  { city: 'Şırnak', district: 'Merkez', latitude: 37.5164, longitude: 42.4611 },
  { city: 'Tekirdağ', district: 'Süleymanpaşa', latitude: 40.9780, longitude: 27.5117 },
  { city: 'Tekirdağ', district: 'Çorlu', latitude: 41.1592, longitude: 27.8000 },
  { city: 'Tokat', district: 'Merkez', latitude: 40.3167, longitude: 36.5500 },
  { city: 'Trabzon', district: 'Ortahisar', latitude: 41.0027, longitude: 39.7168 },
  { city: 'Tunceli', district: 'Merkez', latitude: 39.1079, longitude: 39.5401 },
  { city: 'Uşak', district: 'Merkez', latitude: 38.6823, longitude: 29.4082 },
  { city: 'Van', district: 'İpekyolu', latitude: 38.4942, longitude: 43.3800 },
  { city: 'Yalova', district: 'Merkez', latitude: 40.6500, longitude: 29.2667 },
  { city: 'Yozgat', district: 'Merkez', latitude: 39.8181, longitude: 34.8147 },
  { city: 'Zonguldak', district: 'Merkez', latitude: 41.4564, longitude: 31.7987 },
];

export function normalizeTurkish(input: string): string {
  return input
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .replace(/Â/g, 'a')
    .replace(/â/g, 'a')
    .toLowerCase()
    .trim();
}

export function searchTurkeyLocations(query: string): TurkeyCityOption[] {
  const norm = normalizeTurkish(query);
  if (!norm) {
    return TURKEY_LOCATIONS.slice(0, 40);
  }
  return TURKEY_LOCATIONS.filter((loc) => {
    const full = normalizeTurkish(`${loc.city} ${loc.district}`);
    return full.includes(norm);
  }).slice(0, 50);
}
