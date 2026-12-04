import { useEffect, useMemo, useState } from 'react';
import './IntroCurtain.css';

/* 2026-12-04：首屏开场——鱼鳞横向展开，停一秒，黑幕和标志一起收进中心。
   每次加载都播（用户 2026-12-04 明确要刷新也播）；只有 prefers-reduced-motion 跳过。 */
export default function IntroCurtain() {
  const reduce = useMemo(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );
  const [done, setDone] = useState(reduce);

  useEffect(() => {
    if (reduce) return undefined;
    const timer = setTimeout(() => setDone(true), 3500);
    return () => clearTimeout(timer);
  }, [reduce]);

  if (done) return null;
  return (
    <div className="intro-curtain" aria-hidden="true">
      <div className="intro-disc" />
      <span className="intro-mark-wrap">
        <img className="intro-mark" src="/guanyisearch-scale-white.png" alt="" />
      </span>
    </div>
  );
}
