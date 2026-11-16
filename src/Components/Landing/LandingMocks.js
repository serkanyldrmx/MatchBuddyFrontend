import React from 'react';
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  BellFilled,
  BellOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  CloudOutlined,
  CrownFilled,
  EnvironmentOutlined,
  HomeOutlined,
  InboxOutlined,
  MenuOutlined,
  MessageOutlined,
  PlusOutlined,
  SafetyCertificateFilled,
  SearchOutlined,
  StarFilled,
  ThunderboltFilled,
  ThunderboltOutlined,
  TrophyOutlined,
  UserOutlined,
} from '@ant-design/icons';
import Logo from '../../images/logo.png';

/*
 * Tanıtım sitesindeki "ekran görüntüleri": uygulama ekranlarının sade, kodla çizilmiş maketleri.
 * Gerçek veri içermez; metinler örnektir (ekran görüntüsü yerine geçer, bu yüzden çeviri dosyasında değil).
 * Görünüm uygulamanın gerçek ekranlarını izler (docs/tanitim/MatcBuddy-Tanitim.html): üst çubuk, yeşil karşılama kartı,
 * eğik büyük başlıklar, limon düğmeler ve ortası yükseltilmiş alt menü.
 */

export const PEOPLE = [
  { ini: 'SY', name: 'Serkan', hue: 84 },
  { ini: 'AK', name: 'Ahmet', hue: 200 },
  { ini: 'MT', name: 'Mert', hue: 30 },
  { ini: 'BD', name: 'Burak', hue: 280 },
  { ini: 'EK', name: 'Emre', hue: 150 },
  { ini: 'OC', name: 'Onur', hue: 340 },
  { ini: 'CA', name: 'Can', hue: 50 },
  { ini: 'HY', name: 'Hakan', hue: 180 },
  { ini: 'KB', name: 'Kaan', hue: 10 },
  { ini: 'UT', name: 'Umut', hue: 240 },
  { ini: 'FS', name: 'Furkan', hue: 110 },
  { ini: 'İG', name: 'İlker', hue: 300 },
  { ini: 'GÇ', name: 'Gökhan', hue: 20 },
  { ini: 'DA', name: 'Deniz', hue: 190 },
];

export function Avatar({ p, size = 28, ring }) {
  return (
    <span
      className={`lp-av ${ring ? `is-${ring}` : ''}`}
      style={{ width: size, height: size, fontSize: size * 0.38, '--h': p.hue }}
      title={p.name}
    >
      {p.ini}
    </span>
  );
}

/**
 * Telefon maketi (tanıtım kitindeki cihaz çerçevesiyle aynı dil): koyu yeşil-gri metal çerçeve, iç çerçeve halkası,
 * yan tuş, hap biçimli kamera adası ve üstte durum çubuğu. Çerçeve ölçüleri genişliğe göre (cqi) ölçeklenir;
 * genişlik dışarıdan .lp-phone sınıflarıyla verilir.
 * statusBar: "solid" (uygulama ekranı) | "clear" (kilit ekranı: arka plan görünür)
 */
export function Phone({ children, className = '', label, time = '21:04', statusBar = 'solid' }) {
  return (
    <div className={`lp-phone ${className}`} role="img" aria-label={label}>
      <div className="lp-phone__frame">
        <div className="lp-phone__screen">
          {children}
          <StatusBar time={time} clear={statusBar === 'clear'} />
        </div>
      </div>
    </div>
  );
}

function StatusBar({ time, clear }) {
  return (
    <div className={`lp-sb ${clear ? 'is-clear' : ''}`} aria-hidden="true">
      <span>{time}</span>
      <span className="lp-sb__icons">
        <span className="lp-sb__signal">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="lp-sb__battery" />
      </span>
    </div>
  );
}

/** Uygulamanın üst çubuğu: menü, logo, gelen kutusu, bildirim (rozetli) ve profil fotoğrafı */
function AppBar() {
  return (
    <div className="lp-appbar">
      <span className="lp-appbar__btn">
        <MenuOutlined />
      </span>
      <span className="lp-appbar__logo">
        <img src={Logo} alt="" />
        <b>
          Matc<em>Buddy</em>
        </b>
      </span>
      <span className="lp-appbar__btn is-inbox">
        <InboxOutlined />
      </span>
      <span className="lp-appbar__btn has-badge" data-badge="3">
        <BellOutlined />
      </span>
      <Avatar p={PEOPLE[0]} size={24} />
    </div>
  );
}

/** Alt sayfa başlığı: "← Maç merkezi" */
function BackBar({ children, right }) {
  return (
    <div className="lp-backbar">
      <ArrowLeftOutlined /> <span>{children}</span>
      {right && <span className="lp-backbar__right">{right}</span>}
    </div>
  );
}

/** Uygulamanın alt menüsü: ortada yükseltilmiş "Maç kur" düğmesi */
function TabBar({ active = 'home' }) {
  const tabs = [
    ['home', <HomeOutlined />, 'Maçlar'],
    ['feed', <ThunderboltOutlined />, 'Akış'],
    ['add', <PlusOutlined />, 'Maç kur'],
    ['msg', <MessageOutlined />, 'Mesajlar'],
    ['me', <UserOutlined />, 'Profil'],
  ];
  return (
    <div className="lp-tabbar">
      {tabs.map(([k, icon, label]) => (
        <span key={k} className={`${k === active ? 'is-active' : ''} ${k === 'add' ? 'is-add' : ''}`}>
          <i>{icon}</i>
          <small>{label}</small>
        </span>
      ))}
    </div>
  );
}

/** Kadro doluluk halkası (13/14) */
function FillRing({ value, max }) {
  return (
    <span className="lp-fill">
      <svg viewBox="0 0 36 36" className="lp-ring">
        <circle cx="18" cy="18" r="15.5" />
        <circle
          cx="18"
          cy="18"
          r="15.5"
          className="is-fill"
          pathLength="100"
          style={{ strokeDasharray: `${(value / max) * 100} 100` }}
        />
      </svg>
      <span>
        <b>
          {value}/{max}
        </b>
        <small>Oyuncu</small>
      </span>
    </span>
  );
}

/* ---------- Ana sayfa: karşılama kartı + sıradaki maç ---------- */
export function ScreenHome() {
  return (
    <div className="lp-scr has-tabs">
      <AppBar />
      <div className="lp-hcard">
        <span className="lp-mlive">
          <i /> Bu hafta 10 maç oynanıyor
        </span>
        <strong className="lp-hcard__title">
          Sahaya çık,
          <br />
          <em>kadroyu tamamla.</em>
        </strong>
        <small className="lp-hcard__text">Şu an 53 oyunculuk boş yer var. Maçını kur, takımını topla.</small>
        <span className="lp-mbtn is-primary">
          <PlusOutlined /> Maç oluştur
        </span>
        <span className="lp-mbtn">
          <SearchOutlined /> Eksik kadroları gör
        </span>
        <div className="lp-next">
          <span className="lp-kicker">Sıradaki maçın</span>
          <strong className="lp-next__title">Kadıköy derbisi</strong>
          <small>
            <EnvironmentOutlined /> Yeşil Vadi · Per 21:00
          </small>
          <div className="lp-count">
            {[
              ['00', 'gün'],
              ['19', 'saat'],
              ['30', 'dk'],
            ].map(([n, l]) => (
              <span key={l}>
                <b>{n}</b>
                <i>{l}</i>
              </span>
            ))}
          </div>
          <div className="lp-next__foot">
            <FillRing value={13} max={14} />
            <span className="lp-next__go">
              Maç merkezi <ArrowRightOutlined />
            </span>
          </div>
        </div>
      </div>
      <TabBar />
    </div>
  );
}

/* ---------- 01: saat seçimi + fiyat ---------- */
export function ScreenBooking() {
  const hours = ['17', '18', '19', '20', '21', '22', '23', '00'];
  const state = ['busy', 'free', 'busy', 'free', 'pick', 'deal', 'free', 'busy'];
  return (
    <div className="lp-scr">
      <AppBar />
      <BackBar>Tüm tesisler</BackBar>
      <div className="lp-venue">
        <div className="lp-venue__img">
          <span className="lp-pill is-gold">
            <ThunderboltFilled /> %20 fırsat
          </span>
        </div>
        <span className="lp-kicker">Anlaşmalı tesis</span>
        <strong>Yeşil Vadi Spor</strong>
        <small>
          <StarFilled className="lp-gold" /> 4,8 · Kapalı · Sentetik çim · Duş · Otopark
        </small>
      </div>
      <div className="lp-scr__sec">Perşembe, 13 Kasım</div>
      <div className="lp-slots">
        {hours.map((h, i) => (
          <span key={h} className={`is-${state[i]}`}>
            {h}:00
          </span>
        ))}
      </div>
      <div className="lp-quote">
        <div>
          <small>Saha · 60 dk</small>
          <b>3.200 ₺</b>
        </div>
        <div>
          <small>Kişi başı (14)</small>
          <b className="lp-lime">229 ₺</b>
        </div>
      </div>
      <div className="lp-cta">
        <CalendarOutlined /> Maçı kur, talep gönder
      </div>
    </div>
  );
}

/* ---------- 02: işletme onayı ---------- */
export function ScreenApproved() {
  return (
    <div className="lp-scr has-tabs">
      <div className="lp-push">
        <span className="lp-push__app">
          <BellFilled />
        </span>
        <span>
          <strong>Talebin onaylandı</strong>
          <small>Yeşil Vadi · Per 21:00 · Saha 1</small>
        </span>
      </div>
      <div className="lp-approve">
        <span className="lp-approve__ring">
          <CheckCircleFilled />
        </span>
        <strong>Rezervasyon onaylandı</strong>
        <small>İşletme talebi 4 dakikada onayladı</small>
      </div>
      <div className="lp-card">
        <div className="lp-card__row">
          <Avatar p={PEOPLE[0]} size={34} ring="lime" />
          <span className="lp-row__txt">
            <strong>Serkan Y. · Kurucu</strong>
            <small>32 maç · son 10 maçta 0 iptal</small>
          </span>
          <span className="lp-rel is-good">
            <SafetyCertificateFilled /> 96
          </span>
        </div>
      </div>
      <div className="lp-card is-soft">
        <small>Haftalık sabit maç</small>
        <strong>Her perşembe 21:00 · 8 hafta</strong>
      </div>
      <TabBar />
    </div>
  );
}

/* ---------- 03: kadro dolar + yedek ---------- */
export function ScreenSquad() {
  return (
    <div className="lp-scr">
      <BackBar right={<span className="lp-pill is-lime">Kadrodasın</span>}>Maç merkezi</BackBar>
      <div className="lp-squad">
        <svg viewBox="0 0 36 36" className="lp-ring">
          <circle cx="18" cy="18" r="15.5" />
          <circle cx="18" cy="18" r="15.5" className="is-fill" pathLength="100" />
        </svg>
        <span className="lp-squad__n">
          <b>14/14</b>
          <small>Kadro tamam</small>
        </span>
      </div>
      <div className="lp-grid-av">
        {PEOPLE.map((p, i) => (
          <span key={p.ini} style={{ '--d': `${i * 70}ms` }}>
            <Avatar p={p} size={25} ring={i < 7 ? 'lime' : 'sky'} />
          </span>
        ))}
      </div>
      <div className="lp-scr__sec">Yedek listesi</div>
      {[
        ['Tolga', '1. sırada', 45],
        ['Yasin', '2. sırada', 260],
      ].map(([n, s, hue]) => (
        <div key={n} className="lp-row">
          <Avatar p={{ ini: n.slice(0, 2).toUpperCase(), name: n, hue }} size={28} />
          <span className="lp-row__txt">
            <strong>{n}</strong>
            <small>{s}</small>
          </span>
          <span className="lp-pill">Yedek</span>
        </div>
      ))}
      <div className="lp-toast">
        <BellFilled /> Onur çekildi · Tolga kadroya geçti
      </div>
    </div>
  );
}

/* ---------- 04: maç günü ---------- */
export function ScreenMatchDay() {
  return (
    <div className="lp-scr">
      <BackBar right={<span className="lp-pill is-green">Onaylandı</span>}>Fikstür</BackBar>
      <div className="lp-weather">
        <CloudOutlined />
        <span>
          <b>18°</b>
          <small>Parçalı bulutlu · Yağış %10</small>
        </span>
      </div>
      <div className="lp-mini-pitch">
        {[
          [50, 10, 0],
          [25, 26, 1],
          [75, 26, 2],
          [50, 40, 3],
          [50, 60, 9],
          [25, 74, 7],
          [75, 74, 8],
          [50, 90, 6],
        ].map(([x, y, i]) => (
          <span key={i} style={{ left: `${x}%`, top: `${y}%` }} className={y < 50 ? 'is-home' : 'is-away'}>
            {PEOPLE[i].ini}
          </span>
        ))}
      </div>
      <div className="lp-balance">
        <span>
          <small>Kartallar</small>
          <b>78</b>
        </span>
        <span className="lp-balance__bar">
          <i style={{ width: '50.6%' }} />
        </span>
        <span>
          <small>Moda Spor</small>
          <b>76</b>
        </span>
      </div>
      <div className="lp-cta">
        <CheckCircleFilled /> Geliyorum, onayla
      </div>
    </div>
  );
}

/* ---------- 05: maç sonu ---------- */
export function ScreenPost() {
  return (
    <div className="lp-scr">
      <BackBar>Maç sonucu</BackBar>
      <div className="lp-score">
        <span>
          <small>Kartallar</small>
          <b>7</b>
        </span>
        <i>–</i>
        <span>
          <b>5</b>
          <small>Moda Spor</small>
        </span>
      </div>
      <div className="lp-scr__sec">Maçın oyuncusu</div>
      {[
        [PEOPLE[3], 6, true],
        [PEOPLE[1], 4, false],
        [PEOPLE[7], 2, false],
      ].map(([p, v, win]) => (
        <div key={p.ini} className={`lp-vote ${win ? 'is-win' : ''}`}>
          <Avatar p={p} size={28} />
          <span className="lp-vote__name">
            {p.name} {win && <CrownFilled className="lp-gold" />}
          </span>
          <span className="lp-vote__bar">
            <i style={{ width: `${v * 15}%` }} />
          </span>
          <b>{v}</b>
        </div>
      ))}
      <div className="lp-scr__sec">Takım arkadaşlarını puanla</div>
      <div className="lp-rate">
        <Avatar p={PEOPLE[4]} size={26} />
        <span>Emre</span>
        <span className="lp-stars">
          {[1, 2, 3, 4, 5].map((s) => (
            <StarFilled key={s} className={s <= 4 ? 'lp-gold' : ''} />
          ))}
        </span>
      </div>
      <div className="lp-toast is-gold">
        <TrophyOutlined /> Sıralamada 3 basamak yükseldin
      </div>
    </div>
  );
}

export const STORY_SCREENS = [ScreenBooking, ScreenApproved, ScreenSquad, ScreenMatchDay, ScreenPost];
