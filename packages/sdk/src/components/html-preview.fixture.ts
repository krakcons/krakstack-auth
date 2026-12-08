import { Effect, Exit, Scope } from "effect";
import type { Component } from "effect/ui";
import { BrowserHost, type Html } from "effect/ui/html";

export const makeHtmlPreviewMount =
  <Name extends string, Props, Model, Msg>(
    preview: Component.Members<
      Name,
      Props,
      Model,
      Msg,
      never,
      never,
      Html.Elements
    >,
    props: Props,
  ) =>
  async (target: HTMLElement, signal: AbortSignal) => {
    const scope = Scope.makeUnsafe();
    const close = () => Effect.runPromise(Scope.close(scope, Exit.void));
    try {
      signal.throwIfAborted();
      target.replaceChildren();
      await Effect.runPromise(
        Scope.provide(
          BrowserHost.mountEffect(preview, Effect.succeed(props), target, {
            head: false,
          }).pipe(Effect.flatMap((root) => root.adopted)),
          scope,
        ),
        { signal },
      );
      return () => {
        void close();
      };
    } catch (error) {
      await close();
      throw error;
    }
  };
