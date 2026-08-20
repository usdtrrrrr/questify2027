import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import Link from 'next/link';

export default async function EducatorPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    return (
      <div className="p-10 font-bold text-2xl text-[#1E1B4B]">
        Please sign in to view the Educator Dashboard.
      </div>
    );
  }

  const userId = (session.user as any).id;
  
  const client = await clientPromise;
  const db = client.db();
  
  const tests = await db.collection('tests').find({ createdBy: userId }).toArray();

  return (
    <div className="max-w-5xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-black text-[#1E1B4B] tracking-tight">Educator Dashboard</h1>
        <Link 
          href="/educator/tests/new"
          className="px-6 py-3 bg-[#4F46E5] text-white font-black rounded-xl hover:bg-[#4338CA] transition-colors shadow-sm"
        >
          Create New Test
        </Link>
      </div>
      
      {tests.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-gray-200 shadow-sm text-center">
          <div className="w-16 h-16 bg-[#EEF2FF] rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-[#4F46E5]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-[#1E1B4B] mb-2">No tests created yet</h2>
          <p className="text-gray-500 font-medium mb-6">Create your first test to start assessing students.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map(test => (
            <div key={test._id.toString()} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow flex flex-col h-full">
              <div className="mb-4">
                <span className="inline-block px-2 py-1 bg-[#EEF2FF] text-[#4F46E5] text-xs font-black uppercase tracking-wider rounded-md mb-3">
                  {test.category || 'Test'}
                </span>
                <h3 className="text-lg font-bold text-[#1E1B4B] mb-2 leading-tight">{test.title || 'Untitled Test'}</h3>
                <p className="text-gray-500 text-sm line-clamp-2">{test.description || 'No description provided.'}</p>
              </div>
              <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100">
                <span className="text-xs font-bold text-gray-400">
                  {test.difficulty || 'Standard'}
                </span>
                <Link 
                  href={`/educator/tests/${test._id}`}
                  className="text-sm font-bold text-[#4F46E5] hover:text-[#4338CA] transition-colors"
                >
                  Edit Test
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

