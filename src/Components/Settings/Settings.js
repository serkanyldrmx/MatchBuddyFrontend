import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, App, Button, Card, Input, Modal, Radio, Select, Skeleton, Switch, Tag } from 'antd';
import { BellOutlined, BgColorsOutlined, CustomerServiceOutlined, DownloadOutlined, FileProtectOutlined, GlobalOutlined, DeleteOutlined, LockOutlined, LogoutOutlined, RightOutlined, SettingOutlined, StopOutlined, WarningOutlined } from '@ant-design/icons';
import { Trans, useTranslation } from 'react-i18next';
import { api, logout } from '../../api/config';
import { authApi } from '../../api/auth';
import { emit, MESSAGE_PERMISSION, PROFILE_VISIBILITY, socialApi, SOCIAL_CHANGED } from '../../api/social';
import { availableLanguages, changePlayerLanguage, loadPlayerSettings, usePlayerSettings } from '../../api/playerSettings';
import { EmptyState, PageHeader, PlayerAvatar } from '../../ui';
import { apiErrorMessage, fullName, getCurrentUser } from '../../utils/format';
import ThemeSwitch from '../../theme/ThemeSwitch';
import { disablePush, enablePush, getPushState, isNativeApp } from '../../pwa';
import ChangePasswordModal from './ChangePasswordModal';
import './Settings.css';

// Metinler render sırasında çevrilir (settings:privacy.* / settings:notifications.*)
const opt = (base) => ({ titleKey: `${base}.title`, descKey: `${base}.desc` });

const MESSAGE_OPTIONS = [
  { value: MESSAGE_PERMISSION.EVERYONE, ...opt('settings:privacy.message.everyone') },
  { value: MESSAGE_PERMISSION.MUTUALS, ...opt('settings:privacy.message.mutuals') },
  { value: MESSAGE_PERMISSION.MUTUALS_AND_TEAMMATES, ...opt('settings:privacy.message.mutualsAndTeammates'), recommended: true },
];

const VISIBILITY_OPTIONS = [
  { value: PROFILE_VISIBILITY.EVERYONE, ...opt('settings:privacy.visibility.everyone') },
  { value: PROFILE_VISIBILITY.FOLLOWERS, ...opt('settings:privacy.visibility.followers') },
  { value: PROFILE_VISIBILITY.ONLY_ME, ...opt('settings:privacy.visibility.onlyMe') },
];

// Sunucu: PlayerSettings.PhoneVisibility (0 kimse, 1 maç yöneticileri, 2 maçtaki herkes)
const PHONE_OPTIONS = [
  { value: 0, ...opt('settings:privacy.phone.nobody') },
  { value: 1, ...opt('settings:privacy.phone.managers'), recommended: true },
  { value: 2, ...opt('settings:privacy.phone.players') },
];

const NOTIFY = [
  { key: 'notifyFollow', ...opt('settings:notifications.follow') },
  { key: 'notifyMatchInvite', ...opt('settings:notifications.matchInvite') },
  { key: 'notifyTeamInvite', ...opt('settings:notifications.teamInvite') },
  { key: 'notifyMatchReminder', ...opt('settings:notifications.matchReminder') },
  { key: 'notifyMatchResult', ...opt('settings:notifications.matchResult') },
  { key: 'notifyMatchUpdates', ...opt('settings:notifications.matchUpdates') },
  { key: 'notifyDeals', ...opt('settings:notifications.deals') },
];

/** Seçenek kartları olarak radyo grubu */
/** Bu cihaza (telefon / tarayıcı) bildirim: izin + abonelik. Durum cihaza özeldir, hesap ayarı değildir. */
function PushToggle() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isNativeApp()) {
      setState('native');
      return;
    }
    getPushState().then(setState).catch(() => setState('unsupported'));
  }, []);

  const toggle = async (on) => {
    setBusy(true);
    try {
      const next = on ? await enablePush() : await disablePush();
      setState(next);
      if (on && next === 'on') message.success(t('settings:push.enabled'));
      if (on && next === 'denied') message.warning(t('settings:push.denied'));
    } catch (e) {
      message.error(apiErrorMessage(e, t('settings:push.failed')));
    } finally {
      setBusy(false);
    }
  };

  if (state == null) return null;
  const hint = {
    'ios-install': 'settings:push.iosInstall',
    denied: 'settings:push.deniedHint',
    unsupported: 'settings:push.unsupported',
    native: 'settings:push.nativeApp',
  }[state];
  return (
    <div className="mb-settings__switch mb-settings__switch--push">
      <div>
        <strong>{t('settings:push.title')}</strong>
        <span>{hint ? t(hint) : t('settings:push.desc')}</span>
      </div>
      <Switch checked={state === 'on'} loading={busy} disabled={!!hint} onChange={toggle} />
    </div>
  );
}

function OptionCards({ value, options, onChange, disabled }) {
  const { t } = useTranslation();
  return (
    <Radio.Group value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className="mb-option-cards">
      {options.map((o) => (
        <Radio key={o.value} value={o.value} className={`mb-option-card ${value === o.value ? 'is-active' : ''}`}>
          <span className="mb-option-card__title">
            {t(o.titleKey)}
            {o.recommended && <Tag className="mb-option-card__tag">{t('settings:privacy.recommended')}</Tag>}
          </span>
          <span className="mb-option-card__desc">{t(o.descKey)}</span>
        </Radio>
      ))}
    </Radio.Group>
  );
}

export default function Settings() {
  const { message } = App.useApp();
  const { t, i18n } = useTranslation();
  // Ayarlar ortak depodan (tema/dil senkronu ile aynı kaynak)
  const { settings, loaded, error: settingsError, save } = usePlayerSettings();
  const loading = !loaded && !settingsError;
  const [saving, setSaving] = useState(false);
  const languages = availableLanguages();
  const currentLang = (i18n.resolvedLanguage || i18n.language || '').split('-')[0];
  const [blocked, setBlocked] = useState([]);
  const [blockedLoading, setBlockedLoading] = useState(true);
  const [unblocking, setUnblocking] = useState(null);

  // Google / Facebook ile açılan hesapta şifre yoktur: silme onayında şifre istenmez (sunucu da istemez)
  const hasPassword = getCurrentUser()?.hasPassword !== false;
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadPlayerSettings({ force: true }).catch((e) => message.error(apiErrorMessage(e, t('settings:loadError'))));
    socialApi
      .blocked()
      .then((list) => setBlocked(list || []))
      .catch(() => setBlocked([]))
      .finally(() => setBlockedLoading(false));
  }, [message, t]);

  // Her değişiklik anında kaydedilir; hata olursa eski değere döner (depo geri alır)
  const update = async (patch) => {
    setSaving(true);
    try {
      await save(patch);
      message.success({ content: t('common:status.saved'), key: 'settings-save', duration: 1.5 });
    } catch (e) {
      message.error(apiErrorMessage(e, t('settings:saveError')));
    } finally {
      setSaving(false);
    }
  };

  // Dil: arayüz hemen değişir, PlayerSettings.language kaydedilir (Accept-Language bu dilden gönderilir)
  const changeLang = async (lng) => {
    setSaving(true);
    try {
      await changePlayerLanguage(lng);
      message.success({ content: t('common:status.saved'), key: 'settings-save', duration: 1.5 });
    } catch (e) {
      message.error(apiErrorMessage(e, t('settings:saveError')));
    } finally {
      setSaving(false);
    }
  };

  const unblock = async (p) => {
    setUnblocking(p.playerId);
    try {
      await socialApi.unblock(p.playerId);
      setBlocked((list) => list.filter((x) => x.playerId !== p.playerId));
      message.success(t('settings:blocked.unblocked', { name: fullName(p) }));
      emit(SOCIAL_CHANGED);
    } catch (e) {
      message.error(apiErrorMessage(e));
    } finally {
      setUnblocking(null);
    }
  };

  const confirmWord = t('settings:deleteAccount.confirmWord');
  const canDelete = (!hasPassword || password) && confirmText.trim().toLocaleUpperCase(i18n.language) === confirmWord.toLocaleUpperCase(i18n.language);

  // KVKK: kişisel verilerin JSON olarak indirilmesi (docs/auth-api.md, /api/Me/Export)
  const exportData = async () => {
    try {
      const res = await api.get('/api/Me/Export', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `matcbuddy-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      message.error(apiErrorMessage(e));
    }
  };

  const logoutAll = async () => {
    try {
      await authApi.logoutAll();
    } catch {
      // oturum zaten kapanmış olabilir
    }
    logout();
    window.location.href = '/login';
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await socialApi.deleteAccount(hasPassword ? password : undefined);
      logout();
      window.location.href = '/';
    } catch (e) {
      message.error(apiErrorMessage(e, t('settings:deleteAccount.error')));
      setDeleting(false);
    }
  };

  const closeDelete = () => {
    setDeleteOpen(false);
    setPassword('');
    setConfirmText('');
  };

  return (
    <div className="mb-settings">
      <PageHeader
        eyebrow={t('settings:header.eyebrow')}
        title={t('settings:header.title')}
        subtitle={t('settings:header.subtitle')}
        icon={<SettingOutlined />}
      />

      <Card bordered={false} title={<span><BgColorsOutlined /> {t('settings:appearance.title')}</span>}>
        <div className="mb-settings__theme">
          <div>
            <strong>{t('settings:appearance.theme')}</strong>
            <span>{t('settings:appearance.themeHint')}</span>
          </div>
          <ThemeSwitch />
        </div>
        <div className="mb-settings__theme mb-settings__language">
          <div>
            <strong>
              <GlobalOutlined /> {t('settings:appearance.language')}
            </strong>
            <span>{languages.length > 1 ? t('settings:appearance.languageHint') : t('settings:appearance.languageSingle')}</span>
          </div>
          <span className="mb-settings__language-control">
            <Select
              className="mb-settings__language-select"
              value={currentLang}
              options={languages}
              onChange={changeLang}
              disabled={languages.length < 2 || saving}
              aria-label={t('settings:appearance.language')}
            />
          </span>
        </div>
      </Card>

      <Card
        bordered={false}
        title={<span><LockOutlined /> {t('settings:privacy.title')}</span>}
        extra={saving ? <span className="mb-settings__saving">{t('settings:saving')}</span> : null}
      >
        {loading ? (
          <Skeleton active paragraph={{ rows: 6 }} />
        ) : !settings ? (
          <EmptyState description={t('settings:loadError')} />
        ) : (
          <>
            <div className="mb-settings__group">
              <h4>{t('settings:privacy.message.question')}</h4>
              <OptionCards
                value={settings.messagePermission}
                options={MESSAGE_OPTIONS}
                onChange={(v) => update({ messagePermission: v })}
              />
              <p className="mb-settings__hint">{t('settings:privacy.message.hint')}</p>
            </div>
            <div className="mb-settings__group">
              <h4>{t('settings:privacy.visibility.question')}</h4>
              <OptionCards
                value={settings.profileVisibility}
                options={VISIBILITY_OPTIONS}
                onChange={(v) => update({ profileVisibility: v })}
              />
            </div>
            <div className="mb-settings__group">
              <h4>{t('settings:privacy.phone.question')}</h4>
              <OptionCards
                value={settings.phoneVisibility ?? 1}
                options={PHONE_OPTIONS}
                onChange={(v) => update({ phoneVisibility: v })}
              />
              <p className="mb-settings__hint">{t('settings:privacy.phone.hint')}</p>
            </div>
          </>
        )}
      </Card>

      <Card bordered={false} title={<span><BellOutlined /> {t('settings:notifications.title')}</span>}>
        {loading ? (
          <Skeleton active paragraph={{ rows: 5 }} />
        ) : settings ? (
          <div className="mb-settings__switches">
            <PushToggle />
            <div className="mb-settings__switch">
              <div>
                <strong>{t('settings:notifications.marketing.title')}</strong>
                <span>{t('settings:notifications.marketing.desc')}</span>
              </div>
              <Switch checked={!!settings.marketingConsent} onChange={(v) => update({ marketingConsent: v })} />
            </div>
            {NOTIFY.map((n) => (
              <div key={n.key} className="mb-settings__switch">
                <div>
                  <strong>{t(n.titleKey)}</strong>
                  <span>{t(n.descKey)}</span>
                </div>
                <Switch checked={!!settings[n.key]} onChange={(v) => update({ [n.key]: v })} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState description={t('settings:loadError')} />
        )}
      </Card>

      <Card bordered={false} title={<span><StopOutlined /> {t('settings:blocked.title')}</span>}>
        {blockedLoading ? (
          <Skeleton avatar active paragraph={{ rows: 1 }} />
        ) : !blocked.length ? (
          <EmptyState description={t('settings:blocked.empty')} />
        ) : (
          <div className="mb-settings__blocked">
            {blocked.map((p) => (
              <div key={p.playerId} className="mb-settings__blocked-row">
                <PlayerAvatar player={p} size={40} />
                <div className="mb-settings__blocked-name">
                  <strong>{fullName(p)}</strong>
                  <span>@{p.userName}</span>
                </div>
                <Button size="small" loading={unblocking === p.playerId} onClick={() => unblock(p)}>
                  {t('settings:blocked.unblock')}
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card bordered={false} className="mb-settings__danger" title={<span><WarningOutlined /> {t('settings:header.eyebrow')}</span>}>
        <div className="mb-settings__danger-row">
          <div>
            <strong>{t('settings:account.exportTitle')}</strong>
            <span>{t('settings:account.exportDescription')}</span>
          </div>
          <Button icon={<DownloadOutlined />} onClick={exportData}>{t('settings:account.exportButton')}</Button>
        </div>
        {hasPassword && (
          <div className="mb-settings__danger-row">
            <div>
              <strong>{t('settings:password.title')}</strong>
              <span>{t('settings:password.description')}</span>
            </div>
            <Button icon={<LockOutlined />} onClick={() => setPasswordOpen(true)}>{t('settings:password.button')}</Button>
          </div>
        )}
        <div className="mb-settings__danger-row">
          <div>
            <strong>{t('settings:account.logoutAllTitle')}</strong>
            <span>{t('settings:account.logoutAllDescription')}</span>
          </div>
          <Button icon={<LogoutOutlined />} onClick={logoutAll}>{t('settings:account.logoutAllButton')}</Button>
        </div>
        <div className="mb-settings__danger-row">
          <div>
            <strong>{t('settings:deleteAccount.button')}</strong>
            <span>{t('settings:deleteAccount.description')}</span>
          </div>
          <Button danger icon={<DeleteOutlined />} onClick={() => setDeleteOpen(true)}>
            {t('settings:deleteAccount.button')}
          </Button>
        </div>
      </Card>

      <Modal
        open={deleteOpen}
        title={t('settings:deleteAccount.modalTitle')}
        okText={t('settings:deleteAccount.ok')}
        cancelText={t('common:actions.cancel')}
        okButtonProps={{ danger: true, disabled: !canDelete, loading: deleting }}
        onOk={deleteAccount}
        onCancel={closeDelete}
        destroyOnClose
      >
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={t('settings:deleteAccount.alertTitle')}
          description={t('settings:deleteAccount.alertDescription')}
        />
        {hasPassword && (
          <div className="mb-settings__field">
            <label htmlFor="mb-delete-password">{t('settings:deleteAccount.password')}</label>
            <Input.Password
              id="mb-delete-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
        )}
        <div className="mb-settings__field">
          <label htmlFor="mb-delete-confirm">
            <Trans i18nKey="settings:deleteAccount.typeToConfirm" values={{ word: confirmWord }} components={{ b: <strong /> }} />
          </label>
          <Input id="mb-delete-confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder={confirmWord} />
        </div>
      </Modal>
      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />

      {/* Yasal metinler ve destek */}
      <nav className="mb-settings__links" aria-label={t('settings:links.ariaLabel')}>
        <Link to="/terms" className="mb-settings__link">
          <FileProtectOutlined />
          <span>{t('settings:links.terms')}</span>
          <RightOutlined />
        </Link>
        <Link to="/iletisim" className="mb-settings__link">
          <CustomerServiceOutlined />
          <span>{t('settings:links.contact')}</span>
          <RightOutlined />
        </Link>
      </nav>
    </div>
  );
}
