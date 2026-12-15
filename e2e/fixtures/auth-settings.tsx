import { createRoot } from "react-dom/client";
import { registerAuthFixtureTransport } from "../../packages/sdk/src/components/auth-client-api";
import { registerAuthPreview } from "../../packages/sdk/src/components/auth-preview.fixture";
import "../../src/styles.css";

const params = new URLSearchParams(location.search);
const component = params.get("component");
const platform = params.get("platform");
const props = {
  locale: "en",
  customizeAdmin: params.has("customizeAdmin"),
} as const;
const root = document.getElementById("root");
if (!root) throw new Error("Missing auth settings fixture root");

window.addEventListener("capture-auth-write", () => {
  const baseUrl = registerAuthPreview("en", true, false, false, {
    organizationSwitcher: component === "organization",
  });
  registerAuthFixtureTransport(
    baseUrl,
    Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const request = new Request(input, init);
        if (request.method !== "POST")
          return new Response(null, { status: 404 });
        const target = new URL(new URL(request.url).pathname, location.origin);
        return fetch(target, {
          method: request.method,
          headers: request.headers,
          body: request.body ? await request.text() : null,
        });
      },
      { preconnect: () => {} },
    ),
  );
});

if (platform === "html") {
  const { mountPreview } =
    component === "organization"
      ? await import("../../packages/sdk/src/components/organization-switcher/html.preview")
      : await import("../../packages/sdk/src/components/user-button/html.preview");
  const controller = new AbortController();
  window.addEventListener("pagehide", () => controller.abort(), { once: true });
  await mountPreview(props)(root, controller.signal);
} else {
  const { Preview } =
    component === "organization"
      ? await import("../../packages/sdk/src/components/organization-switcher/react.preview")
      : await import("../../packages/sdk/src/components/user-button/react.preview");
  createRoot(root).render(<Preview {...props} />);
}
