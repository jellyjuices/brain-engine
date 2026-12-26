# Track M: The private MCP door

**Intent:** the owner's own AI app adds to the brain and sorts intake through `/mcp` on the home server, from anywhere, with no model on the home server. Only the owner gets in. Spec: "The MCP door" in [no-domain-spec.md](../design/no-domain-spec.md).

**Done when:**

- `brain-mcp.<domain>` reaches `/mcp` on the home server through the one tunnel `brain`. Every other path on that host answers 404 at the edge.
- A Cloudflare Access app guards that host. Its one rule lets in only `outside.email`. Managed OAuth is on, so an MCP app that supports OAuth signs in once in a browser. An Access service token works for an agent that cannot.
- `brain serve` still checks the agent token and the rate limit on every `/mcp` call.
- One setup script (from `ops/go-live.sh`) makes the tunnel, both DNS records, the Access app, the service token, `cloudflared.yml` and a new agent token. Each part is safe to run again. The owner runs the deploy part.
- The tunnel check (R1) covers the door: no token gives 401, no Access login gives 403, a revoked token stops at once.
- With no domain, the door works as W1 found ([W](no-domain.md)).

**Settled (2026-12-06):** one tunnel for the app and the door. The Worker relay keeps `SERVER_TOKEN` for now. Access Managed OAuth is the sign-in for MCP apps, with the service token as the fallback, because some apps still fail the OAuth step.

| #   | Step                                                                                                                    | Size  | Needs              |
| --- | ----------------------------------------------------------------------------------------------------------------------- | ----- | ------------------ |
| M4  | The owner runs the script and connects one AI app. Check OAuth sign-in and the service token                            | Small | owner go K         |
| M5  | **Another AI app** (G1, H1). The page with the address and the token, at the end of "Link a device" and in Linked agent | Small | M4, W6, W11f, W12c |

M5 builds from the mocks G1 and H1: "Approved/Onboarding" in Storybook, `app/src/mocks/onboarding.stories.tsx`. Spec: "Another AI app" in [onboarding-spec.md](../design/onboarding-spec.md).

Links: setup is `ops/setup.sh`, the tunnel check is R1 in [R](remote.md), "Link a device" is W11a to W11f in [W](no-domain.md).
