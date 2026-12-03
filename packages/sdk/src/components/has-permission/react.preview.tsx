import { HasPermission } from "./react.js";
import { guardExample } from "./index.preview.js";

export const Preview = ({ locale }: { locale: "en" | "fr" }) => {
  const { permissions, messages } = guardExample(locale);
  return (
    <>
      <HasPermission permissions={permissions} permission="report:read">
        <p>{messages.read}</p>
      </HasPermission>
      <HasPermission permissions={permissions} permission="report:publish">
        <p>{messages.publish}</p>
      </HasPermission>
    </>
  );
};
