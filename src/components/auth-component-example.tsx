import { lazy, Suspense, useMemo, type ComponentType } from "react";
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import {
  ComponentExample,
  type ComponentPlatform,
} from "@krak-stack/registry/docs/component-example";
import {
  ComponentDocsPage,
  type DocsCatalog,
  type DocsResolution,
} from "@krak-stack/registry/docs";
import {
  HtmlPreview,
  makeHtmlPreviewMount,
} from "@krak-stack/registry/docs/html-preview";
import { m } from "@/paraglide/messages";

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
  | {
      mountPreview: (
        props: PreviewProps,
      ) => ReturnType<typeof makeHtmlPreviewMount>;
    };

const reactModules = import.meta.glob<{ Preview: ComponentType<PreviewProps> }>(
  "/packages/sdk/src/components/*/{react,*.react}.preview.tsx",
);
const reactPreviews = Object.fromEntries(
  Object.entries(reactModules).map(([path, load]) => [
    path,
    lazy(async () => ({ default: (await load()).Preview })),
  ]),
);
const htmlPreviews = import.meta.glob<HtmlModule>(
  "/packages/sdk/src/components/*/{html,*.html}.preview.ts",
);
const usage = import.meta.glob<string>(
  "/packages/sdk/src/components/*/{react,*.react,html,*.html}.usage.{ts,tsx}",
  { eager: true, import: "default", query: "?raw" },
);

export const getAuthComponentExample = (sourceFile: string) => {
  const match =
    /^(packages\/sdk\/src\/components\/[^/]+\/)(.*?)description\.(?:en|fr)\.md$/.exec(
      sourceFile,
    );
  if (!match) return;
  const [, directory, prefix] = match;
  const base = `/${directory}${prefix}`;
  const ReactPreview = reactPreviews[`${base}react.preview.tsx`];
  const reactUsage = usage[`${base}react.usage.tsx`];
  if (!ReactPreview || !reactUsage) return;
  return {
    ReactPreview,
    reactUsage,
    html: htmlPreviews[`${base}html.preview.ts`],
    htmlUsage: usage[`${base}html.usage.ts`],
  };
};

export const AuthComponentDocsPage = ({
  docs,
  resolution,
  locale,
  example,
  platform,
  onPlatformChange,
}: PreviewProps & {
  docs: DocsCatalog;
  resolution: DocsResolution;
  example: NonNullable<ReturnType<typeof getAuthComponentExample>>;
  platform: ComponentPlatform;
  onPlatformChange: (platform: ComponentPlatform) => void;
}) => {
  const { ReactPreview, reactUsage, html, htmlUsage } = example;
  const mount = useMemo(
    () =>
      !html
        ? undefined
        : async (target: HTMLElement, signal: AbortSignal) => {
            const module = await html();
            signal.throwIfAborted();
            const props = { locale };
            const mount =
              "mountPreview" in module
                ? module.mountPreview(props)
                : makeHtmlPreviewMount(module.Preview, props);
            return mount(target, signal);
          },
    [html, locale],
  );
  const selectedPlatform = mount && htmlUsage ? platform : "react";
  const labels = {
    loading: m.component_docs_loading(),
    failed: m.component_docs_load_failed(),
  };
  const sectionLabels = {
    preview: m.component_docs_preview(),
    usage: m.component_docs_usage(),
    installation: m.component_docs_installation(),
  };
  return (
    <ComponentDocsPage
      docs={docs}
      resolution={resolution}
      labels={sectionLabels}
      example={
        <ComponentExample
          platform={selectedPlatform}
          onPlatformChange={onPlatformChange}
          labels={{
            platform: m.component_docs_platform(),
            preview: sectionLabels.preview,
            usage: sectionLabels.usage,
          }}
          platforms={[
            {
              id: "react",
              label: "React",
              preview: (
                <Suspense fallback={<p role="status">{labels.loading}</p>}>
                  <ReactPreview key={locale} locale={locale} />
                </Suspense>
              ),
              usage: reactUsage,
              language: "tsx",
            },
            ...(mount && htmlUsage
              ? [
                  {
                    id: "html" as const,
                    label: m.component_docs_platform_effect_html(
                      {},
                      { locale },
                    ),
                    preview: <HtmlPreview mount={mount} labels={labels} />,
                    usage: htmlUsage,
                    language: "ts" as const,
                  },
                ]
              : []),
          ]}
        />
      }
    />
  );
};
