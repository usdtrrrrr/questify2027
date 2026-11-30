import type { CreateIndexesOptions, IndexSpecification } from 'mongodb';
import { connectToDatabase } from '../lib/repository/db';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

function isIndexConflictError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const mongoErr = err as { code?: number; codeName?: string };
  return (
    mongoErr.code === 85 ||
    mongoErr.code === 86 ||
    mongoErr.codeName === 'IndexOptionsConflict' ||
    mongoErr.codeName === 'IndexKeySpecsConflict'
  );
}

async function safeCreateIndex(
  collectionName: string,
  spec: IndexSpecification,
  options: CreateIndexesOptions,
  label: string
): Promise<void> {
  const { db } = await connectToDatabase();
  try {
    await db.collection(collectionName).createIndex(spec, options);
    console.log(`[db:indexes] ${label}: OK`);
  } catch (err: unknown) {
    if (isIndexConflictError(err)) {
      const mongoErr = err as { code?: number; codeName?: string };
      console.log(
        `[db:indexes] ${label}: đã có, bỏ qua (mã ${mongoErr.code ?? mongoErr.codeName})`
      );
      return;
    }
    throw err;
  }
}

async function runDbIndexes(): Promise<void> {
  const hasMongoUri = Boolean(process.env.MONGODB_URI || process.env.DATABASE_URL);
  if (!hasMongoUri) {
    console.log('[db:indexes] Chưa cấu hình MONGODB_URI -> bỏ qua.');
    return;
  }

  assertSafeScriptDatabase(resolveScriptDbName());

  const { client, db } = await connectToDatabase();
  try {
    assertSafeScriptDatabase(db.databaseName);
    console.log(`[db:indexes] Database: ${db.databaseName}`);

    let resultsIndexes: Awaited<ReturnType<ReturnType<typeof db.collection>['indexes']>> = [];
    try {
      resultsIndexes = await db.collection('results').indexes();
    } catch (err: unknown) {
      const mongoErr = err as { code?: number; codeName?: string };
      if (mongoErr?.code !== 26 && mongoErr?.codeName !== 'NamespaceNotFound') {
        throw err;
      }
    }
    console.log('[db:indexes] results.getIndexes():');
    console.log(JSON.stringify(resultsIndexes, null, 2));

    const existingUniqueAttemptIdx = resultsIndexes.find(
      (idx) => idx.name === 'unique_attempt_id_idx'
    );
    if (existingUniqueAttemptIdx) {
      console.log(
        '[db:indexes] results.unique_attempt_id_idx: đã có, bỏ qua (giữ nguyên spec hiện có).'
      );
    } else {
      await safeCreateIndex(
        'results',
        { attemptId: 1 },
        {
          unique: true,
          partialFilterExpression: { attemptId: { $type: 'string' } },
          name: 'unique_attempt_id_idx',
        },
        'results.unique_attempt_id_idx'
      );
    }

    await safeCreateIndex('categories', { slug: 1 }, { unique: true }, 'categories.slug_1');
    await safeCreateIndex('categories', { order: 1 }, {}, 'categories.order_1');

    await safeCreateIndex(
      'users',
      { username: 1 },
      { unique: true, background: true, name: 'username_1' },
      'users.username_1'
    );
    await safeCreateIndex(
      'users',
      { email: 1 },
      { sparse: true, background: true, name: 'email_1' },
      'users.email_1'
    );

    await safeCreateIndex(
      'rate_limits',
      { key: 1 },
      { unique: true, name: 'rate_limits_key_unique_idx' },
      'rate_limits.rate_limits_key_unique_idx'
    );
    await safeCreateIndex(
      'rate_limits',
      { expireAt: 1 },
      { expireAfterSeconds: 0, name: 'rate_limits_ttl_idx' },
      'rate_limits.rate_limits_ttl_idx'
    );

    console.log(`[db:indexes] Hoàn tất trên database "${db.databaseName}".`);
  } finally {
    await client.close();
  }
}

runDbIndexes().catch((err) => {
  const msg = err instanceof Error ? err.message : 'Unknown error';
  console.error('[db:indexes] Lỗi không phải xung đột index:', msg);
  process.exit(1);
});
