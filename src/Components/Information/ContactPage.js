import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import {
  CheckCircleFilled,
  ClockCircleOutlined,
  EditOutlined,
  LoadingOutlined,
  MailOutlined,
  SendOutlined,
  ShopOutlined,
  WarningFilled,
} from '@ant-design/icons';
import SiteShell, { RevealText } from '../Landing/Site';
import { contactApi } from '../../api/contact';
import { apiErrorMessage } from '../../utils/format';
import './Info.css';

/**
 * Herkese açık iletişim sayfası (/iletisim) — tanıtım sitesi kabuğunda.
 * Form POST /api/Contact'a gider (anonim, { ok: true }). Gönderim olmazsa e-posta (mailto) yedeği sunulur.
 * ?konu=kvkk gibi bir sorgu ile konu önceden doldurulabilir (topics anahtarlarından biri).
 */
export const CONTACT_EMAIL = 'bmserkanyildirim@matcbuddy.com';

const LIMITS = { name: 100, email: 150, subject: 150, message: 2000, messageMin: 10 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TOPICS = ['question', 'bug', 'venue', 'kvkk'];

export const mailtoHref = ({ subject = '', message = '' } = {}) => {
  const params = [];
  if (subject.trim()) params.push(`subject=${encodeURIComponent(subject.trim())}`);
  if (message.trim()) params.push(`body=${encodeURIComponent(message.trim())}`);
  return `mailto:${CONTACT_EMAIL}${params.length ? `?${params.join('&')}` : ''}`;
};

function Field({ id, label, error, children, extra }) {
  return (
    <div className={`mb-cf__field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      <div className="mb-cf__meta">
        {error ? (
          <span className="mb-cf__err" id={`${id}-err`} role="alert">
            {error}
          </span>
        ) : (
          <span />
        )}
        {extra}
      </div>
    </div>
  );
}

export default function ContactPage() {
  const { t } = useTranslation('info');
  const [params] = useSearchParams();
  const initialTopic = TOPICS.includes(params.get('konu')) ? t(`contact.topics.${params.get('konu')}`) : '';
  const [values, setValues] = useState({ name: '', email: '', subject: initialTopic, message: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [serverError, setServerError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const cardRef = useRef(null);

  // Sonuç (başarı / hata) formun başında görünür: telefonda düğme altta kaldığı için karta kaydır
  useEffect(() => {
    if (status !== 'sent' && status !== 'error') return;
    const top = cardRef.current?.getBoundingClientRect().top;
    if (top != null && top < 120) cardRef.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [status]);

  const set = (key) => (e) => {
    const v = e.target.value;
    setValues((cur) => ({ ...cur, [key]: v }));
    if (errors[key]) setErrors((cur) => ({ ...cur, [key]: undefined }));
  };

  const validate = (v) => {
    const e = {};
    if (!v.name.trim()) e.name = t('contact.nameRequired');
    if (!v.email.trim()) e.email = t('contact.emailRequired');
    else if (!EMAIL_RE.test(v.email.trim())) e.email = t('contact.emailInvalid');
    if (!v.subject.trim()) e.subject = t('contact.subjectRequired');
    if (!v.message.trim()) e.message = t('contact.messageRequired');
    else if (v.message.trim().length < LIMITS.messageMin) e.message = t('contact.messageMin', { count: LIMITS.messageMin });
    return e;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;
    const found = validate(values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`cf-${first}`)?.focus();
      return;
    }
    setStatus('sending');
    setServerError('');
    const body = {
      name: values.name.trim(),
      email: values.email.trim(),
      subject: values.subject.trim(),
      message: values.message.trim(),
    };
    try {
      await contactApi.send(body);
      setSentTo(body.email);
      setStatus('sent');
    } catch (err) {
      // Sunucu alan hataları (errors: { email: [...] }) ilgili alanın altına
      const fieldErrors = err?.response?.data?.errors;
      if (fieldErrors && typeof fieldErrors === 'object') {
        const mapped = {};
        Object.entries(fieldErrors).forEach(([k, v]) => {
          const key = k.split('.').pop().toLowerCase();
          if (['name', 'email', 'subject', 'message'].includes(key)) mapped[key] = [].concat(v)[0];
        });
        if (Object.keys(mapped).length) setErrors(mapped);
      }
      setServerError(apiErrorMessage(err, t('contact.errorText')));
      setStatus('error');
    }
  };

  const reset = () => {
    setValues({ name: values.name, email: values.email, subject: '', message: '' });
    setErrors({});
    setStatus('idle');
  };

  const mailto = useMemo(() => mailtoHref(values), [values]);
  const describedBy = (key) => (errors[key] ? `cf-${key}-err` : undefined);

  return (
    <SiteShell title={t('contact.docTitle')}>
      <section className="lp-subhero mb-info-hero">
        <div className="lp-subhero__bg" aria-hidden="true" />
        <div className="lp-wrap">
          <div className="lp-subhero__in">
            <span className="lp-eyebrow is-pill">
              <MailOutlined /> {t('contact.eyebrow')}
            </span>
            <RevealText as="h1" className="lp-display" text={t('contact.title')} />
            <p className="lp-lead">{t('contact.lead')}</p>
          </div>
        </div>
      </section>

      <section className="mb-info-body">
        <div className="lp-wrap mb-contact">
          <div className="mb-info-card lp-glass mb-contact__form" aria-live="polite" ref={cardRef}>
            {status === 'sent' ? (
              <div className="mb-cf__done">
                <span className="mb-cf__done-icon">
                  <CheckCircleFilled />
                </span>
                <h2 className="mb-info-h2">
                  <Trans t={t} i18nKey="contact.successTitle" components={{ em: <em /> }} />
                </h2>
                <p>{t('contact.successText', { email: sentTo })}</p>
                <button type="button" className="lp-btn is-ghost" onClick={reset}>
                  <EditOutlined /> {t('contact.again')}
                </button>
              </div>
            ) : (
              <form className="mb-cf" onSubmit={submit} noValidate>
                <h2 className="mb-info-h2">{t('contact.formTitle')}</h2>
                {status === 'error' && (
                  <div className="mb-cf__alert" role="alert">
                    <WarningFilled />
                    <div>
                      <strong>{t('contact.errorTitle')}</strong>
                      <p>{serverError}</p>
                      <a href={mailto} className="mb-cf__alert-link">
                        <MailOutlined /> {t('contact.mailtoButton')}
                      </a>
                    </div>
                  </div>
                )}
                <div className="mb-cf__row">
                  <Field id="cf-name" label={t('contact.name')} error={errors.name}>
                    <input
                      id="cf-name"
                      type="text"
                      value={values.name}
                      onChange={set('name')}
                      placeholder={t('contact.namePlaceholder')}
                      maxLength={LIMITS.name}
                      autoComplete="name"
                      aria-invalid={!!errors.name}
                      aria-describedby={describedBy('name')}
                    />
                  </Field>
                  <Field id="cf-email" label={t('contact.email')} error={errors.email}>
                    <input
                      id="cf-email"
                      type="email"
                      inputMode="email"
                      autoCapitalize="none"
                      value={values.email}
                      onChange={set('email')}
                      placeholder={t('contact.emailPlaceholder')}
                      maxLength={LIMITS.email}
                      autoComplete="email"
                      aria-invalid={!!errors.email}
                      aria-describedby={describedBy('email')}
                    />
                  </Field>
                </div>
                <Field id="cf-subject" label={t('contact.subject')} error={errors.subject}>
                  <input
                    id="cf-subject"
                    type="text"
                    value={values.subject}
                    onChange={set('subject')}
                    placeholder={t('contact.subjectPlaceholder')}
                    maxLength={LIMITS.subject}
                    aria-invalid={!!errors.subject}
                    aria-describedby={describedBy('subject')}
                  />
                </Field>
                <div className="mb-cf__topics" role="group" aria-label={t('contact.topicsLabel')}>
                  {TOPICS.map((k) => {
                    const label = t(`contact.topics.${k}`);
                    return (
                      <button
                        key={k}
                        type="button"
                        className={values.subject === label ? 'is-on' : ''}
                        aria-pressed={values.subject === label}
                        onClick={() => {
                          setValues((cur) => ({ ...cur, subject: label }));
                          setErrors((cur) => ({ ...cur, subject: undefined }));
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <Field
                  id="cf-message"
                  label={t('contact.message')}
                  error={errors.message}
                  extra={
                    <span className="mb-cf__count">
                      {t('contact.counter', { count: values.message.length, max: LIMITS.message })}
                    </span>
                  }
                >
                  <textarea
                    id="cf-message"
                    rows={6}
                    value={values.message}
                    onChange={set('message')}
                    placeholder={t('contact.messagePlaceholder')}
                    maxLength={LIMITS.message}
                    aria-invalid={!!errors.message}
                    aria-describedby={describedBy('message')}
                  />
                </Field>
                <p className="mb-cf__privacy">
                  <Trans t={t} i18nKey="contact.privacy" components={{ a: <Link to="/terms#kvkk" /> }} />
                </p>
                <button type="submit" className="lp-btn is-primary is-lg mb-cf__submit" disabled={status === 'sending'}>
                  {status === 'sending' ? (
                    <>
                      <LoadingOutlined /> {t('contact.sending')}
                    </>
                  ) : (
                    <>
                      <SendOutlined /> {t('contact.submit')}
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          <aside className="mb-contact__side">
            <div className="mb-info-card lp-glass">
              <h3>
                <MailOutlined /> {t('contact.mailtoTitle')}
              </h3>
              <p>{t('contact.mailtoText')}</p>
              <a href={mailtoHref({ subject: values.subject })} className="mb-contact__mail">
                {CONTACT_EMAIL}
              </a>
            </div>
            <div className="mb-info-card lp-glass">
              <h3>
                <ClockCircleOutlined /> {t('contact.replyTitle')}
              </h3>
              <p>{t('contact.replyText')}</p>
            </div>
            <div className="mb-info-card lp-glass">
              <h3>
                <ShopOutlined /> {t('contact.bizTitle')}
              </h3>
              <p>{t('contact.bizText')}</p>
              <Link to="/isletme-basvuru" className="lp-btn is-ghost is-sm">
                {t('contact.bizCta')}
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
