import { useState } from "react";
import { memberRolesFormPreview, type MemberRolesFormPreviewProps } from "./index.preview.js";
import { MemberRolesForm } from "./react.js";

export const Preview = ({ locale }: typeof MemberRolesFormPreviewProps.Type) => {
  const { props, saved } = memberRolesFormPreview(locale);
  const [submitted, setSubmitted] = useState(false);
  return (
    <>
      <MemberRolesForm
        {...props}
        onChange={() => setSubmitted(false)}
        onSubmit={() => setSubmitted(true)}
      />
      {submitted && <p role="status">{saved}</p>}
    </>
  );
};
