import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { Users, FileText, HelpCircle, Activity } from 'lucide-react';
import { redirect } from 'next/navigation';

export default async function AdminOverviewPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'admin') {
    redirect('/');
  }

  const client = await clientPromise;
  const db = client.db();

  const [
    rolesAggregation,
    totalTests,
    totalQuestions,
    totalSubmissions
  ] = await Promise.all([
    db.collection('users').aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } }
    ]).toArray(),
    db.collection('tests').countDocuments(),
    db.collection('questions').countDocuments(),
    db.collection('results').countDocuments()
  ]);

  const roleCounts = rolesAggregation.reduce((acc, curr) => {
    const role = curr._id || 'user';
    acc[role] = curr.count;
    return acc;
  }, {} as Record<string, number>);

  const totalUsers = Object.values(roleCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Users" 
          value={totalUsers} 
          icon={<Users className="w-6 h-6 text-[#4F46E5]" />} 
        />
        <StatCard 
          title="Total Tests" 
          value={totalTests} 
          icon={<FileText className="w-6 h-6 text-[#10B981]" />} 
        />
        <StatCard 
          title="Total Questions" 
          value={totalQuestions} 
          icon={<HelpCircle className="w-6 h-6 text-[#F59E0B]" />} 
        />
        <StatCard 
          title="Quiz Submissions" 
          value={totalSubmissions} 
          icon={<Activity className="w-6 h-6 text-[#EF4444]" />} 
        />
      </div>

      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm max-w-md">
        <h2 className="text-xl font-bold text-[#1E1B4B] mb-6">User Roles Breakdown</h2>
        <div className="space-y-4">
          {Object.entries(roleCounts).map(([role, count]) => (
            <div key={role} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <span className="text-sm font-bold text-gray-700 capitalize">{role}s</span>
              <span className="text-sm font-black text-[#1E1B4B] bg-[#EEF2FF] px-3 py-1 rounded-lg">
                {count}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string, value: number, icon: React.ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
      <div className="p-4 bg-gray-50 rounded-xl">
        {icon}
      </div>
      <div>
        <p className="text-sm font-bold text-gray-500">{title}</p>
        <p className="text-2xl font-black text-[#1E1B4B]">{value}</p>
      </div>
    </div>
  );
}
