// app/api/admin/users/bulk/route.ts — Bulk user creation with auto username, password, loginCode, group assignment, and CSV export payload
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { userRepo } from '@/lib/repository/user-repository';
import { groupRepo } from '@/lib/repository';
import bcrypt from 'bcryptjs';

export async function POST(req: NextRequest) {
  const auth = await requireAuth(['admin', 'educator'], req as any);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const rawUsers = Array.isArray(body?.users) ? body.users : [];
    const groupId = body?.groupId ? String(body.groupId).trim() : '';

    if (rawUsers.length === 0) {
      return NextResponse.json(
        { error: 'List of users is required / Danh sách học sinh là bắt buộc.' },
        { status: 400 }
      );
    }

    let schoolName = (body?.schoolName || '').trim();
    let gradeLevel = (body?.gradeLevel || '').trim();

    if (groupId) {
      const group = await groupRepo.getGroupById(groupId);
      if (group) {
        if (!schoolName && group.schoolName) schoolName = group.schoolName;
        if (!gradeLevel && group.gradeLevel) gradeLevel = group.gradeLevel;
      }
    }

    const createdUsers: Array<{
      _id: string;
      displayName: string;
      username: string;
      password: string;
      loginCode: string;
      email: string;
      schoolName: string;
      gradeLevel: string;
    }> = [];

    const allocatedUsernames = new Set<string>();
    const createdEmails: string[] = [];

    for (const raw of rawUsers) {
      const displayName = typeof raw === 'string' ? raw.trim() : (raw.displayName || '').trim();
      if (!displayName) continue;

      let candidateUsername = raw.username
        ? String(raw.username).trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_-]/g, '')
        : '';

      if (!candidateUsername) {
        candidateUsername = await userRepo.suggestUniqueUsername(displayName);
      }

      // Ensure uniqueness within the current batch
      let baseUsername = candidateUsername;
      let counter = 1;
      while (allocatedUsernames.has(candidateUsername) || (await userRepo.isUsernameTaken(candidateUsername))) {
        candidateUsername = `${baseUsername}${counter}`;
        counter++;
      }
      allocatedUsernames.add(candidateUsername);

      const rawPassword = raw.password && String(raw.password).trim()
        ? String(raw.password).trim()
        : `${candidateUsername}@123`;

      const rawLoginCode = raw.loginCode && /^[a-zA-Z0-9]{6}$/.test(String(raw.loginCode).trim())
        ? String(raw.loginCode).trim().toUpperCase()
        : undefined;

      const email = `${candidateUsername}@school.edu`;
      const passwordHash = await bcrypt.hash(rawPassword, 10);

      const created = await userRepo.create({
        displayName,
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
      createdUsers.push({
        _id: created._id,
        displayName,
        username: candidateUsername,
        password: rawPassword,
        loginCode: created.loginCode,
        email,
        schoolName,
        gradeLevel
      });
    }

    // Auto-link to cohort/group if groupId provided
    if (groupId && createdEmails.length > 0) {
      try {
        await groupRepo.addStudentsToGroup(groupId, createdEmails);
      } catch (grpErr) {
        console.error('Failed to link bulk created students to group:', grpErr);
      }
    }

    return NextResponse.json({
      success: true,
      count: createdUsers.length,
      users: createdUsers
    });
  } catch (error: any) {
    console.error('Bulk create users error:', error);
    return NextResponse.json({ error: error.message || 'Internal error' }, { status: 500 });
  }
}
