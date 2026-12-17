import { Credentials } from "@distilled.cloud/s3/Credentials";
import { Endpoint } from "@distilled.cloud/s3/Endpoint";
import { Config, Effect, Layer, Redacted } from "effect";
import { FetchHttpClient } from "effect/http";

export const s3Bucket = Config.String("S3_BUCKET");

export const s3Layer = Layer.unwrap(
  Effect.gen(function* () {
    const accessKeyId = yield* Config.Redacted("S3_ACCESS_KEY_ID");
    const secretAccessKey = yield* Config.Redacted("S3_SECRET_ACCESS_KEY");
    const endpoint =
      (yield* Config.String("S3_ENDPOINT").pipe(Config.withDefault(""))) ||
      (yield* Config.String("AWS_ENDPOINT").pipe(Config.withDefault("")));
    const region =
      (yield* Config.String("S3_REGION").pipe(Config.withDefault(""))) ||
      (yield* Config.String("AWS_REGION").pipe(Config.withDefault(""))) ||
      (endpoint ? "auto" : "us-east-1");
    const sessionToken = yield* Config.Redacted("S3_SESSION_TOKEN").pipe(
      Config.withDefault(Redacted.make("")),
    );
    const token = Redacted.value(sessionToken)
      ? sessionToken
      : yield* Config.Redacted("AWS_SESSION_TOKEN").pipe(
          Config.withDefault(Redacted.make("")),
        );

    return Layer.mergeAll(
      FetchHttpClient.layer,
      Layer.succeed(
        Credentials,
        Effect.succeed({
          accessKeyId,
          secretAccessKey,
          region,
          sessionToken: Redacted.value(token) ? token : undefined,
        }),
      ),
      Layer.succeed(Endpoint, Effect.succeed(endpoint || undefined)),
    );
  }),
);
