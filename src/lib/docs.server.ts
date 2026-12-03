import {
  compileMdxDocsPage,
  loadMdxDocsDirectory,
} from "@krak-stack/registry/docs/server";

const descriptions = import.meta.glob<string>(
  "/packages/sdk/src/components/*/{description,*.description}.{en,fr}.md",
  { eager: true, import: "default", query: "?raw" },
);

export const loadAuthDocsPages = async () => [
  ...(await loadMdxDocsDirectory("src/content/docs")),
  ...Object.entries(descriptions).map(([file, source]) =>
    compileMdxDocsPage(file.slice(1), source),
  ),
];
