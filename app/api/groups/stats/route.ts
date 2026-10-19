// app/api/groups/stats/route.ts — Group cohort statistics with MongoDB aggregation
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { connectToDatabase } from '@/lib/repository/db';
import { ObjectId } from 'mongodb';

export interface GroupSummaryStats {
  groupId: string;
  groupName: string;
  schoolName?: string;
  gradeLevel?: string;
  totalMembers: number;
  studentsCompleted: number;
  averageScore: number;
  attemptsLast7Days: number;
  neverLoggedInCount: number;
  flaggedCount: number;
}

export async function GET(req: NextRequest) {
  const startTime = Date.now();
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;
  const userRole = auth.user.role;

  try {
    const { searchParams } = new URL(req.url);
    const targetGroupId = searchParams.get('groupId');
    const { db } = await connectToDatabase();

    // 1. Fetch eligible groups based on role
    const groupQuery: any = {};
    if (userRole !== 'admin') {
      const uidStr = String(userId || '');
      const orClauses: any[] = [{ educatorId: uidStr }, { createdBy: uidStr }];
      if (uidStr && ObjectId.isValid(uidStr) && uidStr.length === 24) {
        orClauses.push({ educatorId: new ObjectId(uidStr) }, { createdBy: new ObjectId(uidStr) });
      }
      groupQuery.$or = orClauses;
    }

    if (targetGroupId) {
      if (ObjectId.isValid(targetGroupId) && targetGroupId.length === 24) {
        groupQuery._id = new ObjectId(targetGroupId);
      } else {
        groupQuery.id = targetGroupId;
      }
    }

    const groups = await db.collection('groups').find(groupQuery).toArray();

    if (groups.length === 0) {
      return NextResponse.json({
        success: true,
        groups: [],
        responseTimeMs: Date.now() - startTime
      });
    }

    // 2. Aggregate all student emails across all returned groups
    const emailToGroupMap = new Map<string, Set<string>>();
    const allEmailsSet = new Set<string>();

    for (const g of groups) {
      const gid = g._id.toString();
      const emails: string[] = Array.isArray(g.studentEmails) ? g.studentEmails : [];
      for (const rawEmail of emails) {
        const clean = String(rawEmail).trim().toLowerCase();
        if (clean) {
          allEmailsSet.add(clean);
          if (!emailToGroupMap.has(clean)) {
            emailToGroupMap.set(clean, new Set());
          }
          emailToGroupMap.get(clean)!.add(gid);
        }
      }
    }

    const allEmails = Array.from(allEmailsSet);

    // 3. User Lookup Aggregation (single query for all students)
    const matchedUsers = allEmails.length > 0
      ? await db.collection('users').aggregate([
          { $match: { email: { $in: allEmails } } },
          {
            $project: {
              email: { $toLower: '$email' },
              lastLogin: 1,
              lastActive: 1,
              createdAt: 1,
              displayName: 1,
              username: 1
            }
          }
        ]).toArray()
      : [];

    const emailToUser = new Map<string, any>();
    const userIdToEmail = new Map<string, string>();
    const userIds: string[] = [];

    for (const u of matchedUsers) {
      const em = u.email ? u.email.toLowerCase() : '';
      if (em) {
        emailToUser.set(em, u);
        const uid = u._id.toString();
        userIdToEmail.set(uid, em);
        userIds.push(uid);
      }
    }

    // 4. Completed Attempts & Results Aggregation (Single pass)
    // Filter out isSeedData: true, only consider real data
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const completedAttempts = (userIds.length > 0 || allEmails.length > 0)
      ? await db.collection('attempts').aggregate([
          {
            $match: {
              status: 'completed',
              isSeedData: { $ne: true },
              $or: [
                { userId: { $in: userIds } },
                { userEmail: { $in: allEmails } }
              ]
            }
          },
          {
            $project: {
              userId: { $toString: '$userId' },
              userEmail: { $toLower: '$userEmail' },
              completedAt: 1,
              startedAt: 1,
              flagged: 1
            }
          }
        ]).toArray()
      : [];

    const completedResults = (userIds.length > 0 || allEmails.length > 0)
      ? await db.collection('results').aggregate([
          {
            $match: {
              isSeedData: { $ne: true },
              $or: [
                { userId: { $in: userIds } },
                { userEmail: { $in: allEmails } }
              ]
            }
          },
          {
            $project: {
              userId: { $toString: '$userId' },
              userEmail: { $toLower: '$userEmail' },
              totalScore: 1,
              maxPossibleScore: 1,
              percentage: 1,
              submittedAt: 1,
              flagged: 1
            }
          }
        ]).toArray()
      : [];

    // 5. Build Aggregated Stats per Group
    const groupStatsList: GroupSummaryStats[] = groups.map((g) => {
      const gid = g._id.toString();
      const gEmails = new Set(
        (Array.isArray(g.studentEmails) ? g.studentEmails : []).map((e: string) =>
          String(e).trim().toLowerCase()
        )
      );

      const gUserIds = new Set<string>();
      for (const e of gEmails) {
        const u = emailToUser.get(e);
        if (u) gUserIds.add(u._id.toString());
      }

      // Filter attempts belonging to this group's students
      const gAttempts = completedAttempts.filter((a) =>
        (a.userId && gUserIds.has(a.userId)) || (a.userEmail && gEmails.has(a.userEmail))
      );

      // Filter results belonging to this group's students
      const gResults = completedResults.filter((r) =>
        (r.userId && gUserIds.has(r.userId)) || (r.userEmail && gEmails.has(r.userEmail))
      );

      // Count distinct students who completed at least one attempt
      const completedStudentsSet = new Set<string>();
      for (const a of gAttempts) {
        const email = a.userEmail || userIdToEmail.get(a.userId);
        if (email) completedStudentsSet.add(email);
        else if (a.userId) completedStudentsSet.add(a.userId);
      }
      for (const r of gResults) {
        const email = r.userEmail || userIdToEmail.get(r.userId);
        if (email) completedStudentsSet.add(email);
        else if (r.userId) completedStudentsSet.add(r.userId);
      }

      // Calculate Average Score (%)
      let totalPct = 0;
      let scoreCount = 0;
      let flaggedCount = 0;

      for (const r of gResults) {
        if (r.flagged) flaggedCount++;
        const max = Number(r.maxPossibleScore) || 0;
        const score = Number(r.totalScore) || 0;
        const pct =
          max > 0
            ? (score / max) * 100
            : typeof r.percentage === 'number'
            ? r.percentage
            : 0;
        totalPct += pct;
        scoreCount++;
      }

      // Also tally any flagged attempts
      for (const a of gAttempts) {
        if (a.flagged) flaggedCount++;
      }

      const averageScore = scoreCount > 0 ? Math.round((totalPct / scoreCount) * 10) / 10 : 0;

      // Attempts in the last 7 days
      const attemptsLast7Days = gAttempts.filter((a) => {
        const d = new Date(a.completedAt || a.startedAt);
        return d >= sevenDaysAgo;
      }).length;

      // Never logged in: students with no lastLogin, no lastActive, and no attempt history
      let neverLoggedInCount = 0;
      for (const e of gEmails) {
        const u = emailToUser.get(e);
        const hasCompleted = completedStudentsSet.has(e);
        const hasLogin = u && (u.lastLogin || u.lastActive);
        if (!hasLogin && !hasCompleted) {
          neverLoggedInCount++;
        }
      }

      return {
        groupId: gid,
        groupName: g.name || 'Unnamed Cohort',
        schoolName: g.schoolName || '',
        gradeLevel: g.gradeLevel || '',
        totalMembers: gEmails.size,
        studentsCompleted: completedStudentsSet.size,
        averageScore,
        attemptsLast7Days,
        neverLoggedInCount,
        flaggedCount
      };
    });

    const responseTimeMs = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      groups: groupStatsList,
      responseTimeMs
    });
  } catch (error: any) {
    console.error('GET /api/groups/stats Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to calculate group statistics' },
      { status: 500 }
    );
  }
}
