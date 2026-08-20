import AdminNav from './AdminNav';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-6xl mx-auto w-full p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-[#1E1B4B] tracking-tight">Admin Control Panel</h1>
        <p className="text-gray-500 mt-1 font-medium">Manage platform resources, users, and content.</p>
      </div>
      <AdminNav />
      <div>
        {children}
      </div>
    </div>
  );
}
