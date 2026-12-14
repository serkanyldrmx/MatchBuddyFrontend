import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, App, Button, Card, Input, Modal, Segmented, Skeleton, Tag, Typography } from 'antd';
import { CalendarOutlined, CheckOutlined, CloseOutlined, EnvironmentOutlined, TeamOutlined, TrophyOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { STADIUM_APPROVAL, tournamentsApi } from '../api/tournaments';
import { useOwnerVenue } from '../layout/VenueLayout';
import { EmptyState, PageHeader, PlayerAvatar } from '../ui';
import { apiErrorMessage, formatDateTime, fromNow, fullName } from '../utils/format';
import { FORMAT_LABEL } from '../Components/Tournaments/tournamentUtils';
import { notifyOwnerChanged } from './shared';

const { Text, Paragraph } = Typography;

const VIEWS = [
  { value: 'pending', approval: STADIUM_APPROVAL.PENDING },
  { value: 'approved', approval: STADIUM_APPROVAL.APPROVED },
  { value: 'rejected', approval: STADIUM_APPROVAL.REJECTED },
];

const MAX_REASON = 200;

/**
 * Halısaha sahibi: sahalarında düzenlenmek istenen turnuvaları onaylar / reddeder
 * (bildirim türü 17 buraya açılır). Seçili tesise göre süzülür.
 */
export default function OwnerTournaments() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { venue, venueId } = useOwnerVenue();
  const [view, setView] = useState('pending');
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');

  const approval = VIEWS.find((v) => v.value === view)?.approval;

  const load = useCallback(async () => {
    setError(null);
    try {
      const list = await tournamentsApi.stadiumRequests(approval);
      setItems(Array.isArray(list) ? list : []);
    } catch (e) {
      setItems([]);
      setError(apiErrorMessage(e, t('owner:tournaments.loadError')));
    }
  }, [approval, t]);

  useEffect(() => {
    setItems(null);
    load();
  }, [load]);

  // Üst menüdeki tesis seçimine göre süz
  const visible = useMemo(
    () => (items || []).filter((x) => !venueId || x.stadium?.stadiumId === venueId),
    [items, venueId]
  );

  const respond = async (tour, approve, why) => {
    setBusy(`${approve ? 'a' : 'r'}-${tour.tournamentId}`);
    try {
      const res = await tournamentsApi.respondStadium(tour.tournamentId, approve, why);
      if (res?.success === false) {
        message.error(res.message || t('owner:tournaments.respondError'));
        return false;
      }
      message.success(res?.message || t(approve ? 'owner:tournaments.approved' : 'owner:tournaments.rejected'));
      notifyOwnerChanged();
      load();
      return true;
    } catch (e) {
      message.error(apiErrorMessage(e, t('owner:tournaments.respondError')));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const confirmReject = async () => {
    if (await respond(rejecting, false, reason.trim())) {
      setRejecting(null);
      setReason('');
    }
  };

  return (
    <div className="mb-owner-page">
      <PageHeader
        eyebrow={venue?.name}
        title={t('owner:tournaments.title')}
        icon={<TrophyOutlined />}
        subtitle={t('owner:tournaments.subtitle')}
      />
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

      <Segmented
        value={view}
        onChange={setView}
        style={{ marginBottom: 16 }}
        options={VIEWS.map((v) => ({ value: v.value, label: t(`owner:tournaments.views.${v.value}`) }))}
      />

      {items === null ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : visible.length === 0 ? (
        <EmptyState description={t(`owner:tournaments.empty.${view}`)} />
      ) : (
        <div className="mb-owner-tournaments">
          {visible.map((tour) => (
            <Card key={tour.tournamentId} className="mb-owner-tournament" size="small">
              <div className="mb-owner-tournament__head">
                <div>
                  <Text strong style={{ fontSize: 16 }}>
                    {tour.name}
                  </Text>
                  <div>
                    <Tag icon={<TrophyOutlined />}>{FORMAT_LABEL[tour.format] || t('tournaments:card.tournament')}</Tag>
                    {tour.stadiumApproval === STADIUM_APPROVAL.APPROVED && <Tag color="green">{t('owner:tournaments.views.approved')}</Tag>}
                    {tour.stadiumApproval === STADIUM_APPROVAL.REJECTED && <Tag color="red">{t('owner:tournaments.views.rejected')}</Tag>}
                  </div>
                </div>
                <Text type="secondary">{fromNow(tour.createdAt)}</Text>
              </div>

              <div className="mb-owner-tournament__meta">
                <span>
                  <CalendarOutlined /> {formatDateTime(tour.startDate)}
                </span>
                <span>
                  <EnvironmentOutlined /> {tour.stadium?.stadiumName}
                </span>
                <span>
                  <TeamOutlined /> {t('tournaments:card.teamCount', { count: tour.teamCount ?? 0, max: tour.maxTeams })}
                </span>
              </div>

              {tour.createdBy && (
                <div className="mb-owner-tournament__by">
                  <PlayerAvatar player={tour.createdBy} size={26} />
                  <span>{t('owner:tournaments.organizer', { name: fullName(tour.createdBy) })}</span>
                </div>
              )}
              {tour.description && <Paragraph type="secondary" ellipsis={{ rows: 3, expandable: true }}>{tour.description}</Paragraph>}
              {tour.stadiumRejectReason && (
                <Text type="secondary">{t('tournaments:approval.reason', { reason: tour.stadiumRejectReason })}</Text>
              )}

              {tour.stadiumApproval === STADIUM_APPROVAL.PENDING && (
                <div className="mb-owner-tournament__actions">
                  <Button danger icon={<CloseOutlined />} disabled={!!busy} onClick={() => setRejecting(tour)}>
                    {t('owner:tournaments.reject')}
                  </Button>
                  <Button
                    type="primary"
                    icon={<CheckOutlined />}
                    loading={busy === `a-${tour.tournamentId}`}
                    disabled={!!busy}
                    onClick={() => respond(tour, true)}
                  >
                    {t('owner:tournaments.approve')}
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={!!rejecting}
        title={t('owner:tournaments.rejectTitle', { name: rejecting?.name })}
        okText={t('owner:tournaments.reject')}
        okButtonProps={{ danger: true }}
        cancelText={t('common:actions.cancel')}
        confirmLoading={busy === `r-${rejecting?.tournamentId}`}
        onOk={confirmReject}
        onCancel={() => {
          setRejecting(null);
          setReason('');
        }}
        destroyOnClose
      >
        <Input.TextArea
          rows={3}
          maxLength={MAX_REASON}
          showCount
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t('owner:tournaments.reasonPlaceholder')}
        />
      </Modal>
    </div>
  );
}
