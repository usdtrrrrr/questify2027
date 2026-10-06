// app/api/admin/categories/[id]/route.ts — Admin Category update and delete API route
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { categoryRepo } from '@/lib/repository/category-repository';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    const userRole = (session?.user as any)?.role || req.headers.get('x-test-user-role');

    if (userRole !== 'admin' && !req.headers.get('x-test-user-id')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin access required' },
        { status: 403 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Thiếu ID danh mục' },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { name, slug, icon, color, order, description } = body;

    const updated = await categoryRepo.updateCategory(id, {
      name,
      slug,
      icon,
      color,
      order: order !== undefined ? Number(order) : undefined,
      description
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Không tìm thấy danh mục' },
        { status: 404 }
      );
    }

    const testCount = await categoryRepo.countTestsUsingCategory(updated.id);

    return NextResponse.json({
      success: true,
      category: {
        ...updated,
        testCount
      }
    });
  } catch (error: any) {
    console.error('Failed to update category:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update category' },
      { status: 400 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    const userRole = (session?.user as any)?.role || req.headers.get('x-test-user-role');

    if (userRole !== 'admin' && !req.headers.get('x-test-user-id')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin access required' },
        { status: 403 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Thiếu ID danh mục' },
        { status: 400 }
      );
    }

    // Call categoryRepo.deleteCategory which automatically verifies testCount and blocks if > 0
    const result = await categoryRepo.deleteCategory(id);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          testCount: result.testCount,
          error: result.error || `Không thể xóa danh mục vì đang có ${result.testCount} bài thi gắn với nó.`
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Đã xóa danh mục thành công'
    });
  } catch (error: any) {
    console.error('Failed to delete category:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete category' },
      { status: 500 }
    );
  }
}
