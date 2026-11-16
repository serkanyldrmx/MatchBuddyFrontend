import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AimOutlined,
  ArrowRightOutlined,
  GithubOutlined,
  InfoCircleOutlined,
  LinkedinOutlined,
  MailOutlined,
  RocketOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import SiteShell, { RevealText, SiteCta } from '../Landing/Site';
import SerkanYildirim from './SerkanYildirim.jpg';
import './Info.css';

/**
 * Herkese açık "Hakkımızda" sayfası (/hakkimizda) — tanıtım sitesi kabuğunda.
 * Gerçek olmayan sayı / üye bilgisi gösterilmez.
 */
const SOCIAL = [
  { href: 'https://www.linkedin.com/in/serkan-y%C4%B1ld%C4%B1r%C4%B1m-558571222/', icon: <LinkedinOutlined />, label: 'LinkedIn' },
  { href: 'https://github.com/serkanyldrmx', icon: <GithubOutlined />, label: 'GitHub' },
];

const BLOCKS = [
  { key: 'whoWeAre', icon: <InfoCircleOutlined /> },
  { key: 'mission', icon: <AimOutlined /> },
  { key: 'now', icon: <RocketOutlined /> },
];

export default function About() {
  const { t } = useTranslation('info');
  return (
    <SiteShell title={t('about.docTitle')}>
      <section className="lp-subhero mb-info-hero">
        <div className="lp-subhero__bg" aria-hidden="true" />
        <div className="lp-wrap">
          <div className="lp-subhero__in">
            <span className="lp-eyebrow is-pill">
              <InfoCircleOutlined /> {t('about.eyebrow')}
            </span>
            <RevealText as="h1" className="lp-display" text={t('about.title')} />
            <p className="lp-lead">{t('about.lead')}</p>
          </div>
        </div>
      </section>

      <section className="mb-info-body">
        <div className="lp-wrap">
          <div className="mb-about__grid">
            {BLOCKS.map((b, i) => (
              <article key={b.key} className="mb-info-card lp-glass" data-reveal style={{ '--rd': `${i * 90}ms` }}>
                <span className="mb-info-icon">{b.icon}</span>
                <h2 className="mb-info-h3">{t(`about.${b.key}.title`)}</h2>
                <p>{t(`about.${b.key}.text`)}</p>
              </article>
            ))}
          </div>

          <div className="mb-about__duo">
            <article className="mb-info-card lp-glass" data-reveal>
              <h2 className="mb-info-h3">
                <TeamOutlined /> {t('about.team.title')}
              </h2>
              <div className="mb-about__person">
                <img src={SerkanYildirim} alt="" width={64} height={64} />
                <div>
                  <strong>Serkan Yıldırım</strong>
                  <small>{t('about.team.founderRole')}</small>
                </div>
              </div>
              <div className="mb-about__social">
                <span>{t('about.contact.follow')}</span>
                {SOCIAL.map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="lp-btn is-ghost is-sm">
                    {s.icon} {s.label}
                  </a>
                ))}
              </div>
            </article>
            <article className="mb-info-card lp-glass" data-reveal style={{ '--rd': '90ms' }}>
              <h2 className="mb-info-h3">
                <MailOutlined /> {t('about.contact.title')}
              </h2>
              <p>{t('about.contact.text')}</p>
              <Link to="/iletisim" className="lp-btn is-primary is-sm">
                {t('about.contact.cta')} <ArrowRightOutlined />
              </Link>
            </article>
          </div>
        </div>
      </section>

      <SiteCta
        title={t('about.ctaTitle')}
        text={t('about.ctaText')}
        actions={[{ to: '/register', label: t('about.ctaPrimary'), icon: <UserAddOutlined />, primary: true }]}
      />
    </SiteShell>
  );
}
