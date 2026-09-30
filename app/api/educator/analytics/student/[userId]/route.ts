// app/api/educator/analytics/student/[userId]/route.ts — Educator-only student analytics endpoint with group access control
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { getStudentAnalytics } from '@/lib/analytics/student-analytics';
import { groupRepo, userRepo } from '@/lib/repository';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    const educatorId = (session?.user as any)?.id || session?.user?.email;

    if (!session || (role !== 'educator' && role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized. Educator access required.' }, { status: 403 });
    }

    const { userId } = await params;
    if (!userId || !userId.trim()) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const targetUserId = userId.trim();
    const studentUser = await userRepo.getUserById(targetUserId);
    const studentEmail = studentUser?.email?.toLowerCase();

    // If role is educator (not admin), check if educator manages a group containing this student
    if (role === 'educator') {
      const educatorGroups = await groupRepo.getGroupsByEducator(String(educatorId));
      const hasStudentInGroup = educatorGroups.some(g => {
        const memberEmails = (g.studentEmails || []).map(e => e.toLowerCase());
        return (
          (studentEmail && memberEmails.includes(studentEmail)) ||
          memberEmails.includes(targetUserId.toLowerCase())
        );
      });

      if (!hasStudentInGroup) {
        return NextResponse.json(
          { error: 'Forbidden. Student is not enrolled in any of your active classes/groups.' },
          { status: 403 }
        );
      }
    }

    const analytics = await getStudentAnalytics(targetUserId);
    if (!analytics) {
      return NextResponse.json({ error: 'Student analytics data not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, ...analytics });
  } catch (err: any) {
    console.error('Error fetching student analytics:', err);
    return NextResponse.json({ error: err.message || 'Failed to fetch student analytics' }, { status: 500 });
  }
}
