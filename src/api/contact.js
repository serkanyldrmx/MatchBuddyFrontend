import { api } from './config';

// İletişim formu — sözleşme: MatcBuddy/docs/social-api.md "İletişim formu"
// Herkese açık gönderim: oturum varsa sunucu mesaja oyuncuyu bağlar.

/** Admin: mesaj okundu / okunmadı yapıldığında (menü rozeti tazelenir) */
export const CONTACT_CHANGED = 'mb:contact-changed';

export const CONTACT_LIMITS = { name: 100, email: 150, subject: 150, message: 2000 };

export const contactApi = {
  /** payload: { name, email, subject?, message } → { ok: true, message } (hata: 400 { code, errors }) */
  send: (payload) => api.post('/api/Contact', payload).then((r) => r.data),
};

/** Admin: Mesajlar / İletişim */
export const adminContactApi = {
  /** → { items, total, page, pageSize } (okunmamışlar önce) */
  list: ({ handled, page = 1, pageSize = 20 } = {}) =>
    api.get('/api/Contact', { params: { handled, page, pageSize } }).then((r) => r.data),
  unhandledCount: () => api.get('/api/Contact/UnhandledCount').then((r) => r.data || 0),
  setHandled: (contactMessageId, handled = true) =>
    api.post('/api/Contact/SetHandled', { contactMessageId, handled }).then((r) => r.data),
};
