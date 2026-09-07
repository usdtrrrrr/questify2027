import Link from 'next/link';
import AdminNav from './AdminNav';
import { Plus, Users, HelpCircle, Activity } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-6xl mx-auto w-full p-6 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-black text-[#1E1B4B] tracking-tight">Admin Control Panel</h1>
          <p className="text-gray-500 mt-1 text-sm font-medium">Manage platform resources, tests, questions, results, and user permissions.</p>
        </div>
        <div className="flex items-center flex-wrap gap-2.5 shrink-0">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-colors shadow-2xs"
          >
            <Users className="w-3.5 h-3.5 text-gray-500" />
            Manage Users
          </Link>
          <Link
            href="/admin/results"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-colors shadow-2xs"
          >
            <Activity className="w-3.5 h-3.5 text-gray-500" />
            Manage Results
          </Link>
          <Link
            href="/admin/questions"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-colors shadow-2xs"
          >
            <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
            + Add Question
          </Link>
          <Link
            href="/educator/tests/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#4F46E5] rounded-xl hover:bg-[#4338CA] transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            + Create Test
          </Link>
        </div>
      </div>
      <AdminNav />
      <div>
        {children}
      </div>
    </div>
  );
}
