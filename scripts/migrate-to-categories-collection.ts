// scripts/migrate-to-categories-collection.ts — Creates categories collection and migrates testCategory to categoryId
import { connectToDatabase } from '../lib/repository/db';
import { slugify, CategoryDoc } from '../lib/repository/category-repository';
import crypto from 'crypto';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

interface CategoryPreset {
  icon: string;
  color: string;
  order: number;
  description: string;
}

async function main() {
  console.log('=== STARTING CATEGORY COLLECTION MIGRATION ===\n');

  assertSafeScriptDatabase(resolveScriptDbName());
  const { db } = await connectToDatabase();
  assertSafeScriptDatabase(db.databaseName);

  // Ensure unique index on slug
  await db.collection('categories').createIndex({ slug: 1 }, { unique: true });
  await db.collection('categories').createIndex({ order: 1 });

  const tests = await db.collection('tests').find({}).toArray();
  console.log(`Total tests in database: ${tests.length}`);

  const testsWithCategoryIdBefore = tests.filter((t: any) => t.categoryId).length;
  console.log(`Tests with categoryId BEFORE migration: ${testsWithCategoryIdBefore}`);

  // Collect distinct testCategory values
  const uniqueCategories = new Map<string, { count: number }>();
  for (const t of tests) {
    const rawCat = (t.testCategory || t.category || 'Khác').trim();
    const existing = uniqueCategories.get(rawCat) || { count: 0 };
    existing.count++;
    uniqueCategories.set(rawCat, existing);
  }

  console.log('\nFound unique categories in tests:', Array.from(uniqueCategories.entries()));

  // Category presets for default styling
  const categoryPresets: Record<string, CategoryPreset> = {
    'Level 1': {
      icon: 'GraduationCap',
      color: 'emerald',
      order: 1,
      description: 'Kiến thức Tin học cơ bản và kỹ năng số nhập môn (Lớp 3 - 5).'
    },
    'Level 2': {
      icon: 'Layers',
      color: 'indigo',
      order: 2,
      description: 'Xử lý dữ liệu, văn phòng số và tư duy thuật toán (Lớp 6 - 9).'
    },
    'Level 3': {
      icon: 'Award',
      color: 'amber',
      order: 3,
      description: 'Lập trình, mạng máy tính và an toàn thông tin chuyên sâu (Lớp 10 - 12).'
    },
    'Khác': {
      icon: 'BookOpen',
      color: 'slate',
      order: 99,
      description: 'Các bài thi và chuyên đề tổng hợp.'
    }
  };

  const createdCategories: CategoryDoc[] = [];

  for (const [name] of uniqueCategories) {
    const slug = slugify(name) || 'cat-' + crypto.randomUUID().slice(0, 8);
    const preset = categoryPresets[name] || {
      icon: 'BookOpen',
      color: 'indigo',
      order: 10,
      description: `Đề thi và bài tập thuộc danh mục ${name}`
    };

    const foundDoc = await db.collection('categories').findOne({ slug });
    let catDoc: CategoryDoc;

    if (!foundDoc) {
      const newCat: CategoryDoc = {
        id: 'cat_' + crypto.randomUUID().replace(/-/g, '').slice(0, 12),
        name,
        slug,
        icon: preset.icon,
        color: preset.color,
        order: preset.order,
        description: preset.description,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      const insertResult = await db.collection('categories').insertOne(newCat);
      catDoc = { ...newCat, _id: insertResult.insertedId };
      console.log(`Created new Category document: "${name}" (${catDoc.id})`);
    } else {
      catDoc = {
        _id: foundDoc._id,
        id: foundDoc.id || foundDoc._id.toString(),
        name: foundDoc.name,
        slug: foundDoc.slug,
        icon: foundDoc.icon,
        color: foundDoc.color,
        order: foundDoc.order,
        description: foundDoc.description,
        createdAt: foundDoc.createdAt,
        updatedAt: foundDoc.updatedAt
      };
      console.log(`Existing Category document: "${name}" (${catDoc.id})`);
    }

    const catId = catDoc.id || catDoc._id?.toString() || '';
    createdCategories.push(catDoc);

    // Assign categoryId to matching tests
    const updateRes = await db.collection('tests').updateMany(
      {
        $or: [
          { testCategory: name },
          { category: name }
        ]
      },
      {
        $set: {
          categoryId: catId,
          testCategory: name // keep testCategory in parallel
        }
      }
    );
    console.log(`  -> Assigned categoryId "${catId}" to ${updateRes.modifiedCount} tests`);
  }

  const testsAfter = await db.collection('tests').find({}).toArray();
  const testsWithCategoryIdAfter = testsAfter.filter((t: any) => t.categoryId).length;

  console.log(`\nTests with categoryId AFTER migration: ${testsWithCategoryIdAfter} / ${testsAfter.length}`);

  const allCategories = await db.collection('categories').find({}).sort({ order: 1 }).toArray();
  console.log('\nFinal Categories Collection JSON:', JSON.stringify(allCategories, null, 2));

  console.log('\n=== MIGRATION COMPLETED SUCCESSFULLY ===');
  process.exit(0);
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
