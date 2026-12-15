import {
  loadDocsItems,
  writeDocsItems,
} from "@krak-stack/registry/docs/registry";

const pages = await loadDocsItems({
  itemsDir: "packages/sdk/src/components",
  packageName: "@krak-stack/auth",
  platforms: [
    { name: "React", value: "react" },
    { name: "Effect UI HTML", value: "html" },
  ],
});

await writeDocsItems("public/content", pages);
