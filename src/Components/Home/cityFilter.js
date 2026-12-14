// Ana sayfa il filtresi yardımcıları. İl adları serbest metin (Stadium.City / Player.City);
// karşılaştırma Türkçe küçük harf + boşluk/aksan farkı gözetmeden yapılır ("İSTANBUL" = "istanbul ").

/** Karşılaştırma anahtarı; boş il için ''. */
export const cityKey = (city) =>
  (city || '')
    .trim()
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i')
    .replace(/\s+/g, ' ');

/** Maçın ili: sunucunun saha ili, yoksa tesis paketi bilgisi. */
export const matchCity = (m) => m?.stadiumCity || m?.venue?.city || null;
