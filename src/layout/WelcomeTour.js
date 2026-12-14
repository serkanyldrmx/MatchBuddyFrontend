import React, { useEffect, useState } from 'react';
import { Tour } from 'antd';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getCurrentUser } from '../utils/format';

/**
 * İlk giriş tanıtımı: yalnızca hesabı yeni açılan oyuncuya (kayıt ya da ilk sosyal giriş) bir kez gösterilir.
 * Giriş akışı markWelcomeTour() ile işaretler; tur ana sayfada açılır, kapatılınca/bitince işaret silinir.
 * Eski kullanıcılar ve başka cihazdan girişler hiç görmez.
 */
const KEY = 'mb-welcome-tour';

export const markWelcomeTour = (player) => {
  const id = player?.playerId ?? player?.id;
  if (id != null) localStorage.setItem(KEY, String(id));
};

const currentId = () => {
  const u = getCurrentUser();
  return u?.playerId ?? u?.id;
};

const isPending = () => {
  const id = currentId();
  return id != null && localStorage.getItem(KEY) === String(id);
};

// Hedef öğe görünürse onu, değilse (ör. telefon/masaüstü farkı) ortada kart gösterir
const pick = (...selectors) => () => {
  for (const s of selectors) {
    const el = document.querySelector(s);
    if (el && el.getClientRects().length > 0) return el; // görünür (sabit konumlu öğeler dahil)
  }
  return null;
};

export default function WelcomeTour() {
  const { t } = useTranslation();
  const { pathname, key } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (pathname !== '/home' || !isPending()) return undefined;
    // Ana sayfa kartları yüklensin diye kısa gecikme
    const timer = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(timer);
  }, [pathname, key]); // key: menüden "Uygulama rehberi" ile /home'a yeniden gelindiğinde de açılır

  const close = () => {
    localStorage.removeItem(KEY);
    setOpen(false);
  };

  const step = (key, target) => ({
    title: t(`layout:tour.${key}.title`),
    description: t(`layout:tour.${key}.text`),
    target,
    nextButtonProps: { children: t('layout:tour.next') },
    prevButtonProps: { children: t('layout:tour.prev') },
  });

  const onTabbar = !!pick('.mb-tabbar')();
  const steps = [
    step('welcome', null),
    step('create', pick('.mb-hero__left .ant-btn-primary', '.mb-tabbar__create')),
    step('find', pick('.mb-hero .mb-ghost-btn')),
    step('club', pick('.mb-side .ant-card')),
    step('notifications', pick('.mb-header__right .anticon-bell')),
    // Telefonda hedef alttaki sekme çubuğunda: kart yukarı açılır
    { ...step('profile', pick('.mb-tabbar__item:last-child', '.mb-user-button')), placement: onTabbar ? 'topRight' : 'bottomRight' },
    { ...step('done', null), nextButtonProps: { children: t('layout:tour.start') } },
  ];

  return (
    <Tour
      open={open}
      steps={steps}
      onClose={close}
      onFinish={close}
      rootClassName="mb-welcome-tour"
      indicatorsRender={(current, total) => `${current + 1} / ${total}`}
    />
  );
}
