import React, { useId } from 'react';
import { Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import './verified.css';

// 12 dişli mühür (dış/iç yarıçap) — SVG yolu bir kez hesaplanır
const SEAL = (() => {
  const pts = [];
  for (let i = 0; i < 24; i += 1) {
    const r = i % 2 === 0 ? 11.6 : 9.9;
    const a = (Math.PI * i) / 12 - Math.PI / 2;
    pts.push(`${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
})();

/** Doğrulanmış oyuncu rozeti (sunucu: GET /api/Reliability/Player → verified). */
export default function VerifiedBadge({ size = 22 }) {
  const { t } = useTranslation();
  const id = useId().replace(/:/g, '');
  return (
    <Tooltip title={t('common:verified.tip')}>
      <span className="mb-verified" role="img" aria-label={t('common:verified.label')} style={{ width: size, height: size }}>
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <defs>
            <linearGradient id={`vg${id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#5cc8ff" />
              <stop offset="1" stopColor="#1677ff" />
            </linearGradient>
          </defs>
          <path d={SEAL} fill={`url(#vg${id})`} stroke="rgba(255,255,255,0.85)" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M7.4 12.3l3 3 6.2-6.4" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </Tooltip>
  );
}
