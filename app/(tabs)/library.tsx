import React from 'react';
import { PhasePlaceholder } from '../../src/components/PhasePlaceholder';

export default function LibraryScreen() {
  return (
    <PhasePlaceholder
      phaseLabel="Faz 3 • Kütüphane"
      icon="book-outline"
      title="Kütüphane & Araçlar"
      subtitle="Çevrimdışı okuma kaynakları, dualar, hesaplayıcılar ve yakın camiler."
      features={[
        {
          icon: 'book-outline',
          title: "Kur'an-ı Kerim & Türkçe Meal",
          description: 'Sure/cüz listesi, Diyanet & Elmalılı meali, yer imi ve çevrimdışı indirme.',
        },
        {
          icon: 'sparkles-outline',
          title: 'Esmaül Hüsna & Namaz Duaları',
          description: 'Tamamı çevrimdışı JSON paketli 99 isim ve temel namaz sure/duaları.',
        },
        {
          icon: 'calculator-outline',
          title: 'Zekat, Fitre & Yakın Camiler',
          description: 'Güncel değer girişli hesaplayıcı ve OpenStreetMap tabanlı cami bulucu.',
        },
      ]}
    />
  );
}
