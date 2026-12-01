import { lazy } from "react";
import { AUTH_ROUTES, BASE_ROUTE, PROTECTED_ROUTES } from "./routePaths";

const Landing = lazy(() => import("@/page/Landing"));
const GoogleOAuthFailure = lazy(() => import("@/page/auth/GoogleOAuthFailure"));
const SignIn = lazy(() => import("@/page/auth/Sign-in"));
const SignUp = lazy(() => import("@/page/auth/Sign-up"));
const ForgotPassword = lazy(() => import("@/page/auth/ForgotPassword"));
const WorkspaceDashboard = lazy(() => import("@/page/workspace/Dashboard"));
const Sprints = lazy(() => import("@/page/workspace/Sprints"));
const Reports = lazy(() => import("@/page/workspace/Reports"));
const Members = lazy(() => import("@/page/workspace/Members"));
const ProjectDetails = lazy(() => import("@/page/workspace/ProjectDetails"));
const Settings = lazy(() => import("@/page/workspace/Settings"));
const Tasks = lazy(() => import("@/page/workspace/Tasks"));
const InviteUser = lazy(() => import("@/page/invite/InviteUser"));

export const authenticationRoutePaths = [
  { path: AUTH_ROUTES.SIGN_IN, element: <SignIn /> },
  { path: AUTH_ROUTES.SIGN_UP, element: <SignUp /> },
  { path: AUTH_ROUTES.FORGOT_PASSWORD, element: <ForgotPassword /> },
  { path: AUTH_ROUTES.GOOGLE_OAUTH_CALLBACK, element: <GoogleOAuthFailure /> },
];

export const protectedRoutePaths = [
  { path: PROTECTED_ROUTES.ONBOARDING, element: <WorkspaceDashboard /> },
  { path: PROTECTED_ROUTES.WORKSPACE, element: <WorkspaceDashboard /> },
  { path: PROTECTED_ROUTES.SPRINTS, element: <Sprints /> },
  { path: PROTECTED_ROUTES.REPORTS, element: <Reports /> },
  { path: PROTECTED_ROUTES.TASKS, element: <Tasks /> },
  { path: PROTECTED_ROUTES.MEMBERS, element: <Members /> },
  { path: PROTECTED_ROUTES.SETTINGS, element: <Settings /> },
  { path: PROTECTED_ROUTES.PROJECT_DETAILS, element: <ProjectDetails /> },
];

export const baseRoutePaths = [
  { path: BASE_ROUTE.LANDING, element: <Landing /> },
  { path: BASE_ROUTE.INVITE_URL, element: <InviteUser /> },
];
