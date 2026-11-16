import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import AuthShell from '../UserLogin/AuthShell';
import { usePublicParam } from '../../api/parameters';

/**
 * Kullanım koşulları ve KVKK aydınlatma metni (herkese açık sayfa).
 * Metin src/locales/<dil>/legal.json içindedir; içerik değişince sunucudaki legal.termsVersion parametresi
 * güncellenmeli ki kullanıcılardan yeniden onay istensin.
 * Bölüm: { id?, heading, paragraphs?: string[], items?: string[] } — /terms#kvkk aydınlatma metnine kaydırır.
 */
export default function Terms() {
  const { t } = useTranslation('legal');
  const { hash } = useLocation();
  const version = usePublicParam('legal.termsVersion');
  const sections = t('sections', { returnObjects: true });

  useEffect(() => {
    if (!hash || hash.length < 2) return undefined;
    const timer = setTimeout(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
    }, 60);
    return () => clearTimeout(timer);
  }, [hash]);

  return (
    <AuthShell wide title={t('title')} subtitle={t('version', { version: version || '-' })}>
      <div className="mb-legal">
        {Array.isArray(sections) && sections.map((s) => (
          <section key={s.heading} id={s.id}>
            <h3>{s.heading}</h3>
            {(s.paragraphs || []).map((p, i) => <p key={i}>{p}</p>)}
            {Array.isArray(s.items) && s.items.length > 0 && (
              <ul>
                {s.items.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            )}
          </section>
        ))}
        <p>
          <Trans t={t} i18nKey="contact" components={{ a: <Link to="/iletisim?konu=kvkk" className="mb-auth__link" /> }} />
        </p>
      </div>
      <p className="mb-auth__switch">
        <Link to="/" className="mb-auth__link">{t('back')}</Link>
      </p>
    </AuthShell>
  );
}
