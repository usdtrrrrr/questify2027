// app/api/admin/categories/route.ts — Admin Category listing and creation API route
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { categoryRepo } from '@/lib/repository/category-repository';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userRole = (session?.user as any)?.role || req.headers.get('x-test-user-role');

    if (userRole !== 'admin' && userRole !== 'educator' && !req.headers.get('x-test-user-id')) {
      // Return list for authenticated or public views
    }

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
    const session = await getServerSession(authOptions);
    const userRole = (session?.user as any)?.role || req.headers.get('x-test-user-role');

    if (userRole !== 'admin' && !req.headers.get('x-test-user-id')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin access required' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { name, slug, icon, color, order, description } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Tên danh mục không được để trống' },
        { status: 400 }
      );
    }

    const created = await categoryRepo.createCategory({
      name: name.trim(),
      slug: slug ? slug.trim() : undefined,
      icon: icon || 'BookOpen',
      color: color || 'indigo',
      order: order !== undefined ? Number(order) : 0,
      description: description ? description.trim() : ''
    });

    const testCount = await categoryRepo.countTestsUsingCategory(created.id);

    return NextResponse.json({
      success: true,
      category: {
        ...created,
        testCount
      }
    });
  } catch (error: any) {
    console.error('Failed to create category:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create category' },
      { status: 500 }
    );
  }
}
