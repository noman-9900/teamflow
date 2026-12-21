
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { useEffect } from "react";

import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Workspaces from "./pages/Workspaces";
import WorkspaceDetail from "./pages/WorkspaceDetail";
import NotFound from "./pages/NotFound";
import WorkspaceMembers from "./pages/WorkspaceMembers";
import ProjectTasks from "./pages/ProjectTasks";
import AcceptInvitation from "./pages/AcceptInvitation";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ProjectPermissions from "./pages/ProjectPermissions";
import MyTasks from "./pages/MyTasks";
import MyProjects from "./pages/MyProjects";
import Notifications from "./pages/Notifications";
import NotificationSettings from "./pages/NotificationSettings";
import ActivityFeed from "./pages/ActivityFeed";
import AccountSettings from "./pages/AccountSettings";
import WebsiteSettings from "./pages/WebsiteSettings";
import ConfirmEmailChange from "./pages/ConfirmEmailChange";

function AppRoutes() {
  const { loading } = useAuth();

  if (loading) {
    return <p className="loading">Loading TeamFlow...</p>;
  }

  return (
    <Routes>
      {/* Public homepage */}
      <Route path="/" element={<LandingPage />} />

      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/email-change/confirm" element={<ConfirmEmailChange />} />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/invitations/accept" element={<AcceptInvitation />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/my-projects" element={<MyProjects />} />
        <Route path="/my-tasks" element={<MyTasks />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/settings/notifications" element={<NotificationSettings />} />
        <Route path="/settings/account" element={<AccountSettings />} />
        <Route path="/settings/website" element={<WebsiteSettings />} />
        <Route path="/workspaces" element={<Workspaces />} />

        <Route
          path="/workspaces/:workspaceId"
          element={<WorkspaceDetail />}
        />

        <Route
          path="/workspaces/:workspaceId/members"
          element={<WorkspaceMembers />}
        />
        <Route path="/workspaces/:workspaceId/activity" element={<ActivityFeed />} />

        <Route
          path="/workspaces/:workspaceId/projects/:projectId/tasks"
          element={<ProjectTasks />}
        />

        <Route
          path="/workspaces/:workspaceId/projects/:projectId/permissions"
          element={<ProjectPermissions />}
        />
      </Route>

      {/* Not found */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  useEffect(() => {
    const apply = () => {
      let preferences = {};
      try { preferences = JSON.parse(localStorage.getItem("teamflow_preferences") || "{}"); } catch { /* Use defaults. */ }
      const theme = preferences.theme || "system";
      const resolved = theme === "system"
        ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
        : theme;
      document.documentElement.dataset.theme = resolved;
      document.documentElement.dataset.density = preferences.density || "comfortable";
    };
    apply();
    window.addEventListener("teamflow:settings-changed", apply);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener?.("change", apply);
    return () => {
      window.removeEventListener("teamflow:settings-changed", apply);
      media.removeEventListener?.("change", apply);
    };
  }, []);
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
