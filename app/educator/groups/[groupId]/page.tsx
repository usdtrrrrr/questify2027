'use client';

import { use } from 'react';
import { GroupDetailsView } from '@/components/groups/GroupDetailsView';

export default function EducatorGroupDetailPage({
  params
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = use(params);
  return <GroupDetailsView groupId={groupId} isAdmin={false} />;
}
