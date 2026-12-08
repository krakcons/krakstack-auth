import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import { CodeBlock } from "@krak-stack/registry/code-block";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { makeHtmlPreviewMount } from "../../packages/sdk/src/components/html-preview.fixture";
import type { ComponentPlatform } from "@/lib/docs-platform-preference";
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

export const getAuthComponentExample = (sourceFile = "") => {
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

export const AuthComponentExample = ({
  locale,
  example,
  platform,
  onPlatformChange,
}: PreviewProps & {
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
  return (
    <div className="mb-12 grid min-w-0 gap-8">
      <Tabs
        value={selectedPlatform}
        onValueChange={(value) => {
          if (value === "react" || value === "html") onPlatformChange(value);
        }}
      >
        <TabsList variant="line" aria-label={m.component_docs_platform()}>
          <TabsTrigger value="react">React</TabsTrigger>
          {mount && htmlUsage && (
            <TabsTrigger value="html">
              {m.component_docs_platform_effect_html({}, { locale })}
            </TabsTrigger>
          )}
        </TabsList>
        <h2 id="preview" className="text-xl font-semibold">
          {m.component_docs_preview()}
        </h2>
        <TabsContent value="react" className="rounded-lg border p-5">
          <Suspense
            fallback={<p role="status">{m.component_docs_loading()}</p>}
          >
            <ReactPreview key={locale} locale={locale} />
          </Suspense>
        </TabsContent>
        {mount && htmlUsage && (
          <TabsContent value="html" className="rounded-lg border p-5">
            <HtmlPreview mount={mount} />
          </TabsContent>
        )}
      </Tabs>
      <section className="grid min-w-0 gap-3">
        <h2 id="usage" className="text-xl font-semibold">
          {m.component_docs_usage()}
        </h2>
        <CodeBlock
          code={
            selectedPlatform === "html" ? (htmlUsage ?? reactUsage) : reactUsage
          }
          language={selectedPlatform === "html" ? "ts" : "tsx"}
        />
      </section>
    </div>
  );
};

const HtmlPreview = ({
  mount,
}: {
  mount: ReturnType<typeof makeHtmlPreviewMount>;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    const controller = new AbortController();
    let dispose: (() => void) | undefined;
    setStatus("loading");
    void mount(target, controller.signal)
      .then((cleanup) => {
        if (controller.signal.aborted) cleanup();
        else {
          dispose = cleanup;
          setStatus("ready");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("failed");
      });
    return () => {
      controller.abort();
      dispose?.();
    };
  }, [mount]);
  return (
    <>
      <div ref={ref} aria-busy={status === "loading"} />
      {status === "loading" && (
        <p role="status">{m.component_docs_loading()}</p>
      )}
      {status === "failed" && (
        <p role="alert">{m.component_docs_load_failed()}</p>
      )}
    </>
  );
};
