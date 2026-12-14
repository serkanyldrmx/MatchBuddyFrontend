/** Konum yardımcıları: iki nokta arası kuş uçuşu uzaklık ve kısa gösterim. Noktalar [lat, lng]. */

const R = 6371; // km

export const distanceKm = (a, b) => {
  if (!a || !b) return null;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** 0,85 → "850 m", 2,437 → "2,4 km", 18,6 → "19 km" */
export const formatDistance = (km) => {
  if (km == null || !Number.isFinite(km)) return '';
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km)} km`;
};

/** Nokta, Leaflet LatLngBounds içinde mi (bounds yoksa her nokta içeride sayılır) */
export const inBounds = (bounds, point) => !bounds || (!!point && bounds.contains(point));
