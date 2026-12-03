import { Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { AtomHttpApi } from "effect/reactivity";
import { HttpApi, HttpApiClient } from "effect/http-api";

import { AuthClientApi } from "../api.js";
import { defaultBaseUrl } from "../config.js";

const authClientApiUrl = (baseUrl?: string) => {
  const url =
    baseUrl?.trim() || globalThis.window?.location.origin || defaultBaseUrl();
  return url.replace(/\/$/, "");
};

const withCredentials = (client: HttpClient.HttpClient) =>
  HttpClient.makeWith(
    (request) =>
      client.postprocess(request).pipe(
        Effect.provideService(FetchHttpClient.RequestInit, {
          credentials: "include",
        }),
      ),
    client.preprocess,
  );

const fixtureTransports = new Map<string, typeof globalThis.fetch>();

/** Internal transport injection for isolated component examples. */
export const registerAuthFixtureTransport = (
  baseUrl: string,
  transport: typeof globalThis.fetch,
) => fixtureTransports.set(baseUrl, transport);

const authHttpLayer = (baseUrl: string) => {
  const transport = fixtureTransports.get(baseUrl);
  return transport
    ? FetchHttpClient.layer.pipe(
        Layer.provide(Layer.succeed(FetchHttpClient.Fetch, transport)),
      )
    : FetchHttpClient.layer;
};

export const authHttpClient = (
  baseUrl?: string,
  getLocale?: () => "en" | "fr",
) =>
  HttpApiClient.make(AuthClientApi, {
    baseUrl: authClientApiUrl(baseUrl),
    transformClient: (client) =>
      withCredentials(client).pipe(
        HttpClient.mapRequest((request) => {
          const requestLocale = getLocale?.();
          return requestLocale
            ? HttpClientRequest.setHeader(
                request,
                "accept-language",
                requestLocale,
              )
            : request;
        }),
      ),
  }).pipe(Effect.provide(authHttpLayer(authClientApiUrl(baseUrl))));

type AuthClientApiGroups =
  typeof AuthClientApi extends HttpApi.HttpApi<string, infer Groups>
    ? Groups
    : never;

type AuthClientApiClient = Pick<
  AtomHttpApi.AtomHttpApiClient<never, string, AuthClientApiGroups>,
  "mutation" | "query" | "runtime"
>;

const createAuthClientApiClient = (key: string): AuthClientApiClient => {
  class AuthClientApiClient extends AtomHttpApi.Service<AuthClientApiClient>()(
    `AuthClientApi:${key}`,
    {
      api: AuthClientApi,
      baseUrl: key,
      httpClient: authHttpLayer(key),
      transformClient: withCredentials,
    },
  ) {}

  return AuthClientApiClient;
};

const authClientApis = new Map<string, AuthClientApiClient>();

export const authClientApi: (baseUrl?: string) => AuthClientApiClient = (
  baseUrl,
) => {
  const key = authClientApiUrl(baseUrl);
  const existing = authClientApis.get(key);

  if (existing) return existing;

  const client = createAuthClientApiClient(key);
  authClientApis.set(key, client);

  return client;
};
