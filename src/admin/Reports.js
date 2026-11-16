import React, { useCallback, useEffect, useState } from 'react';
import { App, Badge, Button, Card, Form, Input, Modal, Radio, Segmented, Space, Table, Tag, Tooltip, Typography } from 'antd';
import { CheckOutlined, ExportOutlined, FlagOutlined, ReloadOutlined, StopOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { adminSocialApi, REPORT_REASONS } from '../api/social';
import { moderationApi, RESOLUTION_ACTION } from '../api/moderation';
import i18n from '../i18n';
import { EmptyState, PageHeader, PlayerAvatar } from '../ui';
import { apiErrorMessage, formatDateTime, fromNow, fullName } from '../utils/format';
import BanUserModal, { BAN_REASON_MAX } from './BanUserModal';
import { BanTag, profileUrl } from './Users';

const { Text } = Typography;

const reasonLabel = (value) => REPORT_REASONS.find((r) => r.value === value)?.label || value || '-';

// Sunucu: ReportResolutionActions (0 işlem yok, 1 uyarı, 2 engel)
const ACTION_KEYS = { 0: 'none', 1: 'warn', 2: 'ban' };
const ACTION_COLORS = { 0: 'default', 1: 'orange', 2: 'red' };

function PlayerCell({ player, count, children }) {
  const { t } = useTranslation();
  return (
    <Space size={10} align="start">
      <Badge
        count={count}
        size="small"
        offset={[-4, 4]}
        title={count ? t('admin:reports.totalCount', { count }) : undefined}
      >
        <PlayerAvatar player={player} size={36} />
      </Badge>
      <Space direction="vertical" size={0}>
        <Text strong>{fullName(player)}</Text>
        {player?.userName && (
          <Text type="secondary" style={{ fontSize: 12 }}>
            @{player.userName}
          </Text>
        )}
        {children}
      </Space>
    </Space>
  );
}

/** Şikayeti not ve işlemle (yok / uyarı) sonuçlandırma penceresi */
function ResolveModal({ report, onCancel, onSubmit }) {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      await onSubmit({ note: values.note?.trim() || null, action: values.action });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(report)}
      title={t('admin:reports.resolveTitle')}
      okText={t('admin:reports.markResolved')}
      okButtonProps={{ loading: saving }}
      cancelText={t('common:actions.cancel')}
      onOk={submit}
      onCancel={onCancel}
      destroyOnClose
    >
      <Form form={form} layout="vertical" preserve={false} initialValues={{ action: RESOLUTION_ACTION.NONE, note: '' }}>
        <Form.Item name="action" label={t('admin:reports.actionLabel')}>
          <Radio.Group>
            <Radio value={RESOLUTION_ACTION.NONE}>{t('admin:reports.actions.none')}</Radio>
            <Radio value={RESOLUTION_ACTION.WARN}>{t('admin:reports.actions.warn')}</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item
          name="note"
          label={t('admin:reports.noteLabel')}
          extra={t('admin:reports.noteHint')}
          rules={[{ max: BAN_REASON_MAX, message: t('admin:users.ban.reasonTooLong', { max: BAN_REASON_MAX }) }]}
        >
          <Input.TextArea rows={3} maxLength={BAN_REASON_MAX} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}

/** Oyuncu şikayetleri: not ile sonuçlandır, kullanıcıyı engelle, profili gör */
export default function Reports() {
  const { message } = App.useApp();
  const { t } = useTranslation();
  const [status, setStatus] = useState(0);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState(null);
  const [banning, setBanning] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    adminSocialApi
      .reports(status)
      .then((list) => setReports(list || []))
      .catch((e) => message.error(apiErrorMessage(e, i18n.t('admin:reports.loadFailed'))))
      .finally(() => setLoading(false));
  }, [status, message]);

  useEffect(() => {
    load();
  }, [load]);

  const resolve = async (report, body, successText) => {
    try {
      await moderationApi.resolveReport({ reportId: report.reportId, ...body });
      message.success(successText);
      setResolving(null);
      setBanning(null);
      load();
    } catch (e) {
      message.error(apiErrorMessage(e, t('admin:reports.updateFailed')));
    }
  };

  // "Kullanıcıyı engelle": şikayet engel ile sonuçlanır, şikayet edilen kullanıcının oturumları kapanır
  const banFromReport = ({ until, reason }) =>
    resolve(banning, { action: RESOLUTION_ACTION.BAN, banUntil: until, banReason: reason, note: reason }, t('admin:reports.bannedOk'));

  const columns = [
    {
      title: t('admin:reports.columns.reported'),
      key: 'reported',
      render: (_, r) => (
        <PlayerCell player={r.reported} count={r.reportedCount}>
          {r.reportedIsBanned && <BanTag until={r.reportedBannedUntil} />}
        </PlayerCell>
      ),
    },
    {
      title: t('admin:reports.columns.reporter'),
      key: 'reporter',
      render: (_, r) => <PlayerCell player={r.reporter} />,
    },
    {
      title: t('admin:reports.columns.reason'),
      dataIndex: 'reason',
      filters: REPORT_REASONS.map((x) => ({ text: x.label, value: x.value })),
      onFilter: (value, r) => r.reason === value,
      render: (v) => <span className="mb-chip is-rejected">{reasonLabel(v)}</span>,
    },
    {
      title: t('admin:reports.columns.details'),
      dataIndex: 'details',
      render: (d) =>
        d ? (
          <Text type="secondary" ellipsis={{ tooltip: d }} style={{ maxWidth: 260 }}>
            {d}
          </Text>
        ) : (
          <Text type="secondary">-</Text>
        ),
    },
    {
      title: t('admin:reports.columns.date'),
      dataIndex: 'createdAt',
      sorter: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      defaultSortOrder: 'descend',
      render: (d) => (
        <Tooltip title={formatDateTime(d)}>
          <Text>{fromNow(d)}</Text>
        </Tooltip>
      ),
    },
    ...(status === 1
      ? [
          {
            title: t('admin:reports.columns.resolution'),
            key: 'resolution',
            render: (_, r) => (
              <Space direction="vertical" size={2}>
                <Tag color={ACTION_COLORS[r.resolutionAction] || 'default'}>
                  {t(`admin:reports.actions.${ACTION_KEYS[r.resolutionAction] || 'none'}`)}
                </Tag>
                {r.resolutionNote && (
                  <Text type="secondary" ellipsis={{ tooltip: r.resolutionNote }} style={{ maxWidth: 240, fontSize: 12 }}>
                    {r.resolutionNote}
                  </Text>
                )}
                {(r.resolvedBy || r.resolvedAt) && (
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {[r.resolvedBy && fullName(r.resolvedBy), r.resolvedAt && formatDateTime(r.resolvedAt)]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                )}
              </Space>
            ),
          },
        ]
      : []),
    {
      title: t('admin:reports.columns.action'),
      key: 'actions',
      align: 'right',
      render: (_, r) => (
        <Space size={4} wrap style={{ justifyContent: 'flex-end' }}>
          <Tooltip title={t('admin:reports.viewProfile')}>
            <Button
              size="small"
              icon={<ExportOutlined />}
              href={profileUrl(r.reported?.playerId)}
              target="_blank"
              rel="noreferrer"
              aria-label={t('admin:reports.viewProfile')}
            />
          </Tooltip>
          {status === 0 && !r.reportedIsBanned && r.reported?.role !== 1 && (
            <Button size="small" danger icon={<StopOutlined />} onClick={() => setBanning(r)}>
              {t('admin:reports.banUser')}
            </Button>
          )}
          {status === 0 && (
            <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => setResolving(r)}>
              {t('admin:reports.resolve')}
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('admin:reports.title')}
        subtitle={t('admin:reports.subtitle')}
        icon={<FlagOutlined />}
        extra={
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
            {t('common:actions.refresh')}
          </Button>
        }
      />
      <Card bordered={false}>
        <Space wrap size={12} style={{ marginBottom: 16 }}>
          <Segmented
            value={status}
            onChange={setStatus}
            options={[
              {
                label:
                  status === 0 && !loading
                    ? t('admin:reports.tabs.newWithCount', { count: reports.length })
                    : t('admin:reports.tabs.new'),
                value: 0,
              },
              { label: t('admin:reports.tabs.resolved'), value: 1 },
            ]}
          />
        </Space>
        <Table
          rowKey="reportId"
          columns={columns}
          dataSource={reports}
          loading={loading}
          scroll={{ x: 1100 }}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          locale={{
            emptyText: (
              <EmptyState
                description={status === 0 ? t('admin:reports.emptyNew') : t('admin:reports.emptyResolved')}
              />
            ),
          }}
        />
      </Card>
      <ResolveModal
        report={resolving}
        onCancel={() => setResolving(null)}
        onSubmit={(body) => resolve(resolving, body, t('admin:reports.resolved'))}
      />
      <BanUserModal
        open={Boolean(banning)}
        player={banning?.reported}
        defaultReason={banning ? reasonLabel(banning.reason) : ''}
        onCancel={() => setBanning(null)}
        onSubmit={banFromReport}
      />
    </>
  );
}
