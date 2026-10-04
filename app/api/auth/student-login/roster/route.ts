// app/api/auth/student-login/roster/route.ts — Public roster endpoint for student quick PIN login flow
import { NextRequest, NextResponse } from 'next/server';
import { userRepo } from '@/lib/repository/user-repository';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action') || 'schools';
    const schoolName = searchParams.get('schoolName') || '';
    const groupId = searchParams.get('groupId') || '';

    if (action === 'schools' || (!schoolName && !groupId)) {
      const schools = await userRepo.listSchoolsWithClasses();
      return NextResponse.json({ success: true, schools });
    }

    if (action === 'classes' && schoolName) {
      const classes = await userRepo.getClassesBySchool(schoolName);
      return NextResponse.json({ success: true, classes });
    }

    if (action === 'students' && groupId) {
      const students = await userRepo.getStudentsByClass(groupId);
      return NextResponse.json({ success: true, students });
    }

    return NextResponse.json({ error: 'Invalid query parameters' }, { status: 400 });
  } catch (error: any) {
    console.error('Student login roster error:', error);
    return NextResponse.json({ error: error.message || 'Internal error' }, { status: 500 });
  }
}
