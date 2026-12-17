import { Navigate, Route, Routes } from 'react-router';
import { GuestOnly, RequireAuth } from './auth/guards';
import { RequireConsent } from './auth/RequireConsent';
import { homeFor, useAuth } from './auth/AuthProvider';
import { AppShell } from './components/layout/AppShell';
import { AuthLayout } from './components/layout/AuthLayout';
import { FullScreenLoader } from './components/ui/Spinner';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminUserPage } from './pages/admin/AdminUserPage';
import { AgendaPage } from './pages/admin/AgendaPage';
import { AdminMessagesPage } from './pages/admin/AdminMessagesPage';
import { SessionPage } from './pages/admin/SessionPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProfilePage } from './pages/ProfilePage';
import { LegalPage } from './pages/LegalPage';
import { ChartPage } from './pages/user/ChartPage';
import { ConsentPage } from './pages/user/ConsentPage';
import { DailyLogPage } from './pages/user/DailyLogPage';
import { LearnPage } from './pages/user/LearnPage';
import { MessagesPage } from './pages/user/MessagesPage';
import { TodayPage } from './pages/user/TodayPage';
import { todayIso } from './lib/dates';

function Home() {
  const { user, status } = useAuth();
  if (status === 'loading') return <FullScreenLoader />;
  return <Navigate to={user ? homeFor(user) : '/login'} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      {/* Old invitation links (accounts are no longer created by invitation) */}
      <Route path="/invite/*" element={<Navigate to="/" replace />} />
      {/* Legal pages: public, with or without a session */}
      <Route path="/privacy" element={<LegalPage kind="privacy" />} />
      <Route path="/terms" element={<LegalPage kind="terms" />} />

      <Route element={<AuthLayout />}>
        {/* Reset links work whether or not someone is logged in */}
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/learn" element={<LearnPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route element={<RequireAuth roles={['USER']} />}>
            <Route path="/consent" element={<ConsentPage />} />
            <Route element={<RequireConsent />}>
              <Route path="/today" element={<TodayPage />} />
              <Route path="/chart" element={<ChartPage />} />
              {/* «Log today» shortcut of the installed app */}
              <Route path="/log" element={<Navigate to={`/log/${todayIso()}`} replace />} />
              <Route path="/log/:date" element={<DailyLogPage />} />
              <Route path="/messages" element={<MessagesPage />} />
            </Route>
          </Route>
          <Route element={<RequireAuth roles={['ADMIN', 'SUPERADMIN']} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/users/:id" element={<AdminUserPage />} />
            <Route path="/admin/messages" element={<AdminMessagesPage />} />
            <Route path="/admin/messages/:id" element={<AdminMessagesPage />} />
            <Route path="/admin/agenda" element={<AgendaPage />} />
            <Route path="/admin/appointments/:id" element={<SessionPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
