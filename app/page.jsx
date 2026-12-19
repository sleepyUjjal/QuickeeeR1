'use client';

import { useRouter } from 'next/navigation';
import HeroStage from '@/components/hero/HeroStage';

export default function HomePage() {
  const router = useRouter();

  return <HeroStage onOpenCatalogue={() => router.push('/catalogue')} />;
}
