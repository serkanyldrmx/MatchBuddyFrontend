import { api } from './config';

// Tuttuğum takım (Süper Lig) — sözleşme: MatcBuddy/docs/football-api.md
export const footballApi = {
  clubs: () => api.get('/api/Football/Clubs').then((r) => r.data),
  club: (id) => api.get('/api/Football/Club', { params: { id } }).then((r) => r.data),
  myClub: () => api.get('/api/Football/MyClub').then((r) => r.data),
  setMyClub: (clubId) => api.put('/api/Football/MyClub', { clubId: clubId || null }).then((r) => r.data),
};

// Kulüp listesi (logo için) — sayfa boyunca bir kez yüklenir
let clubsPromise = null;
export const loadClubs = () => {
  if (!clubsPromise) {
    clubsPromise = footballApi
      .clubs()
      .then((r) => r?.clubs || [])
      .catch(() => {
        clubsPromise = null; // sonra tekrar denensin
        return [];
      });
  }
  return clubsPromise;
};
