import { lazy, useCallback, type ComponentType } from "react";
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import {
  makeHtmlPreviewMount,
  PlatformPreview,
  type MountPreview,
} from "@krak-stack/registry/docs/react";
import type { loadDocument } from "@/lib/docs";
import { m } from "@/paraglide/messages";

type Page = NonNullable<Awaited<ReturnType<typeof loadDocument>>["page"]>;
type PreviewProps = { locale: "en" | "fr" };
type HtmlModule =
  | {
      Preview: Component.Members<
        string,
        PreviewProps,
        null,
        never,
        never,
        never,
        Html.Elements
      >;
    }
  | { mountPreview: (props: PreviewProps) => MountPreview };

const reactModules = import.meta.glob<ComponentType<PreviewProps>>(
  "/packages/sdk/src/components/*/{react,*.react}.preview.tsx",
  { import: "Preview" },
);
const reactPreviews = new Map(
  Object.entries(reactModules).map(([path, load]) => [
    path,
    lazy(async () => ({ default: await load() })),
  ]),
);
const htmlPreviews: Partial<Record<string, () => Promise<HtmlModule>>> =
  import.meta.glob<HtmlModule>(
    "/packages/sdk/src/components/*/{html,*.html}.preview.ts",
  );

export const getAuthComponentPreview = (examples: Page["itemExamples"]) => {
  const path = (platform: string) =>
    examples?.platforms.find(({ value }) => value === platform)?.previewFile;
  const react = reactPreviews.get(`/${path("react")}`);
  const html = htmlPreviews[`/${path("html")}`];
  return react || html ? { react, html } : undefined;
};

const AuthHtmlPreview = ({
  locale,
  load,
}: PreviewProps & { load: () => Promise<HtmlModule> }) => {
  const mount = useCallback<MountPreview>(
    async (target, signal) => {
      const module = await load();
      signal.throwIfAborted();
      const props = { locale };
      const run =
        "mountPreview" in module
          ? module.mountPreview(props)
          : makeHtmlPreviewMount(module.Preview, props);
      return run(target, signal);
    },
    [load, locale],
  );
  return (
    <PlatformPreview
      platform="html"
      mount={mount}
      labels={{
        loading: m.component_docs_loading(),
        failed: m.component_docs_load_failed(),
      }}
    />
  );
};

export const renderAuthComponentPreview = (
  { react, html }: NonNullable<ReturnType<typeof getAuthComponentPreview>>,
  platform: string,
  locale: PreviewProps["locale"],
) => {
  if (platform === "html" && html)
    return <AuthHtmlPreview key={locale} load={html} locale={locale} />;
  const ReactPreview = platform === "react" ? react : undefined;
  return ReactPreview ? (
    <PlatformPreview
      platform="react"
      fallback={<p role="status">{m.component_docs_loading()}</p>}
    >
      <ReactPreview key={locale} locale={locale} />
    </PlatformPreview>
  ) : null;
};
