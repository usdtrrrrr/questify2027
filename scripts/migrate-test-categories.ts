// scripts/migrate-test-categories.ts — One-time migration for populating testCategory from existing Level tags
import { connectToDatabase } from '../lib/repository/db';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

export function deduceTestCategory(test: { tags?: string[]; title?: string; id?: string }): string {
  const tags = Array.isArray(test.tags) ? test.tags : [];
  const allStrings = [...tags, test.title || '', test.id || ''];

  // Check tags first with regex
  for (const str of allStrings) {
    if (/(^|[\s_#])(level\s*1|lv\s*1)([\s_#]|$)/i.test(str)) {
      return 'Level 1';
    }
  }

  for (const str of allStrings) {
    if (/(^|[\s_#])(level\s*2|lv\s*2)([\s_#]|$)/i.test(str)) {
      return 'Level 2';
    }
  }

  for (const str of allStrings) {
    if (/(^|[\s_#])(level\s*3|lv\s*3)([\s_#]|$)/i.test(str)) {
      return 'Level 3';
    }
  }

  return '';
}

async function runMigration() {
  console.log('===============================================================');
  console.log('STARTING ONE-TIME TEST CATEGORY MIGRATION');
  console.log('===============================================================\n');

  assertSafeScriptDatabase(resolveScriptDbName());
  const { db } = await connectToDatabase();
  assertSafeScriptDatabase(db.databaseName);
  const tests = await db.collection('tests').find({}).toArray();
  console.log(`Found ${tests.length} tests in collection 'tests'.\n`);

  const sampleBefore: any[] = [];
  const sampleAfter: any[] = [];
  let updatedCount = 0;
  let emptyCount = 0;

  for (const test of tests) {
    const deducedCategory = deduceTestCategory(test as any);

    // Save sample before
    if (sampleBefore.length < 5) {
      sampleBefore.push({
        id: test.id || test._id.toString(),
        title: test.title,
        tags: test.tags,
        category: test.category,
        testCategory: test.testCategory ?? '(none)'
      });
    }

    // Update in database: set testCategory
    await db.collection('tests').updateOne(
      { _id: test._id },
      { $set: { testCategory: deducedCategory, updatedAt: new Date() } }
    );

    if (deducedCategory) {
      updatedCount++;
    } else {
      emptyCount++;
    }

    // Save sample after
    if (sampleAfter.length < 5) {
      sampleAfter.push({
        id: test.id || test._id.toString(),
        title: test.title,
        tags: test.tags,
        category: test.category,
        testCategory: deducedCategory || '(empty)'
      });
    }
  }

  console.log('--- SAMPLE TESTS BEFORE MIGRATION ---');
  console.log(JSON.stringify(sampleBefore, null, 2));

  console.log('\n--- SAMPLE TESTS AFTER MIGRATION ---');
  console.log(JSON.stringify(sampleAfter, null, 2));

  console.log('\n--- MIGRATION SUMMARY ---');
  console.log(`Total tests processed: ${tests.length}`);
  console.log(`Assigned with Level (Level 1/2/3): ${updatedCount}`);
  console.log(`Unassigned (left empty): ${emptyCount}`);

  // Fetch all distinct testCategory values now present in DB
  const distinctCategories = await db.collection('tests').distinct('testCategory');
  console.log('Distinct testCategory values in DB:', distinctCategories);

  console.log('\n===============================================================');
  console.log('>>> TEST CATEGORY MIGRATION FINISHED SUCCESSFULLY <<<');
  process.exit(0);
}

runMigration().catch(err => {
  console.error('Fatal migration error:', err);
  process.exit(1);
});
