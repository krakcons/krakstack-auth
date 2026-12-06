import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { OrganizationMembersTable } from "./html.js";
import { MemberPreviewProps, memberPreview } from "./index.preview.js";

export const Preview = Html.component({
  name: "OrganizationMembersPreview",
  props: MemberPreviewProps,
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  view: (h) => {
    const { baseUrl, organizationId, organizationSlug, locale } = h.props;
    return OrganizationMembersTable(h, {
      props: { baseUrl, organizationId, organizationSlug, locale },
    });
  },
});

export const mountPreview = ({
  locale,
}: Pick<typeof MemberPreviewProps.Type, "locale">) =>
  makeHtmlPreviewMount(Preview, memberPreview(locale));
