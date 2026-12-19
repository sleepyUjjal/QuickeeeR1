'use client';

import HeroStage from '@/components/hero/HeroStage';
import CatalogueGrid from '@/components/screens/CatalogueGrid';

export default function HomePage() {
  const scrollToCatalogue = () => {
    const el = document.getElementById('catalogue');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <HeroStage onOpenCatalogue={scrollToCatalogue} />
      <CatalogueGrid />
    </>
  );
}
