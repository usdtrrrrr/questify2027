// app/api/groups/[groupId]/details/route.ts — Comprehensive Cohort Analytics & Details API
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { connectToDatabase } from '@/lib/repository/db';
import { ObjectId } from 'mongodb';

export interface GroupMemberItem {
  email: string;
  name: string;
  username?: string;
  avatarInitials: string;
  lastLogin: string | null;
  totalAttempts: number;
  averageScore: number | null;
  status: string;
}

export interface GroupAssignedTestItem {
  testId: string;
  title: string;
  category: string;
  duration?: number;
  questionCount: number;
  passingThreshold: number;
  completedStudentsCount: number;
  totalStudents: number;
  completionRate: number;
  averageScore: number;
}

export interface GroupResultItem {
  id: string;
  testId: string;
  testTitle: string;
  studentEmail: string;
  studentName: string;
  score: number;
  maxScore: number;
  percentage: number;
  mode: string;
  submittedAt: string | Date;
  flagged: boolean;
  isPassed: boolean;
}

export interface NeedsAttentionData {
  neverLoggedIn: Array<{ email: string; name: string }>;
  noAttempts: Array<{ email: string; name: string }>;
  belowThreshold: Array<{
    resultId: string;
    studentEmail: string;
    studentName: string;
    testTitle: string;
    testId: string;
    percentage: number;
    threshold: number;
  }>;
  flagged: Array<{
    resultId: string;
    studentEmail: string;
    studentName: string;
    testTitle: string;
    testId: string;
    percentage: number;
    submittedAt: string | Date;
  }>;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const startTime = Date.now();
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const { groupId } = await params;
  const userId = auth.user.id;
  const userRole = auth.user.role;

  try {
    const { db } = await connectToDatabase();

    // 1. Fetch Group
    const groupFilter: any = /^[0-9a-fA-F]{24}$/.test(groupId)
      ? { $or: [{ _id: new ObjectId(groupId) }, { id: groupId }] }
      : { id: groupId };

    const group = await db.collection('groups').findOne(groupFilter);
    if (!group) {
      return NextResponse.json(
        { error: 'Group not found / Không tìm thấy nhóm' },
        { status: 404 }
      );
    }

    // Authorization: Admin or group creator
    if (
      userRole !== 'admin' &&
      String(group.educatorId) !== String(userId) &&
      String(group.createdBy) !== String(userId)
    ) {
      return NextResponse.json(
        { error: 'Forbidden / Bạn không có quyền truy cập nhóm này' },
        { status: 403 }
      );
    }

    const resolvedGroupId = group._id.toString();
    const studentEmails: string[] = Array.isArray(group.studentEmails)
      ? group.studentEmails.map((e: string) => String(e).trim().toLowerCase()).filter(Boolean)
      : [];

    // 2. Fetch User profiles for student emails in a single query
    const userDocs = studentEmails.length > 0
      ? await db.collection('users').find({ email: { $in: studentEmails } }).toArray()
      : [];

    const emailToUser = new Map<string, any>();
    const userIdToEmail = new Map<string, string>();
    const userIds: string[] = [];

    for (const u of userDocs) {
      const em = u.email ? u.email.toLowerCase() : '';
      if (em) {
        emailToUser.set(em, u);
        const uid = u._id.toString();
        userIdToEmail.set(uid, em);
        userIds.push(uid);
      }
    }

    // 3. Fetch all tests to map titles and find assigned tests
    const allTests = await db.collection('tests').find({}).toArray();
    const testMap = new Map<string, any>();
    const assignedTestsList: GroupAssignedTestItem[] = [];

    for (const t of allTests) {
      const tid = t.id || t._id.toString();
      testMap.set(tid, t);
      testMap.set(t._id.toString(), t);

      const allowedGroupIds: string[] = [
        ...(Array.isArray(t.allowedGroupIds) ? t.allowedGroupIds : []),
        ...(Array.isArray(t.allowedGroups) ? t.allowedGroups : [])
      ];

      const isAssigned = allowedGroupIds.includes(resolvedGroupId) || (group.id && allowedGroupIds.includes(group.id));

      if (isAssigned) {
        assignedTestsList.push({
          testId: tid,
          title: t.title || 'Untitled Test',
          category: t.category || 'General',
          duration: t.duration,
          questionCount: Array.isArray(t.questionIds) ? t.questionIds.length : 0,
          passingThreshold: Number(t.passing_threshold) || 70,
          completedStudentsCount: 0,
          totalStudents: studentEmails.length,
          completionRate: 0,
          averageScore: 0
        });
      }
    }

    // 4. Fetch Completed Results for this Group's Students
    const rawResults = (userIds.length > 0 || studentEmails.length > 0)
      ? await db.collection('results').find({
          isSeedData: { $ne: true },
          $or: [
            { userId: { $in: userIds } },
            { userEmail: { $in: studentEmails } }
          ]
        }).sort({ submittedAt: -1, _id: -1 }).toArray()
      : [];

    // Also fetch attempts to correlate latest activity & modes
    const rawAttempts = (userIds.length > 0 || studentEmails.length > 0)
      ? await db.collection('attempts').find({
          status: 'completed',
          isSeedData: { $ne: true },
          $or: [
            { userId: { $in: userIds } },
            { userEmail: { $in: studentEmails } }
          ]
        }).sort({ completedAt: -1 }).toArray()
      : [];

    // Map student email -> attempts & results
    const studentResultsMap = new Map<string, any[]>();
    const studentAttemptsMap = new Map<string, any[]>();

    for (const em of studentEmails) {
      studentResultsMap.set(em, []);
      studentAttemptsMap.set(em, []);
    }

    for (const r of rawResults) {
      const email = (r.userEmail || userIdToEmail.get(String(r.userId)) || '').toLowerCase();
      if (email && studentResultsMap.has(email)) {
        studentResultsMap.get(email)!.push(r);
      }
    }

    for (const a of rawAttempts) {
      const email = (a.userEmail || userIdToEmail.get(String(a.userId)) || '').toLowerCase();
      if (email && studentAttemptsMap.has(email)) {
        studentAttemptsMap.get(email)!.push(a);
      }
    }

    // 5. Build Tab 1: Members Data
    const membersList: GroupMemberItem[] = studentEmails.map((email) => {
      const u = emailToUser.get(email);
      const studentResults = studentResultsMap.get(email) || [];
      const studentAttempts = studentAttemptsMap.get(email) || [];

      const name = u?.displayName || u?.username || email.split('@')[0];
      const avatarInitials = u?.avatarInitials || (name ? name.substring(0, 2).toUpperCase() : 'HS');

      // Latest activity or login date
      let lastLoginDate: string | null = null;
      if (u?.lastLogin) {
        lastLoginDate = new Date(u.lastLogin).toISOString();
      } else if (studentAttempts.length > 0 && (studentAttempts[0].completedAt || studentAttempts[0].startedAt)) {
        lastLoginDate = new Date(studentAttempts[0].completedAt || studentAttempts[0].startedAt).toISOString();
      } else if (studentResults.length > 0 && studentResults[0].submittedAt) {
        lastLoginDate = new Date(studentResults[0].submittedAt).toISOString();
      }

      // Average score for this member across completed tests
      let memberScoreSum = 0;
      let memberScoreCount = 0;
      for (const r of studentResults) {
        const max = Number(r.maxPossibleScore) || 0;
        const score = Number(r.totalScore) || 0;
        const pct = max > 0 ? (score / max) * 100 : (typeof r.percentage === 'number' ? r.percentage : 0);
        memberScoreSum += pct;
        memberScoreCount++;
      }

      const averageScore = memberScoreCount > 0
        ? Math.round((memberScoreSum / memberScoreCount) * 10) / 10
        : null;

      return {
        email,
        name,
        username: u?.username,
        avatarInitials,
        lastLogin: lastLoginDate,
        totalAttempts: studentAttempts.length || studentResults.length,
        averageScore,
        status: u?.status || 'active'
      };
    });

    // 6. Build Tab 2: Assigned Tests Metrics
    for (const assigned of assignedTestsList) {
      const matchingResults = rawResults.filter((r) => {
        const rid = r.testId || r.levelId;
        return rid === assigned.testId;
      });

      const completedStudentsSet = new Set<string>();
      let scoreSum = 0;
      let scoreCount = 0;

      for (const r of matchingResults) {
        const email = (r.userEmail || userIdToEmail.get(String(r.userId)) || '').toLowerCase();
        if (email && studentEmails.includes(email)) {
          completedStudentsSet.add(email);
          const max = Number(r.maxPossibleScore) || 0;
          const score = Number(r.totalScore) || 0;
          const pct = max > 0 ? (score / max) * 100 : (typeof r.percentage === 'number' ? r.percentage : 0);
          scoreSum += pct;
          scoreCount++;
        }
      }

      assigned.completedStudentsCount = completedStudentsSet.size;
      assigned.completionRate = studentEmails.length > 0
        ? Math.round((completedStudentsSet.size / studentEmails.length) * 100)
        : 0;
      assigned.averageScore = scoreCount > 0 ? Math.round((scoreSum / scoreCount) * 10) / 10 : 0;
    }

    // 7. Build Tab 3: Detailed Results List
    const resultsList: GroupResultItem[] = rawResults.map((r) => {
      const tid = r.testId || r.levelId;
      const testDoc = testMap.get(tid);
      const email = (r.userEmail || userIdToEmail.get(String(r.userId)) || 'unknown@school.edu').toLowerCase();
      const u = emailToUser.get(email);
      const studentName = u?.displayName || u?.username || email.split('@')[0];

      const max = Number(r.maxPossibleScore) || 0;
      const score = Number(r.totalScore) || 0;
      const pct = max > 0 ? Math.round((score / max) * 100) : (typeof r.percentage === 'number' ? Math.round(r.percentage) : 0);
      const threshold = Number(testDoc?.passing_threshold) || 70;

      return {
        id: r._id.toString(),
        testId: tid,
        testTitle: testDoc?.title || tid,
        studentEmail: email,
        studentName,
        score,
        maxScore: max,
        percentage: pct,
        mode: r.mode || 'test',
        submittedAt: r.submittedAt || r._id.getTimestamp(),
        flagged: Boolean(r.flagged),
        isPassed: pct >= threshold
      };
    });

    // 8. Build "Needs Attention" (Cần chú ý)
    const neverLoggedIn: Array<{ email: string; name: string }> = [];
    const noAttempts: Array<{ email: string; name: string }> = [];
    const belowThreshold: NeedsAttentionData['belowThreshold'] = [];
    const flaggedList: NeedsAttentionData['flagged'] = [];

    for (const member of membersList) {
      if (!member.lastLogin) {
        neverLoggedIn.push({ email: member.email, name: member.name });
      }
      if (member.totalAttempts === 0) {
        noAttempts.push({ email: member.email, name: member.name });
      }
    }

    for (const res of resultsList) {
      const testDoc = testMap.get(res.testId);
      const threshold = Number(testDoc?.passing_threshold) || 70;
      if (res.percentage < threshold) {
        belowThreshold.push({
          resultId: res.id,
          studentEmail: res.studentEmail,
          studentName: res.studentName,
          testTitle: res.testTitle,
          testId: res.testId,
          percentage: res.percentage,
          threshold
        });
      }
      if (res.flagged) {
        flaggedList.push({
          resultId: res.id,
          studentEmail: res.studentEmail,
          studentName: res.studentName,
          testTitle: res.testTitle,
          testId: res.testId,
          percentage: res.percentage,
          submittedAt: res.submittedAt
        });
      }
    }

    // 9. Available tests list for assignment modal
    const availableTests = allTests.map((t) => {
      const tid = t.id || t._id.toString();
      const allowedGroupIds: string[] = [
        ...(Array.isArray(t.allowedGroupIds) ? t.allowedGroupIds : []),
        ...(Array.isArray(t.allowedGroups) ? t.allowedGroups : [])
      ];
      const isAssigned = allowedGroupIds.includes(resolvedGroupId) || (group.id && allowedGroupIds.includes(group.id));

      return {
        testId: tid,
        title: t.title || 'Untitled Test',
        category: t.category || 'General',
        questionCount: Array.isArray(t.questionIds) ? t.questionIds.length : 0,
        isPublished: Boolean(t.is_published),
        isAssigned
      };
    });

    return NextResponse.json({
      success: true,
      group: {
        id: resolvedGroupId,
        _id: resolvedGroupId,
        name: group.name,
        description: group.description || '',
        schoolName: group.schoolName || '',
        gradeLevel: group.gradeLevel || '',
        studentCount: studentEmails.length,
        studentEmails
      },
      members: membersList,
      assignedTests: assignedTestsList,
      results: resultsList,
      needsAttention: {
        neverLoggedIn,
        noAttempts,
        belowThreshold,
        flagged: flaggedList
      },
      availableTests,
      responseTimeMs: Date.now() - startTime
    });
  } catch (error: any) {
    console.error(`GET /api/groups/${groupId}/details Error:`, error);
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch group details and analytics' },
      { status: 500 }
    );
  }
}
