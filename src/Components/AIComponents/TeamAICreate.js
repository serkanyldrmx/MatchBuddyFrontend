import { Navigate } from 'react-router-dom';

/**
 * AI Takım Kur sayfası kaldırıldı (dengeli takım kurma artık maç detayında: "Takımları dengele").
 * Geçici yönlendirme: App.js'teki /teamAICreate rotası <Navigate to="/team" replace /> olunca bu dosya silinebilir.
 */
export default function TeamAICreate() {
  return <Navigate to="/team" replace />;
}
