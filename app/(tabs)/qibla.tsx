import React from 'react';
import { PhasePlaceholder } from '../../src/components/PhasePlaceholder';

export default function QiblaScreen() {
  return (
    <PhasePlaceholder
      phaseLabel="Faz 2 • Pro Özellikler"
      icon="compass-outline"
      title="Kıble Pusulası"
      subtitle="Eğim telafili sensörlerle yüksek hassasiyetli Kâbe yönü ve harita görünümü."
      features={[
        {
          icon: 'speedometer-outline',
          title: '60 FPS Eğim Telafili Pusula',
          description: 'Manyetometre ve ivmeölçer birleşimi ile telefonu eğik tutsanız da doğru yön.',
        },
        {
          icon: 'radio-outline',
          title: 'Haptik Hizalama Uyarısı',
          description: 'Kıble yönüne yaklaştığınızda yeşil vurgu ve hafif titreşim geri bildirimi.',
        },
        {
          icon: 'map-outline',
          title: 'Harita Yön Çizgisi',
          description: 'Bulunduğunuz noktadan Kâbe’ye doğrudan açı ve mesafe gösterimi.',
        },
      ]}
    />
  );
}
