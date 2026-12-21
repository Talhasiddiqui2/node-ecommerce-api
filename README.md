# Node E-Commerce API

A dependency-free REST API portfolio demo built with Node.js. A small fictional catalog supports carts, item updates, validated checkout, order retrieval and retry-safe checkout keys. No real payments are processed.

## Run

Node.js 20+.

```bash
node server.mjs
node --test store.test.mjs
```

The server binds to localhost, port 3000 by default.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /health | Health check |
| GET | /products | Product catalog |
| POST | /carts | Create cart |
| GET | /carts/:id | Retrieve cart |
| PUT | /carts/:id/items/:productId | Set quantity (0 removes) |
| POST | /carts/:id/checkout | Create order; requires Idempotency-Key header |
| GET | /orders/:id | Retrieve order |

Try `curl http://127.0.0.1:3000/products` and `curl -X POST http://127.0.0.1:3000/carts`. Use the returned cart ID when setting items: JSON body `{"quantity":2}`.

Prices use integer cents, stock is checked again at checkout, and retries with the same key return the existing order. Tests include HTTP integration, invalid quantities, conflicting keys and inventory checks.

**Limitations:** in-memory data, no real payment gateway, no authentication, no durable storage. Production requires persistent transactional inventory, authorization, rate limiting, provider idempotency, monitoring and validation.

**Portfolio:** [talhasiddiqui.dev](https://talhasiddiqui.dev)
