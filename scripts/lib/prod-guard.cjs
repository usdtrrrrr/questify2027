// scripts/lib/prod-guard.cjs — Enforce dev/test database guard for .js/.mjs scripts
const ALLOWED_SCRIPT_DBS = new Set(['questify_dev', 'questify_test']);

function extractDbNameFromUri(uri) {
  if (!uri) return undefined;
  try {
    const match = String(uri).match(/mongodb(?:\+srv)?:\/\/[^/]+\/([^?/#]+)/i);
    return match && match[1] ? decodeURIComponent(match[1]).trim() : undefined;
  } catch {
    return undefined;
  }
}

function resolveScriptDbName(explicitDbName, uri) {
  return (
    (explicitDbName && String(explicitDbName).trim()) ||
    (process.env.MONGODB_DB_TEST && process.env.MONGODB_DB_TEST.trim()) ||
    (process.env.MONGODB_DB && process.env.MONGODB_DB.trim()) ||
    extractDbNameFromUri(uri || process.env.MONGODB_URI || process.env.DATABASE_URL) ||
    ''
  );
}

function assertSafeScriptDatabase(dbName) {
  const cleanName = String(dbName || '').trim();
  const allowProd = process.env.ALLOW_PROD_SCRIPT === 'true';

  if (cleanName === 'questify' && !allowProd) {
    console.error(
      `[SCRIPT GUARD] TỪ CHỐI: Database mục tiêu là "questify" (production). Mọi script trong scripts/ chỉ được phép chạy trên "questify_dev" hoặc "questify_test" trừ khi đặt ALLOW_PROD_SCRIPT=true.`
    );
    process.exit(1);
  }

  if (!ALLOWED_SCRIPT_DBS.has(cleanName) && !allowProd) {
    console.error(
      `[SCRIPT GUARD] TỪ CHỐI: Database mục tiêu "${cleanName || '(không xác định)'}" không thuộc (questify_dev, questify_test). Đặt MONGODB_DB=questify_dev hoặc ALLOW_PROD_SCRIPT=true nếu được phép.`
    );
    process.exit(1);
  }
}

module.exports = {
  extractDbNameFromUri,
  resolveScriptDbName,
  assertSafeScriptDatabase,
};
