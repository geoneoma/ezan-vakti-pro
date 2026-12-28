import React from 'react';
import { PhasePlaceholder } from '../../src/components/PhasePlaceholder';

export default function TrackerScreen() {
  return (
    <PhasePlaceholder
      phaseLabel="Faz 2 • Günlük Kullanım"
      icon="checkbox-outline"
      title="Zikir & Namaz Takibi"
      subtitle="Zikirmatik, kaza namazı sayaçları ve günlük vakit takip sistemi."
      features={[
        {
          icon: 'ellipse-outline',
          title: 'Zikirmatik',
          description: 'Özelleştirilebilir çoklu zikir listesi, hedef halkası ve haptik sayaç.',
        },
        {
          icon: 'layers-outline',
          title: 'Kaza Namazı Sayacı',
          description: '5 vakit + vitir için hızlı +/- sayaç ve tarih aralığından kaza hesaplama.',
        },
        {
          icon: 'checkmark-done-outline',
          title: 'Günlük Vakit & Ramazan Takibi',
          description: 'Kılınan vakitleri işaretleme, haftalık özet ve Hicri dini günler sayacı.',
        },
      ]}
    />
  );
}
