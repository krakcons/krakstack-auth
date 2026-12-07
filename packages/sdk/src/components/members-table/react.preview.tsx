import { useState } from "react";
import { membersTablePreview, type MembersTablePreviewProps } from "./index.preview.js";
import { MembersTable } from "./react.js";

export const Preview = ({ locale }: typeof MembersTablePreviewProps.Type) => {
  const { props, selected } = membersTablePreview(locale);
  const [id, setId] = useState<string>();
  return (
    <>
      <MembersTable {...props} onAction={({ memberId }) => setId(memberId)} />
      {id && (
        <p role="status">
          {selected} {id}
        </p>
      )}
    </>
  );
};
