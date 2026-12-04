import type { ComponentPlatform } from "@krak-stack/registry/docs/component-example";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { Schema } from "effect";
import { Cookies } from "effect/http";

const cookieName = "krakstack_docs_platform";
const DocsPlatform = Schema.Literals(["react", "html"]).annotate({
  identifier: "DocsPlatform",
});

const readPlatformCookie = createIsomorphicFn()
  .server(() => getCookie(cookieName))
  .client(() => Cookies.parseHeader(document.cookie)[cookieName]);

export const getDocsPlatformPreference = (): ComponentPlatform => {
  const platform = readPlatformCookie();
  return Schema.is(DocsPlatform)(platform) ? platform : "react";
};

export const storeDocsPlatformPreference = (platform: ComponentPlatform) => {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${cookieName}=${platform}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
};
