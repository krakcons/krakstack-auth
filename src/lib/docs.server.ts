import { BunFileSystem } from "@effect/platform-bun";
import { Docs } from "@krak-stack/registry/docs";
import { Effect, Layer, ManagedRuntime } from "effect";

export const docsRuntime = ManagedRuntime.make(
  Docs.layer({
    contentDir: import.meta.env.PROD ? "dist/client/content" : "public/content",
    cache: import.meta.env.PROD,
  }).pipe(Layer.provide(BunFileSystem.layer)),
);

export const docsServiceLayer = Layer.effect(
  Docs,
  Effect.promise(() => docsRuntime.runPromise(Docs)),
);
