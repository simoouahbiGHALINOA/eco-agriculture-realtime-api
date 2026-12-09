# ECO Agriculture Realtime API

A strict TypeScript API for field observations, with field-scoped queries and live Server-Sent Events (SSE) delivery.

## Run and verify

Requires Node.js 22 or newer.

```sh
npm ci
npm run check
npm run lint
npm test
npm start
```

Default address: `127.0.0.1:4175` (override with `PORT`).

## HTTP interface

- `GET /health`
- `POST /observations` to record `{ "id", "fieldId", "observedAt", "kind", "severity", "notes", "measurement?", "unit?" }`
- `GET /observations?fieldId=field-7` to list observations, optionally for one field
- `GET /observations/stream` to subscribe to `observation` SSE events

Kinds: `soil-moisture`, `pest`, `disease`, `growth-stage`, and `weather`. Severity is an integer from 0 through 5. IDs are unique for the process lifetime, timestamps are normalized to ISO UTC, and optional measurements must be finite numbers. The current service keeps data in process memory; it is a working API implementation, not a durable multi-replica event store.

Example:

```sh
curl -X POST http://127.0.0.1:4175/observations \
  -H 'content-type: application/json' \
  -d '{"id":"obs-1","fieldId":"field-7","observedAt":"2025-06-01T08:30:00Z","kind":"soil-moisture","severity":2,"measurement":31.4,"unit":"%"}'
```

Read [architecture](docs/architecture.md) and visit the [project page](https://simoouahbighalinoa.github.io/eco-agriculture-realtime-api/).
