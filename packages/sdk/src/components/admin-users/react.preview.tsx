import { m } from "@/paraglide/messages";
import { adminUsersPreview } from "./index.preview.js";
import { AdminUsersTable } from "./react.js";

export const Preview = ({ locale }: { locale: "en" | "fr" }) => (
  <>
    <AdminUsersTable {...adminUsersPreview(locale)} />
    <p className="text-muted-foreground mt-3 text-xs">
      {m.component_docs_demo_note({}, { locale })}
    </p>
  </>
);
