import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { userButtonPreviewProps } from "./index.preview.js";
import { UserButton } from "./react.js";

export const Preview = ({
  locale,
  customizeAdmin = false,
}: AuthPreviewProps & { customizeAdmin?: boolean }) => (
  <AuthPreview locale={locale} signedIn>
    <UserButton
      {...userButtonPreviewProps(locale, customizeAdmin)}
      classNames={{
        table: {
          classNames: { table: { header: "preview-admin-table-header" } },
        },
      }}
      adminTables={
        customizeAdmin
          ? [
              {
                id: "audit",
                menuLabel: "Audit",
                title: "Audit activity",
                content: (
                  <table aria-label="Audit entries">
                    <tbody>
                      <tr>
                        <td>Example entry</td>
                      </tr>
                    </tbody>
                  </table>
                ),
              },
            ]
          : []
      }
    />
  </AuthPreview>
);
