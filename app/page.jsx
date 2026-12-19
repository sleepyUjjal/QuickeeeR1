'use client';

import HeroStage from '@/components/hero/HeroStage';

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
      <section
        id="catalogue"
        style={{
          maxWidth: 1360,
          margin: '0 auto',
          padding: '48px 20px 72px',
          textAlign: 'center',
        }}
      >
        <h2
          style={{
            margin: '0 0 8px',
            fontSize: 'clamp(26px, 3vw, 36px)',
            fontWeight: 900,
            color: 'var(--q-slate)',
          }}
        >
          All 12 Aero Drift Sneakers
        </h2>
        <p style={{ margin: 0, color: 'var(--q-slate)', opacity: 0.78, fontWeight: 600 }}>
          Full catalogue grid with sort, filter, search, and 1-click UK size add coming in Commit 5.
        </p>
      </section>
    </>
  );
}
