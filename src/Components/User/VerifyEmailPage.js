import React, { useEffect, useRef, useState } from 'react';
import { Button, Spin } from 'antd';
import { CheckCircleFilled, CloseCircleFilled } from '@ant-design/icons';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthShell from '../UserLogin/AuthShell';
import { authApi } from '../../api/auth';
import { getToken } from '../../api/config';
import { apiErrorMessage, errorCode, getCurrentUser } from '../../utils/format';
import { homePathFor } from '../../utils/roles';
import { rememberReturnTo } from '../../utils/returnTo';
import { markStoredEmailConfirmed } from './EmailVerify';

/**
 * Doğrulama mailindeki link: /verify-email?code=123456
 * Oturum yoksa önce girişe gider, girişten sonra buraya döner ve kodu otomatik onaylar.
 */
export default function VerifyEmailPage() {
  const { t } = useTranslation('profile');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const code = (params.get('code') || '').trim();
  const user = getCurrentUser();
  const loggedIn = !!(user && getToken());
  const [state, setState] = useState(code ? 'loading' : 'error'); // loading | done | error
  const [error, setError] = useState(code ? null : t('emailVerify.linkInvalid'));
  const ran = useRef(false);

  useEffect(() => {
    if (!loggedIn || !code || ran.current) return;
    ran.current = true; // StrictMode'da iki kez çalışıp kodu iki kez denemesin
    authApi
      .verifyEmail(code)
      .then((res) => {
        markStoredEmailConfirmed(res?.player);
        setState('done');
      })
      .catch((err) => {
        if (errorCode(err) === 'AUTH_EMAIL_ALREADY_CONFIRMED') {
          markStoredEmailConfirmed();
          setState('done');
          return;
        }
        setError(apiErrorMessage(err, t('emailVerify.verifyError')));
        setState('error');
      });
  }, [loggedIn, code, t]);

  if (!loggedIn) {
    rememberReturnTo(`/verify-email${code ? `?code=${encodeURIComponent(code)}` : ''}`);
    return <Navigate to="/login" replace />;
  }

  const home = homePathFor(user);
  const toProfile = home === '/home' ? '/user' : home;

  return (
    <AuthShell title={t('emailVerify.pageTitle')}>
      <div className="mb-verify-page">
        {state === 'loading' && (
          <>
            <Spin size="large" />
            <p>{t('emailVerify.checking')}</p>
          </>
        )}
        {state === 'done' && (
          <>
            <CheckCircleFilled className="mb-verify-page__icon is-ok" />
            <h2>{t('emailVerify.doneTitle')}</h2>
            <p>{t('emailVerify.doneText')}</p>
            <Button type="primary" size="large" block onClick={() => navigate(toProfile, { replace: true })}>
              {t('emailVerify.toProfile')}
            </Button>
          </>
        )}
        {state === 'error' && (
          <>
            <CloseCircleFilled className="mb-verify-page__icon is-bad" />
            <h2>{t('emailVerify.failTitle')}</h2>
            <p>{error}</p>
            <Button type="primary" size="large" block onClick={() => navigate(toProfile, { replace: true })}>
              {t('emailVerify.retryFromProfile')}
            </Button>
          </>
        )}
      </div>
    </AuthShell>
  );
}
