export default function HexBadge({
  children,
  className = '',
  style = {},
}) {
  return (
    <span
      className={className}
      style={{
        position: 'relative',
        display: 'grid',
        placeItems: 'center',
        color: 'var(--keyInk)',
        ...style,
      }}
    >
      <svg className="hx" aria-hidden="true">
        <use href="#hexS" />
      </svg>
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'grid',
          placeItems: 'center',
          width: '100%',
          height: '100%',
        }}
      >
        {children}
      </span>
    </span>
  );
}
