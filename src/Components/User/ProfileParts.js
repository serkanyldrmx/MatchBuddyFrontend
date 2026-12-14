import React from 'react';
import { LockOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { PlayerAvatar, ReliabilityBadge, VerifiedBadge } from '../../ui';

/**
 * Profilim (/user) ve başka oyuncunun profili (/player/:id) aynı saha kartını kullanır:
 * solda kimlik, ortada tuttuğu takım, sağda FIFA tarzı oyuncu kartı.
 */

/** Kulüp logosu (football clubs listesinden) */
export const clubBadgeOf = (clubs, clubId) => (clubId ? clubs.find((c) => c.id === clubId)?.badge : null);

/** Ad + rozet: rozet son kelimeyle birlikte kaydırılır, tek başına alt satıra düşmez */
export function ProfileName({ name, reliability, isPhone }) {
  const words = (name || '').trim().split(/\s+/);
  const last = words.pop() || '';
  const head = words.join(' ');
  return (
    <h1>
      {head && <>{head} </>}
      <span className="mb-name-last">
        {last}
        {reliability?.verified ? (
          <VerifiedBadge size={isPhone ? 26 : 34} />
        ) : (
          reliability && (
            <span className="mb-name-rel">
              <ReliabilityBadge reliability={reliability} />
            </span>
          )
        )}
      </span>
    </h1>
  );
}

/** Ortadaki tuttuğu takım: büyük logo, etiket, ad ve (varsa) düğme */
export function ClubCenter({ name, badge, action }) {
  const { t } = useTranslation('profile');
  return (
    <div className="mb-profile-center">
      <div className={`mb-profile-center__crest ${badge ? '' : 'is-empty'}`}>
        {badge ? <img src={`${badge}/small`} alt={name || ''} /> : <span>⚽</span>}
      </div>
      <small>{t('club.label')}</small>
      <strong className={name ? '' : 'is-empty'}>{name || t('club.none')}</strong>
      {action}
    </div>
  );
}

/**
 * FIFA tarzı oyuncu kartı. statsLocked: oyuncu istatistiklerini gizlediyse sayılar yerine kilit.
 * children: kartın altındaki düğmeler (Profili düzenle / Takip et, Mesaj…)
 */
export function FutCard({ player, stats, reliability, clubName, clubBadge, isPhone, statsLocked, children }) {
  const { t } = useTranslation('profile');
  const val = (v) => (statsLocked ? <LockOutlined /> : v);
  return (
    <div className="mb-fut">
      <div className="mb-fut__top">
        <div className="mb-fut__ovr">
          <strong>{player.userScore ?? 0}</strong>
          <span>{t('card.ovr')}</span>
        </div>
        <div className="mb-fut__badges">
          {clubBadge && <img src={`${clubBadge}/tiny`} alt={clubName || ''} title={clubName} />}
          {reliability?.verified && <VerifiedBadge size={24} />}
        </div>
      </div>
      <div className="mb-fut__photo">
        <PlayerAvatar player={player} size={isPhone ? 84 : 96} />
      </div>
      <div className="mb-fut__name">{player.playerName || player.userName}</div>
      <div className="mb-fut__stats">
        <span><strong>{val(stats?.matchesPlayed ?? 0)}</strong>{t('card.mat')}</span>
        <span><strong>{val(stats?.goals ?? 0)}</strong>{t('card.gol')}</span>
        <span><strong>{val(stats?.assists ?? 0)}</strong>{t('card.ast')}</span>
        <span><strong>{val(stats?.mvpCount ?? 0)}</strong>{t('card.mvp')}</span>
        <span><strong>{reliability && reliability.level !== 'new' ? reliability.score : '-'}</strong>{t('card.guv')}</span>
        <span><strong>{val(stats?.avgRating != null ? stats.avgRating.toFixed(1) : '-')}</strong>{t('card.ort')}</span>
      </div>
      {children}
    </div>
  );
}
