'use client';

import React from 'react';
import { GroupsManager } from '@/components/shared/GroupsManager';

export default function AdminGroupsPage() {
  return <GroupsManager isAdmin={true} />;
}
