export const previewEmail = "john.doe@example.invalid";
export const previewSwitchEmail = "jane.doe@example.invalid";
export const previewOrganizationId = "demo-studio";

export const previewApiKeyPermissions = {
  "demo-studio": ["projects:read", "projects:write", "reports:read"],
  "demo-support": ["tickets:read", "tickets:reply"],
} as const;

export const previewSession = (locale: "en" | "fr") => ({
  user: {
    id: "demo-john-doe",
    name: "John Doe",
    email: previewEmail,
    emailVerified: true,
    locale,
    image: null,
    role: "admin",
    banned: false,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  },
  session: {
    id: "demo-session",
    userId: "demo-john-doe",
    token: "demo-only",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    expiresAt: new Date("2099-01-01T00:00:00Z"),
  },
});

export const previewProjectConfig = (name: string, google = false) => ({
  projectKey: "demo",
  name,
  logoUrl: null,
  authDomain: null,
  rootDomain: null,
  themeCss: null,
  authOptions: { emailPassword: true, emailOtp: true, google },
});
