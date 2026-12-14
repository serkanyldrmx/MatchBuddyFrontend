import React, { useEffect, useState } from 'react';
import { App, Button, Input } from 'antd';
import { MailOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authApi } from '../../api/auth';
import { usePublicParam } from '../../api/parameters';
import { apiErrorMessage, errorCode, getCurrentUser } from '../../utils/format';

/** Doğrulanan e-postayı oturumdaki kullanıcıya da yazar (sayfa yenilenmeden rozet/ekranlar güncellensin). */
export const markStoredEmailConfirmed = (player) => {
  const me = getCurrentUser();
  if (!me) return;
  const next = player && player.playerId === me.playerId ? { ...me, ...player } : { ...me };
  next.emailConfirmed = true;
  try {
    localStorage.setItem('user', JSON.stringify(next));
  } catch {
    /* gizli sekme */
  }
};

/**
 * Profildeki doğrulama kartında "E-posta onaylı" adımı: tek tıkla kod gönder, gelen 6 haneli kodu gir.
 * Maildeki link de aynı kodu /verify-email sayfasına taşır (VerifyEmailPage).
 */
export default function EmailVerify({ email, onVerified }) {
  const { t } = useTranslation('profile');
  const { message } = App.useApp();
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const resendSeconds = Number(usePublicParam('auth.codeResendCooldownSeconds')) || 60;

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  if (!email) {
    return (
      <div className="mb-email-verify">
        <p>{t('emailVerify.noEmail')}</p>
        <Link to="/userUpdate">
          <Button size="small">{t('emailVerify.addEmail')}</Button>
        </Link>
      </div>
    );
  }

  const send = async () => {
    setSending(true);
    try {
      await authApi.resendVerification();
      setSent(true);
      setCooldown(resendSeconds);
      message.success(t('emailVerify.sent', { email }));
    } catch (err) {
      const code = errorCode(err);
      if (code === 'AUTH_EMAIL_ALREADY_CONFIRMED') {
        markStoredEmailConfirmed();
        onVerified?.();
        return;
      }
      if (code === 'AUTH_CODE_RESEND_COOLDOWN') {
        // Daha önce gönderilmiş bir kod hâlâ geçerli: kod kutusunu yine de aç
        setSent(true);
        const retry = Number(err?.response?.headers?.['retry-after']) || resendSeconds;
        setCooldown(retry);
      }
      message.error(apiErrorMessage(err, t('emailVerify.sendError')));
    } finally {
      setSending(false);
    }
  };

  const verify = async (value = code) => {
    if (!/^\d{6}$/.test(value)) return;
    setVerifying(true);
    try {
      const res = await authApi.verifyEmail(value);
      markStoredEmailConfirmed(res?.player);
      message.success(t('emailVerify.done'));
      onVerified?.();
    } catch (err) {
      if (errorCode(err) === 'AUTH_EMAIL_ALREADY_CONFIRMED') {
        markStoredEmailConfirmed();
        onVerified?.();
        return;
      }
      message.error(apiErrorMessage(err, t('emailVerify.verifyError')));
      setCode('');
    } finally {
      setVerifying(false);
    }
  };

  if (!sent) {
    return (
      <div className="mb-email-verify">
        <p>{t('emailVerify.lead', { email })}</p>
        <Button type="primary" icon={<MailOutlined />} loading={sending} onClick={send}>
          {t('emailVerify.send')}
        </Button>
        <Button type="link" size="small" className="mb-email-verify__have" onClick={() => setSent(true)}>
          {t('emailVerify.haveCode')}
        </Button>
      </div>
    );
  }

  return (
    <div className="mb-email-verify">
      <p>{t('emailVerify.enterCode', { email })}</p>
      <Input.OTP
        length={6}
        value={code}
        onChange={(v) => {
          setCode(v);
          verify(v);
        }}
        disabled={verifying}
      />
      <div className="mb-email-verify__row">
        <Button type="primary" loading={verifying} disabled={!/^\d{6}$/.test(code)} onClick={() => verify()}>
          {t('emailVerify.verify')}
        </Button>
        <Button type="link" size="small" disabled={cooldown > 0 || sending} loading={sending} onClick={send}>
          {cooldown > 0 ? t('emailVerify.resendIn', { seconds: cooldown }) : t('emailVerify.resend')}
        </Button>
      </div>
      <p className="mb-email-verify__note">{t('emailVerify.spam')}</p>
    </div>
  );
}
