import { Database } from 'lucide-react';

export function AdminSystemHealthCard() {
  return (
    <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <Database className="w-4 h-4 text-emerald-600" />
        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">System & Storage Status</h3>
      </div>
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between py-1.5 border-b border-gray-100">
          <span className="text-gray-500">Database Engine</span>
          <span className="font-bold text-emerald-700 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            MongoDB Connected
          </span>
        </div>
        <div className="flex items-center justify-between py-1.5 border-b border-gray-100">
          <span className="text-gray-500">Grading Engine</span>
          <span className="font-bold text-gray-800">Auto-evaluation Active</span>
        </div>
        <div className="flex items-center justify-between py-1.5">
          <span className="text-gray-500">Access Control</span>
          <span className="font-bold text-indigo-600">Strict RBAC Enabled</span>
        </div>
      </div>
    </div>
  );
}
