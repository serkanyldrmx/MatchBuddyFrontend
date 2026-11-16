import React from 'react';
import { Tooltip } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import './matchVisibility.css';

/** Match.Visibility (sunucu): 0 herkese açık, 1 sadece davet / link */
export const MATCH_VISIBILITY = { PUBLIC: 0, INVITE_ONLY: 1 };

export const isInviteOnly = (match) => Number(match?.visibility) === MATCH_VISIBILITY.INVITE_ONLY;

/** Kapalı (sadece davetle) maç rozeti; açık maçta hiçbir şey çizmez */
export function InviteOnlyBadge({ match, compact }) {
  const { t } = useTranslation();
  if (!isInviteOnly(match)) return null;
  return (
    <Tooltip title={t('match:visibility.inviteOnlyTooltip')}>
      <span className="mb-chip mb-chip--lock" aria-label={t('match:visibility.inviteOnly')}>
        <LockOutlined /> {compact ? null : t('match:visibility.inviteOnly')}
      </span>
    </Tooltip>
  );
}
