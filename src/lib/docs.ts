import { Docs } from "@krak-stack/registry/docs";
import { DocsRequest } from "@krak-stack/registry/docs/api";
import { createServerFn } from "@tanstack/react-start";
import { Schema } from "effect";
import { docsRuntime } from "./docs.server";

export const loadDocument = createServerFn({ method: "GET" })
  .validator(Schema.toStandardSchemaV1(DocsRequest))
  .handler(({ data }) =>
    docsRuntime.runPromise(
      Docs.use((docs) => docs.document(data.locale, data.slug)),
    ),
  );
