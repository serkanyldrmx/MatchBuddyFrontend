import React, { useCallback, useEffect, useState } from 'react';
import { Button, Modal } from 'antd';
import { BellOutlined, CheckCircleFilled, MobileOutlined } from '@ant-design/icons';
import { Trans, useTranslation } from 'react-i18next';
import {
  INSTALL_AVAILABLE,
  OPEN_INSTALL,
  canPromptInstall,
  enablePush,
  getPushState,
  isAndroid,
  isIos,
  isIosChrome,
  isMobileDevice,
  isNativeApp,
  isStandalone,
  promptInstall,
} from '../pwa';

/**
 * Giriş yaptıktan sonra bir kez: "MatcBuddy'yi ana ekrana ekle" (mağazadan indirmeden) ve "bildirimleri aç".
 * Gerek kalmadıysa (zaten eklendi + bildirim açık) hiç görünmez. "Daha sonra" 3 gün, "Bir daha gösterme" kalıcı susturur.
 * Not: iPhone'da ana ekrandaki uygulamanın depolaması Safari'den ayrıdır; oradan açılınca bildirim adımı yeniden sorulur.
 */
const SNOOZE_KEY = 'mb.installPrompt.snoozedAt';
const NEVER_KEY = 'mb.installPrompt.never';
const SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;
const SHOW_DELAY_MS = 1500;

const readStore = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const writeStore = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* gizli sekme: yalnızca bu oturum */
  }
};

const silenced = () => {
  if (readStore(NEVER_KEY)) return true;
  const at = Number(readStore(SNOOZE_KEY)) || 0;
  return Date.now() - at < SNOOZE_MS;
};

function Step({ n, icon, title, done, children }) {
  return (
    <div className={`mb-install__step ${done ? 'is-done' : ''}`}>
      <span className="mb-install__num">{done ? <CheckCircleFilled /> : n}</span>
      <div className="mb-install__body">
        <strong>
          {icon} {title}
        </strong>
        {children}
      </div>
    </div>
  );
}

export default function InstallPrompt() {
  const { t } = useTranslation('layout');
  const [open, setOpen] = useState(false);
  const [installed, setInstalled] = useState(() => isStandalone());
  const [push, setPush] = useState(null); // getPushState sonucu
  const [canInstall, setCanInstall] = useState(() => canPromptInstall());
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState(false); // menüden açıldı (masaüstünde de yükleme adımı görünsün)

  const showInstallStep = isMobileDevice() || manual || canInstall;
  const needInstall = showInstallStep && !installed;

  useEffect(() => {
    if (isNativeApp() || silenced()) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const state = await getPushState().catch(() => 'unsupported');
      if (cancelled) return;
      setPush(state);
      const wantsInstall = isMobileDevice() && !isStandalone();
      const wantsPush = state === 'off' || state === 'ios-install';
      if (wantsInstall || wantsPush) setOpen(true);
    }, SHOW_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  // Menüden elle açıldı: susturma ayarına bakmadan göster
  useEffect(() => {
    const onOpen = async () => {
      setInstalled(isStandalone());
      setCanInstall(canPromptInstall());
      setManual(true);
      setOpen(true);
      setPush(await getPushState().catch(() => 'unsupported'));
    };
    window.addEventListener(OPEN_INSTALL, onOpen);
    return () => window.removeEventListener(OPEN_INSTALL, onOpen);
  }, []);

  useEffect(() => {
    const onAvailable = () => setCanInstall(true);
    window.addEventListener(INSTALL_AVAILABLE, onAvailable);
    return () => window.removeEventListener(INSTALL_AVAILABLE, onAvailable);
  }, []);

  const snooze = useCallback(() => {
    writeStore(SNOOZE_KEY, String(Date.now()));
    setOpen(false);
  }, []);
  const never = useCallback(() => {
    writeStore(NEVER_KEY, '1');
    setOpen(false);
  }, []);

  const install = async () => {
    const outcome = await promptInstall();
    setCanInstall(canPromptInstall());
    if (outcome === 'accepted') setInstalled(true);
  };

  const turnOnPush = async () => {
    setBusy(true);
    try {
      setPush(await enablePush());
    } catch {
      setPush(await getPushState().catch(() => 'off'));
    } finally {
      setBusy(false);
    }
  };

  const allDone = !needInstall && push === 'on';

  let installHelp;
  if (canInstall) {
    installHelp = (
      <Button type="primary" icon={<MobileOutlined />} onClick={install} className="mb-install__cta">
        {t('install.addButton')}
      </Button>
    );
  } else if (isIos()) {
    installHelp = <p>{isIosChrome() ? <Trans t={t} i18nKey="install.iosChrome" /> : <Trans t={t} i18nKey="install.iosSafari" />}</p>;
  } else if (isAndroid()) {
    installHelp = <p><Trans t={t} i18nKey="install.android" /></p>;
  } else {
    installHelp = <p><Trans t={t} i18nKey="install.desktop" /></p>;
  }

  let pushHelp;
  if (push === 'on') {
    pushHelp = <p className="mb-install__ok">{t('install.pushOn')}</p>;
  } else if (push === 'ios-install') {
    pushHelp = <p>{t('install.pushIosNeedsInstall')}</p>;
  } else if (push === 'denied') {
    pushHelp = <p>{t('install.pushDenied')}</p>;
  } else if (push === 'off') {
    pushHelp = (
      <Button type={needInstall && !isIos() ? 'default' : 'primary'} icon={<BellOutlined />} loading={busy} onClick={turnOnPush} className="mb-install__cta">
        {t('install.pushButton')}
      </Button>
    );
  }

  return (
    <Modal
      open={open}
      onCancel={manual ? () => setOpen(false) : snooze}
      centered
      width={420}
      className="mb-install"
      title={t('install.title')}
      footer={
        allDone || manual ? (
          <Button type="primary" block onClick={() => setOpen(false)}>
            {allDone ? t('install.done') : t('install.close')}
          </Button>
        ) : (
          <div className="mb-install__footer">
            <Button type="text" onClick={never}>
              {t('install.never')}
            </Button>
            <Button onClick={snooze}>{t('install.later')}</Button>
          </div>
        )
      }
    >
      <p className="mb-install__lead">{t('install.lead')}</p>
      {showInstallStep && (
        <Step n={1} icon={<MobileOutlined />} title={t('install.stepInstall')} done={installed}>
          {installed ? <p className="mb-install__ok">{t('install.installed')}</p> : installHelp}
        </Step>
      )}
      {push && push !== 'unsupported' && (
        <Step n={showInstallStep ? 2 : 1} icon={<BellOutlined />} title={t('install.stepPush')} done={push === 'on'}>
          {pushHelp}
        </Step>
      )}
    </Modal>
  );
}
