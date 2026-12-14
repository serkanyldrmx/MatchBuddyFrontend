import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { App, Button, Card, Col, Descriptions, Empty, Grid, Modal, Result, Row, Select, Tag } from 'antd';
import { CheckCircleFilled, CrownFilled, EditOutlined, ReloadOutlined, SwapOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Trans, useTranslation } from 'react-i18next';
import { api } from '../../api/config';
import { playersApi } from '../../api/matches';
import { PageLoader, PlayerAvatar, ReliabilityBadge, VerifiedBadge } from '../../ui';
import { socialApi } from '../../api/social';
import { reliabilityApi } from '../../api/reliability';
import { footballApi, loadClubs } from '../../api/football';
import { trFilter } from '../../utils/districts';
import { FollowListModal } from '../Social/PlayerProfile';
import EmailVerify from './EmailVerify';
import { apiErrorMessage, fullName, getCurrentUser } from '../../utils/format';
import './User.css';
import { formatPhone } from '../../utils/phone';

function User() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isPhone = Grid.useBreakpoint().md === false;
  const [player, setPlayer] = useState(null);
  const [stats, setStats] = useState(null);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [social, setSocial] = useState(null); // takipçi / takip sayıları
  const [reliability, setReliability] = useState(null); // güvenilirlik + doğrulanmış rozet
  const [clubs, setClubs] = useState([]);
  const [club, setClub] = useState(null); // { id, name }
  const [listKind, setListKind] = useState(null);
  const [clubOpen, setClubOpen] = useState(false);
  const [clubSaving, setClubSaving] = useState(false);
  const { message } = App.useApp();

  const load = useCallback(() => {
    const me = getCurrentUser();
    // Oturum bilgisi bozuk / eksik: sonsuz yükleme yerine hata ekranı
    if (!me?.playerId) {
      setError(t('profile:loadErrorSession'));
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    Promise.all([
      api.get(`/api/Players/GetPlayerById?playerId=${me.playerId}`),
      api.get('/api/Team/GetTeamList'),
      playersApi.stats(me.playerId).catch(() => null),
      socialApi.profile(me.playerId).catch(() => null),
      reliabilityApi.player(me.playerId).catch(() => null),
    ])
      .then(([p, t, s, sp, rel]) => {
        setPlayer(p.data);
        setSocial(sp);
        setReliability(rel);
        setClub(sp?.favoriteClubId ? { id: sp.favoriteClubId, name: sp.favoriteClubName } : null);
        setTeams((t.data || []).filter((team) => (team.playerId || []).includes(me.playerId)));
        setStats(s);
      })
      .catch((e) => setError(apiErrorMessage(e, t('profile:loadError'))))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadClubs().then(setClubs);
  }, []);

  const clubBadge = club && clubs.find((c) => c.id === club.id)?.badge;
  const nameWords = fullName(player || {}).trim().split(/\s+/);
  const nameLast = nameWords.pop() || '';
  const nameHead = nameWords.join(' ');

  const saveClub = async (id) => {
    setClubSaving(true);
    try {
      await footballApi.setMyClub(id || null);
      const picked = clubs.find((c) => c.id === id);
      setClub(picked ? { id: picked.id, name: picked.name } : null);
      setClubOpen(false);
      message.success(t('profile:club.saved'));
    } catch (e) {
      message.error(apiErrorMessage(e, t('profile:club.saveError')));
    } finally {
      setClubSaving(false);
    }
  };

  if (loading) {
    return <PageLoader caption={t('profile:loading')} />;
  }

  if (error || !player) {
    return (
      <Card>
        <Result
          status="warning"
          title={t('profile:loadError')}
          subTitle={error && error !== t('profile:loadError') ? error : t('profile:loadErrorHint')}
          extra={
            <Button type="primary" icon={<ReloadOutlined />} onClick={load}>
              {t('common:actions.retry')}
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <>
      {/* ---------- Saha kartı: kimlik + oyuncu kartı ---------- */}
      <section className="mb-profile-hero mb-profile-hero--big mb-pitch-bg">
        <div className="mb-profile-hero__id">
          <PlayerAvatar player={player} size={isPhone ? 76 : 120} />
          <div className="mb-profile-hero__info">
            <span className="mb-profile-hero__eyebrow">{t('profile:hero.eyebrow')}</span>
            <h1>
              {/* Rozet son kelimeyle birlikte kaydırılır: tek başına alt satıra düşmez */}
              {nameHead && <>{nameHead} </>}
              <span className="mb-name-last">
                {nameLast}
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
            <span className="mb-profile-hero__user">@{player.userName}</span>

            <div className="mb-pp-counts">
              <button type="button" onClick={() => setListKind('followers')}>
                <Trans i18nKey="social:profile.followersCount" count={social?.followersCount ?? 0} components={{ b: <strong /> }} />
              </button>
              <button type="button" onClick={() => setListKind('following')}>
                <Trans i18nKey="social:profile.followingCount" count={social?.followingCount ?? 0} components={{ b: <strong /> }} />
              </button>
            </div>

            <div className="mb-profile-hero__tags">
              {player.age ? <span>{t('profile:hero.age', { count: player.age })}</span> : null}
              {player.size ? <span>{player.size} cm</span> : null}
              {player.weight ? <span>{player.weight} kg</span> : null}
            </div>
          </div>
        </div>

        {/* Orta yuvarlak: tuttuğu takımın logosu + düzenleme */}
        <div className="mb-profile-center">
          <div className={`mb-profile-center__crest ${clubBadge ? '' : 'is-empty'}`}>
            {clubBadge ? <img src={`${clubBadge}/small`} alt={club?.name} /> : <span>⚽</span>}
          </div>
          <small>{t('profile:club.label')}</small>
          <strong className={club ? '' : 'is-empty'}>{club ? club.name : t('profile:club.none')}</strong>
          <Button size="small" icon={<SwapOutlined />} onClick={() => setClubOpen(true)} className="mb-ghost-btn">
            {club ? t('profile:club.change') : t('profile:club.pick')}
          </Button>
        </div>

        {/* FIFA tarzı oyuncu kartı */}
        <div className="mb-fut">
          <div className="mb-fut__top">
            <div className="mb-fut__ovr">
              <strong>{player.userScore ?? 0}</strong>
              <span>{t('profile:card.ovr')}</span>
            </div>
            <div className="mb-fut__badges">
              {clubBadge && <img src={`${clubBadge}/tiny`} alt={club?.name} title={club?.name} />}
              {reliability?.verified && <VerifiedBadge size={24} />}
            </div>
          </div>
          <div className="mb-fut__photo">
            <PlayerAvatar player={player} size={isPhone ? 84 : 96} />
          </div>
          <div className="mb-fut__name">{player.playerName || player.userName}</div>
          <div className="mb-fut__stats">
            <span><strong>{stats?.matchesPlayed ?? 0}</strong>{t('profile:card.mat')}</span>
            <span><strong>{stats?.goals ?? 0}</strong>{t('profile:card.gol')}</span>
            <span><strong>{stats?.assists ?? 0}</strong>{t('profile:card.ast')}</span>
            <span><strong>{stats?.mvpCount ?? 0}</strong>{t('profile:card.mvp')}</span>
            <span><strong>{reliability && reliability.level !== 'new' ? reliability.score : '-'}</strong>{t('profile:card.guv')}</span>
            <span><strong>{stats?.avgRating != null ? stats.avgRating.toFixed(1) : '-'}</strong>{t('profile:card.ort')}</span>
          </div>
          <Button block icon={<EditOutlined />} onClick={() => navigate('/userUpdate')} className="mb-ghost-btn">
            {t('profile:edit.title')}
          </Button>
        </div>
      </section>


      <Row gutter={[20, 20]}>
        <Col xs={24} lg={15}>
          <Card title={t('profile:recent.title')}>
            {!stats?.recentMatches?.length ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('profile:recent.empty')} />
            ) : (
              <div className="mb-recent">
                {stats.recentMatches.map((m) => {
                  const mine = m.side === 2 ? m.awayScore : m.homeScore;
                  const theirs = m.side === 2 ? m.homeScore : m.awayScore;
                  const res = m.homeScore == null ? '-' : mine > theirs ? 'G' : mine < theirs ? 'M' : 'B';
                  return (
                    <div key={m.matchId} className="mb-recent__row" onClick={() => navigate(`/match-details/${m.matchId}`)}>
                      <span className={`mb-result-badge is-${res}`}>
                        {res === 'G' ? t('profile:recent.win') : res === 'M' ? t('profile:recent.loss') : res === 'B' ? t('profile:recent.draw') : res}
                      </span>
                      <div className="mb-recent__name">
                        <strong>{m.matchName}</strong>
                        <span>{dayjs(m.matchDate).format('DD MMM YYYY')}</span>
                      </div>
                      <span className="mb-recent__score">
                        {m.homeScore ?? '-'} : {m.awayScore ?? '-'}
                      </span>
                      <span className="mb-recent__me">
                        {m.goals > 0 && <>⚽ {m.goals} </>}
                        {m.assists > 0 && <>🅰 {m.assists} </>}
                        {m.wasMvp && <CrownFilled style={{ color: 'var(--mb-gold)' }} />}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={9}>
          {reliability?.verification?.length > 0 && (
            <Card
              title={
                <span className="mb-verify-title">
                  <VerifiedBadge size={18} />
                  {reliability.verified ? t('profile:verify.doneTitle') : t('profile:verify.title')}
                </span>
              }
              style={{ marginBottom: 20 }}
            >
              <p className="mb-verify-hint">{reliability.verified ? t('profile:verify.doneHint') : t('profile:verify.hint')}</p>
              <ul className="mb-verify-list">
                {reliability.verification.map((step) => (
                  <li key={step.key} className={step.met ? 'is-met' : ''}>
                    <CheckCircleFilled />
                    <span>{t(`profile:verify.steps.${step.key}`, { target: step.target })}</span>
                    {step.key === 'matches' || step.key === 'score' ? (
                      <em>{step.met ? step.current : `${step.current}/${step.target}`}</em>
                    ) : null}
                  </li>
                ))}
              </ul>
              {reliability.verification.some((s) => s.key === 'email' && !s.met) && !player.emailConfirmed && (
                <EmailVerify
                  email={player.email}
                  onVerified={() => {
                    setPlayer((p) => ({ ...p, emailConfirmed: true }));
                    reliabilityApi.player(getCurrentUser()?.playerId).then(setReliability).catch(() => {});
                  }}
                />
              )}
            </Card>
          )}
          <Card title={t('profile:contact.title')} style={{ marginBottom: 20 }}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label={t('profile:fields.email')}>{player.email || '-'}</Descriptions.Item>
              <Descriptions.Item label={t('profile:fields.phone')}>{player.phoneNumber ? formatPhone(player.phoneNumber) : '-'}</Descriptions.Item>
              <Descriptions.Item label={t('profile:fields.address')}>{player.address || '-'}</Descriptions.Item>
            </Descriptions>
            <p className="mb-hint" style={{ textAlign: 'left' }}>{t('profile:contact.privateHint')}</p>
          </Card>
          <Card title={t('profile:teams.title')}>
            {teams.length ? (
              teams.map((t) => (
                <Tag key={t.teamId} style={{ marginBottom: 8, padding: '4px 10px' }}>
                  {t.teamName}
                </Tag>
              ))
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('profile:teams.empty')} />
            )}
          </Card>
        </Col>
      </Row>

      <FollowListModal playerId={player.playerId} kind={listKind} name={fullName(player)} onClose={() => setListKind(null)} />

      <Modal open={clubOpen} title={t('profile:club.modalTitle')} onCancel={() => setClubOpen(false)} footer={null} destroyOnClose>
        <p className="mb-hint" style={{ textAlign: 'left' }}>{t('profile:club.modalHint')}</p>
        <Select
          showSearch
          allowClear
          autoFocus
          style={{ width: '100%' }}
          size="large"
          loading={clubSaving}
          disabled={clubSaving}
          placeholder={t('profile:club.placeholder')}
          value={club?.id}
          filterOption={trFilter}
          options={clubs.map((c) => ({ value: c.id, label: c.name, badge: c.badge }))}
          optionRender={(o) => (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {o.data.badge && <img src={`${o.data.badge}/tiny`} alt="" width={20} height={20} style={{ objectFit: 'contain' }} />}
              {o.data.label}
            </span>
          )}
          onChange={(v) => saveClub(v)}
        />
        {!clubs.length && <p className="mb-hint">{t('profile:club.notReady')}</p>}
      </Modal>
    </>
  );
}

export default User;
