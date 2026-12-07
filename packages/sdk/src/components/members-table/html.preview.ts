import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { MembersTable, MembersTableEvent } from "./html.js";
import { membersTablePreview, MembersTablePreviewProps } from "./index.preview.js";

export const Preview = Html.component({
  name: "MembersTablePreview",
  props: MembersTablePreviewProps,
  model: Schema.String,
  message: MembersTableEvent,
  restore: false,
}).make({
  init: () => "",
  update: (_, { memberId }) => memberId,
  view: (h, id) => {
    const { props, selected } = membersTablePreview(h.props.locale);
    return h.div.children(
      MembersTable(h, { props, onEmit: (event) => event }),
      id && h.p.attr("role", "status").children(`${selected} ${id}`),
    );
  },
});
