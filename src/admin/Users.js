import React, { useCallback, useEffect, useState } from 'react';
import { App, Badge, Button, Card, Grid, Input, Popconfirm, Segmented, Space, Table, Tag, Tooltip, Typography } from 'antd';
import { CheckCircleOutlined, ExportOutlined, ReloadOutlined, SearchOutlined, StopOutlined, TeamOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { moderationApi } from '../api/moderation';
import { EmptyState, PageHeader, PlayerAvatar } from '../ui';
import { apiErrorMessage, formatDateTime, fullName } from '../utils/format';
import BanUserModal from './BanUserModal';
import './AdminResponsive.css';

const { Text } = Typography;
const PAGE_SIZE = 20;

// Sunucu: Players.Role (0 oyuncu, 1 admin, 2 işletme)
const ROLE_KEYS = { 0: 'player', 1: 'admin', 2: 'owner' };
const ROLE_COLORS = { 0: 'default', 1: 'purple', 2: 'blue' };

/** Profil sayfası (oyuncu uygulaması) yeni sekmede açılır */
export const profileUrl = (playerId) => `/player/${playerId}`;

/** Engel durumu etiketi: süresiz ya da bitiş tarihli; sebep ipucunda */
export function BanTag({ until, reason }) {
  const { t } = useTranslation();
  const label = until ? t('admin:users.bannedUntil', { date: formatDateTime(until) }) : t('admin:users.bannedForever');
  return (
    <Tooltip title={reason || undefined}>
      <Tag color="red" icon={<StopOutlined />}>
        {label}
      </Tag>
    </Tooltip>
  );
}

/** Admin → Kullanıcılar: arama, engelle / engeli kaldır, şikayet sayısı */
export default function Users() {
  const { message } = App.useApp();
  const { t } = useTranslation();
  const isPhone = Grid.useBreakpoint().md === false;
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [bannedOnly, setBannedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [banTarget, setBanTarget] = useState(null);

  // Yazarken her tuşta istek atılmasın
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [query]);

  const load = useCallback(() => {
    setLoading(true);
    moderationApi
      .users({ q: search, banned: bannedOnly, page, pageSize: PAGE_SIZE })
      .then((r) => setData({ items: r?.items || [], total: r?.total || 0 }))
      .catch((e) => message.error(apiErrorMessage(e, t('admin:users.loadFailed'))))
      .finally(() => setLoading(false));
  }, [search, bannedOnly, page, message, t]);

  useEffect(() => {
    load();
  }, [load]);

  const ban = async ({ until, reason }) => {
    try {
      await moderationApi.ban({ playerId: banTarget.playerId, until, reason });
      message.success(t('admin:users.bannedOk'));
      setBanTarget(null);
      load();
    } catch (e) {
      message.error(apiErrorMessage(e, t('admin:users.banFailed')));
    }
  };

  const unban = async (u) => {
    setBusy(u.playerId);
    try {
      await moderationApi.unban(u.playerId);
      message.success(t('admin:users.unbannedOk'));
      load();
    } catch (e) {
      message.error(apiErrorMessage(e, t('admin:users.unbanFailed')));
    } finally {
      setBusy(null);
    }
  };

  const columns = [
    {
      title: t('admin:users.columns.user'),
      key: 'user',
      render: (_, u) => (
        <Space size={10}>
          <PlayerAvatar player={u} size={36} />
          <Space direction="vertical" size={0}>
            <a href={profileUrl(u.playerId)} target="_blank" rel="noreferrer">
              <Text strong>{fullName(u)}</Text>
            </a>
            {u.userName && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                @{u.userName}
              </Text>
            )}
          </Space>
        </Space>
      ),
    },
    {
      title: t('admin:users.columns.email'),
      dataIndex: 'email',
      responsive: ['md'],
      render: (email, u) =>
        email ? (
          <Space size={4}>
            <Text copyable={{ text: email }}>{email}</Text>
            {!u.emailConfirmed && <Tag>{t('admin:users.unverified')}</Tag>}
          </Space>
        ) : (
          <Text type="secondary">-</Text>
        ),
    },
    {
      title: t('admin:users.columns.role'),
      dataIndex: 'role',
      width: 110,
      render: (role) => <Tag color={ROLE_COLORS[role] || 'default'}>{t(`admin:users.roles.${ROLE_KEYS[role] || 'player'}`)}</Tag>,
    },
    {
      title: t('admin:users.columns.reports'),
      key: 'reports',
      align: 'center',
      width: 110,
      render: (_, u) =>
        u.reportCount ? (
          <Tooltip title={t('admin:users.reportsTooltip', { count: u.reportCount, open: u.openReportCount })}>
            <Badge
              count={u.reportCount}
              showZero
              color={u.openReportCount ? 'red' : 'gray'}
            />
          </Tooltip>
        ) : (
          <Text type="secondary">0</Text>
        ),
    },
    {
      title: t('admin:users.columns.status'),
      key: 'status',
      render: (_, u) =>
        u.isBanned ? <BanTag until={u.bannedUntil} reason={u.banReason} /> : <Tag color="green">{t('admin:users.active')}</Tag>,
    },
    {
      title: t('admin:users.columns.actions'),
      key: 'actions',
      align: 'right',
      width: 150,
      render: (_, u) => (
        <Space size={4}>
          <Tooltip title={t('admin:users.viewProfile')}>
            <Button size="small" icon={<ExportOutlined />} href={profileUrl(u.playerId)} target="_blank" rel="noreferrer" />
          </Tooltip>
          {u.role === 1 ? null : u.isBanned ? (
            <Popconfirm
              title={t('admin:users.unbanConfirm')}
              okText={t('admin:users.unban')}
              cancelText={t('common:actions.cancel')}
              onConfirm={() => unban(u)}
            >
              <Button size="small" icon={<CheckCircleOutlined />} loading={busy === u.playerId}>
                {!isPhone && t('admin:users.unban')}
              </Button>
            </Popconfirm>
          ) : (
            <Button size="small" danger icon={<StopOutlined />} onClick={() => setBanTarget(u)}>
              {!isPhone && t('admin:users.ban.button')}
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('admin:users.title')}
        subtitle={t('admin:users.subtitle')}
        icon={<TeamOutlined />}
        extra={
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
            {t('common:actions.refresh')}
          </Button>
        }
      />
      <Card bordered={false}>
        <Space
          wrap
          size={12}
          className="mb-admin-toolbar"
          style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}
        >
          <Segmented
            value={bannedOnly ? 'banned' : 'all'}
            onChange={(v) => {
              setBannedOnly(v === 'banned');
              setPage(1);
            }}
            options={[
              { label: t('admin:users.tabs.all'), value: 'all' },
              { label: t('admin:users.tabs.banned'), value: 'banned' },
            ]}
          />
          <Input
            className="mb-admin-filter"
            allowClear
            prefix={<SearchOutlined />}
            placeholder={t('admin:users.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ width: 280 }}
          />
        </Space>
        <Table
          rowKey="playerId"
          columns={columns}
          dataSource={data.items}
          loading={loading}
          scroll={{ x: isPhone ? 'max-content' : 900 }}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total: data.total,
            showSizeChanger: false,
            hideOnSinglePage: true,
            onChange: setPage,
            showTotal: (total) => t('admin:users.total', { count: total }),
          }}
          locale={{ emptyText: <EmptyState description={t('admin:users.empty')} /> }}
        />
      </Card>
      <BanUserModal open={Boolean(banTarget)} player={banTarget} onCancel={() => setBanTarget(null)} onSubmit={ban} />
    </>
  );
}
