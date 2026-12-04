import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, ChevronDown, CircleUserRound, Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { isBusinessRole } from '../utils/roles';
import BrandLockup from './BrandLockup';
import LanguageGlobe from './LanguageGlobe';
import { useLanguage, withLanguage } from './LanguageContext';
import { publicNavigation } from '../constants/publicNavigation';
import { solutionNavCopy } from '../constants/solutionNavCopy';
import './PublicSiteHeader.css';

/* 2026-11-12: a short wait before opening avoids the panel flickering while the
   pointer crosses the bar; a longer wait before closing lets the pointer travel
   the 44px down into the panel without losing it (Baymard: 300–500ms). */
const OPEN_DELAY = 140;
const CLOSE_DELAY = 320;

/* One black bar for every public page.

   2026-10-22 the owner scrapped the old `atlas-*` header and asked for this
   one: black ground, the wordmark on the left, the four groups sitting next to
   it (about / solutions / industries / support), the real globe, English only
   for now. The four group names and their temporary pages live in
   `constants/publicNavigation.js`; the bar itself carries no page copy. */
const jobSearchLabels = {
  "zh-CN": "搜索职位",
  "zh-Hant": "搜尋職位",
  "en": "Search jobs",
  "en-US": "Search jobs",
  "en-GB": "Search jobs",
  "de": "Offene Stellen",
  "fr": "Offres d’emploi",
  "nl": "Vacatures",
  "da": "Ledige stillinger",
  "es": "Empleo",
  "fi": "Avoimet työpaikat",
  "it": "Posizioni aperte",
  "ja": "採用情報",
  "ko": "채용 정보",
  "no": "Ledige stillinger",
  "pt": "Vagas",
  "ru": "Вакансии",
  "sv": "Lediga tjänster",
  "tr": "Açık pozisyonlar"
};

export default function PublicSiteHeader({ stripStart = null }) {
  const { user } = useAuth();
  const { language, languages, navigateToLanguage, publicCopy } = useLanguage();
  const chrome = publicCopy.chrome;
  /* 两个登录入口共用 /access 表单里的标签；下面那行说明只写三语
     （zh-CN / zh-Hant / en），其余语言回落英文，与站点其它文案的回落一致。 */
  const accessForm = publicCopy.pages.access.form;
  const signInCopy = {
    participant: accessForm.participant,
    researcher: accessForm.researcher,
    participantHint: accessForm.participantHint || 'Take part in studies',
    researcherHint: accessForm.researcherHint || 'Commission a research project',
  };
  const { pathname } = useLocation();
  const access = publicCopy.pages.access;
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState(null);
  const [condensed, setCondensed] = useState(false);
  /* 登录下拉：只有点击才展开（2026-10-26 用户要求）。 */
  const [signInOpen, setSignInOpen] = useState(false);
  const signInRef = useRef(null);
  /* 2026-11-29：未登录时点 Sign up 不再跳过渡页，改成在按钮下弹一张卡
     （照 YouGov 的 Panel Members / Business），两段描述 + 两个注册入口。 */
  const [joinOpen, setJoinOpen] = useState(false);
  const joinRef = useRef(null);

  useEffect(() => {
    let frame = 0;
    let isCondensed = false;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      /* 2026-12-03：单一阈值 24 会在收缩改变文档高度时反复来回，页面卡住。
         用滞回：超过 32 才收缩，低于 8 才展开，中间地带保持现状。 */
      const next = isCondensed ? y > 8 : y > 32;
      if (next !== isCondensed) {
        isCondensed = next;
        setCondensed(next);
      }
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!signInOpen) return undefined;
    const onDown = (event) => {
      if (signInRef.current && !signInRef.current.contains(event.target)) setSignInOpen(false);
    };
    const onKey = (event) => { if (event.key === 'Escape') setSignInOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [signInOpen]);
  useEffect(() => {
    if (!joinOpen) return undefined;
    const onDown = (event) => {
      if (joinRef.current && !joinRef.current.contains(event.target)) setJoinOpen(false);
    };
    const onKey = (event) => { if (event.key === 'Escape') setJoinOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [joinOpen]);

  const closeTimer = useRef(null);

  const clearTimer = () => {
    if (closeTimer.current === null) return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const openTimer = useRef(null);
  const clearOpenTimer = () => {
    if (openTimer.current === null) return;
    window.clearTimeout(openTimer.current);
    openTimer.current = null;
  };
  const closeAll = () => {
    clearTimer();
    clearOpenTimer();
    setOpenMenu(null);
  };
  const scheduleOpen = (id) => {
    clearOpenTimer();
    openTimer.current = window.setTimeout(() => {
      openTimer.current = null;
      setOpenMenu(id);
    }, OPEN_DELAY);
  };
  const scheduleClose = () => {
    clearTimer();
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      setOpenMenu(null);
    }, CLOSE_DELAY);
  };
  /* One row of a panel. Solutions items carry their own `id` so the copy can be
     translated before the page behind them exists; the older groups key their
     translations by route, so both are looked up. */
  /* Legal entries open a PDF rather than a page (2026-11-12). */
  const pdfHref = (item) => (item.pdf ? (/^zh/i.test(language) ? item.pdf.zh : item.pdf.en) : null);

  /* The four legal PDFs carry their own Chinese titles. */
  const isZh = /^zh/i.test(language || '');
  const isZhHant = /^zh-hant/i.test(language || '');
  const navTitle = (item, entry) => (isZhHant ? item.titleZhHant : isZh ? item.titleZh : null) || entry?.title || item.title;
  const navNote = (item, entry) => (isZhHant ? item.noteZhHant : isZh ? item.noteZh : null) || entry?.note || item.note;

  const renderNavItem = (item) => {
    /* An item with an `id` is a new Solutions entry and must not inherit the
       copy of the page it temporarily points at. */
    const key = item.id || item.to;
    const entry = chrome.items?.[key];
    const local = solutionNavCopy[language]?.[key];
    if (item.pdf) {
      return (
        <a className="psn-item" href={pdfHref(item)} target="_blank" rel="noopener noreferrer" key={key} onClick={closeAll}>
          <span>
            <strong>{navTitle(item, entry)}</strong>
          </span>
          <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.7} />
        </a>
      );
    }
    return (
      <a className="psn-item" href={withLanguage(item.to, language)} target="_blank" rel="noopener noreferrer" key={item.id || item.to} onClick={closeAll}>
        <span>
          <strong>{navTitle(item, entry) || local?.title}</strong>
        </span>
        <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.7} />
      </a>
    );
  };
  const selectLanguage = (code) => {
    closeAll();
    navigateToLanguage(code);
  };

  useEffect(() => () => clearTimer(), []);
  useEffect(() => {
    closeAll();
    setMobileOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [mobileOpen]);
  useEffect(() => {
    /* Widening past the burger breakpoint must not leave the sheet hanging
       over the desktop bar. */
    const wide = window.matchMedia('(min-width: 1181px)');
    const onChange = () => { if (wide.matches) setMobileOpen(false); };
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      const trigger = openMenu ? document.querySelector(`[aria-controls="psn-panel-${openMenu}"]`) : null;
      closeAll();
      setMobileOpen(false);
      if (trigger) trigger.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openMenu]);
  /* a panel should not stay open while the page moves under it */
  useEffect(() => {
    if (!openMenu) return undefined;
    const onScroll = () => setOpenMenu(null);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [openMenu]);

  const workspaceHref = user ? withLanguage(isBusinessRole(user.role) ? '/business/workspace' : '/dashboard', language) : withLanguage('/access', language);
  const ctaLabel = user ? chrome.header.workspace : chrome.header.join;

  /* 2026-11-29：首页把两级倒过来 —— 细条在上、主栏在下，主栏透明压在大图上。 */
  const overHero = pathname === '/';

  return (
    <header className={`psn${condensed ? ' is-condensed' : ''}${overHero ? ' is-overhero' : ''}`}>
      {/* Utility strip above the bar (2026-11-29 the two levels were swapped):
          one dark rule with the two service links on the right. Not a second
          navigation — the five groups stay in the bar below. */}
      <div className="psn-strip">
        <div className="psn-strip-inner">
          {stripStart ? <div className="psn-strip-start">{stripStart}</div> : null}
          <a className="psn-strip-link" href={withLanguage('/careers', language)} target="_blank" rel="noopener noreferrer">{solutionNavCopy[language]?.__jobSearch || jobSearchLabels[language] || jobSearchLabels.en}</a>
          <a className="psn-strip-link" href={withLanguage('/business/access', language)} target="_blank" rel="noopener noreferrer">{chrome.header.contactSales}</a>
        </div>
      </div>

      <div className="psn-bar">
        <Link className="psn-brand" to={withLanguage('/', language)} aria-label="GuanyiSearch home" onClick={closeAll}>
          {/* 2026-12-04：收缩时字标向左滑进鱼鳞，只留图标；展开时向右滑出。 */}
          <BrandLockup collapsed={condensed} tone="light" />
        </Link>

        <nav className="psn-groups" aria-label="Primary navigation">
          {publicNavigation.map((group) => {
            const items = group.sections ? group.sections.flatMap((section) => section.items) : (group.items || []);
            const hasItems = items.length > 0;
            const isWide = items.length > 5;
            const isOpen = openMenu === group.id;
            return (
              <div
                className="psn-group"
                key={group.id}
                onMouseEnter={() => { if (!hasItems) return; clearTimer(); scheduleOpen(group.id); }}
                onMouseLeave={() => { if (hasItems) scheduleClose(); }}
              >
                {group.to ? (
                  <a className="psn-trigger" href={withLanguage(group.to, language)} target="_blank" rel="noopener noreferrer" onClick={closeAll}>{chrome.groups[group.id] || group.label}</a>
                ) : hasItems ? (
                  <button
                    className={`psn-trigger${isOpen ? ' is-open' : ''}`}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`psn-panel-${group.id}`}
                    onClick={() => {
                      clearTimer();
                      setOpenMenu((current) => (current === group.id ? null : group.id));
                    }}
                  >
                    {chrome.groups[group.id] || group.label}
                    <ChevronDown aria-hidden="true" size={14} strokeWidth={1.9} />
                  </button>
                ) : (
                  <span className="psn-trigger is-static">{chrome.groups[group.id] || group.label}</span>
                )}

                {hasItems && (
                  <div
                    id={`psn-panel-${group.id}`}
                    className={`psn-panel${isOpen ? ' is-open' : ''}${isWide ? ' is-wide' : ''}`}
                    onMouseEnter={clearTimer}
                    onMouseLeave={scheduleClose}
                  >
                    <div className="psn-panel-inner">
                      {/* A panel with sections (Solutions) names each column instead
                          of repeating the trigger's own word at the top. */}
                      {!group.sections && <p className="psn-panel-label">{chrome.groups[group.id] || group.label}</p>}
                      {group.sections ? (
                        <div className="psn-sections">
                          {group.sections.map((section) => (
                            <section className="psn-section" key={section.id}>
                              <p className="psn-section-label">{chrome.sections?.[section.id] || section.label}</p>
                              {section.items.map(renderNavItem)}
                            </section>
                          ))}
                        </div>
                      ) : (
                        /* More than five entries flow into a second column, five rows each. */
                        <div
                          className={`psn-items${isWide ? ' psn-items--two' : ''}`}
                          style={isWide ? { gridTemplateRows: `repeat(${Math.ceil(group.items.length / 2)}, auto)` } : undefined}
                        >
                          {group.items.map(renderNavItem)}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="psn-actions">
          <div
            className="psn-lang"
            onMouseEnter={() => { clearTimer(); scheduleOpen('language'); }}
            onMouseLeave={scheduleClose}
          >
            <button
              className="psn-lang-trigger"
              type="button"
              aria-label="Choose language"
              aria-expanded={openMenu === 'language'}
              aria-haspopup="listbox"
              onClick={() => {
                clearTimer();
                setOpenMenu((current) => (current === 'language' ? null : 'language'));
              }}
            >
              <LanguageGlobe aria-hidden="true" size={19} strokeWidth={1.7} />
              <ChevronDown aria-hidden="true" size={12} strokeWidth={1.9} />
            </button>
            <div className={`psn-lang-menu${openMenu === 'language' ? ' is-open' : ''}`} role="listbox" aria-label="Choose language">
              {languages.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  role="option"
                  aria-selected={language === item.code}
                  className={language === item.code ? 'is-selected' : ''}
                  onClick={() => selectLanguage(item.code)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {!user && (
            /* 2026-11-29：Sign in 改成和 Sign up 同一张悬浮卡（去掉下拉箭头，换 ↗）。 */
            <div className="psn-join-wrap" ref={signInRef}>
              <button
                className={`psn-signin${signInOpen ? ' is-open' : ''}`}
                type="button"
                aria-expanded={signInOpen}
                aria-haspopup="dialog"
                aria-controls="psn-signin-pop"
                onClick={() => { closeAll(); setSignInOpen((open) => !open); }}
              >
                {chrome.header.signIn}
                <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.8} />
              </button>
              <div id="psn-signin-pop" className={`psn-join-pop${signInOpen ? ' is-open' : ''}`} role="dialog" aria-label={chrome.header.signIn}>
                <section className="psn-join-sec psn-join-sec--participant">
                  <h2>{access.participantTitle}</h2>
                  <p>{access.participantBody}</p>
                  <p className="psn-join-note">{access.participantNote}</p>
                  <Link className="psn-join-action psn-join-action--solid" to={withLanguage('/login', language)} onClick={() => setSignInOpen(false)}>
                    {access.participantSignIn || chrome.header.signIn}
                  </Link>
                </section>
                <section className="psn-join-sec psn-join-sec--researcher">
                  <h2>{access.researcherTitle}</h2>
                  <p>{access.researcherBody}</p>
                  <p className="psn-join-note">{access.researcherNote}</p>
                  <Link className="psn-join-action psn-join-action--ghost" to={withLanguage('/business/login', language)} onClick={() => setSignInOpen(false)}>
                    {access.researcherSignIn || chrome.header.signIn}
                  </Link>
                </section>
              </div>
            </div>
          )}
          {user ? (
            <Link className="psn-cta" to={workspaceHref}>
              {ctaLabel}
              <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.8} />
            </Link>
          ) : (
            <div className="psn-join-wrap" ref={joinRef}>
              <button
                className={`psn-cta${joinOpen ? ' is-open' : ''}`}
                type="button"
                aria-expanded={joinOpen}
                aria-haspopup="dialog"
                aria-controls="psn-join-pop"
                onClick={() => { closeAll(); setJoinOpen((open) => !open); }}
              >
                {ctaLabel}
                <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.8} />
              </button>
              <div id="psn-join-pop" className={`psn-join-pop${joinOpen ? ' is-open' : ''}`} role="dialog" aria-label={chrome.header.join}>
                <section className="psn-join-sec psn-join-sec--participant">
                  <h2>{access.participantTitle}</h2>
                  <p>{access.participantBody}</p>
                  <p className="psn-join-note">{access.participantNote}</p>
                  <Link className="psn-join-action psn-join-action--solid" to={withLanguage('/register', language)} onClick={() => setJoinOpen(false)}>
                    {access.participantAction || chrome.header.join}
                  </Link>
                </section>
                <section className="psn-join-sec psn-join-sec--researcher">
                  <h2>{access.researcherTitle}</h2>
                  <p>{access.researcherBody}</p>
                  <p className="psn-join-note">{access.researcherNote}</p>
                  <Link className="psn-join-action psn-join-action--ghost" to={withLanguage('/business/register', language)} onClick={() => setJoinOpen(false)}>
                    {access.researcherAction || chrome.header.join}
                  </Link>
                </section>
              </div>
            </div>
          )}
          <button
            className="psn-burger"
            type="button"
            aria-label={mobileOpen ? chrome.header.menuClose : chrome.header.menuOpen}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <div className={`psn-mobile${mobileOpen ? ' is-open' : ''}`}>
        {publicNavigation.map((group) => {
          const mobileItems = group.sections
            ? group.sections.flatMap((section) => section.items)
            : (group.items || []);
          return (
            <div className={`psn-mobile-group${openGroup === group.id ? ' is-open' : ''}`} key={group.id}>
              <button
                type="button"
                className="psn-mobile-toggle"
                aria-expanded={openGroup === group.id}
                aria-controls={`psn-mobile-${group.id}`}
                onClick={() => setOpenGroup((current) => (current === group.id ? null : group.id))}
              >
                <span>{chrome.groups[group.id] || group.label}</span>
                <ChevronDown aria-hidden="true" size={18} strokeWidth={1.7} />
              </button>
              <div className="psn-mobile-panel" id={`psn-mobile-${group.id}`}>
                <div className="psn-mobile-panel-inner">
              {group.to ? (
                <Link to={withLanguage(group.to, language)} onClick={closeAll}>
                  {chrome.groups[group.id] || group.label}
                  <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.7} />
                </Link>
              ) : mobileItems.length ? mobileItems.map((item) => (
                item.pdf ? (
                  <a key={item.id} href={pdfHref(item)} target="_blank" rel="noopener noreferrer" onClick={closeAll}>
                    {navTitle(item, chrome.items?.[item.id])}
                    <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.7} />
                  </a>
                ) : (
                  <Link key={item.id || item.to} to={withLanguage(item.to, language)} onClick={closeAll}>
                    {(chrome.items?.[item.id || item.to]?.title || solutionNavCopy[language]?.[item.id || item.to]?.title || item.title)}
                    <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.7} />
                  </Link>
                )
              )) : <span className="psn-mobile-empty">{'Coming soon'}</span>}
                </div>
              </div>
            </div>
          );
        })}
        <div className="psn-mobile-lang">
          <p>{/^zh-hant/i.test(language) ? '語言' : /^zh/i.test(language) ? '语言' : 'Language'}</p>
          <div role="listbox" aria-label="Choose language">
            {languages.map((item) => (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={language === item.code}
                className={language === item.code ? 'is-selected' : ''}
                onClick={() => selectLanguage(item.code)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
