import React, { useCallback, useEffect, useState } from 'react';
import { App, Button, Card, List, Pagination, Segmented, Space, Tag, Tooltip, Typography } from 'antd';
import { CheckOutlined, MailOutlined, MessageOutlined, ReloadOutlined, RollbackOutlined, UserOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { adminContactApi, CONTACT_CHANGED } from '../api/contact';
import { EmptyState, PageHeader } from '../ui';
import { apiErrorMessage, formatDateTime, fromNow } from '../utils/format';
import { profileUrl } from './Users';

const { Text, Paragraph } = Typography;
const PAGE_SIZE = 20;

// Segmented değeri → sunucu filtresi (handled)
const FILTERS = { unread: false, all: undefined, handled: true };

const replyLink = (m, prefix) =>
  `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`${prefix} ${m.subject || ''}`.trim())}`;

/** Admin → Mesajlar / İletişim: iletişim formundan gelen mesajlar */
export default function ContactMessages() {
  const { message } = App.useApp();
  const { t } = useTranslation();
  const [filter, setFilter] = useState('unread');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    adminContactApi
      .list({ handled: FILTERS[filter], page, pageSize: PAGE_SIZE })
      .then((r) => setData({ items: r?.items || [], total: r?.total || 0 }))
      .catch((e) => message.error(apiErrorMessage(e, t('admin:contactMessages.loadFailed'))))
      .finally(() => setLoading(false));
  }, [filter, page, message, t]);

  useEffect(() => {
    load();
  }, [load]);

  const setHandled = async (m, handled) => {
    setBusy(m.contactMessageId);
    try {
      await adminContactApi.setHandled(m.contactMessageId, handled);
      window.dispatchEvent(new Event(CONTACT_CHANGED)); // menü rozeti tazelensin
      if (filter === 'all') {
        setData((d) => ({
          ...d,
          items: d.items.map((x) => (x.contactMessageId === m.contactMessageId ? { ...x, isHandled: handled } : x)),
        }));
      } else {
        load();
      }
    } catch (e) {
      message.error(apiErrorMessage(e, t('admin:contactMessages.updateFailed')));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader
        title={t('admin:contactMessages.title')}
        subtitle={t('admin:contactMessages.subtitle')}
        icon={<MessageOutlined />}
        extra={
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
            {t('common:actions.refresh')}
          </Button>
        }
      />
      <Card bordered={false}>
        <Segmented
          style={{ marginBottom: 16 }}
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
          options={[
            { label: t('admin:contactMessages.tabs.unread'), value: 'unread' },
            { label: t('admin:contactMessages.tabs.handled'), value: 'handled' },
            { label: t('admin:contactMessages.tabs.all'), value: 'all' },
          ]}
        />
        <List
          loading={loading}
          dataSource={data.items}
          locale={{
            emptyText: (
              <EmptyState
                description={filter === 'unread' ? t('admin:contactMessages.emptyUnread') : t('admin:contactMessages.empty')}
              />
            ),
          }}
          renderItem={(m) => (
            <List.Item
              key={m.contactMessageId}
              style={{ alignItems: 'flex-start', opacity: m.isHandled && filter === 'all' ? 0.7 : 1 }}
              actions={[
                <Button key="reply" size="small" icon={<MailOutlined />} href={replyLink(m, t('admin:contactMessages.replyPrefix'))}>
                  {t('admin:contactMessages.reply')}
                </Button>,
                m.isHandled ? (
                  <Button
                    key="unread"
                    size="small"
                    icon={<RollbackOutlined />}
                    loading={busy === m.contactMessageId}
                    onClick={() => setHandled(m, false)}
                  >
                    {t('admin:contactMessages.markUnread')}
                  </Button>
                ) : (
                  <Button
                    key="handled"
                    size="small"
                    type="primary"
                    icon={<CheckOutlined />}
                    loading={busy === m.contactMessageId}
                    onClick={() => setHandled(m, true)}
                  >
                    {t('admin:contactMessages.markHandled')}
                  </Button>
                ),
              ]}
            >
              <List.Item.Meta
                title={
                  <Space wrap size={8}>
                    {!m.isHandled && <Tag color="gold">{t('admin:contactMessages.new')}</Tag>}
                    <Text strong>{m.subject || t('admin:contactMessages.noSubject')}</Text>
                  </Space>
                }
                description={
                  <Space direction="vertical" size={6} style={{ width: '100%' }}>
                    <Space wrap size={[12, 4]}>
                      <Text>{m.name}</Text>
                      <Text copyable={{ text: m.email }} type="secondary">
                        {m.email}
                      </Text>
                      {m.playerId && (
                        <a href={profileUrl(m.playerId)} target="_blank" rel="noreferrer">
                          <UserOutlined /> {m.playerUserName ? `@${m.playerUserName}` : t('admin:contactMessages.member')}
                        </a>
                      )}
                      <Tooltip title={formatDateTime(m.createdAt)}>
                        <Text type="secondary">{fromNow(m.createdAt)}</Text>
                      </Tooltip>
                    </Space>
                    <Paragraph
                      style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}
                      ellipsis={{ rows: 4, expandable: true, symbol: t('admin:contactMessages.more') }}
                    >
                      {m.message}
                    </Paragraph>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
        {data.total > PAGE_SIZE && (
          <Pagination
            style={{ marginTop: 16, textAlign: 'right' }}
            current={page}
            pageSize={PAGE_SIZE}
            total={data.total}
            showSizeChanger={false}
            onChange={setPage}
          />
        )}
      </Card>
    </>
  );
}
