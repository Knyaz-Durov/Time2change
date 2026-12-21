# Time2change server

Run from the repository root with Node.js 24 LTS or newer. The server uses the built-in `node:sqlite` module and needs no dependency installation.

```sh
node server/server.js
curl http://127.0.0.1:3000/health
```

The server listens on `127.0.0.1:3000` by default. Set `PORT` to choose another port, or use `PORT=0` and read the assigned port from the startup message. SQLite uses `server/data/time2change.sqlite` by default. Set `DB_PATH` to an absolute path on a persistent local filesystem to change it.

On Linux with systemd, install the included user service for a persistent local setup. Adjust the Node and repository paths in the copied unit if they differ on your machine.

```sh
install -Dm644 server/time2change.service ~/.config/systemd/user/time2change.service
systemctl --user daemon-reload
systemctl --user enable --now time2change.service
curl http://127.0.0.1:3000/health
```

The unit stores the database in the user's state directory (usually `~/.local/state/time2change`) and starts with the user session. Set overrides in `~/.config/time2change/server.env` and restart the service after editing. Set `EXPO_PUBLIC_API_URL=http://127.0.0.1:3000` for local Expo web development and restart Expo. Use the same HTTPS API origin on every physical device.

## HTTP API

| Method and path | Request | Success |
| --- | --- | --- |
| `GET /health` | | `200` with `{"status":"ok"}` |
| `POST /api/v1/auth/register` | `{username,password}` | `201` with `{token,username,accountId}` |
| `POST /api/v1/auth/login` | `{username,password}` | `200` with `{token,username,accountId}` |
| `POST /api/v1/auth/logout` | Bearer token | `204` |
| `POST /api/v1/nutrition/photo` | Bearer token and `{mode,imageBase64}` | `200` with `{kind,ingredients,label}` |
| `GET /api/v1/sync` | Bearer token | `200` with `{revision,data}` |
| `PUT /api/v1/sync` | Bearer token and `{baseRevision,data}` | `200` with `{revision}` |

Send JSON bodies as `Content-Type: application/json` and use `Authorization: Bearer <token>` for authenticated routes. Usernames are trimmed, normalized to NFC and lowercased. They contain 3–32 Latin or Cyrillic letters, ASCII digits or `._-`, with at least one letter or digit. Passwords contain 8–128 Unicode characters and are hashed as entered with scrypt and a random salt. `accountId` is the account's stable opaque UUID. Each session lasts 30 days or until logout. The database stores token hashes. Registration and login accept bodies up to 4 KiB.

A new account has `revision: 0` and `data: null`. Updates accept a JSON object in `data` and a request body up to 2 MiB. A successful write increments the revision. A stale base revision returns `409` with `{"error":"revision_conflict"}`. Fetch the latest revision and resolve the conflict before retrying.

## Photo recognition

Set `OPENAI_API_KEY` in the server process environment (or in the user service's private environment file, mode 0600). The default Responses API model is `gpt-6.1-terra`. To select another model with image input and strict structured output, set `OPENAI_FOOD_MODEL`. The client uses its existing API URL and account session. Keep the key out of Expo configuration and source control.

Supply a JPEG as raw Base64, up to 4,194,304 characters (3 MiB decoded). Configure the reverse proxy to accept the JSON envelope as well and allow more than 45 seconds for the response. On request, the server sends the image to OpenAI with `store: false`. Time2change does not log the image or save it in SQLite.

- `mode: "meal"` returns Russian ingredient names in `ingredients` and `label: null`.
- `mode: "label"` returns an empty ingredient list and a label with `name`, `calories` (kcal), `protein`, `fat` and `carbs` (grams), all per 100 g.
- Unrecognized inputs and refusals return `{"kind":"unknown","ingredients":[],"label":null}`.

There is one simultaneous request per account and a maximum of four overall. An in-memory rolling hourly limit allows 12 attempts per account and 100 per server process. These counters restart with the server. Missing configuration returns 503; limits return 429, oversized uploads 413 and provider failures 502 or 504. The caller reviews the response before saving a diary entry.

## Deployment and backups

For Expo web, set `ALLOWED_ORIGINS` to a comma-separated list of exact browser origins, such as `http://localhost:8081`. The list is empty by default. For physical devices, put an HTTPS reverse proxy in front of the loopback server and configure the app to use the proxy URL. Keep authentication headers and bodies out of access logs. Apply proxy-level limits to the account routes as well. The server's in-memory authentication limiter uses the socket peer address, which is the reverse proxy address for proxied traffic.

The database contains private nutrition and workout data. Restrict access to its directory and to backups. Use the SQLite backup command for a consistent copy of a running database in WAL mode. For example, with the default path and the server started once:

```sh
sqlite3 server/data/time2change.sqlite '.backup server/data/time2change-backup.sqlite'
```

Store that backup in a protected location. To restore, stop the server and point `DB_PATH` at a separate restored copy before restarting.
