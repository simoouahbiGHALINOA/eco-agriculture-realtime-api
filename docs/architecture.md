# Architecture

## Observation domain

`src/domain.ts` defines the supported field observation kinds and validates identifiers, field association, ISO-compatible timestamps, severity, notes, and optional measurements. The HTTP adapter in `src/server.ts` is intentionally small: it validates input, enforces per-process ID uniqueness, supports field-scoped reads, and publishes accepted observations to live subscribers.

## Realtime delivery

`GET /observations/stream` is a Server-Sent Events endpoint. Each accepted `POST /observations` is broadcast as an `observation` event to connected clients. Subscribers are removed when their response closes. The API also supports list/query reads from the process-local observation map.

## Operational boundaries

State is volatile and single-process; durable deployments should replace the in-memory map with an event store and use a shared pub/sub transport across replicas. The server binds to loopback by default and caps JSON requests at 1 MiB. Production exposure requires TLS termination, authentication, authorization, retention policies, and operational monitoring.

## Verification

Strict type-checking, ESLint, domain tests, HTTP integration tests, and an SSE delivery test run in CI. `docs/index.html` is a static project summary published on GitHub Pages.
