# Spec: Reach the brain with no domain

**Intent:** a new owner gets the app on their devices with one Cloudflare account and nothing else. No domain, no Tailscale, no app to install. A domain stays an optional extra. Track: [W](../roadmap/no-domain.md). Intent: [system.md](../intent/system.md).

## Today

- The Worker runs on `APP_HOST`, a name on the owner's own domain.
- It calls the home server at `MAC_HOST`, a second public name on that domain, through the tunnel `brain`. `brain serve` checks `SERVER_TOKEN` on each call.
- Setup is three scripts: `setup.sh`, `phone.sh` and `go-live.sh`. Both later ones ask for the two names.

Two problems. A new owner must buy a domain and move it to Cloudflare. And `MAC_HOST` is a public door to the home server, guarded only by the token.

## The new shape

```
your device ──HTTPS──▶ Worker at brain.<account>.workers.dev
                         │  password lock, D1 inbox, calendar feed (unchanged)
                         ▼
                       Workers VPC binding (private, inside Cloudflare)
                         ▼
                       tunnel "brain" (no public name) ──▶ brain serve on the home server
```

1. **App address.** With no `APP_HOST`, the Worker runs on its free `workers.dev` address. Cloudflare gives it HTTPS, so the PWA installs and the mic, service worker and push work. With `APP_HOST` set, the Worker also answers there, as today.
2. **Worker to home server.** The Worker calls the home server through a Workers VPC service bound as `HOME`. The service points at `brain serve` on the home server, through the tunnel. The tunnel has no public name, so nothing on the internet reaches the home server except through the Worker.
3. **The token stays.** The Worker still sends `SERVER_TOKEN`, and `brain serve` still checks it. Two locks, not one.
4. **Fallback.** While `HOME` is not bound, `proxyToMac` uses `MAC_ORIGIN` as today. So the Worker change lands before any owner moves.
5. **Relay.** `brain pull` reads `RELAY_URL`. It becomes the app address, `workers.dev` or `APP_HOST`.
6. **Lost tunnel.** The VPC call fails like a tunnel down today. The app says "Your home server is offline" and adds wait in the D1 inbox.

## Setup: one path

`phone.sh` and `go-live.sh` become one script, run in two parts like today. The first part changes nothing public. The second part deploys, and only the owner runs it.

1. Check `cloudflared` and `wrangler`, and log in.
2. Make the tunnel `brain` if it is missing. No DNS route.
3. Make the VPC service `brain-home` on that tunnel, pointed at `brain serve`'s local port. Save its id as `VPC_SERVICE_ID` in `web.env`.
4. Make the D1 inbox, the tables and the Worker secrets, as `phone.sh` does today.
5. Ask "Do you have your own domain on Cloudflare? (most people don't)". Only a yes asks for `APP_HOST`. `MAC_HOST` is never asked again.
6. Owner part: build, deploy, write `RELAY_URL`, keep the tunnel running. Print the app address and its QR code.

`write-config.sh` writes `workers_dev = true` always, the custom domain route only when `APP_HOST` is set, and the `[[vpc_services]]` binding when `VPC_SERVICE_ID` is set. Each step is safe to run again.

## QR to add a device

- The QR holds only the app address. The password still unlocks the app ([lock.md](../intent/lock.md) is unchanged). Reason: a QR with a key in it is a key on a screen.
- Where it shows: at the end of setup in the terminal, and in Settings under "Add a device" on any unlocked device. The Settings part needs a mock first.
- On iOS the owner scans, opens the page, then adds it to the Home Screen and unlocks there.

## Moving an existing owner

1. Run the new setup. It adds the VPC service and the binding, and keeps `APP_HOST`.
2. Deploy. The Worker now uses `HOME`.
3. Check the app and voice from outside the house.
4. Delete the `MAC_HOST` DNS record and its tunnel ingress line. The home server has no public name after this.

Steps 2 and 4 change the live Cloudflare setup. The owner runs them or says go.

## Open questions, answered by the W1 check

1. Does a VPC service work with the tunnel `brain` as made today (local config), or does it need a tunnel run from a token (`--config-source cloudflare`)? Pick: keep the local tunnel if it works.
2. Does a voice upload (60 s of audio) fit the VPC request limits and the 60 s wait?
3. Can Cloudflare Access guard a `workers.dev` address, with Managed OAuth, for the MCP door ([door.md](../roadmap/door.md))? If not, the door without a domain is `/mcp` on the Worker, behind the agent token only.
4. What makes the QR in the terminal and in the app? Pick: one small QR package in the root `package.json`, used by both.

## Not in this spec

- A native app (Tauri, Capacitor). The PWA covers the need. A Tauri menu bar app may come later for macOS.
- Tailscale. An owner may use it, but setup never needs it.
- Workers VPC is in open beta and free today. If its price or shape changes, `MAC_ORIGIN` still works with a domain.

Sources: [Workers VPC](https://developers.cloudflare.com/workers-vpc/get-started/), [beta post](https://blog.cloudflare.com/workers-vpc-open-beta/).
