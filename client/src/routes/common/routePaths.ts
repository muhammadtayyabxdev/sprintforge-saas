export const isAuthRoute = (pathname: string): boolean => {
  return Object.values(AUTH_ROUTES).includes(pathname);
};

export const AUTH_ROUTES = {
  SIGN_IN: "/sign-in",
  SIGN_UP: "/sign-up",
  FORGOT_PASSWORD: "/forgot-password",
  GOOGLE_OAUTH_CALLBACK: "/google/oauth/callback",
};

export const PROTECTED_ROUTES = {
  ONBOARDING: "/workspace/onboarding",
  WORKSPACE: "/workspace/:workspaceId",
  SPRINTS: "/workspace/:workspaceId/sprints",
  REPORTS: "/workspace/:workspaceId/reports",
  TASKS: "/workspace/:workspaceId/tasks",
  MEMBERS: "/workspace/:workspaceId/members",
  SETTINGS: "/workspace/:workspaceId/settings",
  PROJECT_DETAILS: "/workspace/:workspaceId/project/:projectId",
};

export const BASE_ROUTE = {
  LANDING: "/",
  INVITE_URL: "/invite/workspace/:inviteCode/join",
};
