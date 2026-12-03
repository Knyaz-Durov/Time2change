# Time2change server

Run from the repository root with Node.js. The server uses built-in modules, so there is no dependency installation step.

```sh
node server/server.js
curl http://127.0.0.1:3000/health
```

The server listens on `127.0.0.1` and uses port `3000` by default. Set `PORT` to choose another port, or use `PORT=0` to let the OS choose one and read the port from the startup message.

`GET /health` returns `200` with `{"status":"ok"}` while the HTTP server is running. It is a liveness check.

When adding accounts, mount versioned routes under `/api/v1` in the request handler and keep account logic and persistence in separate modules. The current server has no account routes or database. The mobile app still uses local storage.
