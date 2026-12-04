import { createRoot } from "react-dom/client";
import "../../src/styles.css";

const params = new URLSearchParams(location.search);
const component = params.get("component");
const platform = params.get("platform");
const props = { locale: "en" } as const;
const root = document.getElementById("root");
if (!root) throw new Error("Missing auth settings fixture root");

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
