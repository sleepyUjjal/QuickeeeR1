export default function HomePage() {
  return (
    <section
      style={{
        minHeight: 'calc(100dvh - 50px)',
        display: 'grid',
        placeItems: 'center',
        padding: '32px 20px',
        textAlign: 'center',
      }}
    >
      <div style={{ maxWidth: 560 }}>
        <div
          style={{
            position: 'relative',
            width: 72,
            height: 80,
            margin: '0 auto 20px',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--keyInk)',
            fontWeight: 800,
            fontSize: 20,
          }}
        >
          <svg className="hx" aria-hidden="true">
            <use href="#hexS" />
          </svg>
          <span style={{ position: 'relative', zIndex: 1 }}>06</span>
        </div>
        <h1
          style={{
            margin: '0 0 10px',
            fontSize: 'clamp(36px, 6vw, 64px)',
            fontWeight: 900,
            letterSpacing: '-0.03em',
            color: '#fff',
          }}
        >
          Aero Drift
        </h1>
        <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--q-slate)' }}>
          Quickeee × Aero Drift Next.js App Router scaffold ready.
        </p>
        <div
          style={{
            marginTop: 18,
            display: 'inline-flex',
            gap: 8,
            padding: '8px 12px',
            borderRadius: 999,
            background: '#fff',
            boxShadow: '0 6px 18px rgba(69, 70, 85, 0.14)',
          }}
        >
          {['#4079FF', '#454655', '#A9AABC', '#F33257', '#B3002B'].map((hex) => (
            <span
              key={hex}
              title={hex}
              style={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                background: hex,
                display: 'inline-block',
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
