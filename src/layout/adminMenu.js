/**
 * Menüde seçili öğe: yolu (ve varsa sorgu parametreleri) adresle eşleşen en uzun anahtar.
 * "?view=pending" gibi sorgulu anahtarlar, aynı yoldaki sorgusuz anahtara tercih edilir.
 * Menüye eklenen her sayfa kendiliğinden vurgulanır (anahtarlar menü öğelerinden türetilir).
 */
export function selectedMenuKey(items, pathname, search, fallback) {
  const keys = [];
  const walk = (list) =>
    (list || []).forEach((it) => {
      if (it?.children) walk(it.children);
      else if (it?.key) keys.push(it.key);
    });
  walk(items);
  const path = pathname.replace(/\/$/, '').toLowerCase();
  const params = new URLSearchParams(search);
  let best = null;
  let bestScore = -1;
  keys.forEach((key) => {
    const [keyPath, keyQuery] = key.split('?');
    const kp = keyPath.toLowerCase();
    if (path !== kp && !path.startsWith(`${kp}/`)) return;
    const query = new URLSearchParams(keyQuery || '');
    let queryMatches = true;
    query.forEach((value, name) => {
      if (params.get(name) !== value) queryMatches = false;
    });
    if (!queryMatches) return;
    const score = kp.length * 10 + (keyQuery ? 1 : 0);
    if (score > bestScore) {
      best = key;
      bestScore = score;
    }
  });
  return best || fallback;
}
