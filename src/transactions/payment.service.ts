import { Pool } from 'pg';
import Redis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';

/**
 * Payment Service implementing Double-Entry Bookkeeping and ACID Transactions.
 * Used for reliable financial operations at scale.
 */
export class PaymentService {
    constructor(
        private db: Pool,
        private redis: Redis
    ) { }

    /**
     * Process a payment transfer between two accounts with Idempotency protection.
     */
    async processTransfer(
        idempotencyKey: string,
        fromAccountId: string,
        toAccountId: string,
        amount: number
    ): Promise<void> {
        // 1. Check Idempotency Key (Redis)
        const lockKey = `idempotency:${idempotencyKey}`;
        const exists = await this.redis.set(lockKey, 'processing', 'NX', 'EX', 3600);
        if (!exists) {
            throw new Error('Duplicate request or request in processing');
        }

        const client = await this.db.connect();
        try {
            await client.query('BEGIN'); // Start ACID Transaction

            // 2. Lock and Check Balances (Pessimistic Locking to prevent race conditions)
            const fromBalanceResult = await client.query(
                'SELECT balance FROM accounts WHERE id = $1 FOR UPDATE',
                [fromAccountId]
            );

            if (fromBalanceResult.rows[0].balance < amount) {
                throw new Error('Insufficient funds');
            }

            // 3. Perform Double-Entry Updates
            await client.query(
                'UPDATE accounts SET balance = balance - $1 WHERE id = $2',
                [amount, fromAccountId]
            );

            await client.query(
                'UPDATE accounts SET balance = balance + $1 WHERE id = $2',
                [amount, toAccountId]
            );

            // 4. Log the Transaction (Audit Trail / Event Store)
            await client.query(
                'INSERT INTO ledger_entries (id, from_account, to_account, amount, idempotency_key) VALUES ($1, $2, $3, $4, $5)',
                [uuidv4(), fromAccountId, toAccountId, amount, idempotencyKey]
            );

            await client.query('COMMIT'); // Success! Commit all changes
            await this.redis.set(lockKey, 'completed', 'EX', 86400); // 1 day TTL
        } catch (error) {
            await client.query('ROLLBACK'); // Error! Revert all changes
            await this.redis.del(lockKey); // Release lock to allow retry if needed
            throw error;
        } finally {
            client.release();
        }
    }
}
