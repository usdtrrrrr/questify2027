// app/api/admin/users/bulk/route.ts — Bulk student account creation with max 10 rows limit and per-row status reporting
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { userRepo } from '@/lib/repository/user-repository';
import { groupRepo } from '@/lib/repository';
import bcrypt from 'bcryptjs';
import type {
  BulkCreateRequest,
  BulkCreateResponse,
  BulkStudentResultItem
} from '@/lib/types/bulk-user';

export async function POST(req: NextRequest) {
  const auth = await requireAuth(['admin', 'educator'], req as any);
  if ('error' in auth) return auth.error;

  try {
    const body: BulkCreateRequest = await req.json();
    const rawStudents = Array.isArray(body?.students) ? body.students : [];
    const groupId = body?.groupId ? String(body.groupId).trim() : '';

    if (rawStudents.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'List of students is required / Danh sách học sinh là bắt buộc.',
          createdCount: 0,
          errorCount: 0,
          results: []
        },
        { status: 400 }
      );
    }

    // Strict batch limit: max 10 rows per request
    if (rawStudents.length > 10) {
      return NextResponse.json(
        {
          success: false,
          error: 'Maximum 10 students allowed per request / Mỗi yêu cầu chỉ được tối đa 10 học sinh.',
          createdCount: 0,
          errorCount: rawStudents.length,
          results: []
        },
        { status: 400 }
      );
    }

    let schoolName = (body?.schoolName || '').trim();
    let gradeLevel = (body?.gradeLevel || '').trim();

    if (groupId) {
      try {
        const group = await groupRepo.getGroupById(groupId);
        if (group) {
          if (!schoolName && group.schoolName) schoolName = group.schoolName;
          if (!gradeLevel && group.gradeLevel) gradeLevel = group.gradeLevel;
        }
      } catch (err) {
        console.error('Failed to lookup group metadata:', err);
      }
    }

    const results: BulkStudentResultItem[] = [];
    const allocatedUsernames = new Set<string>();
    const createdEmails: string[] = [];

    for (const raw of rawStudents) {
      const cleanName = (typeof raw === 'string' ? raw : (raw?.displayName || ''))
        .replace(/\s+/g, ' ')
        .trim();

      if (!cleanName) {
        results.push({
          id: raw?.id,
          displayName: '',
          username: '',
          success: false,
          error: 'Họ và tên không được để trống / Name is required'
        });
        continue;
      }

      const providedUsername = raw?.username
        ? String(raw.username)
            .trim()
            .toLowerCase()
            .replace(/^@/, '')
            .replace(/[^a-z0-9_-]/g, '')
        : '';

      let candidateUsername = providedUsername;

      if (providedUsername) {
        // Explicit username provided: verify uniqueness against DB and current batch
        const isTaken = await userRepo.isUsernameTaken(providedUsername);
        if (isTaken || allocatedUsernames.has(providedUsername)) {
          results.push({
            id: raw?.id,
            displayName: cleanName,
            username: providedUsername,
            success: false,
            error: 'Username already taken / Tên đăng nhập đã tồn tại.'
          });
          continue;
        }
      } else {
        // Auto-generate candidate username from normalized display name
        candidateUsername = await userRepo.suggestUniqueUsername(cleanName);
        let baseUsername = candidateUsername;
        let counter = 1;
        while (
          allocatedUsernames.has(candidateUsername) ||
          (await userRepo.isUsernameTaken(candidateUsername))
        ) {
          candidateUsername = `${baseUsername}${counter}`;
          counter++;
        }
      }

      allocatedUsernames.add(candidateUsername);

      const rawPassword =
        raw?.password && String(raw.password).trim()
          ? String(raw.password).trim()
          : `${candidateUsername}@123`;

      const rawLoginCode =
        raw?.loginCode && /^[a-zA-Z0-9]{6}$/.test(String(raw.loginCode).trim())
          ? String(raw.loginCode).trim().toUpperCase()
          : undefined;

      const email = `${candidateUsername}@school.edu`;

      try {
        const passwordHash = await bcrypt.hash(rawPassword, 10);

        const created = await userRepo.create({
          displayName: cleanName,
          username: candidateUsername,
          email,
          passwordHash,
          loginCode: rawLoginCode,
          role: 'user',
          status: 'active',
          schoolName,
          gradeLevel
        });

        createdEmails.push(email);
        results.push({
          id: raw?.id,
          _id: created._id,
          displayName: cleanName,
          username: candidateUsername,
          password: rawPassword,
          loginCode: created.loginCode,
          email,
          schoolName,
          gradeLevel,
          success: true
        });
      } catch (createErr: any) {
        console.error(`Failed to create student user '${candidateUsername}':`, createErr);
        results.push({
          id: raw?.id,
          displayName: cleanName,
          username: candidateUsername,
          success: false,
          error: createErr?.message || 'Không thể tạo tài khoản người dùng'
        });
      }
    }

    // Auto-link successfully created users to cohort/group if groupId provided
    if (groupId && createdEmails.length > 0) {
      try {
        await groupRepo.addStudentsToGroup(groupId, createdEmails);
      } catch (grpErr) {
        console.error('Failed to link bulk created students to group:', grpErr);
      }
    }

    const createdCount = results.filter((r) => r.success).length;
    const errorCount = results.filter((r) => !r.success).length;

    const responsePayload: BulkCreateResponse = {
      success: createdCount > 0,
      results,
      createdCount,
      errorCount
    };

    return NextResponse.json(responsePayload, { status: 200 });
  } catch (error: any) {
    console.error('Bulk create users error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Internal server error',
        createdCount: 0,
        errorCount: 0,
        results: []
      },
      { status: 500 }
    );
  }
}
