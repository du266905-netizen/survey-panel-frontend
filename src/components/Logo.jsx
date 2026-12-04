export default function Logo({ size = 'md', variant = 'dark', className = '' }) {
  const sizes = {
    sm: { width: 160, height: 22 },
    md: { width: 200, height: 28 },
    lg: { width: 250, height: 35 },
  };
  const s = sizes[size];

  return (
    <img
      src="/guanyisearch-lockup.png"
      alt=""
      width={s.width}
      height={s.height}
      className={`block h-auto select-none ${variant === 'light' ? 'brightness-0 invert' : ''} ${className}`}
      draggable="false"
      translate="no"
    />
  );
}
