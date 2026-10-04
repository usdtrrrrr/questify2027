'use client';

import { useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { UserMetricBar } from '@/components/admin/users/UserMetricBar';
import { UserTable } from '@/components/admin/users/UserTable';
import { DeleteUserModal } from '@/components/admin/users/DeleteUserModal';
import { SelfDemoteModal } from '@/components/admin/users/SelfDemoteModal';
import { CreateUserModal } from '@/components/admin/users/CreateUserModal';
import { BulkCreateUsersModal } from '@/components/admin/users/BulkCreateUsersModal';
import { EditUserModal } from '@/components/admin/users/EditUserModal';
import { useAdminUsers } from '@/hooks/useAdminUsers';

export default function AdminUsersPage() {
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const {
    users,
    totalCount,
    searchTerm,
    setSearchTerm,
    selectedRole,
    setSelectedRole,
    selectedStatus,
    setSelectedStatus,
    page,
    setPage,
    totalPages,
    loading,
    actionLoading,
    isCreateModalOpen,
    setIsCreateModalOpen,
    userToEdit,
    setUserToEdit,
    userToDelete,
    setUserToDelete,
    isDeleting,
    selfDemoteTarget,
    setSelfDemoteTarget,
    feedback,
    setFeedback,
    refetch,
    handleUserCreated,
    handleUserUpdated,
    handleRoleSelect,
    executeRoleChange,
    handleStatusSelect,
    confirmDeleteClick,
    executeDeleteUser,
    currentUserId
  } = useAdminUsers();

  return (
    <div className="space-y-6">
      {/* Overview Metric Bar */}
      <UserMetricBar
        totalCount={totalCount}
        selectedRole={selectedRole}
        onSelectRole={(role) => {
          setSelectedRole(role);
          setPage(1);
        }}
      />

      {/* Feedback Toast Notification */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm font-semibold flex items-center justify-between border shadow-xs transition-all duration-200 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Table Card */}
      <UserTable
        users={users}
        totalCount={totalCount}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedRole={selectedRole}
        onRoleFilterChange={(role) => {
          setSelectedRole(role);
          setPage(1);
        }}
        selectedStatus={selectedStatus}
        onStatusFilterChange={(status) => {
          setSelectedStatus(status);
          setPage(1);
        }}
        currentUserId={currentUserId}
        actionLoading={actionLoading}
        onRoleSelect={handleRoleSelect}
        onStatusSelect={handleStatusSelect}
        onDeleteClick={confirmDeleteClick}
        onEditClick={setUserToEdit}
        onCreateUserClick={() => setIsCreateModalOpen(true)}
        onBulkCreateClick={() => setIsBulkModalOpen(true)}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      {/* Create User Modal */}
      <CreateUserModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onUserCreated={handleUserCreated}
      />

      {/* Bulk Create Users Modal */}
      <BulkCreateUsersModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        onUsersCreated={(msg) => {
          setFeedback({ type: 'success', message: msg });
          refetch();
        }}
      />

      {/* Edit User Modal */}
      {userToEdit && (
        <EditUserModal
          key={userToEdit._id}
          user={userToEdit}
          currentUserId={currentUserId}
          onClose={() => setUserToEdit(null)}
          onUserUpdated={handleUserUpdated}
        />
      )}

      {/* Delete User Modal */}
      <DeleteUserModal
        userToDelete={userToDelete}
        isDeleting={isDeleting}
        onClose={() => setUserToDelete(null)}
        onConfirm={executeDeleteUser}
      />

      {/* Self-Demotion Warning Modal */}
      <SelfDemoteModal
        selfDemoteTarget={selfDemoteTarget}
        actionLoading={!!actionLoading}
        onCancel={() => {
          setSelfDemoteTarget(null);
          refetch();
        }}
        onConfirm={() => {
          if (selfDemoteTarget) {
            executeRoleChange(selfDemoteTarget.userId, selfDemoteTarget.newRole);
          }
        }}
      />
    </div>
  );
}
