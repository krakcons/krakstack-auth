import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { MemberPreviewProps, memberPreview } from "../organization-members-table/index.preview.js";
import { OrganizationMemberInviteForm } from "./html.js";

const Preview = Html.component({
  name: "OrganizationMemberInvitePreview",
  props: MemberPreviewProps,
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  view: (h) => {
    const { baseUrl, organizationId, locale } = h.props;
    return OrganizationMemberInviteForm(h, { props: { baseUrl, organizationId, locale } });
  },
});

export const mountPreview = ({ locale }: Pick<typeof MemberPreviewProps.Type, "locale">) =>
  makeHtmlPreviewMount(Preview, memberPreview(locale));
