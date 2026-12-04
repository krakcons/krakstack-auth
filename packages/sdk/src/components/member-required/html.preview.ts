import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/html";
import { Effect, Redacted, Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { previewSession } from "../auth-preview-data.fixture.js";
import { KrakstackAuthProvider } from "../auth-provider/html.js";
import { authProviderLayers, GetAuthSession } from "../auth-provider/index.js";
import { MemberRequiredView } from "./html.js";
import {
  AcceptMemberInvitation,
  GetMemberAccess,
  MemberRequiredMessage,
  RefreshMemberAccess,
  SwitchMemberAccount,
} from "./index.js";
import { memberPreview } from "./index.preview.js";

const Props = Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate(
  {
    identifier: "MemberRequiredPreviewProps",
  },
);

export const Preview = Html.component({
  name: "MemberRequiredPreview",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) => {
      const { locale } = h.props;
      const { organizationId, content, note } = memberPreview(locale);
      return KrakstackProvider(h, {
        props: { locale, locales: ["en", "fr"] },
        view: () =>
          h.div.children(
            KrakstackAuthProvider(h, {
              props: {
                enabled: true,
                loadConfig: false,
                baseUrl: `https://${locale}.member-preview.invalid`,
              },
              view: () =>
                MemberRequiredView(h, {
                  props: { organizationId },
                  slots: { content: h.p.children(content) },
                }),
            }),
            h.p.class("text-muted-foreground mt-3 text-xs").children(note),
          ),
      });
    },
  })
  .pipe(
    Component.provide([
      ...authProviderLayers.filter((layer) => layer !== GetAuthSession.live),
      GetAuthSession.toLayer(({ baseUrl }) =>
        Effect.succeed(
          Redacted.make(
            previewSession(
              baseUrl === "https://fr.member-preview.invalid" ? "fr" : "en",
            ),
          ),
        ),
      ),
      GetMemberAccess.toLayer(() => Effect.succeed({ allowed: true })),
      AcceptMemberInvitation.toLayer(({ scope }) =>
        Effect.succeed(MemberRequiredMessage.AcceptCompleted({ scope })),
      ),
      RefreshMemberAccess.live,
      SwitchMemberAccount.toLayer(() =>
        Effect.succeed(MemberRequiredMessage.SwitchFailed()),
      ),
    ]),
  );

export const mountPreview = (props: typeof Props.Type) =>
  makeHtmlPreviewMount(Preview, props);
