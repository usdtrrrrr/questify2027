// app/api/admin/categories/route.ts — Admin Category listing and creation API route
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/auth-guard';
import { categoryRepo } from '@/lib/repository/category-repository';

export async function GET(req: NextRequest) {
  try {
    const auth = await getRequestAuth(['admin', 'educator'], req);
    if ('error' in auth) return auth.error;

    const categories = await categoryRepo.listCategories();
    
    // Enrich each category with actual test count
    const enriched = await Promise.all(
      categories.map(async (cat) => {
        const testCount = await categoryRepo.countTestsUsingCategory(cat.id);
        return {
          ...cat,
          testCount
        };
      })
    );

    return NextResponse.json({
      success: true,
      categories: enriched
    });
  } catch (error: any) {
    console.error('Failed to list categories:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getRequestAuth(['admin'], req);
    if ('error' in auth) return auth.error;

    const body = await req.json().catch(() => ({}));
    const { name, slug, icon, color, order, description } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Tên danh mục không được để trống' },
        { status: 400 }
      );
    }

    const created = await categoryRepo.createCategory({
      name,
      slug,
      icon,
      color,
      order: order !== undefined ? Number(order) : undefined,
      description
    });

    return NextResponse.json({
      success: true,
      category: {
        ...created,
        testCount: 0
      }
    });
  } catch (error: any) {
    console.error('Failed to create category:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create category' },
      { status: 400 }
    );
  }
}
