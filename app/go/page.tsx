import type { Metadata } from 'next';
import { GoGateway } from '@/components/GoGateway';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Đang chuyển hướng - Questify',
  description: 'Cổng điều hướng máy chủ Questify',
  robots: {
    index: false,
    follow: false,
  },
};

export default function GoPage() {
  return <GoGateway />;
}
