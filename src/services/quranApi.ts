import { getSurahMeta } from '../data/surahMetadata';
import {
  CachedSurahPayload,
  QuranAyah,
  getCachedSurah,
  saveCachedSurah,
} from '../db/quranRepository';

interface AlQuranAyah {
  numberInSurah: number;
  text: string;
  audio?: string;
}

interface AlQuranEdition {
  edition: { identifier: string };
  ayahs: AlQuranAyah[];
}

interface AlQuranResponse {
  code: number;
  data: AlQuranEdition[];
}

export async function fetchAndCacheSurah(
  surahNumber: number,
  forceRefresh = false,
  timeoutMs = 12000
): Promise<{ payload: CachedSurahPayload; fromCache: boolean }> {
  if (!forceRefresh) {
    const cached = await getCachedSurah(surahNumber);
    if (cached && cached.ayahs.length > 0) {
      return { payload: cached, fromCache: true };
    }
  }

  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,tr.diyanet,tr.yazir,ar.alafasy`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Kur'an API HTTP ${res.status}`);
    }
    const json = (await res.json()) as AlQuranResponse;
    if (!json || !Array.isArray(json.data) || json.data.length === 0) {
      throw new Error('Sure verisi alınamadı.');
    }

    const arEd = json.data.find((e) => e.edition.identifier === 'quran-uthmani');
    const diyanetEd = json.data.find((e) => e.edition.identifier === 'tr.diyanet');
    const yazirEd = json.data.find((e) => e.edition.identifier === 'tr.yazir');
    const audioEd = json.data.find((e) => e.edition.identifier === 'ar.alafasy');

    const count = arEd?.ayahs.length ?? diyanetEd?.ayahs.length ?? 0;
    if (count === 0) {
      throw new Error('Sure ayet listesi boş döndü.');
    }

    const ayahs: QuranAyah[] = [];
    for (let i = 0; i < count; i++) {
      const ar = arEd?.ayahs[i];
      const diy = diyanetEd?.ayahs[i];
      const yaz = yazirEd?.ayahs[i];
      const aud = audioEd?.ayahs[i];
      ayahs.push({
        numberInSurah: ar?.numberInSurah ?? diy?.numberInSurah ?? i + 1,
        arabic: ar?.text ?? '',
        diyanet: diy?.text ?? '',
        yazir: yaz?.text ?? diy?.text ?? '',
        audioUrl: aud?.audio ?? null,
      });
    }

    const meta = getSurahMeta(surahNumber);
    const payload: CachedSurahPayload = {
      surahNumber,
      nameTr: meta?.nameTr ?? `Sure ${surahNumber}`,
      nameAr: meta?.nameAr ?? '',
      ayahs,
      fetchedAt: Date.now(),
    };

    await saveCachedSurah(payload);
    return { payload, fromCache: false };
  } finally {
    clearTimeout(timer);
  }
}
