import React, { useCallback, useState } from 'react';
import { Checkbox, Modal, message } from 'antd';
import { useNavigate, Link } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { saveSession } from '../../api/config';
import { authApi } from '../../api/auth';
import { apiErrorMessage } from '../../utils/format';
import { homePathFor, roleOf, ROLE } from '../../utils/roles';
import { takeReturnTo } from '../../utils/returnTo';
import { clearPendingInvite, readPendingInvite } from '../Invite/pendingInvite';
import { markWelcomeTour } from '../../layout/WelcomeTour';

/**
 * Giriş yanıtı (AuthLoginResponse) sonrası ortak akış — kullanıcı adı/şifre, Google ve Facebook için aynı:
 *  1) oturumu sakla
 *  2) güncel koşullar kabul edilmemişse (consentRequired) onay penceresi
 *  3) sosyal girişle yeni açılan ve profili eksik oyuncu → profil düzenleme, diğerleri → ana sayfa
 * Kayıt (SavePlayer) da aynı yanıtı döndürür ve buradan geçer: finish(data, { successMessage }).
 */
export default function useLoginFlow() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [pending, setPending] = useState(null); // onay bekleyen giriş yanıtı
  const [accepted, setAccepted] = useState(false);
  const [noticeRead, setNoticeRead] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [saving, setSaving] = useState(false);

  const go = useCallback((data, successMessage) => {
    const player = data.player;
    message.success(successMessage || t('auth:login.success'));
    if (data.isNew && data.profileIncomplete && roleOf(player) === ROLE.PLAYER) {
      message.info(t('auth:social.completeProfile'));
      navigate('/userUpdate', { replace: true });
      return;
    }
    // Davet linkinden gelindiyse (son 24 saat) giriş sonrası davete dön (orada otomatik katılınır).
    // Oyuncu olmayan hesaplar davete katılamaz: saklı kod silinir.
    const pendingInvite = readPendingInvite();
    if (pendingInvite && roleOf(player) === ROLE.PLAYER) {
      navigate(`/davet/${encodeURIComponent(pendingInvite)}`, { replace: true });
      return;
    }
    if (pendingInvite) clearPendingInvite();
    // Bildirimden / linkten gelindiyse o sayfaya dön (yalnızca oyuncu sayfaları)
    const back = takeReturnTo();
    if (back && roleOf(player) === ROLE.PLAYER && !back.startsWith('/adminPanel') && !back.startsWith('/venue/')) {
      navigate(back, { replace: true });
      return;
    }
    navigate(homePathFor(player), { replace: true });
  }, [navigate, t]);

  const finish = useCallback((data, { successMessage, firstLogin } = {}) => {
    if (!data || !data.token || !data.player) {
      message.error(t('auth:login.failed'));
      return;
    }
    saveSession(data);
    // İlk giriş (kayıt ya da yeni sosyal hesap) → ana sayfada bir kez tanıtım turu
    if ((firstLogin || data.isNew) && roleOf(data.player) === ROLE.PLAYER) markWelcomeTour(data.player);
    if (data.consentRequired) {
      setAccepted(false);
      setNoticeRead(false);
      setMarketing(false);
      setPending({ ...data, successMessage });
      return;
    }
    go(data, successMessage);
  }, [go, t]);

  const accept = async () => {
    setSaving(true);
    try {
      const res = await authApi.acceptTerms(pending.termsVersion, marketing);
      const data = { ...pending, player: res.player || pending.player, consentRequired: false };
      saveSession(data);
      setPending(null);
      go(data, pending.successMessage);
    } catch (err) {
      message.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const termsModal = (
    <Modal
      open={Boolean(pending)}
      title={t('auth:terms.modalTitle')}
      okText={t('auth:terms.continue')}
      cancelButtonProps={{ style: { display: 'none' } }}
      closable={false}
      maskClosable={false}
      okButtonProps={{ disabled: !accepted || !noticeRead, loading: saving }}
      onOk={accept}
    >
      <p>{t('auth:terms.modalText')}</p>
      <Checkbox checked={accepted} onChange={(e) => setAccepted(e.target.checked)}>
        <Trans i18nKey="auth:terms.accept" components={{ a: <Link to="/terms" target="_blank" rel="noopener" /> }} />
      </Checkbox>
      <div style={{ marginTop: 8 }}>
        <Checkbox checked={noticeRead} onChange={(e) => setNoticeRead(e.target.checked)}>
          <Trans i18nKey="auth:terms.notice" components={{ a: <Link to="/terms#kvkk" target="_blank" rel="noopener" /> }} />
        </Checkbox>
      </div>
      <div style={{ marginTop: 8 }}>
        <Checkbox checked={marketing} onChange={(e) => setMarketing(e.target.checked)}>
          {t('auth:terms.marketing')}
        </Checkbox>
      </div>
    </Modal>
  );

  return { finish, termsModal };
}
