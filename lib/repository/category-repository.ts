// lib/repository/category-repository.ts — Category repository for MongoDB
import { connectToDatabase } from './db';
import crypto from 'crypto';

export interface CategoryDoc {
  _id?: any;
  id: string;
  name: string;
  slug: string;
  icon?: string;
  color?: string;
  order?: number;
  description?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export function slugify(text: string): string {
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove Vietnamese diacritics
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export class MongoCategoryRepository {
  async ensureIndexes(): Promise<void> {
    const { db } = await connectToDatabase();
    await db.collection('categories').createIndex({ slug: 1 }, { unique: true });
    await db.collection('categories').createIndex({ order: 1 });
  }

  async listCategories(): Promise<CategoryDoc[]> {
    const { db } = await connectToDatabase();
    await this.ensureIndexes();
    const docs = await db.collection('categories')
      .find({})
      .sort({ order: 1, name: 1 })
      .toArray();

    return docs.map(d => ({
      _id: d._id,
      id: d.id || d._id.toString(),
      name: d.name,
      slug: d.slug,
      icon: d.icon || 'BookOpen',
      color: d.color || 'slate',
      order: typeof d.order === 'number' ? d.order : 0,
      description: d.description || '',
      createdAt: d.createdAt,
      updatedAt: d.updatedAt
    }));
  }

  async getCategoryById(id: string): Promise<CategoryDoc | null> {
    const { db } = await connectToDatabase();
    const doc = await db.collection('categories').findOne({
      $or: [{ id }, { slug: id }]
    });
    if (!doc) return null;
    return {
      _id: doc._id,
      id: doc.id || doc._id.toString(),
      name: doc.name,
      slug: doc.slug,
      icon: doc.icon || 'BookOpen',
      color: doc.color || 'slate',
      order: typeof doc.order === 'number' ? doc.order : 0,
      description: doc.description || '',
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt
    };
  }

  async createCategory(data: {
    name: string;
    slug?: string;
    icon?: string;
    color?: string;
    order?: number;
    description?: string;
  }): Promise<CategoryDoc> {
    const { db } = await connectToDatabase();
    await this.ensureIndexes();

    const name = data.name.trim();
    let slug = (data.slug || slugify(name)).trim();
    if (!slug) slug = 'cat-' + Date.now();

    // Check slug collision
    const existing = await db.collection('categories').findOne({ slug });
    if (existing) {
      slug = `${slug}-${Math.floor(Math.random() * 1000)}`;
    }

    const id = 'cat_' + crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    const newDoc: CategoryDoc = {
      id,
      name,
      slug,
      icon: data.icon || 'BookOpen',
      color: data.color || 'slate',
      order: typeof data.order === 'number' ? data.order : 0,
      description: data.description?.trim() || '',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection('categories').insertOne(newDoc);
    return newDoc;
  }

  async updateCategory(id: string, data: {
    name?: string;
    slug?: string;
    icon?: string;
    color?: string;
    order?: number;
    description?: string;
  }): Promise<CategoryDoc | null> {
    const { db } = await connectToDatabase();
    await this.ensureIndexes();

    const updateFields: any = { updatedAt: new Date() };
    if (data.name !== undefined) updateFields.name = data.name.trim();
    if (data.slug !== undefined) {
      const cleanSlug = slugify(data.slug.trim());
      // Check collision with other categories
      const existing = await db.collection('categories').findOne({
        slug: cleanSlug,
        id: { $ne: id }
      });
      if (existing) {
        throw new Error(`Slug '${cleanSlug}' đã tồn tại ở danh mục khác.`);
      }
      updateFields.slug = cleanSlug;
    }
    if (data.icon !== undefined) updateFields.icon = data.icon;
    if (data.color !== undefined) updateFields.color = data.color;
    if (data.order !== undefined) updateFields.order = Number(data.order);
    if (data.description !== undefined) updateFields.description = data.description.trim();

    await db.collection('categories').updateOne(
      { $or: [{ id }, { slug: id }] },
      { $set: updateFields }
    );

    return this.getCategoryById(id);
  }

  async countTestsUsingCategory(categoryId: string): Promise<number> {
    const { db } = await connectToDatabase();
    const cat = await this.getCategoryById(categoryId);
    const queryOr: any[] = [{ categoryId }];
    if (cat) {
      queryOr.push({ categoryId: cat.id });
      queryOr.push({ categoryId: cat.slug });
      queryOr.push({ testCategory: cat.name });
    }
    return db.collection('tests').countDocuments({ $or: queryOr });
  }

  async deleteCategory(id: string): Promise<{ success: boolean; testCount?: number; error?: string }> {
    const { db } = await connectToDatabase();
    const testCount = await this.countTestsUsingCategory(id);
    if (testCount > 0) {
      return {
        success: false,
        testCount,
        error: `Không thể xóa danh mục này vì đang có ${testCount} bài thi gắn với nó. Vui lòng chuyển bài thi sang danh mục khác trước.`
      };
    }

    await db.collection('categories').deleteOne({
      $or: [{ id }, { slug: id }]
    });
    return { success: true, testCount: 0 };
  }
}

export const categoryRepo = new MongoCategoryRepository();
