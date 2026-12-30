import { AnimatePresence, MotionConfig } from 'framer-motion';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastNotificationContainer } from './components/ToastNotification';
import { AppProvider } from './hooks/useAppContext';
import { AuthProvider } from './hooks/useAuth';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ApiIntegrationPage } from './pages/ApiIntegrationPage';
import { ContentScannerPage } from './pages/ContentScannerPage';
import { DashboardOverviewPage } from './pages/DashboardOverviewPage';
import { DocumentationPage } from './pages/DocumentationPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HelpSupportPage } from './pages/HelpSupportPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { ModerationHistoryPage } from './pages/ModerationHistoryPage';
import { ModerationPoliciesPage } from './pages/ModerationPoliciesPage';
import { ModerationReportPage } from './pages/ModerationReportPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { SettingsPage } from './pages/SettingsPage';
import { SignupPage } from './pages/SignupPage';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public Pages */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/docs" element={<DocumentationPage />} />

        {/* Authentication Pages */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Protected Dashboard Application Pages */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <DashboardOverviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/scanner"
          element={
            <ProtectedRoute>
              <ContentScannerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/history"
          element={
            <ProtectedRoute>
              <ModerationHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/reports"
          element={
            <ProtectedRoute>
              <ModerationReportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/reports/:id"
          element={
            <ProtectedRoute>
              <ModerationReportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/analytics"
          element={
            <ProtectedRoute>
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/policies"
          element={
            <ProtectedRoute>
              <ModerationPoliciesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/api"
          element={
            <ProtectedRoute>
              <ApiIntegrationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/profile"
          element={
            <ProtectedRoute>
              <SettingsPage focusSection="profile" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/help"
          element={
            <ProtectedRoute>
              <HelpSupportPage />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppProvider>
          <BrowserRouter>
            <AnimatedRoutes />
            <ToastNotificationContainer />
          </BrowserRouter>
        </AppProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
