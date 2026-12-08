import { Schema } from "effect";

const root = "packages/sdk/src/components";
const output = "public/content/_registry";
const Slug = Schema.String.check(
  Schema.isPattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
);
const Metadata = Schema.Struct({ slug: Slug }).annotate({
  identifier: "AuthComponentDocsMetadata",
});
const seen = new Set<string>();
for (const locale of ["en", "fr"] as const) {
  for await (const file of new Bun.Glob(
    `*/{description,*.description}.${locale}.md`,
  ).scan(root)) {
    const source = await Bun.file(`${root}/${file}`).text();
    const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
    if (!header?.[1]) throw new Error(`Missing frontmatter: ${file}`);
    const { slug } = Schema.decodeUnknownSync(Metadata)(
      Bun.YAML.parse(header[1]),
    );
    const path = `${output}/${locale}/${slug}.md`;
    if (seen.has(path))
      throw new Error(`Duplicate documentation slug: ${locale}/${slug}`);
    seen.add(path);
    await Bun.write(
      path,
      `---\n${header[1]}\neditSource: ${JSON.stringify(`${root}/${file}`)}\n---\n${source.slice(header[0].length)}`,
    );
  }
}
for await (const path of new Bun.Glob("{en,fr}/*.md").scan(output)) {
  if (!seen.has(`${output}/${path}`))
    await Bun.file(`${output}/${path}`).delete();
}
