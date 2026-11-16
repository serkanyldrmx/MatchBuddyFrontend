import React, { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Badge, Button, Drawer, Dropdown, Grid, Layout, Menu, Tooltip, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import {
  AppstoreOutlined,
  CalendarOutlined,
  ControlOutlined,
  EnvironmentOutlined,
  LogoutOutlined,
  MailOutlined,
  MenuOutlined,
  MessageOutlined,
  ScheduleOutlined,
  TeamOutlined,
  WarningOutlined,
  ShopOutlined,
  SolutionOutlined,
  GlobalOutlined,
  PhoneOutlined,
} from '@ant-design/icons';
import { api, logout } from '../api/config';
import { PlayerAvatar } from '../ui';
import { fullName, isPast } from '../utils/format';
import { Brand, useAppBodyClass, useCurrentUser } from './AppLayout';
import { themeMenuItem } from '../theme/ThemeSwitch';
import './layout.css';
import useEdgeSwipe from './useEdgeSwipe';
import { selectedMenuKey } from './adminMenu';
import { bizAppsApi } from '../admin/BusinessApplications';
import { adminContactApi, CONTACT_CHANGED } from '../api/contact';

const { Sider, Header, Content } = Layout;
const { Text } = Typography;
export const RESERVATIONS_CHANGED = 'mb:reservations-changed';

const BASE = '/adminPanel';
/** Onay bekleyen rezervasyonlar: Tüm Maçlar ekranının "Onay bekleyen" görünümü */
export const PENDING_MATCHES_PATH = `${BASE}/matches?view=pending`;

/** Okunmamış iletişim mesajı sayısı (menü rozeti) */
function useUnreadContact() {
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);
  const load = useCallback(() => {
    adminContactApi.unhandledCount().then(setCount).catch(() => {});
  }, []);
  useEffect(() => {
    load();
  }, [load, pathname]);
  useEffect(() => {
    window.addEventListener(CONTACT_CHANGED, load);
    return () => window.removeEventListener(CONTACT_CHANGED, load);
  }, [load]);
  return count;
}

/** Bekleyen işletme başvurusu sayısı (menü rozeti) */
function useNewApplications() {
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);
  useEffect(() => {
    bizAppsApi.newCount().then(setCount).catch(() => {});
  }, [pathname]);
  return count;
}

/** Bekleyen (onay bekleyen ve tarihi geçmemiş) rezervasyon sayısı */
function usePendingCount() {
  const [count, setCount] = useState(0);
  const load = useCallback(() => {
    api
      .get('/api/Match/GetMatchList')
      .then((r) => setCount((r.data || []).filter((m) => m.isActive === 1 && !isPast(m.matchDate)).length))
      .catch(() => {});
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(RESERVATIONS_CHANGED, load);
    return () => window.removeEventListener(RESERVATIONS_CHANGED, load);
  }, [load]);
  return count;
}

/** Admin panelinin ortak iskeleti */
export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.lg;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const openNav = useCallback(() => setMobileNavOpen(true), []);
  const user = useCurrentUser();
  useAppBodyClass();
  const pending = usePendingCount();
  const newApps = useNewApplications();
  const unreadContact = useUnreadContact();
  const { t } = useTranslation();

  useEffect(() => setMobileNavOpen(false), [location.pathname]);
  // Telefonda sol kenardan sağa kaydırma: menüyü aç
  useEdgeSwipe(isMobile, openNav);

  const items = [
    { key: BASE, icon: <AppstoreOutlined />, label: t('layout:admin.menu.overview') },
    {
      key: PENDING_MATCHES_PATH,
      icon: <ScheduleOutlined />,
      label: (
        <span className="mb-menu-badge">
          {t('layout:admin.menu.pending')} <Badge count={pending} size="small" />
        </span>
      ),
    },
    { key: `${BASE}/matches`, icon: <CalendarOutlined />, label: t('layout:admin.menu.matches') },
    { key: `${BASE}/users`, icon: <TeamOutlined />, label: t('layout:admin.menu.users') },
    { key: `${BASE}/reports`, icon: <WarningOutlined />, label: t('layout:admin.menu.reports') },
    {
      key: `${BASE}/contact-messages`,
      icon: <MessageOutlined />,
      label: (
        <span className="mb-menu-badge">
          {t('layout:admin.menu.contactMessages')} <Badge count={unreadContact} size="small" />
        </span>
      ),
    },
    { key: `${BASE}/businesses`, icon: <ShopOutlined />, label: t('layout:admin.menu.businesses') },
    {
      key: `${BASE}/applications`,
      icon: <SolutionOutlined />,
      label: (
        <span className="mb-menu-badge">
          {t('layout:admin.menu.applications')} <Badge count={newApps} size="small" />
        </span>
      ),
    },
    { key: `${BASE}/email`, icon: <MailOutlined />, label: t('layout:admin.menu.email') },
    { key: `${BASE}/osm`, icon: <GlobalOutlined />, label: t('layout:admin.menu.osm') },
    { key: `${BASE}/leads`, icon: <PhoneOutlined />, label: t('layout:admin.menu.leads') },
    { key: `${BASE}/parameters`, icon: <ControlOutlined />, label: t('layout:admin.menu.parameters') },
    {
      type: 'group',
      label: t('layout:admin.menu.venuesGroup'),
      children: [{ key: `${BASE}/stadiums`, icon: <EnvironmentOutlined />, label: t('layout:admin.menu.venueList') }],
    },
  ];

  const selected = selectedMenuKey(items, location.pathname, location.search, BASE);

  const brand = <Brand to={BASE} badge={t('layout:admin.badge')} />;

  const menu = (
    <Menu
      theme="dark"
      mode="inline"
      selectedKeys={[selected]}
      items={items}
      onClick={({ key }) => navigate(key)}
    />
  );

  const userMenu = {
    items: [
      themeMenuItem(),
      { type: 'divider' },
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: t('layout:userMenu.logout'),
        danger: true,
        onClick: () => {
          logout();
          window.location.href = '/login'; // çıkıştan sonra giriş ekranı
        },
      },
    ],
  };

  return (
    <Layout className="mb-shell">
      {!isMobile && (
        <Sider width={248} className="mb-sider">
          {brand}
          {menu}
        </Sider>
      )}
      {isMobile && (
        <Drawer
          placement="left"
          open={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
          width={260}
          closable={false}
          rootClassName="mb-nav-drawer"
          styles={{ body: { padding: 0, background: 'var(--mb-sider-bg)' } }}
        >
          {brand}
          {menu}
        </Drawer>
      )}
      <Layout>
        <Header className="mb-header">
          <div className="mb-header__left">
            {isMobile && (
              <>
                <Button className="mb-icon-btn" icon={<MenuOutlined />} onClick={() => setMobileNavOpen(true)} aria-label={t('layout:header.menuAria')} />
                <Brand to={BASE} variant="header" />
              </>
            )}
          </div>
          <div className="mb-header__right">
            <Tooltip title={t('layout:admin.pendingTooltip')}>
              <Badge count={pending} size="small" offset={[-4, 4]}>
                <Button
                  className="mb-icon-btn"
                  icon={<ScheduleOutlined />}
                  onClick={() => navigate(PENDING_MATCHES_PATH)}
                  aria-label={t('layout:admin.reservationsAria')}
                />
              </Badge>
            </Tooltip>
            <Dropdown menu={userMenu} placement="bottomRight" trigger={['click']}>
              <button type="button" className="mb-user-button">
                <PlayerAvatar player={user} size={34} />
                {!isMobile && (
                  <span className="mb-user-button__text">
                    <Text strong>{fullName(user)}</Text>
                    <Text type="secondary">{t('layout:admin.role')}</Text>
                  </span>
                )}
              </button>
            </Dropdown>
          </div>
        </Header>
        <Content className="mb-content">
          <div className="mb-content__inner">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
