import { PENDING_INVITE_KEY } from '../../api/invite';

/**
 * Giriş / kayıttan sonra dönülecek davet kodu (localStorage, PENDING_INVITE_KEY).
 * { code, at } olarak saklanır ve 24 saat sonra geçersiz sayılır: yarım kalmış bir davet
 * sonraki her girişi davet sayfasına yönlendirmesin. Eski biçim (düz metin kod) süresiz olduğu için silinir.
 */
export const PENDING_INVITE_TTL_MS = 24 * 60 * 60 * 1000;

const safe = (fn, fallback = null) => {
  try {
    return fn();
  } catch {
    return fallback; // gizli pencere / engellenmiş depolama
  }
};

export const savePendingInvite = (code) =>
  safe(() => localStorage.setItem(PENDING_INVITE_KEY, JSON.stringify({ code: String(code), at: Date.now() })));

/** code verilirse yalnızca o davet saklıysa siler */
export const clearPendingInvite = (code) =>
  safe(() => {
    if (code && readPendingInvite() !== String(code)) return;
    localStorage.removeItem(PENDING_INVITE_KEY);
  });

/** Geçerli (24 saatten yeni) davet kodu ya da null. Süresi geçmiş / bozuk kayıt silinir. */
export function readPendingInvite() {
  return safe(() => {
    const raw = localStorage.getItem(PENDING_INVITE_KEY);
    if (!raw) return null;
    let entry = null;
    try {
      entry = JSON.parse(raw);
    } catch {
      entry = null;
    }
    const fresh =
      entry && typeof entry === 'object' && entry.code && Number.isFinite(entry.at) &&
      Date.now() - entry.at >= 0 && Date.now() - entry.at < PENDING_INVITE_TTL_MS;
    if (!fresh) {
      localStorage.removeItem(PENDING_INVITE_KEY);
      return null;
    }
    return String(entry.code);
  });
}
