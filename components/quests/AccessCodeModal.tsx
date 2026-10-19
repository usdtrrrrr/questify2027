// components/quests/AccessCodeModal.tsx — ModalShell wrapper for entering test access codes with rate-limit support
'use client';

import React from 'react';
import { KeyRound } from 'lucide-react';
import { ModalShell } from '@/components/shared/ModalShell';
import { AccessCodeInput } from '@/components/quests/AccessCodeInput';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface AccessCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (testId: string, code: string) => void;
}

export function AccessCodeModal({
  isOpen,
  onClose,
  onSuccess
}: AccessCodeModalProps): React.ReactElement {
  const { t } = useLanguage();

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      icon={<KeyRound className="w-5 h-5" />}
      title={t('quests.enterAccessCodeModalTitle')}
      description={t('quests.enterAccessCodeModalDesc')}
    >
      <div className="py-1" id="quests-access-code-modal">
        <AccessCodeInput onSuccess={onSuccess} />
      </div>
    </ModalShell>
  );
}
