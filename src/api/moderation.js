import { api } from './config';

// Admin: kullanıcı engeli ve şikayet sonuçlandırma — sözleşme: MatcBuddy/docs/social-api.md "Admin"

/** Sunucu: ReportResolutionActions */
export const RESOLUTION_ACTION = { NONE: 0, WARN: 1, BAN: 2 };

export const moderationApi = {
  /** → { items: AdminUserDto[], total, page, pageSize } */
  users: ({ q, banned = false, page = 1, pageSize = 20 } = {}) =>
    api.get('/api/Admin/Users', { params: { q: q || undefined, banned, page, pageSize } }).then((r) => r.data),
  /** until: ISO (UTC) ya da boş = süresiz */
  ban: ({ playerId, until, reason }) => api.post('/api/Admin/BanUser', { playerId, until: until || null, reason }).then((r) => r.data),
  unban: (playerId) => api.post('/api/Admin/UnbanUser', { playerId }).then((r) => r.data),
  /** { reportId, note?, action?, banUntil?, banReason? } */
  resolveReport: (body) => api.post('/api/Admin/ResolveReport', body).then((r) => r.data),
};
