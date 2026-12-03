export const previewEmail = "john.doe@example.invalid";

export const previewProjectConfig = (name: string, google = false) => ({
  projectKey: "demo",
  name,
  logoUrl: null,
  authDomain: null,
  rootDomain: null,
  themeCss: null,
  authOptions: { emailPassword: true, emailOtp: true, google },
});
