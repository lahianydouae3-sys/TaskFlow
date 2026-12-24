import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router-dom";
import { GuestRoute, ProtectedRoute } from "./ProtectedRoute";
import AppLayout from "@/components/layout/AppLayout";
import PageLoader from "@/components/ui/PageLoader";
import RouteErrorPage from "@/pages/RouteErrorPage";

// Chaque page est chargée à la demande (code splitting) pour alléger le bundle initial.
const page = (load: () => Promise<{ default: ComponentType }>) => ({
  lazy: async () => ({ Component: (await load()).default }),
});

export const router = createBrowserRouter([
  {
    HydrateFallback: PageLoader,
    errorElement: <RouteErrorPage />,
    children: [
      { path: "/", ...page(() => import("@/pages/LandingPage")) },
      {
        element: <GuestRoute />,
        children: [
          { path: "/login", ...page(() => import("@/pages/auth/LoginPage")) },
          { path: "/register", ...page(() => import("@/pages/auth/RegisterPage")) },
          { path: "/forgot-password", ...page(() => import("@/pages/auth/ForgotPasswordPage")) },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: "/app", ...page(() => import("@/pages/DashboardPage")) },
              { path: "/app/workspaces", ...page(() => import("@/pages/WorkspacesPage")) },
              { path: "/app/projects", ...page(() => import("@/pages/ProjectsPage")) },
              { path: "/app/projects/:projectId", ...page(() => import("@/pages/ProjectDetailsPage")) },
              { path: "/app/tasks/:taskId", ...page(() => import("@/pages/TaskDetailsPage")) },
              { path: "/app/team", ...page(() => import("@/pages/TeamMembersPage")) },
              { path: "/app/notifications", ...page(() => import("@/pages/NotificationsPage")) },
              { path: "/app/search", ...page(() => import("@/pages/SearchPage")) },
              { path: "/app/profile", ...page(() => import("@/pages/ProfilePage")) },
              { path: "/app/settings", ...page(() => import("@/pages/SettingsPage")) },
            ],
          },
        ],
      },
      { path: "/reset-password", ...page(() => import("@/pages/auth/ResetPasswordPage")) },
      { path: "*", ...page(() => import("@/pages/NotFoundPage")) },
    ],
  },
]);
