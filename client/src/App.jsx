import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import Navbar from "./components/Navbar";
import SiteFooter from "./components/SiteFooter";
import RouteGuard from "./components/RouteGuard";
import HomePage from "./pages/HomePage";
import SearchPage from "./pages/SearchPage";
import AuthPage from "./pages/AuthPage";
import RoomPage from "./pages/RoomPage";
import DashboardPage from "./pages/DashboardPage";
import OwnerListingPage from "./pages/OwnerListingPage";
import FavouritesPage from "./pages/FavouritesPage";
import AssistantPage from "./pages/AssistantPage";
import AdminPage from "./pages/AdminPage";
import { ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from "./pages/UtilityPages";

function ApplicationRoutes() {
  return <BrowserRouter><Navbar /><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/search" element={<SearchPage />} />
    <Route path="/rooms/:id" element={<RoomPage />} />
    <Route path="/login" element={<AuthPage />} />
    <Route path="/signup" element={<AuthPage signup />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/verify-email" element={<VerifyEmailPage />} />
    <Route path="/assistant" element={<AssistantPage />} />
    <Route path="/dashboard" element={<RouteGuard><DashboardPage /></RouteGuard>} />
    <Route path="/favourites" element={<RouteGuard><FavouritesPage /></RouteGuard>} />
    <Route path="/owner/new" element={<RouteGuard><OwnerListingPage /></RouteGuard>} />
    <Route path="/owner/edit/:id" element={<RouteGuard><OwnerListingPage /></RouteGuard>} />
    <Route path="/admin" element={<RouteGuard admin><AdminPage /></RouteGuard>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes><SiteFooter /></BrowserRouter>;
}

export default function App() {
  return <ThemeProvider><ToastProvider><AuthProvider><ApplicationRoutes /></AuthProvider></ToastProvider></ThemeProvider>;
}
