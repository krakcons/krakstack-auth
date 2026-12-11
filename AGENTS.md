# KrakStack Auth

Read `AGENTS.md` and the applicable renderer guide (`AGENTS.react.md` or `AGENTS.effect-ui.md`) in the `@krakstack` reference, or use the [shared guide on GitHub](https://github.com/krakcons/krakstack/blob/main/AGENTS.md). Read `PROJECT_AGENTS.md` if present. Local rules take precedence.

- The site uses React with TanStack Start and TanStack Router. The SDK also ships Effect UI HTML views; see [Agent references](docs/agents.md) when changing either SDK renderer.
- Use the auth provider's Effect UI queries and commands for shared SDK session and organization state. Use the shared guide's Effect Atom conventions for other server state.
- Database row schemas and Effect SQL migrations live in `src/db/`.
- The application MCP is served at `/api/mcp` and uses `@krak-stack/httpapi-mcp`.
- Use Bun 1.4.4's `bun check` for TypeScript changes when practical.
