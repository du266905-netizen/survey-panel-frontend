import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Database,
  CheckCircle2,
  Download,
  Route,
  LayoutDashboard,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../components/AuthContext';
import {
  exportConsoleQuestionnaireCsv,
  getConsoleFinance,
  getConsoleOverview,
  getConsolePanelPool,
  getConsolePartners,
  getConsoleQuestionnaires,
  reviewConsoleBankTransfer,
  routeConsoleQuestionnaire,
  runConsoleQuestionnaireQc,
  setConsolePanelistExclusion,
  syncConsoleQuestionnaireOverflow,
} from '../../api/adminConsoleApi';
import './BossConsole.css';

const MENUS = [
  { id: 'overview', label: '总览仪表盘', icon: LayoutDashboard },
  { id: 'panel', label: '样本库管理', icon: Users },
  { id: 'projects', label: '项目与分发路由', icon: Route },
  { id: 'qc', label: '数据清洗与导出', icon: ShieldCheck },
  { id: 'finance', label: '财务与入账', icon: Wallet },
  { id: 'system', label: '系统与通道', icon: Database },
];

function fmtUsd(cents) {
  const num = Number(cents || 0) / 100;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
}

function fmtDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toISOString().slice(0, 16).replace('T', ' ');
}

function readableRequestError(error, fallback) {
  const serverMessage = error?.response?.data?.message;
  if (serverMessage) return serverMessage;
  if (error?.message === 'Network Error') {
    return '管理服务暂时无法连接。请刷新后重试；若仍持续，请检查管理员入口和 API 服务。';
  }
  return error?.message || fallback;
}

export default function BossConsole() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeMenu, setActiveMenu] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Data states
  const [overview, setOverview] = useState(null);
  const [panelData, setPanelData] = useState({ summary: null, items: [] });
  const [panelFilters, setPanelFilters] = useState({ country: '', gender: '', ageRange: '', search: '' });
  const [questionnaires, setQuestionnaires] = useState([]);
  const [finance, setFinance] = useState({ bankTransfers: [], cryptoPayments: [], balanceTransactions: [] });
  const [financeTab, setFinanceTab] = useState('bank');
  const [partners, setPartners] = useState([]);

  // Right slide-over drawer state: { type: 'panelist' | 'route' | 'qc' | 'bank', record }
  const [drawer, setDrawer] = useState(null);
  const [busy, setBusy] = useState(false);

  // Drawer form states
  const [exclusionReason, setExclusionReason] = useState('');
  const [routeForm, setRouteForm] = useState({
    totalTarget: 100,
    expectedIncidenceRate: 0.5,
    autoOverflow: true,
    country: 'CN',
    language: 'zh-CN',
    loiMinutes: 10,
    cpcUsd: 1.5,
    rewardCoins: 500,
  });
  const [qcForm, setQcForm] = useState({ aiOpenEndCheck: false, settlePanelists: true });
  const [qcResult, setQcResult] = useState(null);
  const [bankRejectReason, setBankRejectReason] = useState('');

  const notify = useCallback((type, text) => {
    setToast({ type, text });
    window.setTimeout(() => setToast((curr) => (curr?.text === text ? null : curr)), 4500);
  }, []);

  const loadOverview = useCallback(async () => {
    const data = await getConsoleOverview();
    setOverview(data);
  }, []);

  const loadPanel = useCallback(async () => {
    const data = await getConsolePanelPool({
      country: panelFilters.country.trim().toUpperCase() || undefined,
      gender: panelFilters.gender || undefined,
      ageRange: panelFilters.ageRange || undefined,
      limit: 100,
    });
    setPanelData({ summary: data?.summary || null, items: Array.isArray(data?.items) ? data.items : [] });
  }, [panelFilters.country, panelFilters.gender, panelFilters.ageRange]);

  const loadQuestionnaires = useCallback(async () => {
    const data = await getConsoleQuestionnaires({ limit: 50 });
    const rows = data?.questionnaires || data?.items || (Array.isArray(data) ? data : []);
    setQuestionnaires(rows);
  }, []);

  const loadFinance = useCallback(async () => {
    const data = await getConsoleFinance(50);
    setFinance({
      bankTransfers: Array.isArray(data?.bankTransfers) ? data.bankTransfers : [],
      cryptoPayments: Array.isArray(data?.cryptoPayments) ? data.cryptoPayments : [],
      balanceTransactions: Array.isArray(data?.balanceTransactions) ? data.balanceTransactions : [],
    });
  }, []);

  const loadPartners = useCallback(async () => {
    try {
      const data = await getConsolePartners();
      setPartners(data?.partners || data?.items || (Array.isArray(data) ? data : []));
    } catch {
      setPartners([]);
    }
  }, []);

  const refreshCurrent = useCallback(async () => {
    setLoading(true);
    try {
      await loadOverview();
      if (activeMenu === 'panel') await loadPanel();
      if (activeMenu === 'projects' || activeMenu === 'qc') await loadQuestionnaires();
      if (activeMenu === 'finance') await loadFinance();
      if (activeMenu === 'system') await loadPartners();
    } catch (err) {
      notify('err', readableRequestError(err, '加载失败，请确认已登录管理员账号'));
    } finally {
      setLoading(false);
    }
  }, [activeMenu, loadOverview, loadPanel, loadQuestionnaires, loadFinance, loadPartners, notify]);

  useEffect(() => {
    refreshCurrent();
  }, [refreshCurrent]);

  const filteredPanelists = useMemo(() => {
    const q = panelFilters.search.trim().toLowerCase();
    if (!q) return panelData.items;
    return panelData.items.filter((p) =>
      String(p.publicId || '').toLowerCase().includes(q)
      || String(p.country || '').toLowerCase().includes(q)
      || String(p.userId || '').toLowerCase().includes(q)
    );
  }, [panelData.items, panelFilters.search]);

  // Actions
  const handleToggleExclusion = async (panelist, nextExcluded) => {
    setBusy(true);
    try {
      await setConsolePanelistExclusion(panelist.id, {
        isExcluded: nextExcluded,
        reason: nextExcluded ? (exclusionReason.trim() || 'Admin excluded') : null,
      });
      notify('ok', nextExcluded ? '已将该受访者移入排除名单' : '已恢复该受访者派发资格');
      setDrawer(null);
      setExclusionReason('');
      await Promise.all([loadPanel(), loadOverview()]);
    } catch (err) {
      notify('err', err?.response?.data?.message || '操作失败');
    } finally {
      setBusy(false);
    }
  };

  const handleRouteSample = async (questionnaire) => {
    setBusy(true);
    try {
      const ownerUserId = questionnaire.ownerUserId || questionnaire.userId || user?.id;
      const result = await routeConsoleQuestionnaire(questionnaire.id, {
        ownerUserId,
        totalTarget: Number(routeForm.totalTarget),
        expectedIncidenceRate: Number(routeForm.expectedIncidenceRate),
        autoOverflow: Boolean(routeForm.autoOverflow),
        country: routeForm.country || undefined,
        language: routeForm.language || undefined,
        loiMinutes: Number(routeForm.loiMinutes),
        cpcUsd: Number(routeForm.cpcUsd),
        rewardCoins: Number(routeForm.rewardCoins),
      });
      notify('ok', `派发路由已触发（自有派发 ${result?.ownDispatched ?? 0}，溢流缺口 ${result?.overflowTarget ?? 0}）`);
      setDrawer(null);
      await loadOverview();
    } catch (err) {
      notify('err', err?.response?.data?.message || '触发派发路由失败');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncOverflow = async (questionnaire) => {
    setBusy(true);
    try {
      const result = await syncConsoleQuestionnaireOverflow(
        questionnaire.id,
        Number(routeForm.totalTarget || questionnaire.targetCompletes || 100)
      );
      notify('ok', `配额已同步：剩余 ${result?.remaining ?? 0}`);
      await loadOverview();
    } catch (err) {
      notify('err', err?.response?.data?.message || '同步溢流配额失败');
    } finally {
      setBusy(false);
    }
  };

  const handleRunQc = async (questionnaire) => {
    setBusy(true);
    setQcResult(null);
    try {
      const result = await runConsoleQuestionnaireQc(questionnaire.id, qcForm);
      setQcResult(result);
      notify('ok', '3C 数据清洗已完成');
      await loadOverview();
    } catch (err) {
      notify('err', err?.response?.data?.message || '数据清洗执行失败');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = async (questionnaire, onlyAccepted = true) => {
    setBusy(true);
    try {
      const blob = await exportConsoleQuestionnaireCsv(questionnaire.id, { onlyAccepted });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `questionnaire-${questionnaire.id}-${onlyAccepted ? 'clean' : 'all'}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify('ok', 'CSV 已开始下载');
    } catch (err) {
      notify('err', err?.response?.data?.message || '导出 CSV 失败');
    } finally {
      setBusy(false);
    }
  };

  const handleBankDecision = async (claim, decision) => {
    setBusy(true);
    try {
      await reviewConsoleBankTransfer(claim.id, {
        decision,
        ...(decision === 'approve' ? { approvedAmountCents: claim.amountCents } : {}),
        ...(decision === 'reject' ? { rejectReason: bankRejectReason.trim() || 'Transfer could not be matched' } : {}),
      });
      notify('ok', decision === 'approve' ? '已审核通过并自动入队发送收据邮件' : '已拒绝该笔转账申报');
      setDrawer(null);
      setBankRejectReason('');
      await Promise.all([loadFinance(), loadOverview()]);
    } catch (err) {
      notify('err', err?.response?.data?.message || '审核失败');
    } finally {
      setBusy(false);
    }
  };

  const totalRevenueCents = (overview?.finance?.cryptoPaidCents || 0) + (overview?.finance?.bankApprovedCents || 0);
  const pendingTransfersCount = overview?.finance?.pendingBankTransferClaims || 0;
  const pendingQcCount = overview?.projects?.pendingQcResponses || 0;

  return (
    <div className="xb-shell">
      {/* 左侧 6 菜单轨道 */}
      <aside className="xb-sidebar">
        <div className="xb-brand">
          <img src="/guanyisearch-wordmark.png" alt="guanyisearch" />
          <span className="xb-brand-tag">总控台</span>
        </div>

        <nav className="xb-nav" aria-label="老板总控台导航">
          {MENUS.map((item) => {
            const Icon = item.icon;
            const badge =
              item.id === 'finance' && pendingTransfersCount > 0
                ? pendingTransfersCount
                : item.id === 'qc' && pendingQcCount > 0
                  ? pendingQcCount
                  : null;
            return (
              <button
                key={item.id}
                type="button"
                className={`xb-nav-item ${activeMenu === item.id ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveMenu(item.id);
                  setDrawer(null);
                }}
              >
                <Icon size={16} strokeWidth={1.9} />
                <span>{item.label}</span>
                {badge !== null ? <span className="xb-nav-badge">{badge}</span> : null}
              </button>
            );
          })}
        </nav>

        <div className="xb-sidebar-foot">
          <div className="xb-user-chip">{user?.email || 'Admin'}</div>
          <button
            type="button"
            className="xb-logout-btn"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={14} />
            <span>退出登录</span>
          </button>
        </div>
      </aside>

      {/* 右侧主画布 */}
      <main className="xb-main">
        <header className="xb-topbar">
          <div>
            <h1 className="xb-page-title">
              {MENUS.find((m) => m.id === activeMenu)?.label}
            </h1>
            <p className="xb-page-sub">
              {overview?.generatedAt ? `实时数据更新于 ${fmtDate(overview.generatedAt)} UTC` : '直连 PostgreSQL 实时接口'}
            </p>
          </div>
          <div className="xb-topbar-actions">
            <button type="button" className="xb-btn xb-btn-secondary" onClick={refreshCurrent} disabled={loading}>
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>{loading ? '刷新中…' : '刷新数据'}</span>
            </button>
          </div>
        </header>

        {toast ? (
          <div className={`xb-toast ${toast.type === 'ok' ? 'xb-toast-ok' : 'xb-toast-err'}`}>
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
              <X size={14} />
            </button>
          </div>
        ) : null}

        {/* ① 总览仪表盘 */}
        {activeMenu === 'overview' && (
          <>
            <section className="xb-kpi-grid">
              <div className="xb-kpi-card">
                <div className="xb-kpi-label"><span>累计已入账</span><Wallet size={14} /></div>
                <div className="xb-kpi-value">{fmtUsd(totalRevenueCents)}</div>
                <div className="xb-kpi-sub">
                  加密 {overview?.finance?.cryptoPaidCount || 0} 笔 · 银行 {overview?.finance?.bankApprovedCount || 0} 笔
                </div>
              </div>
              <div className="xb-kpi-card">
                <div className="xb-kpi-label"><span>待审银行转账</span><Activity size={14} /></div>
                <div className="xb-kpi-value">{pendingTransfersCount}</div>
                <div className="xb-kpi-sub">通过后自动发送收据邮件</div>
              </div>
              <div className="xb-kpi-card">
                <div className="xb-kpi-label"><span>可派发活人样本</span><Users size={14} /></div>
                <div className="xb-kpi-value">{overview?.panel?.eligibleNow ?? 0}</div>
                <div className="xb-kpi-sub">总池 {overview?.panel?.total ?? 0} · 完整画像 {overview?.panel?.completedProfile ?? 0}</div>
              </div>
              <div className="xb-kpi-card">
                <div className="xb-kpi-label"><span>进行中项目 / 溢流</span><Route size={14} /></div>
                <div className="xb-kpi-value">
                  {overview?.projects?.activeProjects ?? 0} / {overview?.projects?.activeOverflowSurveys ?? 0}
                </div>
                <div className="xb-kpi-sub">24h 新增答卷 {overview?.projects?.responsesLast24h ?? 0} 份</div>
              </div>
              <div className="xb-kpi-card">
                <div className="xb-kpi-label"><span>待 3C 质检答卷</span><ShieldCheck size={14} /></div>
                <div className="xb-kpi-value">{pendingQcCount}</div>
                <div className="xb-kpi-sub">一键清洗并自动结算锁定金币</div>
              </div>
            </section>

            <div className="xb-grid-2">
              <section className="xb-card">
                <div className="xb-card-head">
                  <h2 className="xb-card-title">3A 样本库健康度</h2>
                  <button type="button" className="xb-btn xb-btn-secondary" onClick={() => setActiveMenu('panel')}>
                    进入样本库
                  </button>
                </div>
                <div className="xb-card-body">
                  <div className="xb-kv-list">
                    <div className="xb-kv">
                      <div className="xb-kv-label">受访者总池</div>
                      <div className="xb-kv-val xb-mono">{overview?.panel?.total ?? 0}</div>
                    </div>
                    <div className="xb-kv">
                      <div className="xb-kv-label">当前可派发（通过频控/质量分）</div>
                      <div className="xb-kv-val xb-mono">{overview?.panel?.eligibleNow ?? 0}</div>
                    </div>
                    <div className="xb-kv">
                      <div className="xb-kv-label">已排除名单</div>
                      <div className="xb-kv-val xb-mono">{overview?.panel?.excluded ?? 0}</div>
                    </div>
                    <div className="xb-kv">
                      <div className="xb-kv-label">低质量预警（&lt;30 分）</div>
                      <div className="xb-kv-val xb-mono">{overview?.panel?.lowQuality ?? 0}</div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="xb-card">
                <div className="xb-card-head">
                  <h2 className="xb-card-title">邮件拆域与通道健康</h2>
                  <span className={`xb-pill ${overview?.mail?.domainsIsolated ? 'xb-pill-ok' : 'xb-pill-warn'}`}>
                    {overview?.mail?.domainsIsolated ? '发件域已隔离' : '发件域未隔离'}
                  </span>
                </div>
                <div className="xb-card-body">
                  <div className="xb-kv-list">
                    <div className="xb-kv">
                      <div className="xb-kv-label">交易发件域</div>
                      <div className="xb-kv-val xb-mono" style={{ fontSize: 12 }}>{overview?.mail?.transactionalDomain || '—'}</div>
                    </div>
                    <div className="xb-kv">
                      <div className="xb-kv-label">营销发件域</div>
                      <div className="xb-kv-val xb-mono" style={{ fontSize: 12 }}>{overview?.mail?.marketingDomain || '—'}</div>
                    </div>
                    <div className="xb-kv">
                      <div className="xb-kv-label">24h 发送失败</div>
                      <div className="xb-kv-val xb-mono">{overview?.mail?.failedLast24h ?? 0}</div>
                    </div>
                    <div className="xb-kv">
                      <div className="xb-kv-label">退订抑制总数</div>
                      <div className="xb-kv-val xb-mono">{overview?.mail?.suppressedCount ?? 0}</div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}

        {/* ② 样本库管理 */}
        {activeMenu === 'panel' && (
          <section className="xb-card">
            <div className="xb-filters">
              <input
                className="xb-input"
                placeholder="搜索 Public ID / User ID…"
                value={panelFilters.search}
                onChange={(e) => setPanelFilters((f) => ({ ...f, search: e.target.value }))}
                style={{ width: 220 }}
              />
              <input
                className="xb-input"
                placeholder="国家代码（如 US/CN）"
                maxLength={2}
                value={panelFilters.country}
                onChange={(e) => setPanelFilters((f) => ({ ...f, country: e.target.value.toUpperCase() }))}
                style={{ width: 150 }}
              />
              <select
                className="xb-select"
                value={panelFilters.gender}
                onChange={(e) => setPanelFilters((f) => ({ ...f, gender: e.target.value }))}
              >
                <option value="">全部性别</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              <button type="button" className="xb-btn xb-btn-primary" onClick={loadPanel}>
                筛选
              </button>
              <span style={{ marginLeft: 'auto', fontSize: 12, color: '#666' }} className="xb-mono">
                共 {panelData.summary?.total ?? filteredPanelists.length} 人 · 可派发 {panelData.summary?.eligibleNow ?? 0} 人
              </span>
            </div>

            <div className="xb-table-wrap">
              {filteredPanelists.length === 0 ? (
                <div className="xb-empty">当前筛选条件下暂无受访者记录</div>
              ) : (
                <table className="xb-table">
                  <thead>
                    <tr>
                      <th>受访者 ID</th>
                      <th>国家</th>
                      <th>性别 / 年龄</th>
                      <th>质量分</th>
                      <th>完成 / 淘汰 / 撒谎</th>
                      <th>状态</th>
                      <th>最近活跃</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPanelists.map((p) => (
                      <tr
                        key={p.id}
                        onClick={() => {
                          setExclusionReason(p.exclusionReason || '');
                          setDrawer({ type: 'panelist', record: p });
                        }}
                      >
                        <td className="xb-mono" style={{ fontWeight: 600 }}>{p.publicId}</td>
                        <td className="xb-mono">{p.country || '—'}</td>
                        <td>{p.gender || '—'} / {p.ageRange || '—'}</td>
                        <td className="xb-mono" style={{ fontWeight: 600, color: p.qualityScore < 30 ? '#991B1B' : '#111' }}>
                          {p.qualityScore}
                        </td>
                        <td className="xb-mono">
                          {p.completedCount} / {p.rejectedCount} / {p.contradictionCount}
                        </td>
                        <td>
                          {p.isExcluded ? (
                            <span className="xb-pill xb-pill-bad">已排除</span>
                          ) : p.profileCompletedAt ? (
                            <span className="xb-pill xb-pill-ok">可派发</span>
                          ) : (
                            <span className="xb-pill xb-pill-muted">画像未完成</span>
                          )}
                        </td>
                        <td className="xb-mono" style={{ fontSize: 12, color: '#666' }}>{fmtDate(p.lastActiveAt || p.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* ③ 项目与分发路由 */}
        {activeMenu === 'projects' && (
          <section className="xb-card">
            <div className="xb-card-head">
              <h2 className="xb-card-title">项目与问卷列表（点击任意行在右侧抽屉触发「自有优先 → 供应商溢流」）</h2>
            </div>
            <div className="xb-table-wrap">
              {questionnaires.length === 0 ? (
                <div className="xb-empty">暂无商业问卷项目（新建项目后会实时显示在这里）</div>
              ) : (
                <table className="xb-table">
                  <thead>
                    <tr>
                      <th>问卷 ID</th>
                      <th>标题</th>
                      <th>状态</th>
                      <th>目标样本</th>
                      <th>创建时间</th>
                    </tr>
                  </thead>
                  <tbody>
                    {questionnaires.map((q) => (
                      <tr
                        key={q.id}
                        onClick={() => {
                          setRouteForm((f) => ({ ...f, totalTarget: q.targetCompletes || 100 }));
                          setDrawer({ type: 'route', record: q });
                        }}
                      >
                        <td className="xb-mono" style={{ fontSize: 12 }}>{q.id.slice(0, 12)}…</td>
                        <td style={{ fontWeight: 500 }}>{q.title || '未命名问卷'}</td>
                        <td><span className="xb-pill xb-pill-info">{q.status || 'DRAFT'}</span></td>
                        <td className="xb-mono">{q.targetCompletes ?? '—'}</td>
                        <td className="xb-mono" style={{ fontSize: 12, color: '#666' }}>{fmtDate(q.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* ④ 数据清洗与导出 */}
        {activeMenu === 'qc' && (
          <section className="xb-card">
            <div className="xb-card-head">
              <h2 className="xb-card-title">3C 数据清洗与干净 CSV 导出（点击项目打开右侧质检抽屉）</h2>
              <span className="xb-pill xb-pill-warn">待质检 {pendingQcCount} 份</span>
            </div>
            <div className="xb-table-wrap">
              {questionnaires.length === 0 ? (
                <div className="xb-empty">暂无待清洗的问卷项目</div>
              ) : (
                <table className="xb-table">
                  <thead>
                    <tr>
                      <th>问卷 ID</th>
                      <th>标题</th>
                      <th>状态</th>
                      <th>创建时间</th>
                    </tr>
                  </thead>
                  <tbody>
                    {questionnaires.map((q) => (
                      <tr
                        key={q.id}
                        onClick={() => {
                          setQcResult(null);
                          setDrawer({ type: 'qc', record: q });
                        }}
                      >
                        <td className="xb-mono" style={{ fontSize: 12 }}>{q.id.slice(0, 12)}…</td>
                        <td style={{ fontWeight: 500 }}>{q.title || '未命名问卷'}</td>
                        <td><span className="xb-pill xb-pill-info">{q.status || 'DRAFT'}</span></td>
                        <td className="xb-mono" style={{ fontSize: 12, color: '#666' }}>{fmtDate(q.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* ⑤ 财务与入账 */}
        {activeMenu === 'finance' && (
          <>
            <section className="xb-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
              <div className="xb-kpi-card">
                <div className="xb-kpi-label"><span>加密支付已到账（Cryptomus）</span></div>
                <div className="xb-kpi-value">{fmtUsd(overview?.finance?.cryptoPaidCents)}</div>
                <div className="xb-kpi-sub">共 {overview?.finance?.cryptoPaidCount || 0} 笔已结算</div>
              </div>
              <div className="xb-kpi-card">
                <div className="xb-kpi-label"><span>银行转账已核准</span></div>
                <div className="xb-kpi-value">{fmtUsd(overview?.finance?.bankApprovedCents)}</div>
                <div className="xb-kpi-sub">共 {overview?.finance?.bankApprovedCount || 0} 笔入账</div>
              </div>
              <div className="xb-kpi-card">
                <div className="xb-kpi-label"><span>待审核银行转账</span></div>
                <div className="xb-kpi-value">{pendingTransfersCount}</div>
                <div className="xb-kpi-sub">点击下方待审行即可一键通过/拒绝</div>
              </div>
            </section>

            <section className="xb-card">
              <div className="xb-tabs">
                <button type="button" className={`xb-tab ${financeTab === 'bank' ? 'is-active' : ''}`} onClick={() => setFinanceTab('bank')}>
                  银行转账 ({finance.bankTransfers.length})
                </button>
                <button type="button" className={`xb-tab ${financeTab === 'crypto' ? 'is-active' : ''}`} onClick={() => setFinanceTab('crypto')}>
                  加密支付 ({finance.cryptoPayments.length})
                </button>
                <button type="button" className={`xb-tab ${financeTab === 'ledger' ? 'is-active' : ''}`} onClick={() => setFinanceTab('ledger')}>
                  余额账本 ({finance.balanceTransactions.length})
                </button>
              </div>

              <div className="xb-table-wrap">
                {financeTab === 'bank' && (
                  finance.bankTransfers.length === 0 ? (
                    <div className="xb-empty">暂无银行转账申报记录</div>
                  ) : (
                    <table className="xb-table">
                      <thead>
                        <tr>
                          <th>付款人</th>
                          <th>申报金额</th>
                          <th>转账日期</th>
                          <th>状态</th>
                          <th>提交时间</th>
                        </tr>
                      </thead>
                      <tbody>
                        {finance.bankTransfers.map((c) => (
                          <tr
                            key={c.id}
                            onClick={() => {
                              setBankRejectReason('');
                              setDrawer({ type: 'bank', record: c });
                            }}
                          >
                            <td style={{ fontWeight: 500 }}>{c.payerName || c.userId}</td>
                            <td className="xb-mono" style={{ fontWeight: 600 }}>{fmtUsd(c.amountCents)}</td>
                            <td className="xb-mono">{c.transferDate || '—'}</td>
                            <td>
                              <span className={`xb-pill ${c.status === 'approved' ? 'xb-pill-ok' : c.status === 'rejected' ? 'xb-pill-bad' : 'xb-pill-warn'}`}>
                                {c.status}
                              </span>
                            </td>
                            <td className="xb-mono" style={{ fontSize: 12, color: '#666' }}>{fmtDate(c.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                )}

                {financeTab === 'crypto' && (
                  finance.cryptoPayments.length === 0 ? (
                    <div className="xb-empty">暂无加密支付记录</div>
                  ) : (
                    <table className="xb-table">
                      <thead>
                        <tr>
                          <th>订单号</th>
                          <th>渠道</th>
                          <th>金额</th>
                          <th>状态</th>
                          <th>时间</th>
                        </tr>
                      </thead>
                      <tbody>
                        {finance.cryptoPayments.map((p) => (
                          <tr key={p.id}>
                            <td className="xb-mono">{p.orderId}</td>
                            <td>{p.provider}</td>
                            <td className="xb-mono" style={{ fontWeight: 600 }}>{fmtUsd(p.amountCents)}</td>
                            <td><span className={`xb-pill ${p.status === 'PAID' ? 'xb-pill-ok' : 'xb-pill-muted'}`}>{p.status}</span></td>
                            <td className="xb-mono" style={{ fontSize: 12, color: '#666' }}>{fmtDate(p.paidAt || p.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                )}

                {financeTab === 'ledger' && (
                  finance.balanceTransactions.length === 0 ? (
                    <div className="xb-empty">暂无余额变动流水</div>
                  ) : (
                    <table className="xb-table">
                      <thead>
                        <tr>
                          <th>类型</th>
                          <th>金额</th>
                          <th>说明</th>
                          <th>时间</th>
                        </tr>
                      </thead>
                      <tbody>
                        {finance.balanceTransactions.map((t) => (
                          <tr key={t.id}>
                            <td><span className="xb-pill xb-pill-info">{t.type}</span></td>
                            <td className="xb-mono" style={{ fontWeight: 600 }}>{fmtUsd(t.amountCents)}</td>
                            <td>{t.description || '—'}</td>
                            <td className="xb-mono" style={{ fontSize: 12, color: '#666' }}>{fmtDate(t.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                )}
              </div>
            </section>
          </>
        )}

        {/* ⑥ 系统与通道 */}
        {activeMenu === 'system' && (
          <div className="xb-grid-2">
            <section className="xb-card">
              <div className="xb-card-head">
                <h2 className="xb-card-title">Resend 邮箱拆域状态</h2>
                <Mail size={16} color="#2E4980" />
              </div>
              <div className="xb-card-body">
                <div className="xb-kv-list">
                  <div className="xb-kv">
                    <div className="xb-kv-label">交易发件地址</div>
                    <div className="xb-kv-val xb-mono" style={{ fontSize: 12 }}>{overview?.mail?.transactionalFrom || '—'}</div>
                  </div>
                  <div className="xb-kv">
                    <div className="xb-kv-label">营销发件地址</div>
                    <div className="xb-kv-val xb-mono" style={{ fontSize: 12 }}>{overview?.mail?.marketingFrom || '—'}</div>
                  </div>
                  <div className="xb-kv">
                    <div className="xb-kv-label">隔离状态</div>
                    <div className="xb-kv-val">{overview?.mail?.domainsIsolated ? '已隔离（健康）' : '未隔离'}</div>
                  </div>
                  <div className="xb-kv">
                    <div className="xb-kv-label">退订抑制名单</div>
                    <div className="xb-kv-val xb-mono">{overview?.mail?.suppressedCount ?? 0}</div>
                  </div>
                </div>
              </div>
            </section>

            <section className="xb-card">
              <div className="xb-card-head">
                <h2 className="xb-card-title">供应商与自托管问卷入口</h2>
                <Database size={16} color="#2E4980" />
              </div>
              <div className="xb-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="xb-kv">
                  <div className="xb-kv-label">已接入供应商 / 合作方数</div>
                  <div className="xb-kv-val xb-mono">{partners.length}</div>
                </div>
                <div className="xb-kv">
                  <div className="xb-kv-label">GuanyiSearch 问卷引擎</div>
                  <div className="xb-kv-val" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 13 }}>
                    <span className="xb-pill xb-pill-ok">LimeSurvey 已启用</span>
                    <a
                      className="xb-btn xb-btn-secondary"
                      href="https://survey.guanyisearch.com/index.php/admin"
                      target="_blank"
                      rel="noreferrer"
                    >
                      打开问卷引擎管理
                    </a>
                    <a href="https://survey.guanyisearch.com/" target="_blank" rel="noreferrer" style={{ fontSize: 12, color: '#2E4980' }}>
                      受访者入口
                    </a>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* 右侧统一滑出操作抽屉 */}
      {drawer && (
        <div className="xb-drawer-backdrop" onClick={() => setDrawer(null)}>
          <aside className="xb-drawer" onClick={(e) => e.stopPropagation()}>
            <header className="xb-drawer-head">
              <h3 className="xb-drawer-title">
                {drawer.type === 'panelist' && `受访者治理 · ${drawer.record.publicId}`}
                {drawer.type === 'route' && `分发路由 · ${drawer.record.title || drawer.record.id}`}
                {drawer.type === 'qc' && `3C 数据清洗 · ${drawer.record.title || drawer.record.id}`}
                {drawer.type === 'bank' && `银行转账审核 · ${fmtUsd(drawer.record.amountCents)}`}
              </h3>
              <button type="button" className="xb-btn xb-btn-secondary" style={{ height: 30, padding: '0 8px' }} onClick={() => setDrawer(null)}>
                <X size={15} />
              </button>
            </header>

            <div className="xb-drawer-body">
              {drawer.type === 'panelist' && (
                <>
                  <div className="xb-kv-list">
                    <div className="xb-kv"><div className="xb-kv-label">质量分</div><div className="xb-kv-val xb-mono">{drawer.record.qualityScore}</div></div>
                    <div className="xb-kv"><div className="xb-kv-label">每周邀请上限</div><div className="xb-kv-val xb-mono">{drawer.record.weeklyInviteLimit}</div></div>
                    <div className="xb-kv"><div className="xb-kv-label">完成 / 淘汰</div><div className="xb-kv-val xb-mono">{drawer.record.completedCount} / {drawer.record.rejectedCount}</div></div>
                    <div className="xb-kv"><div className="xb-kv-label">画像撒谎次数</div><div className="xb-kv-val xb-mono">{drawer.record.contradictionCount}</div></div>
                  </div>
                  <div className="xb-field">
                    <label htmlFor="xb-excl-reason">排除原因（拉黑时填写）</label>
                    <input
                      id="xb-excl-reason"
                      className="xb-input"
                      placeholder="例如：多次跨项目画像不一致"
                      value={exclusionReason}
                      onChange={(e) => setExclusionReason(e.target.value)}
                    />
                  </div>
                </>
              )}

              {drawer.type === 'route' && (
                <>
                  <div className="xb-field">
                    <label>总目标完成数 (totalTarget)</label>
                    <input className="xb-input xb-mono" type="number" min={1} value={routeForm.totalTarget} onChange={(e) => setRouteForm((f) => ({ ...f, totalTarget: e.target.value }))} />
                  </div>
                  <div className="xb-field">
                    <label>预计通过率 IR (0.01 - 1.0)</label>
                    <input className="xb-input xb-mono" type="number" step="0.05" min={0.05} max={1} value={routeForm.expectedIncidenceRate} onChange={(e) => setRouteForm((f) => ({ ...f, expectedIncidenceRate: e.target.value }))} />
                  </div>
                  <div className="xb-kv-list">
                    <div className="xb-field">
                      <label>国家代码</label>
                      <input className="xb-input xb-mono" maxLength={2} value={routeForm.country} onChange={(e) => setRouteForm((f) => ({ ...f, country: e.target.value.toUpperCase() }))} />
                    </div>
                    <div className="xb-field">
                      <label>奖励金币</label>
                      <input className="xb-input xb-mono" type="number" min={0} value={routeForm.rewardCoins} onChange={(e) => setRouteForm((f) => ({ ...f, rewardCoins: e.target.value }))} />
                    </div>
                  </div>
                  <label className="xb-checkbox">
                    <input type="checkbox" checked={routeForm.autoOverflow} onChange={(e) => setRouteForm((f) => ({ ...f, autoOverflow: e.target.checked }))} />
                    <span>自有样本库存不足时，自动溢流至供应商拉单池</span>
                  </label>
                </>
              )}

              {drawer.type === 'qc' && (
                <>
                  <label className="xb-checkbox">
                    <input type="checkbox" checked={qcForm.aiOpenEndCheck} onChange={(e) => setQcForm((f) => ({ ...f, aiOpenEndCheck: e.target.checked }))} />
                    <Sparkles size={14} color="#2E4980" />
                    <span>开启 AI 开放题语义质检（DeepSeek 扫出敷衍/AI 套话）</span>
                  </label>
                  <label className="xb-checkbox">
                    <input type="checkbox" checked={qcForm.settlePanelists} onChange={(e) => setQcForm((f) => ({ ...f, settlePanelists: e.target.checked }))} />
                    <span>质检后自动结算受访者质量分与锁定金币（通过解冻 / 淘汰没收）</span>
                  </label>
                  {qcResult && (
                    <div className="xb-kv">
                      <div className="xb-kv-label">本次清洗结果</div>
                      <pre className="xb-mono" style={{ fontSize: 12, margin: 0, whiteSpace: 'pre-wrap' }}>
                        {JSON.stringify(qcResult, null, 2)}
                      </pre>
                    </div>
                  )}
                </>
              )}

              {drawer.type === 'bank' && (
                <>
                  <div className="xb-kv-list">
                    <div className="xb-kv"><div className="xb-kv-label">付款人</div><div className="xb-kv-val">{drawer.record.payerName || '—'}</div></div>
                    <div className="xb-kv"><div className="xb-kv-label">申报金额</div><div className="xb-kv-val xb-mono">{fmtUsd(drawer.record.amountCents)}</div></div>
                    <div className="xb-kv"><div className="xb-kv-label">转账日期</div><div className="xb-kv-val xb-mono">{drawer.record.transferDate || '—'}</div></div>
                    <div className="xb-kv"><div className="xb-kv-label">当前状态</div><div className="xb-kv-val">{drawer.record.status}</div></div>
                  </div>
                  {drawer.record.status === 'pending' && (
                    <div className="xb-field">
                      <label>拒绝原因（仅拒绝时填写）</label>
                      <input className="xb-input" placeholder="例如：银行流水未匹配到该笔汇款" value={bankRejectReason} onChange={(e) => setBankRejectReason(e.target.value)} />
                    </div>
                  )}
                </>
              )}
            </div>

            <footer className="xb-drawer-foot">
              {drawer.type === 'panelist' && (
                drawer.record.isExcluded ? (
                  <button type="button" className="xb-btn xb-btn-primary" disabled={busy} onClick={() => handleToggleExclusion(drawer.record, false)}>
                    <CheckCircle2 size={14} /> 恢复派发资格
                  </button>
                ) : (
                  <button type="button" className="xb-btn xb-btn-danger" disabled={busy} onClick={() => handleToggleExclusion(drawer.record, true)}>
                    <AlertTriangle size={14} /> 移入排除名单
                  </button>
                )
              )}

              {drawer.type === 'route' && (
                <>
                  <button type="button" className="xb-btn xb-btn-secondary" disabled={busy} onClick={() => handleSyncOverflow(drawer.record)}>
                    同步配额防超收
                  </button>
                  <button type="button" className="xb-btn xb-btn-primary" disabled={busy} onClick={() => handleRouteSample(drawer.record)}>
                    触发自有优先 → 溢流
                  </button>
                </>
              )}

              {drawer.type === 'qc' && (
                <>
                  <button type="button" className="xb-btn xb-btn-secondary" disabled={busy} onClick={() => handleExportCsv(drawer.record, true)}>
                    <Download size={14} /> 导出干净 CSV
                  </button>
                  <button type="button" className="xb-btn xb-btn-primary" disabled={busy} onClick={() => handleRunQc(drawer.record)}>
                    <ShieldCheck size={14} /> 一键运行 3C 清洗
                  </button>
                </>
              )}

              {drawer.type === 'bank' && drawer.record.status === 'pending' && (
                <>
                  <button type="button" className="xb-btn xb-btn-danger" disabled={busy} onClick={() => handleBankDecision(drawer.record, 'reject')}>
                    拒绝并通知
                  </button>
                  <button type="button" className="xb-btn xb-btn-primary" disabled={busy} onClick={() => handleBankDecision(drawer.record, 'approve')}>
                    通过入账并发收据
                  </button>
                </>
              )}
            </footer>
          </aside>
        </div>
      )}
    </div>
  );
}
