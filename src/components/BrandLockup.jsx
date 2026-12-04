import './BrandLockup.css';

/* 组合标：鱼鳞与字标分开渲染，收缩时字标滑进鱼鳞、展开时滑出。
   tone="light" 白标（深底），tone="dark" 黑标（浅底）。 */
export default function BrandLockup({ collapsed = false, tone = 'light', height = 24 }) {
  const light = tone !== 'dark';
  return (
    <span
      className={`brand-lockup${collapsed ? ' is-collapsed' : ''}`}
      style={{ '--lockup-h': `${height}px` }}
    >
      <img
        className="brand-lockup-icon"
        src={light ? '/guanyisearch-scale-white.png' : '/guanyisearch-scale-black.png'}
        alt="" width="34" height="24" draggable="false"
      />
      <img
        className="brand-lockup-word"
        src={light ? '/guanyisearch-wordmark-white.png' : '/guanyisearch-wordmark-black.png'}
        alt="" width="129" height="17" draggable="false"
      />
    </span>
  );
}
