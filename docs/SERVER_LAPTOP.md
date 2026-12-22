# Our own routing server on the Ubuntu laptop

The free Oracle server was never available, so the spare laptop (Ubuntu 24.04, 8 CPU
threads, 15 GB memory) runs it. If the laptop is off, the app uses the free public server.

## 1. Routing (Valhalla): done, the owner reports it working (2026-12-22)

```bash
sudo apt update && sudo apt install -y docker.io
mkdir -p ~/jalanjer/valhalla && cd ~/jalanjer
sudo docker run -dt --name valhalla --restart unless-stopped \
  -p 127.0.0.1:8002:8002 \
  -v "$PWD/valhalla:/custom_files" \
  -e tile_urls=https://download.geofabrik.de/asia/malaysia-singapore-brunei-latest.osm.pbf \
  ghcr.io/valhalla/valhalla-scripted:latest
```

`127.0.0.1` means only the laptop itself can reach it. Logs: `sudo docker logs --tail 40 valhalla`.

## 2. Reachable from your phone (Tailscale Funnel): not tried yet

Gives the laptop a secure `https://….ts.net` address without buying a domain. Available on
the free plan. It has a bandwidth limit that Tailscale doesn't publish: fine for testing,
not for a public launch. <https://tailscale.com/docs/features/tailscale-funnel>

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up --hostname=jalanjer
sudo tailscale funnel --bg 8002
```

- **Anyone with the address can use the routing server**, and the address is inside the app.
  Only routing is shared, not your files or the rest of the laptop.
- Turn it off: `sudo tailscale funnel reset`.

## 3. Use it in the app

Set the GitHub repository variable `EXPO_PUBLIC_VALHALLA_URL` to the `https://….ts.net`
address (no slash at the end), then build again.

The app gives our server 5 seconds. If it fails, it asks the public server and skips ours
for 2 minutes (both my choice of time; `src/features/route/core/server-fallback.ts`).

## Not done yet

- Search (Photon) on the laptop.
- Updating the map data regularly.
- Stopping the laptop from sleeping when the lid is closed.
