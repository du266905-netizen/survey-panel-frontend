import { useEffect, useMemo, useState } from 'react';
import './IntroCurtain.css';

/* 2026-12-04：首屏开场（C4）——鱼鳞 3D 转 1.25 圈转正，黑幕与标志一起收进中心。
   现在每次加载都播，方便本地看；上线前要加 sessionStorage 只播一次。 */
export default function IntroCurtain() {
  const reduce = useMemo(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );
  const [done, setDone] = useState(() => {
    if (reduce) return true;
    try {
      if (sessionStorage.getItem('gy-intro-played')) return true;
      sessionStorage.setItem('gy-intro-played', '1');
    } catch {
      /* 隐私模式禁写时照常播一次 */
    }
    return false;
  });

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
