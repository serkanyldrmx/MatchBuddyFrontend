import './App.css';
import './mobile.css';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { App as AntApp } from 'antd';
import { useTranslation } from 'react-i18next';
import { antdLocaleFor } from './i18n';
import { ThemeProvider } from './theme/ThemeContext';
import { MessagesProvider } from './messaging/MessagesContext';
import AppLayout from './layout/AppLayout';
import AdminLayout from './layout/AdminLayout';
import PrivateRoute, { GuestOnly, LandingGate } from './Components/PrivateRoute/PrivateRoute';
import { ROLE } from './utils/roles';
import VenueLayout from './layout/VenueLayout';
import OwnerDashboard from './owner/OwnerDashboard';
import OwnerCalendar from './owner/OwnerCalendar';
import OwnerReservations from './owner/OwnerReservations';
import OwnerVenue from './owner/OwnerVenue';
import OwnerPitches from './owner/OwnerPitches';
import OwnerPricing from './owner/OwnerPricing';
import OwnerReviews from './owner/OwnerReviews';
import OwnerTournaments from './owner/OwnerTournaments';
import OwnerFinance from './owner/OwnerFinance';
import Venues from './Components/Venues/Venues';
import VenueDetail from './Components/Venues/VenueDetail';
import CreateMatch from './Components/Venues/CreateMatch';
import MatchInvite from './Components/Invite/MatchInvite';
import AdminExternalLeads from './admin/ExternalLeads';
import AdminBusinessApplications from './admin/BusinessApplications';
import AdminBusinesses from './admin/Businesses';
import AdminOsm from './admin/OsmCandidates';
import AdminParameters from './admin/Parameters';
import OwnerSettings from './owner/OwnerSettings';

import Landing from './Components/Landing/Landing';
import MessagingPage from './Components/Landing/MessagingPage';
import BusinessPage from './Components/Landing/BusinessPage';
import BusinessApply from './Components/Landing/BusinessApply';
import UserLogin from './Components/UserLogin/UserLogin';
import RegisterForm from './Components/UserLogin/Register';
import ForgotPassword from './Components/UserLogin/ForgotPassword';
import VerifyEmailPage from './Components/User/VerifyEmailPage';
import Terms from './Components/Information/Terms';

import Home from './Components/Home/Home';
import MatchDetails from './Components/Home/MatchDetails';
import User from './Components/User/User';
import UserUpdate from './Components/User/UserUpdate';
import Team from './Components/Team/Team';
import CreatTeam from './Components/Team/CreatTeam';
import NotificationList from './Components/Notification/NotificationList';
import About from './Components/Information/About';
import ContactPage from './Components/Information/ContactPage';
import GuidePage from './Components/Information/GuidePage';
import Leaderboard from './Components/Leaderboard/Leaderboard';
import Friends from './Components/Social/Friends';
import PlayerProfile from './Components/Social/PlayerProfile';
import Settings from './Components/Settings/Settings';
import Invites from './Components/Invites/Invites';
import MyCalendar from './Components/Calendar/MyCalendar';
import Feed from './Components/Feed/Feed';
import Tournaments from './Components/Tournaments/Tournaments';
import TournamentDetail from './Components/Tournaments/TournamentDetail';
import AdminReports from './admin/Reports';

import AdminDashboard from './admin/AdminDashboard';
import AdminUsers from './admin/Users';
import AdminContactMessages from './admin/ContactMessages';
import AdminMatches from './admin/AdminMatches';
import Stadium from './Components/Stadium/Stadium';
import { RouteScrollTop } from './utils/scrollTop';
import EmailCenter from './Components/Email/EmailCenter';

// Maçtan maça geçişte (bildirim, mesaj linki) sayfa yeniden kurulsun: eski maçın skor/istatistik formu,
// "bulunamadı" durumu ve sekmesi yeni maça taşınmasın
function MatchDetailsRoute() {
  const { matchId } = useParams();
  return <MatchDetails key={matchId} />;
}

function App() {
  // Dil değişince antd bileşen metinleri (DatePicker, Table vb.) de güncellenir
  const { i18n } = useTranslation();
  // ThemeProvider: açık/koyu tema + telefon (md altı) kontrol boyları → antd ConfigProvider
  return (
    <ThemeProvider locale={antdLocaleFor(i18n.language)}>
      <AntApp>
        <BrowserRouter>
          <RouteScrollTop />
          <MessagesProvider>
            <Routes>
              {/* Tanıtım sitesi + giriş / kayıt */}
              <Route path="/" element={<LandingGate><Landing /></LandingGate>} />
              <Route path="/mesajlasma" element={<MessagingPage />} />
              <Route path="/isletmeler" element={<BusinessPage />} />
              <Route path="/isletme-basvuru" element={<BusinessApply />} />
              <Route path="/login" element={<GuestOnly><UserLogin /></GuestOnly>} />
              <Route path="/register" element={<GuestOnly><RegisterForm /></GuestOnly>} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/iletisim" element={<ContactPage />} />
              <Route path="/rehber" element={<GuidePage />} />
              <Route path="/hakkimizda" element={<About />} />
              <Route path="/communication" element={<Navigate to="/iletisim" replace />} />
              <Route path="/about" element={<Navigate to="/hakkimizda" replace />} />
              <Route path="/aboutPage" element={<Navigate to="/hakkimizda" replace />} />
              {/* Maç davet linki: giriş gerekmez (docs/engagement-api.md §3) */}
              <Route path="/davet/:code" element={<MatchInvite />} />
              <Route path="/m/:code" element={<MatchInvite />} />

              {/* Oyuncu ekranları: ortak AppLayout içinde */}
              <Route element={<PrivateRoute role={ROLE.PLAYER} />}>
                <Route element={<AppLayout />}>
                  <Route path="/home" element={<Home />} />
                  <Route path="/match-details/:matchId" element={<MatchDetailsRoute />} />
                  <Route path="/venues" element={<Venues />} />
                  <Route path="/venues/:stadiumId" element={<VenueDetail />} />
                  <Route path="/matches/new" element={<CreateMatch />} />
                  <Route path="/friends" element={<Friends />} />
                  <Route path="/player/:playerId" element={<PlayerProfile />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/invites" element={<Invites />} />
                  <Route path="/calendar" element={<MyCalendar />} />
                  <Route path="/feed" element={<Feed />} />
                  <Route path="/tournaments" element={<Tournaments />} />
                  <Route path="/tournaments/:tournamentId" element={<TournamentDetail />} />
                  <Route path="/leaderboard" element={<Leaderboard />} />
                  <Route path="/team" element={<Team />} />
                  <Route path="/create-team" element={<CreatTeam />} />
                  <Route path="/teamAICreate" element={<Navigate to="/team" replace />} />
                  <Route path="/user" element={<User />} />
                  <Route path="/userUpdate" element={<UserUpdate />} />
                  <Route path="/NotificationList" element={<NotificationList />} />
                </Route>
              </Route>

              {/* Admin ekranları: ortak AdminLayout içinde */}
              <Route element={<PrivateRoute role={ROLE.ADMIN} />}>
                <Route path="/adminPanel" element={<AdminLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="reservations" element={<Navigate to="/adminPanel/matches?view=pending" replace />} />
                  <Route path="users" element={<AdminUsers />} />
                  <Route path="contact-messages" element={<AdminContactMessages />} />
                  <Route path="matches" element={<AdminMatches />} />
                  <Route path="stadiums" element={<Stadium />} />
                  <Route path="reports" element={<AdminReports />} />
                  <Route path="businesses" element={<AdminBusinesses />} />
                  <Route path="applications" element={<AdminBusinessApplications />} />
                  <Route path="osm" element={<AdminOsm />} />
                  <Route path="leads" element={<AdminExternalLeads />} />
                  <Route path="parameters" element={<AdminParameters />} />
                  <Route path="email" element={<EmailCenter area="Admin" />} />
                </Route>
              </Route>

              {/* İşletme (anlaşmalı halı saha) ekranları */}
              <Route element={<PrivateRoute role={ROLE.OWNER} />}>
                <Route path="/venue" element={<VenueLayout />}>
                  <Route index element={<OwnerDashboard />} />
                  <Route path="calendar" element={<OwnerCalendar />} />
                  <Route path="reservations" element={<OwnerReservations />} />
                  <Route path="facility" element={<OwnerVenue />} />
                  <Route path="pitches" element={<OwnerPitches />} />
                  <Route path="pricing" element={<OwnerPricing />} />
                  <Route path="campaigns" element={<Navigate to="/venue/pricing" replace />} />
                  <Route path="reviews" element={<OwnerReviews />} />
                  <Route path="tournaments" element={<OwnerTournaments />} />
                  <Route path="finance" element={<OwnerFinance />} />
                  <Route path="settings" element={<OwnerSettings />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </MessagesProvider>
        </BrowserRouter>
      </AntApp>
    </ThemeProvider>
  );
}

export default App;
