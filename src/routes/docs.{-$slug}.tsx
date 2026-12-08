import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { Docs } from "@krak-stack/registry/docs/react";
import { LocaleSwitcher } from "@krak-stack/registry/locale-switcher";
import { useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  AuthComponentExample,
  getAuthComponentExample,
} from "@/components/auth-component-example";
import { loadDocument } from "@/lib/docs";
import {
  getDocsPlatformPreference,
  storeDocsPlatformPreference,
  type ComponentPlatform,
} from "@/lib/docs-platform-preference";
import { m } from "@/paraglide/messages";
import { getLocale, localizeHref, setLocale } from "@/paraglide/runtime";

export const Route = createFileRoute("/docs/{-$slug}")({
  loader: async ({ params }) => {
    const locale = getLocale();
    const { page, links, redirectTo } = await loadDocument({
      data: { locale, ...(params.slug && { slug: params.slug }) },
    });
    if (!page) throw notFound();
    if (redirectTo)
      throw redirect({
        href: localizeHref(redirectTo, { locale }),
        statusCode: 301,
      });
    const example = getAuthComponentExample(page.editSource);
    const platform =
      example?.html && example.htmlUsage
        ? getDocsPlatformPreference()
        : undefined;
    return { page, links, platform };
  },
  headers: ({ loaderData }) =>
    loaderData?.platform ? { "Cache-Control": "private, no-store" } : undefined,
  head: ({ loaderData }) => ({
    meta: [
      {
        title: `${loaderData?.page.title ?? m.docs_brand_subtitle()} | Krakstack Auth`,
      },
      ...(loaderData
        ? [{ name: "description", content: loaderData.page.description }]
        : []),
    ],
  }),
  component: DocsRoutePage,
});

function DocsRoutePage() {
  const { page, links, platform } = Route.useLoaderData();
  const [selectedPlatform, setSelectedPlatform] = useState<ComponentPlatform>();
  const example = getAuthComponentExample(page.editSource);
  const sections = {
    start: m.docs_section_start(),
    integration: m.docs_section_integration(),
    frontend: m.docs_section_frontend(),
    components: m.docs_section_components(),
    backend: m.docs_section_backend(),
    administration: m.docs_section_administration(),
    operations: m.docs_section_operations(),
    reference: m.docs_section_reference(),
  };
  const labels: Readonly<Record<string, string>> = sections;
  const compare = new Intl.Collator(page.locale, { sensitivity: "base" })
    .compare;
  const groups = Array.from(
    new Set([...Object.keys(sections), ...links.map(({ section }) => section)]),
  ).flatMap((section) => {
    const items = links.filter((link) => link.section === section);
    if (!items.length) return [];
    if (section === "components")
      items.sort((a, b) => compare(a.title, b.title));
    return [
      {
        label: labels[section] ?? section,
        items: items.map(({ title, path, description }) => ({
          label: title,
          href: path,
          description,
          exact: true,
        })),
      },
    ];
  });
  return (
    <Docs
      slug={page.slug}
      locale={page.locale}
      initialData={{ page, links }}
      options={{
        groups,
        href: (path, locale) => localizeHref(path, { locale }),
        brand: {
          href: "/",
          label: "Krakstack",
          subtitle: m.docs_brand_subtitle(),
        },
        repository: {
          href: "https://github.com/krakcons/krakstack-auth",
          label: "GitHub",
        },
        headerActions: (
          <>
            <ThemeToggle />
            <LocaleSwitcher
              onLocaleChange={(locale) =>
                setLocale(locale === "fr" ? "fr" : "en")
              }
            />
          </>
        ),
        headings: example
          ? [
              { id: "preview", title: m.component_docs_preview(), depth: 2 },
              { id: "usage", title: m.component_docs_usage(), depth: 2 },
              ...page.headings,
            ]
          : page.headings,
        beforeBody: example && (
          <AuthComponentExample
            key={page.slug}
            locale={page.locale}
            example={example}
            platform={selectedPlatform ?? platform ?? "react"}
            onPlatformChange={(next) => {
              setSelectedPlatform(next);
              storeDocsPlatformPreference(next);
            }}
          />
        ),
      }}
    />
  );
}
