# Track M: The private MCP door

**Intent:** the owner's own AI app adds to the brain and sorts intake through `/mcp` on the home server, from anywhere, with no model on the home server. Only the owner gets in. Spec: "Reach it from outside" in [setup-helper-spec.md](../design/brand/setup-helper-spec.md).

**Done when:**

- `brain-mcp.<domain>` reaches `/mcp` on the home server through the one tunnel `brain`. Every other path on that host answers 404 at the edge.
- A Cloudflare Access app guards that host. Its one rule lets in only `outside.email`. Managed OAuth is on, so an MCP app that supports OAuth signs in once in a browser. An Access service token works for an agent that cannot.
- `brain serve` still checks the agent token and the rate limit on every `/mcp` call.
- One setup script (from `ops/go-live.sh`) makes the tunnel, both DNS records, the Access app, the service token, `cloudflared.yml` and a new agent token. Each part is safe to run again. The owner runs the deploy part.
- The tunnel check (R1) covers the door: no token gives 401, no Access login gives 403, a revoked token stops at once.
- The local model question is gone from the setup helper. Its steps 2 and 3 are one Cloudflare part.

**Settled (2026-12-06):** one tunnel for the app and the door. The Worker relay keeps `SERVER_TOKEN` for now. Access Managed OAuth is the sign-in for MCP apps, with the service token as the fallback, because some apps still fail the OAuth step.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| M2 | Setup script part: DNS for `brain-mcp.<domain>`, the Access app with the one-email rule and Managed OAuth, one service token. Cloudflare API, a token with only Access and DNS rights. Dry run by default. 2026-12-07: rebrief. The first run (`ops/door-access.sh`) has no DNS step, no Managed OAuth, and sends `service_token` as a list, not `{token_id}` | Medium | none |
| M3 | The setup script makes a new agent token in `~/.config/brain/agent-token` and prints it once | Small | M2 |
| M4 | The owner runs the script and connects one AI app. Check OAuth sign-in and the service token | Small | M3, owner go K |
| M5 | Setup helper: the new steps 2 and 3 and the "Add <name> to your AI app" part of the last screen. In L10b | Medium | M4, J |

Links: setup is track [H](setup.md), the tunnel check is R1 in [R](remote.md), the setup helper is L10b in [L](looks.md).
