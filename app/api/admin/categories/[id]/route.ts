// app/api/admin/categories/[id]/route.ts — Admin Category update and delete API route
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/auth-guard';
import { categoryRepo } from '@/lib/repository/category-repository';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getRequestAuth(['admin'], req);
    if ('error' in auth) return auth.error;

    const { id } = await params;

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
    const auth = await getRequestAuth(['admin'], req);
    if ('error' in auth) return auth.error;

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Thiếu ID danh mục' },
        { status: 400 }
      );
    }

    const deleted = await categoryRepo.deleteCategory(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Không tìm thấy danh mục hoặc không thể xóa' },
        { status: 404 }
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
      { status: 400 }
    );
  }
}
