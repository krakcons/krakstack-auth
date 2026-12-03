import { access, mkdir, readdir, rename, rm } from "node:fs/promises";
import { watch } from "node:fs";
import { dirname, relative, resolve } from "node:path";

const dist = resolve(import.meta.dir, "dist");
const staging = resolve(dist, ".emit");
const build = async () => {
  await rm(staging, { recursive: true, force: true });
  const tsc = Bun.spawnSync(["bun", "x", "tsc", "-p", "tsconfig.build.json"], {
    cwd: import.meta.dir,
    stdout: "inherit",
    stderr: "inherit",
  });
  if (!tsc.success) return tsc.exitCode;

  const sdkOutput = resolve(staging, "packages/sdk/src");
  // Assemble and validate the whole output before replacing the previous build.
  const outputRoot = resolve(staging, "package");
  const appOutput = resolve(outputRoot, "_ui");
  await mkdir(outputRoot, { recursive: true });
  await rename(resolve(staging, "src"), appOutput);
  for (const file of await readdir(sdkOutput, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!file.isFile()) continue;
    const source = resolve(file.parentPath, file.name);
    const output = resolve(outputRoot, relative(sdkOutput, source));
    await mkdir(dirname(output), { recursive: true });
    await rename(source, output);
  }
  const modules = new Bun.Glob("**/*.{js,d.ts}");
  const aliasTargets = new Set<string>();
  for await (const file of modules.scan({ cwd: outputRoot, onlyFiles: true })) {
    const output = resolve(outputRoot, file);
    const source = await Bun.file(output).text();
    const rewritten = source.replace(
      /(["'])@\/([\w/-]+)\1/g,
      (_, quote: string, specifier: string) => {
        const absolute = resolve(appOutput, `${specifier}.js`);
        aliasTargets.add(absolute);
        const target = relative(dirname(output), absolute);
        return `${quote}${target.startsWith(".") ? target : `./${target}`}${quote}`;
      },
    );
    if (rewritten !== source) await Bun.write(output, rewritten);
  }
  await Promise.all([...aliasTargets].map((target) => access(target)));
  for (const entry of await readdir(dist)) {
    if (entry !== ".emit")
      await rm(resolve(dist, entry), { recursive: true, force: true });
  }
  for (const entry of await readdir(outputRoot)) {
    await rename(resolve(outputRoot, entry), resolve(dist, entry));
  }
  await rm(staging, { recursive: true, force: true });
  return 0;
};

if (!process.argv.includes("--watch")) {
  process.exitCode = await build();
} else {
  let pending: ReturnType<typeof setTimeout> | undefined;
  let builds = Promise.resolve<unknown>(undefined);
  const queue = () => {
    clearTimeout(pending);
    pending = setTimeout(() => {
      builds = builds.then(build).catch(console.error);
    }, 50);
  };
  for (const source of ["src", "../../src/components/ui", "../../src/lib"]) {
    watch(resolve(import.meta.dir, source), { recursive: true }, queue);
  }
  queue();
}
