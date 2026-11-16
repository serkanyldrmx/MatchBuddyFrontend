import React, { useState } from 'react';
import { DatePicker, Form, Input, Modal, Select, Space, Typography } from 'antd';
import { StopOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { PlayerAvatar } from '../ui';
import { fullName } from '../utils/format';

const { Text } = Typography;

/** Hazır engel süreleri (gün); 'forever' süresiz, 'custom' tarih seçtirir */
const DURATIONS = ['1', '3', '7', '30', 'forever', 'custom'];
export const BAN_REASON_MAX = 500;

/** Engel bitişi (UTC ISO) ya da süresizse null */
export function banUntilOf(duration, customDate) {
  if (duration === 'forever') return null;
  if (duration === 'custom') return customDate ? customDate.endOf('day').toISOString() : null;
  return dayjs().add(Number(duration), 'day').toISOString();
}

/**
 * Kullanıcı engelleme penceresi. onSubmit({ until, reason }) Promise döner; hata fırlatırsa pencere açık kalır.
 * Şikayetler ekranında da (şikayeti engelle sonuçlandır) aynı pencere kullanılır.
 */
export default function BanUserModal({ open, player, defaultReason, onCancel, onSubmit }) {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const duration = Form.useWatch('duration', form);

  const submit = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      await onSubmit({ until: banUntilOf(values.duration, values.customDate), reason: values.reason?.trim() || null });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={
        <Space>
          <StopOutlined />
          {t('admin:users.ban.title')}
        </Space>
      }
      okText={t('admin:users.ban.submit')}
      okButtonProps={{ danger: true, loading: saving }}
      cancelText={t('common:actions.cancel')}
      onOk={submit}
      onCancel={onCancel}
      destroyOnClose
    >
      {player && (
        <Space size={10} style={{ marginBottom: 16 }}>
          <PlayerAvatar player={player} size={36} />
          <Space direction="vertical" size={0}>
            <Text strong>{fullName(player)}</Text>
            {player.userName && <Text type="secondary">@{player.userName}</Text>}
          </Space>
        </Space>
      )}
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        preserve={false}
        initialValues={{ duration: '7', customDate: null, reason: defaultReason || '' }}
      >
        <Form.Item name="duration" label={t('admin:users.ban.duration')}>
          <Select
            options={DURATIONS.map((d) => ({ value: d, label: t(`admin:users.ban.durations.${d}`) }))}
          />
        </Form.Item>
        {duration === 'custom' && (
          <Form.Item
            name="customDate"
            label={t('admin:users.ban.until')}
            rules={[{ required: true, message: t('admin:users.ban.untilRequired') }]}
          >
            <DatePicker
              format="DD.MM.YYYY"
              style={{ width: '100%' }}
              disabledDate={(d) => d && d.isBefore(dayjs(), 'day')}
            />
          </Form.Item>
        )}
        <Form.Item
          name="reason"
          label={t('admin:users.ban.reason')}
          extra={t('admin:users.ban.reasonHint')}
          rules={[{ max: BAN_REASON_MAX, message: t('admin:users.ban.reasonTooLong', { max: BAN_REASON_MAX }) }]}
        >
          <Input.TextArea rows={3} maxLength={BAN_REASON_MAX} showCount />
        </Form.Item>
        <Text type="secondary">{t('admin:users.ban.sessionsNote')}</Text>
      </Form>
    </Modal>
  );
}
