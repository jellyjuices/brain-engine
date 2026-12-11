# Track W: Reach the brain with no domain

**Intent:** a new owner gets the app on their devices with one Cloudflare account and nothing else. No domain, no Tailscale, no app to install. A domain stays an optional extra. Spec: [no-domain-spec.md](../design/no-domain-spec.md). Intent: [system.md](../intent/system.md).

**Done when:**

- With no `APP_HOST`, setup ends with the app on `brain.<account>.workers.dev`, and it installs and unlocks on a device from outside the house.
- The Worker reaches `brain serve` through a Workers VPC binding. The tunnel `brain` has no public name.
- `brain serve` still checks `SERVER_TOKEN` on every call from the Worker.
- With no VPC binding, the Worker still uses `MAC_ORIGIN`, so an owner with a domain is never broken mid-move.
- One setup script replaces `phone.sh` and `go-live.sh`. It asks for a domain only when the owner says they have one, and never asks for `MAC_HOST`. Each step is safe to run again. The owner runs the deploy part.
- Setup ends with a QR code of the app address. Settings shows the same QR under "Add a device".
- Voice (60 s of audio) works through the VPC path.
- The MCP door works with no domain, or the docs say plainly that it needs one.
- `docs/phone-setup.md` describes the one path.

| #   | Step                                                                                                                                        | Size   | Needs      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------- |
| W1  | Check Workers VPC on the owner's account with a test Worker, not the live one. Answer the spec's open questions                             | Small  | owner go H |
| W2  | Worker: `proxyToMac` uses the `HOME` VPC binding when it is bound, else `MAC_ORIGIN`. Tests for both                                        | Small  |            |
| W3  | `write-config.sh` and `wrangler.example.toml`: `workers_dev`, the custom domain only with `APP_HOST`, the VPC binding with `VPC_SERVICE_ID` | Small  |            |
| W4  | One setup script from `phone.sh` and `go-live.sh`: VPC service, optional domain, QR at the end. Rewrite `phone-setup.md`                    | Medium | W1, W3     |
| W5  | "Add a device" QR in Settings                                                                                                               | Medium | mock       |
| W6  | MCP door with no domain, as W1 found                                                                                                        | Small  | W1         |

Links: the door is [M](door.md). Moving the owner's own setup is owner task O.
