# Payment Ledger System (FAANG Edition) 💳

An enterprise-grade financial ledger designed for mission-critical payment processing. This system implements the rigorous reliability patterns required by companies like Stripe, Amazon Pay, and PayPal.

## 🏛️ Design Philosophies

-   **ACID Compliance**: Every transfer is a single atomic transaction. Either both accounts update successfully, or nothing happens.
-   **Double-Entry Bookkeeping**: Ensures financial integrity by logging every movement of funds between accounts.
-   **Idempotency Protection**: Guarantees that even if a network failure occurs and a client retries, a user is never charged twice for the same intent.
-   **Pessimistic Locking**: Prevents race conditions where two simultaneous requests try to spend the same balance.

## ✨ Key Engineering Features

-   **PostgreSQL Transactions**: Uses `BEGIN`, `COMMIT`, and `ROLLBACK` for data integrity.
-   **Row-Level Locking**: Uses `FOR UPDATE` to lock specific account rows during processing.
-   **Redis Guard**: Uses Redis for extremely fast idempotency checks before hitting the database.
-   **Audit Trail**: Every transaction is logged in a persistent `ledger_entries` table for reconciliation.

## 🧠 FAANG Interview Talking Points

-   **Handling Partition Failures**: What happens if the DB is up but Redis is down? (Soft vs Hard failure strategies).
-   **Scale**: How to handle a celebrity account getting 10,000 donations/second? (Batching, sharding, or moving to eventually consistent ledgers).
-   **Consistency vs Availability**: Why we prioritize Consistency (C) in CAP for financial data.
-   **Reconciliation**: How to verify that the sum of all accounts equals the sum of all ledger entries.

## 🚀 Setup
1. Requires PostgreSQL and Redis.
2. `npm install`
3. `npm run dev`

---
Built by **Dilip Suthar**
