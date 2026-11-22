import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeftOutlined, ExportOutlined } from '@ant-design/icons';
import { getToken } from '../../api/config';
import './GuidePage.css';

/** Tanıtım ve kullanım rehberi (public/tanitim.html) — uygulama içinde, geri düğmesiyle. Herkese açık. */
export const GUIDE_FILE = '/tanitim.html';

export default function GuidePage() {
  const { t } = useTranslation('info');
  const navigate = useNavigate();

  useEffect(() => {
    const prev = document.title;
    document.title = t('guide.docTitle');
    return () => {
      document.title = prev;
    };
  }, [t]);

  const back = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(getToken() ? '/home' : '/');
  };

  return (
    <div className="mb-guide">
      <header className="mb-guide__bar">
        <button type="button" className="mb-guide__back" onClick={back}>
          <ArrowLeftOutlined /> {t('guide.back')}
        </button>
        <strong className="mb-guide__title">{t('guide.title')}</strong>
        <a className="mb-guide__open" href={GUIDE_FILE} target="_blank" rel="noopener noreferrer" aria-label={t('guide.openNew')}>
          <ExportOutlined />
        </a>
      </header>
      <iframe className="mb-guide__frame" src={GUIDE_FILE} title={t('guide.frameTitle')} />
    </div>
  );
}
