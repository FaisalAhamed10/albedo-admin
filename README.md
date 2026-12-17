# ALBEDO Admin

A separate order-management app for the ALBEDO demo store. The store has no link to it.

```
npm install
npm run dev      # http://localhost:5350
```

- **Home:** sales, orders, average order and returning customers against the previous period, plus what needs doing.
- **Orders:** views, search, sort, bulk fulfilment, CSV export.
- **Order details:** fulfil with tracking, mark paid, refund, cancel and restock, notes, tags, timeline comments, print.
- **Products and Customers:** editable stock, customer history.

## Data

`server/api.js` runs inside the Vite server and saves to `data/db.json`. It starts with 96 invented orders (`server/seed.js`). To start again, stop the server, delete `data/db.json` and restart.

While this app is running, orders placed in the store at localhost:5330 or 5331 arrive here within about ten seconds. Keep `server/seed.js` prices in step with `albedo/src/data/products.ts`.

## Online demo

https://faisalahamed10.github.io/albedo-admin/ is built with `VITE_DEMO=1`. It has no server: it shows invented orders and keeps changes in the visitor's browser. Store orders never reach it.

## Before using this with real orders

There is **no sign-in**. It is safe on your own computer because the server listens on localhost only. A public version needs real staff accounts, a hosted database and HTTPS. Payments and refunds are records only; no money moves.
