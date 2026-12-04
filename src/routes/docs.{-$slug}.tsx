import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import type { ComponentPlatform } from "@krak-stack/registry/docs/component-example";
import { useState } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import {
  AuthComponentDocsPage,
  getAuthComponentExample,
} from "@/components/auth-component-example";
import { LocaleSwitcher } from "@krak-stack/registry/locale-switcher";
import {
  DocsNotFound,
  DocsPage,
  DocsLayout,
  type DocsLocale,
} from "@krak-stack/registry/docs";
import { getDocsPages, makeAuthDocs } from "@/lib/docs";
import {
  getDocsPlatformPreference,
  storeDocsPlatformPreference,
} from "@/lib/docs-platform-preference";
import { getLocale, setLocale } from "@/paraglide/runtime";

const docsLocale = (): DocsLocale => (getLocale() === "fr" ? "fr" : "en");

const docsShell = makeAuthDocs([]);

export const Route = createFileRoute("/docs/{-$slug}")({
  loader: async ({ params }) => {
    const pages = await getDocsPages();
    const docs = makeAuthDocs(pages);
    const resolution = docs.resolve(params.slug, docsLocale());
    if (!resolution) throw notFound();

    if (!resolution.canonical) {
      throw redirect({ to: resolution.page.path, statusCode: 301 });
    }

    const example = getAuthComponentExample(resolution.page.sourceFile);
    const platform =
      example?.html && example.htmlUsage
        ? getDocsPlatformPreference()
        : undefined;
    return { pages, resolution, platform };
  },
  headers: ({ loaderData }) =>
    loaderData?.platform ? { "Cache-Control": "private, no-store" } : undefined,
  head: ({ loaderData }) => {
    const locale = loaderData?.resolution.page.locale ?? docsLocale();
    const docs = loaderData ? makeAuthDocs(loaderData.pages) : docsShell;
    return loaderData?.resolution.page
      ? docs.getHead({ locale, page: loaderData.resolution.page })
      : docs.getHead({ locale });
  },
  component: DocsRoutePage,
  notFoundComponent: () => (
    <DocsNotFound docs={docsShell} locale={docsLocale()} />
  ),
});

function DocsRoutePage() {
  const { pages, resolution, platform } = Route.useLoaderData();
  const [selectedPlatform, setSelectedPlatform] = useState<ComponentPlatform>();
  const selectPlatform = (next: ComponentPlatform) => {
    setSelectedPlatform(next);
    storeDocsPlatformPreference(next);
  };
  const docs = makeAuthDocs(pages);
  const { page } = resolution;
  const example = getAuthComponentExample(page.sourceFile);

  return (
    <DocsLayout
      docs={docs}
      locale={resolution.page.locale}
      headerActions={
        <>
          <ThemeToggle />
          <LocaleSwitcher
            onLocaleChange={(locale) =>
              setLocale(locale === "fr" ? "fr" : "en")
            }
          />
        </>
      }
    >
      {example ? (
        <AuthComponentDocsPage
          docs={docs}
          resolution={resolution}
          key={page.slug}
          locale={page.locale === "fr" ? "fr" : "en"}
          example={example}
          platform={selectedPlatform ?? platform ?? "react"}
          onPlatformChange={selectPlatform}
        />
      ) : (
        <DocsPage docs={docs} resolution={resolution} />
      )}
    </DocsLayout>
  );
}
