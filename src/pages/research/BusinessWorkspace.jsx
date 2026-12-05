import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  BarChart3,
  Building2,
  Check,
  ClipboardList,
  FileText,
  FolderPlus,
  GraduationCap,
  Landmark,
  LoaderCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Sprout,
  Trash2,
  UserRound,
  UsersRound,
  X,
  Zap,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Toaster } from '@/components/ui/sonner';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { completeBusinessResearchOnboarding, createBusinessPayment, createBusinessProject, decideBusinessProjectQuote, deleteBusinessProject, getBusinessOnboarding, getBusinessQuestionnaireDrafts, getBusinessWorkspace, submitBusinessProject, updateBusinessProject } from '../../api/realApi';
import { useAuth } from '../../components/AuthContext';
import BusinessBalanceChip, { BUSINESS_BALANCE_REFRESH_EVENT } from '../../components/BusinessBalanceChip';
import CompletionDialog from '../../components/CompletionDialog';
import BusinessPageLoader from '../../components/BusinessPageLoader';
import BusinessProjectCategoryTabs from '../../components/BusinessProjectCategoryTabs';
import { businessProjectStatusDescriptions } from '../../constants/businessProjectStatus';
import { getNewProjectChooserCopy } from '../../constants/newProjectChooserCopy';
import { getCustomSubmissionCopy } from '../../constants/customSubmissionCopy';
import BusinessLanguagePicker from '../../components/BusinessLanguagePicker';
import NotificationBell from '../../components/NotificationBell';
import Logo from '../../components/Logo';
import { useLanguage, withLanguage } from '../../components/LanguageContext';
import './Business.css';
import '../../components/BusinessRail.css';
import BusinessTopNav from '../../components/BusinessTopNav';
import BusinessContactBand from '../../components/BusinessContactBand';
import BusinessWorkspaceFooter from '../../components/BusinessWorkspaceFooter';
import AtlasTypewriter from '../../components/AtlasTypewriter';
import BusinessTour from '../../components/BusinessTour';
import { setOnboardingOpen } from '../../components/onboardingGate';
import welcomeMarketImage from '../../assets/business/welcome-market-exploration.jpg';
import './BusinessWorkspaceTheme.css';
import './BusinessResearchType.css';
import './BusinessNewProjectChooser.css';
import './BusinessCustomSubmission.css';
import './BusinessWorkspaceChrome.css';
import BusinessProjectSheet from './BusinessProjectSheet';
import { clientNextStep, clientStepConfirm, clientStepNote, submitClientStep } from '../../components/businessNextStep';
import { canDeleteProject, isReportReleased, pick, statusLabel } from '../../content/projectStatus';


const emptyProject = {
  title: '',
  researchGoal: '',
  audienceDescription: '',
  studyFormat: 'SURVEY',
  serviceCategory: 'SURVEY',
  countries: '',
  languages: '',
  targetParticipants: '',
  estimatedMinutes: '',
  timeline: '',
  incentiveBudget: 'NEED_GUIDANCE',
  additionalContext: '',
};

const projectCategoryCopy = {
  'zh-CN': { ALL: '全部', SURVEY: '调查', CUSTOM_RESEARCH: '定制研究', QUALITATIVE_SUPPORT: '定性研究支持' },
  'zh-Hant': { ALL: '全部', SURVEY: '調查', CUSTOM_RESEARCH: '客製研究', QUALITATIVE_SUPPORT: '定性研究支持' },
  'en-US': { ALL: 'All', SURVEY: 'Survey', CUSTOM_RESEARCH: 'Custom research', QUALITATIVE_SUPPORT: 'Qualitative research support' },
  'en-GB': { ALL: 'All', SURVEY: 'Survey', CUSTOM_RESEARCH: 'Custom research', QUALITATIVE_SUPPORT: 'Qualitative research support' },
};
const projectViewDetailsCopy = {
  'zh-CN': '查看详情',
  'zh-Hant': '查看詳情',
  'en-US': 'View details',
  'en-GB': 'View details',
};

const projectCategory = (project) => {
  if (['SURVEY', 'CUSTOM_RESEARCH', 'QUALITATIVE_SUPPORT'].includes(project.serviceCategory)) return project.serviceCategory;
  if (project.questionnaire || project.studyFormat === 'SURVEY') return 'SURVEY';
  if (['INTERVIEW', 'GROUP_DISCUSSION', 'USABILITY_TEST'].includes(project.studyFormat)) return 'QUALITATIVE_SUPPORT';
  return 'CUSTOM_RESEARCH';
};
const legacyVisibleInProjects = (project) => {
  /* Drafts belong in the list: a client who creates a project and then opens
     "Projects" must find it there, the way YouGov's list has a Drafts tab.
     Only cancelled projects are hidden. The earlier filter also hid anything
     whose questionnaire was still a draft, which silently removed projects
     that were waiting on the client. */
  return String(project.status || '').toUpperCase() !== 'CANCELLED';
};

/* /business/projects and /business/results are real routes (the Delivery menu
   points at them). ?view= stays as the older address for the same views, plus
   the questionnaire hub that the 24-hour survey entry still uses. */
const viewFromLocation = (pathname, search) => {
  const path = String(pathname || '').replace(/\/+$/, '');
  if (path.endsWith('/business/projects')) return 'projects';
  if (path.endsWith('/business/results')) return 'results';
  const requested = new URLSearchParams(search || '').get('view');
  return ['home', 'projects', 'results'].includes(requested) ? requested : 'home';
};

const projectTypes = {
  questionnaire: {
    eyebrow: 'QUESTIONNAIRE DESIGN',
    title: 'Request a questionnaire',
    description: 'Tell us the decision and audience. We will prepare the questionnaire for your project.',
    button: 'Request design',
    icon: ClipboardList,
    format: 'SURVEY',
    category: 'SURVEY',
  },
  research: {
    eyebrow: 'MANAGED RESEARCH',
    title: 'Request research support',
    description: 'Plan interviews, usability work, discussions, or a study that needs participant recruitment.',
    button: 'Request support',
    icon: UsersRound,
    format: 'INTERVIEW',
    category: 'QUALITATIVE_SUPPORT',
  },
};

const chooserProducts = [
  { key: 'customSurvey', type: 'questionnaire', icon: ClipboardList },
  { key: 'researchSupport', type: 'research', icon: UsersRound },
  { key: 'selfService', type: 'selfService', icon: Zap },
];

const organizationTypeOptions = [
  { value: 'BUSINESS', title: 'Business or commercial organisation', description: 'I am planning research for a company, brand, agency, retailer, or commercial team.', icon: Building2 },
  { value: 'RESEARCH_OR_EDUCATION', title: 'Research or education institution', description: 'I am working with a university, school, research centre, or academic project.', icon: GraduationCap },
  { value: 'NONPROFIT_OR_PUBLIC', title: 'Non-profit or public organisation', description: 'I am planning research for a charity, community organisation, public body, or civic programme.', icon: Landmark },
];

function onboardingStorageKey(user) {
  const identity = String(user?.id || user?.email || '').trim().toLowerCase();
  return identity ? `guanyi-business-onboarding:${identity}` : '';
}

function welcomeStorageKey(user) {
  const identity = String(user?.id || user?.email || '').trim().toLowerCase();
  return identity ? `guanyi-business-welcome:${identity}` : '';
}

function hasSeenWorkspaceWelcome(user) {
  const key = welcomeStorageKey(user);
  if (!key || typeof window === 'undefined') return false;
  return window.localStorage.getItem(key) === 'seen';
}

function storeWorkspaceWelcome(user) {
  const key = welcomeStorageKey(user);
  if (!key || typeof window === 'undefined') return;
  window.localStorage.setItem(key, 'seen');
}

/* The tour follows the welcome card and is stored per account for the same
   reason the welcome flag is: one person's first visit must not silence the
   introduction for everyone on that browser (D-15). */
/* 2026-11-20：布局改版期间停用首访引导。新外壳拿掉了其中几个锚点（`search` 已不存在），
   引导会在首访时把整页压在遮罩下。等版式定稿后重做，再把这个开关打开。 */
const BUSINESS_TOUR_ENABLED = true;
/* 2026-11-20：首访三问向导暂时关闭。新版式下它只剩一层深色模糊遮罩，
   新账号一进来整页被压暗且看不到弹窗；等版式定稿后重做，再把开关打开。 */
const ONBOARDING_WIZARD_ENABLED = true;

function onboardingSkipKey(user) {
  const identity = String(user?.id || user?.email || '').trim().toLowerCase();
  return identity ? `guanyi-business-onboarding-skip:${identity}` : '';
}

function hasSkippedOnboarding(user) {
  const key = onboardingSkipKey(user);
  if (!key || typeof window === 'undefined') return false;
  return window.localStorage.getItem(key) === 'skipped';
}

function storeOnboardingSkipped(user) {
  const key = onboardingSkipKey(user);
  if (!key || typeof window === 'undefined') return;
  window.localStorage.setItem(key, 'skipped');
}

function tourStorageKey(user) {
  const identity = String(user?.id || user?.email || '').trim().toLowerCase();
  return identity ? `guanyi-business-tour:${identity}` : '';
}

function hasSeenBusinessTour(user) {
  const key = tourStorageKey(user);
  if (!key || typeof window === 'undefined') return false;
  return window.localStorage.getItem(key) === 'seen';
}

function storeBusinessTourSeen(user) {
  const key = tourStorageKey(user);
  if (!key || typeof window === 'undefined') return;
  window.localStorage.setItem(key, 'seen');
}

export default function BusinessWorkspace() {
  const { user, logout } = useAuth();
  const { language, publicCopy } = useLanguage();
  const copy = publicCopy.workspace.business;
  // Strings that used to be inline `language === 'zh-CN' ? ... : ...` ternaries
  // in this file. They now come from the language library, keyed by language.
  const workspaceUiMap = copy.workspaceUi || {};
  const ui = workspaceUiMap[language] || workspaceUiMap['en-US'] || {};
  // Copy that used to be hardcoded English in this file now comes from the
  // language library, keyed by language.
  const workspaceStaticMap = copy.workspaceStatic || {};
  const ws = workspaceStaticMap[language] || workspaceStaticMap['en-GB'] || {};
  // Home copy and the greeting used to be defined in this file (they were the
  // last page-local tables). They now come from the language library.
  const homeCopy = copy.workspaceHome || {};
  const workspaceText = (homeCopy.home || {})[language] || (homeCopy.home || {})['en-US'] || [];
  const workspaceGreeting = (target, useReturning) => {
    if (useReturning) return (homeCopy.greetingReturning || {})[target] || 'Welcome back,';
    const labels = (homeCopy.greetingFirstVisit || {})[target] || ['Good morning,', 'Good afternoon,', 'Good evening,'];
    /* The visitor's own clock: this runs in the browser, so it follows their
       device time zone rather than the server's. 00:00–04:59 stays on the
       evening label instead of greeting someone at 3am with "Good morning". */
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return labels[0];
    if (hour >= 12 && hour < 18) return labels[1];
    return labels[2];
  };
  const briefCopy = copy.brief;
  const projectsCopy = copy.projects;
  const feedbackCopy = copy.feedback;
  const navigate = useNavigate();
  const location = useLocation();
  const [workspace, setWorkspace] = useState({ profile: null, projects: [] });
  const [questionnaireDrafts, setQuestionnaireDrafts] = useState([]);
  const [draftsError, setDraftsError] = useState(false);
  const [draftsReload, setDraftsReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [openChooser, setOpenChooser] = useState(false);
  const [customSubmitted, setCustomSubmitted] = useState(() => Boolean(location.state?.customSubmitted));
  const [openForm, setOpenForm] = useState(false);
  const [activeView, setActiveView] = useState(() => viewFromLocation(window.location.pathname, window.location.search));
  const [projectType, setProjectType] = useState('questionnaire');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [projectQuery, setProjectQuery] = useState('');
  const [form, setForm] = useState(emptyProject);
  const [submitting, setSubmitting] = useState(false);
  const [payingProjectId, setPayingProjectId] = useState('');
  const [message, setMessage] = useState('');
  const [detailProjectId, setDetailProjectId] = useState('');
  const [clientBusy, setClientBusy] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [quoteProject, setQuoteProject] = useState(null);
  const [quoteDecision, setQuoteDecision] = useState('');
  const [declineReason, setDeclineReason] = useState('');
  const [editorStarterOpen, setEditorStarterOpen] = useState(false);
  const [editorStarter, setEditorStarter] = useState({ title: '', researchGoal: '', audienceDescription: '' });
  const [editingProject, setEditingProject] = useState(null);
  const [briefProject, setBriefProject] = useState(null);
  const [projectMenuId, setProjectMenuId] = useState('');
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [onboarding, setOnboarding] = useState({ researchRole: '', researchIntent: '', organizationType: '' });
  const [onboardingSaving, setOnboardingSaving] = useState(false);
  const [onboardingError, setOnboardingError] = useState('');
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [cryptoPendingOpen, setCryptoPendingOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [projectPage, setProjectPage] = useState(1);
  const [messageIsError, setMessageIsError] = useState(false);
  const [greetingIsReturning, setGreetingIsReturning] = useState(false);

  const selectedTypeCopy = briefCopy[projectType];
  const chooserCopy = getNewProjectChooserCopy(language);
  const customSuccessCopy = getCustomSubmissionCopy(language);

  useEffect(() => {
    if (!location.state?.customSubmitted) return;
    navigate(withLanguage('/business/workspace?view=projects', language), { replace: true, state: {} });
  }, []);
  const tableLabels = String(language).startsWith('zh')
    ? { status: '状态', format: '形式', collect: '回收', created: '创建' }
    : { status: 'Status', format: 'Format', collect: 'Response', created: 'Created' };

  const studyFormatLabel = (format) => format === 'SURVEY'
    ? pick(language, '在线问卷', 'Online survey', '線上問卷')
    : briefCopy.methods.find(([value]) => value === format)?.[1] || String(format || '').replaceAll('_', ' ').toLowerCase();
  /* 项目阶段的中文与英文短名。英文不再把 SUBMITTED_FOR_REVIEW 整个摊开——
     它比列宽还长，会把下一列压重叠。 */
  const workspaceStatusLabel = (status) => statusLabel(status, language);
  /* Badge variants: ink for a funded/live project, outline while it waits on us
     or the client, muted for drafts, red only for a cancelled project. */
  /* 提示只有两种：错误留在页面里（红色），其余都走右上角 toast。 */
  const showError = (text) => { setMessageIsError(true); setMessage(text); };

  const statusBadgeVariant = (status) => {
    const value = String(status || '').toUpperCase();
    if (['FUNDED', 'RECRUITING', 'LIVE', 'COMPLETED', 'DELIVERED', 'ACCEPTED', 'QUESTIONNAIRE_APPROVED', 'PAID'].includes(value)) return 'default';
    if (value === 'CANCELLED') return 'destructive';
    if (['QUOTE_SENT', 'CLIENT_ACCEPTED', 'QUESTIONNAIRE_REVIEW'].includes(value)) return 'outline';
    return 'secondary';
  };
  const isQuestionnaire = projectType === 'questionnaire';
  const categoryLabels = projectCategoryCopy[language] || projectCategoryCopy['en-US'];
  /* One list for the Projects page: projects from the workspace plus every
     questionnaire draft. The projects endpoint leaves drafts out on purpose,
     so a self-serve draft used to exist only in the old questionnaire hub. */
  const allProjects = [
    ...workspace.projects,
    ...questionnaireDrafts.filter((draft) => draft && draft.id && !workspace.projects.some((project) => project.id === draft.id)),
  ];
  const projectPool = allProjects.filter((project) => project.visibleInProjects ?? legacyVisibleInProjects(project));
  const projectCategories = [
    { value: 'ALL', label: categoryLabels.ALL, count: projectPool.length },
    { value: 'SURVEY', label: categoryLabels.SURVEY, count: projectPool.filter((project) => projectCategory(project) === 'SURVEY').length },
    { value: 'CUSTOM_RESEARCH', label: categoryLabels.CUSTOM_RESEARCH, count: projectPool.filter((project) => projectCategory(project) === 'CUSTOM_RESEARCH').length },
    { value: 'QUALITATIVE_SUPPORT', label: categoryLabels.QUALITATIVE_SUPPORT, count: projectPool.filter((project) => projectCategory(project) === 'QUALITATIVE_SUPPORT').length },
  ];
  const filteredByCategory = activeFilter === 'ALL'
    ? projectPool
    : projectPool.filter((project) => projectCategory(project) === activeFilter);
  /* Search across the title and the category, the way the project lists in
     Qualtrics and Glowfeed let you find a study without scanning tabs. */
  const normalizedQuery = projectQuery.trim().toLowerCase();
  const visibleProjects = normalizedQuery
    ? filteredByCategory.filter((project) => [
      project.title,
      project.questionnaire?.title,
      categoryLabels[projectCategory(project)],
    ].some((value) => String(value || '').toLowerCase().includes(normalizedQuery)))
    : filteredByCategory;
  const PROJECTS_PER_PAGE = 9;
  const projectPageCount = Math.max(1, Math.ceil(visibleProjects.length / PROJECTS_PER_PAGE));
  const pagedProjects = visibleProjects.slice((projectPage - 1) * PROJECTS_PER_PAGE, projectPage * PROJECTS_PER_PAGE);
  useEffect(() => { setProjectPage(1); }, [activeFilter, normalizedQuery]);
  const questionnaireProjects = allProjects.filter((project) => project.questionnaire);
  /* Results are written by us and released to the client by hand. Only a
     released report shows up here; an unreleased one is not a result yet. */
  const resultProjects = questionnaireProjects.filter((project) => isReportReleased(project));
  const responseCount = questionnaireProjects.reduce((total, project) => total + Number(project.questionnaire?.responseCount || 0), 0);
  const questionnaireDraftCount = questionnaireProjects.filter((project) => project.questionnaire?.status === 'DRAFT').length;
  const planningCount = workspace.projects.filter((project) => ['SUBMITTED_FOR_REVIEW', 'QUOTE_REQUIRED', 'QUOTE_SENT', 'CLIENT_ACCEPTED'].includes(project.status)).length;
  const recentProjects = [...workspace.projects].sort((first, second) => new Date(second.updatedAt || 0) - new Date(first.updatedAt || 0));
  const displayName = String(user?.displayName || user?.email?.split('@')[0] || (ui.displayNameFallback)).trim();
  // True exactly when the wizard below renders. The welcome card can also be up
  // on its own, after the wizard closes.
  const wizardOpen = ONBOARDING_WIZARD_ENABLED && !loading && Boolean(workspace.profile) && !onboardingComplete && !tourOpen && !welcomeOpen;

  /* Both overlays are full-screen, but the document behind them stays
     scrollable: wheel over the (short) dialog chains to the page, and Space /
     PageDown scroll it regardless. That is what let the dashboard slide up
     under the wizard. Lock the document for as long as either overlay is up. */
  useEffect(() => {
    if (!wizardOpen) return undefined;
    const { body } = document;
    const previousOverflow = body.style.overflow;
    const previousPadding = body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPadding;
    };
  }, [wizardOpen]);

  useEffect(() => {
    setActiveView(viewFromLocation(location.pathname, location.search));
  }, [location.pathname, location.search]);

  /* /business/workspace?new=1 is how every surface reaches the new-project
     chooser (the greeting button opens it in place; research sends a route). */
  useEffect(() => {
    if (new URLSearchParams(location.search).get('new') !== '1') return;
    setOpenChooser(true);
    navigate(withLanguage('/business/workspace', language), { replace: true });
  }, [location.search]);

  const selectWorkspaceView = (view) => {
    const target = ({
      projects: '/business/projects',
      results: '/business/results',
      questionnaires: '/business/projects',
    })[view] || '/business/workspace';
    setActiveView(view === 'questionnaires' ? 'projects' : view);
    navigate(withLanguage(target, language));
  };

  // The rail itself lives in components/BusinessRail, shared with
  // /business/ai-brief. This page supplies only the current entry and what a
  // click does — every branch keeps the handler the 74px icon rail used.
  const handleRailSelect = (id) => {
    if (id === 'ai') { navigate(withLanguage('/business/ai-brief', language)); return; }
    selectWorkspaceView(id);
  };

  const workspaceSearchRef = useRef(null);
  const [workspaceQuery, setWorkspaceQuery] = useState('');

  // The top bar hands the question to the existing AI brief flow, which already
  // accepts `location.state.initialPrompt` and posts it to the guidance endpoint.
  const submitWorkspaceQuestion = (event) => {
    event.preventDefault();
    const question = workspaceQuery.trim();
    if (!question) { workspaceSearchRef.current?.focus(); return; }
    setWorkspaceQuery('');
    navigate(withLanguage('/business/ai-brief', language), { state: { initialPrompt: question } });
  };

  useEffect(() => {
    const focusSearch = (event) => {
      if (!(event.metaKey || event.ctrlKey) || String(event.key).toLowerCase() !== 'k') return;
      event.preventDefault();
      workspaceSearchRef.current?.focus();
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  /* Crypto returns to the workspace with ?payment=pending&provider=crypto. The
     cashier has not confirmed the payment by then, so the only honest message
     is "confirming": refresh the balance chip and strip the parameters so a
     reload does not show the dialog again. */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') !== 'pending' || params.get('provider') !== 'crypto') return;
    setCryptoPendingOpen(true);
    window.dispatchEvent(new Event(BUSINESS_BALANCE_REFRESH_EVENT));
    const url = new URL(window.location.href);
    url.searchParams.delete('payment');
    url.searchParams.delete('provider');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);

  useEffect(() => {
    let active = true;
    getBusinessWorkspace()
      .then(async (response) => {
        if (!active) return;
        setWorkspace(response.data);
        const hasSeenWelcome = hasSeenWorkspaceWelcome(user);
        const onboardingDraft = await getBusinessOnboarding()
          .then((data) => data?.onboarding || null)
          .catch(() => null);
        const savedOnThisDevice = onboardingDraft;
        const onboarded = Boolean(response.data.profile?.researchOnboardedAt || savedOnThisDevice || hasSkippedOnboarding(user));
        /* A first visit ALWAYS gets the time of day. Someone coming back gets
           "Welcome back" about half the time and the time of day otherwise, so
           the page does not read as a fixed banner. */
        setGreetingIsReturning(hasSeenWelcome && Math.random() < 0.5);
        /* Every account sees the introduction once — existing accounts included —
           because the flag is per user, not per browser. The order is: onboarding
           questions → welcome card → tour. A first visit walks the wizard first;
           the welcome card opens from saveOnboarding once that is finished, and
           its primary button starts the tour. */
        if (BUSINESS_TOUR_ENABLED && onboarded && !hasSeenBusinessTour(user)) setWelcomeOpen(true);
        const savedOrganizationType = organizationTypeOptions.some((option) => option.value === response.data.profile?.organizationType)
          ? response.data.profile.organizationType
          : savedOnThisDevice?.organizationType || '';
        setOnboarding({
          researchRole: response.data.profile?.researchRole || savedOnThisDevice?.researchRole || '',
          researchIntent: response.data.profile?.researchIntent || savedOnThisDevice?.researchIntent || '',
          organizationType: savedOrganizationType,
        });
        setOnboardingComplete(onboarded);
        const quoteId = new URLSearchParams(location.search).get('quote');
        const matchingProject = quoteId ? (response.data.projects || []).find((project) => project.latestQuote?.id === quoteId && project.latestQuote?.status === 'SENT') : null;
        if (matchingProject) setQuoteProject(matchingProject);
        // ?brief=<projectId> opens that project's brief, so the editor and the
        // audience step can link to the real dialog instead of the list.
        const briefId = new URLSearchParams(location.search).get('brief');
        const briefTarget = briefId ? (response.data.projects || []).find((project) => project.id === briefId) : null;
        if (briefTarget) setBriefProject(briefTarget);
      })
      .catch(() => {
        if (active) showError(feedbackCopy.loadProjects);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [feedbackCopy.loadProjects, location.search, user, reloadKey]);

  useEffect(() => {
    if (loading) return undefined;
    let active = true;
    setDraftsError(false);
    getBusinessQuestionnaireDrafts()
      .then((response) => {
        if (!active) return;
        setQuestionnaireDrafts(Array.isArray(response.questionnaireDrafts) ? response.questionnaireDrafts : []);
      })
      .catch(() => {
        if (!active) return;
        const fallback = workspace.projects.filter((project) => project.questionnaire?.status === 'DRAFT');
        setQuestionnaireDrafts(fallback);
        setDraftsError(fallback.length === 0);
      });
    return () => { active = false; };
  }, [loading, workspace.projects, draftsReload]);

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const chooseProjectType = (type) => {
    if (type === 'questionnaire') {
      navigate(withLanguage('/business/custom-questionnaire', language));
      return;
    }
    setProjectType(type);
    setForm({ ...emptyProject, studyFormat: projectTypes[type].format, serviceCategory: projectTypes[type].category });
    setEditingProject(null);
    setOpenChooser(false);
    setOpenForm(true);
  };

  const openNewProject = () => {
    setEditingProject(null);
    setForm(emptyProject);
    setOpenChooser(true);
  };

  const dismissCustomSubmitted = () => {
    setCustomSubmitted(false);
    navigate(withLanguage('/business/workspace?view=projects', language), { replace: true, state: {} });
  };

  const chooseProduct = (product) => {
    if (product.type === 'selfService') {
      setOpenChooser(false);
      navigate(withLanguage('/business/audience-plan', language));
      return;
    }
    if (product.type === 'research') {
      setOpenChooser(false);
      navigate(withLanguage('/business/research-support', language));
      return;
    }
    chooseProjectType(product.type);
  };

  const createEditorDraft = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true); setMessage('');
    try {
      const response = await createBusinessProject({
        title: editorStarter.title,
        researchGoal: editorStarter.researchGoal,
        audienceDescription: editorStarter.audienceDescription,
        studyFormat: 'SURVEY', serviceCategory: 'SURVEY', countries: '', languages: '', incentiveBudget: 'NEED_GUIDANCE', additionalContext: '', selfServiceQuestionnaire: true,
      });
      setEditorStarterOpen(false);
      setEditorStarter({ title: '', researchGoal: '', audienceDescription: '' });
      navigate(withLanguage(`/business/projects/${response.data.project.id}`, language));
    } catch {
      showError(feedbackCopy.createError);
    } finally { setSubmitting(false); }
  };

  const saveOnboarding = async () => {
    if (!onboarding.researchRole || !onboarding.researchIntent || (onboarding.researchRole === 'ORGANIZATION' && !onboarding.organizationType) || onboardingSaving) return;
    setOnboardingSaving(true);
    setOnboardingError('');
    try {
      /* The API takes `organizationType` only for an organisation; for an
         individual it derives INDEPENDENT_RESEARCHER itself. Sending the
         sentinel `INDEPENDENT_RESEARCHER` in the body was rejected by the
         route's enum with a 400, so every "individual" signup was unable to
         finish onboarding. Keep the local state (the org step needs it), just
         do not put it on the wire. */
      /* One write, one endpoint: the older fallback to PUT /business/onboarding
         left two records to keep in step and could report success while the
         research profile stayed empty. */
      const response = await completeBusinessResearchOnboarding({
        researchRole: onboarding.researchRole,
        researchIntent: onboarding.researchIntent,
        ...(onboarding.researchRole === 'ORGANIZATION' ? { organizationType: onboarding.organizationType } : {}),
      });
      setWorkspace((current) => ({ ...current, profile: response.data.profile }));
      setOnboardingComplete(true);
      if (BUSINESS_TOUR_ENABLED && !hasSeenBusinessTour(user)) setWelcomeOpen(true);
    } catch {
      /* Inside the dialog: the page-level banner sits behind the dimmed
         overlay, so a failure used to look like a button that does nothing. */
      setOnboardingError(feedbackCopy.savePreferencesError);
    } finally {
      setOnboardingSaving(false);
    }
  };

  /* Skipping is a dismissal, not an answer: nothing is written, the questions
     come back on the next visit, and the tour does not chain straight after. */
  const skipOnboarding = () => {
    if (onboardingSaving) return;
    /* Per account on this device, like the welcome and tour flags: a skip means
       the questions stay out of the way instead of returning every load. */
    storeOnboardingSkipped(user);
    setOnboardingComplete(true);
    setOnboardingError('');
  };

  useEffect(() => {
    if (!wizardOpen) return undefined;
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      storeOnboardingSkipped(user);
      setOnboardingComplete(true);
      setOnboardingError('');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wizardOpen]);

  /* The announcement modal lives on the route wrapper, so the workspace tells
     it when the introduction is on screen. */
  useEffect(() => {
    setOnboardingOpen(wizardOpen || welcomeOpen || tourOpen);
    return () => setOnboardingOpen(false);
  }, [wizardOpen, welcomeOpen, tourOpen]);

  const advanceOnboarding = () => {
    setOnboardingError('');
    if (onboardingStep === 0 && onboarding.researchRole) {
      setOnboardingStep(1);
      return;
    }
    if (onboardingStep === 1 && onboarding.researchIntent) {
      if (onboarding.researchRole === 'ORGANIZATION') setOnboardingStep(2);
      else saveOnboarding();
      return;
    }
    if (onboardingStep === 2) saveOnboarding();
  };

  const openEditProject = (project) => {
    const type = project.studyFormat === 'SURVEY' ? 'questionnaire' : 'research';
    setProjectType(type);
    setForm({
      title: project.title || '', researchGoal: project.researchGoal || '', audienceDescription: project.audienceDescription || '',
      studyFormat: project.studyFormat || projectTypes[type].format, serviceCategory: project.serviceCategory || projectTypes[type].category, countries: project.countries || '', languages: project.languages || '',
      targetParticipants: project.targetParticipants || '', estimatedMinutes: project.estimatedMinutes || '', timeline: project.timeline || '',
      incentiveBudget: project.incentiveBudget || 'NEED_GUIDANCE', additionalContext: project.additionalContext || '',
    });
    setProjectMenuId('');
    setEditingProject(project);
    setOpenForm(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setMessage('');
    try {
      const payload = {
        ...form,
        targetParticipants: form.targetParticipants || undefined,
        estimatedMinutes: form.estimatedMinutes || undefined,
        ...(editingProject ? {} : { selfServiceQuestionnaire: isQuestionnaire }),
      };
      const response = editingProject
        ? await updateBusinessProject(editingProject.id, payload)
        : await createBusinessProject(payload);
      setWorkspace((current) => ({ ...current, projects: editingProject
        ? current.projects.map((project) => project.id === editingProject.id ? response.data.project : project)
        : [response.data.project, ...current.projects] }));
      setForm(emptyProject);
      setOpenForm(false);
      setEditingProject(null);
      if (!editingProject && isQuestionnaire && response.data.project?.id) {
        navigate(withLanguage(`/business/projects/${response.data.project.id}`, language));
        return;
      }
      toast.success(editingProject ? feedbackCopy.briefUpdated : isQuestionnaire ? feedbackCopy.questionnaireReady : feedbackCopy.briefReady);
    } catch (error) {
      showError(feedbackCopy.createError);
    } finally {
      setSubmitting(false);
    }
  };

  const deleteProject = (project) => {
    if (submitting) return;
    setProjectMenuId('');
    setPendingDelete(project);
  };

  const confirmDeleteProject = async () => {
    const project = pendingDelete;
    if (!project || submitting) return;
    setSubmitting(true); setMessage('');
    try {
      await deleteBusinessProject(project.id);
      setWorkspace((current) => ({ ...current, projects: current.projects.filter((item) => item.id !== project.id) }));
      setQuestionnaireDrafts((current) => current.filter((item) => item.id !== project.id));
      toast.success(feedbackCopy.deleted);
    } catch (error) {
      const code = error?.response?.data?.code || '';
      showError(code === 'BUSINESS_PROJECT_DELETE_LOCKED'
        ? pick(language, '这个项目已经进入执行阶段，不能删除。', 'This project has started fieldwork and cannot be deleted.', '這個專案已經進入執行階段，不能刪除。')
        : feedbackCopy.deleteError);
    } finally { setSubmitting(false); setPendingDelete(null); }
  };

  const requestProposal = async (project) => {
    if (submitting) return;
    setSubmitting(true); setMessage('');
    try {
      const response = await submitBusinessProject(project.id);
      setWorkspace((current) => ({ ...current, projects: current.projects.map((item) => item.id === project.id ? response.data.project : item) }));
      toast.success(feedbackCopy.submitted);
    } catch (error) {
      showError(feedbackCopy.submitError);
    } finally { setSubmitting(false); }
  };

  const decideQuote = async (decision) => {
    const project = quoteProject;
    const quote = project?.latestQuote;
    if (!project || !quote || submitting) return;
    setSubmitting(true); setMessage('');
    try {
      const response = await decideBusinessProjectQuote(project.id, quote.id, { decision, ...(decision === 'DECLINE' && declineReason.trim() ? { declineReason: declineReason.trim() } : {}) });
      setWorkspace((current) => ({ ...current, projects: current.projects.map((item) => item.id === project.id ? response.data.project : item) }));
      setQuoteProject(null); setQuoteDecision(''); setDeclineReason('');
      toast.success(decision === 'ACCEPT' ? feedbackCopy.quoteAccepted : feedbackCopy.quoteDeclined);
    } catch (error) {
      showError(feedbackCopy.quoteError);
    } finally { setSubmitting(false); }
  };

  /* The client's own next step. Quote and payment live here because they open
     the workspace's own dialogs; the other three are one POST each. */
  const runClientStep = async (project, kind) => {
    if (kind === 'publish') { setDetailProjectId(''); navigate(withLanguage(`/business/projects/${project.id}`, language)); return; }
    if (kind === 'quote') { setDetailProjectId(''); setQuoteProject(project); return; }
    if (kind === 'pay') { setDetailProjectId(''); await beginPayment(project); return; }
    const confirmText = clientStepConfirm(kind, language);
    if (confirmText && !window.confirm(confirmText)) return;
    setClientBusy(project.id);
    setMessage('');
    try {
      await submitClientStep(project, kind);
      toast.success(clientStepNote(kind, language));
      setDetailProjectId('');
      setReloadKey((value) => value + 1);
    } catch (error) {
      showError(clientStepNote(kind, language, error));
    } finally {
      setClientBusy('');
    }
  };

  /* Every modal in this page answers Escape. The brief viewer, the chooser and
     the create/edit form used to ignore it — the sheet and the quote dialog did
     not, so the page felt inconsistent. */
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      if (quoteProject) { setQuoteProject(null); return; }
      if (briefProject) { setBriefProject(null); return; }
      if (openForm) { setOpenForm(false); return; }
      if (openChooser) { setOpenChooser(false); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [quoteProject, briefProject, openForm, openChooser]);

  const beginPayment = async (project) => {
    if (payingProjectId) return;
    setPayingProjectId(project.id); setMessage('');
    try {
      const response = await createBusinessPayment(project.id);
      const payment = response.data?.payment;
      if (!payment) throw new Error('PAYMENT_RESPONSE_INVALID');
      setWorkspace((current) => ({ ...current, projects: current.projects.map((item) => item.id === project.id ? { ...item, latestPayment: payment } : item) }));
      if (payment.checkoutUrl) {
        window.location.assign(payment.checkoutUrl);
        return;
      }
      /* No checkout URL: the payment came out of the balance and is already
         settled. Treating that as "unavailable" told a charged client their
         payment had failed. */
      if (['PAID', 'SUCCEEDED', 'COMPLETED', 'CAPTURED'].includes(String(payment.status || '').toUpperCase())) {
        window.dispatchEvent(new Event(BUSINESS_BALANCE_REFRESH_EVENT));
        toast.success(language.startsWith('zh') ? '付款已确认，项目继续。' : 'Payment confirmed. The project moves on.');
        setReloadKey((value) => value + 1);
        return;
      }
      showError(ws.workspace.paymentUnavailable);
    } catch (error) {
      showError(error.response?.data?.message || ws.workspace.paymentUnavailable);
    } finally { setPayingProjectId(''); }
  };

  /* Closing the introduction does NOT make this a returning visit in the same
     session: the greeting keeps its time of day, and "Welcome back" starts on
     the next visit, when both flags are already set. */
  const closeTour = () => {
    storeWorkspaceWelcome(user);
    storeBusinessTourSeen(user);
    setTourOpen(false);
  };

  const finishTour = () => {
    storeWorkspaceWelcome(user);
    storeBusinessTourSeen(user);
    setTourOpen(false);
  };

  /* The welcome card sits between the three questions and the tour: after the
     questions are saved the card opens, and its primary button starts the tour.
     Skipping marks the tour as seen so it does not reappear on the next visit;
     the account menu can still replay it. */
  const startWelcomeTour = () => {
    setWelcomeOpen(false);
    if (BUSINESS_TOUR_ENABLED && !hasSeenBusinessTour(user)) setTourOpen(true);
  };

  const skipWelcome = () => {
    setWelcomeOpen(false);
    storeWorkspaceWelcome(user);
    storeBusinessTourSeen(user);
  };

  /* Replay from the account menu. Return to the overview first: the tour is
     anchored to elements that only exist there. */
  const replayTour = () => {
    selectWorkspaceView('home');
    setTourOpen(true);
  };

  /* 问句用无衬线，字号、行高、字距照对外问卷模板；序号和进度条也照模板。 */
  const onboardingTotal = onboarding.researchRole === 'ORGANIZATION' ? 3 : 2;
  const onboardingTitle = String(copy.onboarding?.titles?.[onboardingStep] || '');
  const onboardingStepLabel = String(copy.onboarding?.step || 'Step {current} of {total}')
    .replace('{current}', String(onboardingStep + 1))
    .replace('{total}', String(onboardingTotal));

  return (
    <TooltipProvider delayDuration={300}>
    <main className={`business-workspace${activeView === 'questionnaires' ? ' business-workspace--questionnaire-hub' : ''}`}>
      <BusinessTopNav activeId={activeView} onReplayTour={BUSINESS_TOUR_ENABLED ? replayTour : undefined} />
      <div className="business-workspace-body business-workspace-body--topnav">
        {activeView === 'home' ? <section className="business-projects business-workspace-home">
          <header className="business-dashboard-header"><div><p className="business-dashboard-hero-line">{publicCopy.hero.lines.slice(1).join(' ')}</p><h1><span>{workspaceGreeting(language, greetingIsReturning)}</span><strong>{displayName}.</strong></h1><p className="business-dashboard-intro">{workspaceText[0]}</p><button className="business-hero-cta" type="button" data-tour="primary" onClick={() => openNewProject()}>{workspaceText[1]}<ArrowRight size={16} /></button></div></header>
          <section className="business-overview" aria-label={workspaceText[7]} data-tour="overview">
            <header className="business-overview-head">
              <div>
                <h2>{workspaceText[7]}</h2>
              </div>
              <button type="button" onClick={() => selectWorkspaceView('results')}>
                {workspaceText[9]} <ArrowRight size={14} aria-hidden="true" />
              </button>
            </header>
            <div className="business-overview-grid">
              {[
                { id: 'projects', icon: ClipboardList, label: workspaceText[10], value: workspace.projects.length, target: 'projects' },
                { id: 'questionnaires', icon: Pencil, label: workspaceText[11], value: questionnaireDraftCount, target: 'projects' },
                { id: 'planning', icon: FileText, label: workspaceText[12], value: planningCount, target: 'projects' },
                { id: 'results', icon: BarChart3, label: workspaceText[13], value: responseCount, target: 'results' },
              ].map((stat) => {
                const StatIcon = stat.icon;
                return (
                  <Card key={stat.id} className="shadow-none transition-colors hover:border-[#CFCBC1]">
                    <button type="button" className="flex min-h-[96px] w-full items-center gap-3 px-[18px] py-4 text-left" onClick={() => selectWorkspaceView(stat.target)}>
                      <span className="business-overview-icon"><StatIcon size={17} /></span>
                      <span className="business-overview-body">
                        <small>{stat.label}</small>
                        <strong>{stat.value}</strong>
                      </span>
                      <ArrowRight className="business-overview-arrow ml-auto" size={15} aria-hidden="true" />
                    </button>
                  </Card>
                );
              })}
            </div>
          </section>
          {message && <Alert variant={messageIsError ? 'destructive' : 'default'} className="mt-6"><AlertTitle>{message}</AlertTitle></Alert>}
          <div className="business-dashboard-grid">
            
            <section className="business-dashboard-recent"><header><div><h2>{workspaceText[14]}</h2><p>{workspaceText[15]}</p></div><button type="button" onClick={() => selectWorkspaceView('projects')}>{workspaceText[16]}</button></header>{recentProjects.length ? <div>{recentProjects.map((project) => <button key={project.id} type="button" onClick={() => selectWorkspaceView('projects')}><Badge variant={statusBadgeVariant(project.status)}>{workspaceStatusLabel(project.status)}</Badge><strong>{project.title}</strong><small>{project.questionnaire?.responseCount || 0} {copy.results.responses} · {categoryLabels[projectCategory(project)]} · {pick(language, '更新于 ', 'Updated ', '更新於 ')}{new Date(project.updatedAt || project.createdAt || Date.now()).toLocaleDateString(language.startsWith('zh') ? 'zh-CN' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' })}</small><ArrowRight size={15} /></button>)}</div> : <div className="business-dashboard-empty"><ClipboardList size={24} /><strong>{workspaceText[17]}</strong><button type="button" onClick={openNewProject}>{projectsCopy.getStarted}</button></div>}</section>
          </div>
          <BusinessContactBand />
        </section> : activeView === 'questionnaires' ? <section className="business-projects business-questionnaire-hub">
          <div className="business-projects-head"><div><p className="business-eyebrow">{ui.questionnaireEyebrow}</p><h1>{workspaceText[11]}</h1><p>{ui.questionnaireIntro}</p></div><button className="business-button" type="button" onClick={() => navigate(withLanguage('/business/audience-plan', language))}><Plus size={16} /> {ui.planAudience}</button></div>
          {loading ? <BusinessPageLoader label={feedbackCopy.loadingProjects} /> : draftsError ? <div className="business-questionnaire-load-error" role="alert"><strong>{language.startsWith('zh') ? '草稿加载失败' : 'Could not load drafts'}</strong><p>{language.startsWith('zh') ? '这不代表草稿被删除。请重试。' : 'Your drafts are not deleted. Try again.'}</p><button type="button" onClick={() => setDraftsReload((value) => value + 1)}>{language.startsWith('zh') ? '重试' : 'Retry'}</button></div> : questionnaireDrafts.length ? <div className="business-questionnaire-hub-list">{questionnaireDrafts.map((project) => {
            const questionnaire = project.questionnaire || {};
            const status = String(questionnaire.status || project.status || 'DRAFT');
            /* Questionnaire states are not project states: projectsCopy.statuses
               has no PUBLISHED / PENDING_REVIEW, so the badge used to print the
               raw enum. Map them here, per language, never show the code. */
            const statusLabel = ({
              DRAFT: ui.draftBadge || pick(language, '草稿', 'Draft', '草稿'),
              PENDING_REVIEW: pick(language, '审核中', 'In review', '審核中'),
              APPROVED: pick(language, '已通过', 'Approved', '已通過'),
              PUBLISHED: pick(language, '已发布', 'Published', '已發布'),
              ARCHIVED: pick(language, '已归档', 'Archived', '已歸檔'),
            })[status] || projectsCopy.statuses?.[status] || status;
            const questionCount = Number(questionnaire.questionCount || 0);
            const responseCount = Number(questionnaire.responseCount || 0);
            const stats = String(ui.questionStats || '{q} questions · {r} responses')
              .replace('{q}', String(questionCount))
              .replace('{r}', String(responseCount));
            return (
              <article key={project.id} className="business-questionnaire-card">
                <div className="business-questionnaire-card-preview" aria-hidden="true">
                  <span className="business-questionnaire-card-preview-title" />
                  <span className="business-questionnaire-card-preview-line" />
                  <span className="business-questionnaire-card-preview-line is-short" />
                  <span className="business-questionnaire-card-preview-choice" />
                  <span className="business-questionnaire-card-preview-choice" />
                </div>
                <div className="business-questionnaire-card-body">
                  <Badge variant={statusBadgeVariant(status)}>{statusLabel}</Badge>
                  <h2>{questionnaire.title || project.title}</h2>
                  <p>{stats}</p>
                  <div className="business-questionnaire-card-actions">
                    <Link className="business-project-open" to={withLanguage(`/business/projects/${project.id}`, language)}>{ui.openEditor} <ArrowRight size={15} /></Link>
                    {questionnaire.status === 'PUBLISHED' && (isReportReleased(project)
                      ? <Link className="business-project-open business-project-results" to={withLanguage(`/business/projects/${project.id}/results`, language)}><BarChart3 size={15} /> {projectsCopy.viewResults}</Link>
                      : <span className="business-project-open is-pending" aria-disabled="true">{pick(language, '报告整理中', 'Report in progress', '報告整理中')}</span>)}
                    {project.status === 'DRAFT' && <button type="button" className="business-project-open business-project-delete" onClick={() => deleteProject(project)} disabled={submitting}><Trash2 size={15} /> {projectsCopy.deleteDraft}</button>}
                  </div>
                </div>
              </article>
            );
          })}</div> : <p className="business-questionnaire-empty">{ui.noDraftsTitle}</p>}
        </section> : activeView === 'results' ? <section className="business-projects business-results-index">
          <div className="business-projects-head"><div><h1>{pick(language, '结果', 'Results', '結果')}</h1></div></div>
          {loading ? <BusinessPageLoader label={feedbackCopy.loadingResults} /> : resultProjects.length ? <div className="business-results-index-list">{resultProjects.map((project) => <article key={project.id}><div><h2>{project.questionnaire?.title || project.title}</h2><span>{project.questionnaire?.responseCount || 0} {copy.results.responses}</span></div><Link className="business-button" to={withLanguage(`/business/projects/${project.id}/results`, language)}>{copy.results.view} <ArrowRight size={16} /></Link></article>)}</div> : <Empty className="business-results-empty"><EmptyHeader><EmptyMedia variant="icon"><BarChart3 size={24} /></EmptyMedia><EmptyTitle>{copy.results?.noResultsTitle || pick(language, '暂无结果', 'No results yet', '暫無結果')}</EmptyTitle></EmptyHeader><EmptyContent><Button type="button" onClick={openNewProject}>{pick(language, '开展一项研究', 'Start a study', '開展一項研究')}</Button></EmptyContent></Empty>}
        </section> : <section className="business-projects">
          <div className="business-projects-head">
            <div>
              <p className="business-eyebrow">{projectsCopy.eyebrow}</p>
              <h1>{projectsCopy.title}</h1>
              <p>{projectsCopy.intro}</p>
            </div>
            <div className="business-project-head-actions">
              {projectPool.length > 0 && (
                <label className="business-project-search">
                  <Search size={15} strokeWidth={1.8} aria-hidden="true" />
                  <input
                    type="search"
                    value={projectQuery}
                    onChange={(event) => setProjectQuery(event.target.value)}
                    placeholder={pick(language, '搜索项目', 'Search projects', '搜尋專案')}
                    aria-label={pick(language, '搜索项目', 'Search projects', '搜尋專案')}
                  />
                </label>
              )}
              <button className="business-button" type="button" onClick={openNewProject}>{pick(language, '开展一项研究', 'Start a study', '開展一項研究')} <ArrowRight size={17} /></button>
            </div>
          </div>

          {message && <Alert variant={messageIsError ? 'destructive' : 'default'} className="mt-6"><AlertTitle>{message}</AlertTitle></Alert>}

          {loading ? (
            <div className="business-project-cards" aria-busy="true" aria-label={feedbackCopy.loadingProjects}>
              {[0, 1, 2].map((index) => (
                <Card key={index} className="shadow-none p-5">
                  <div className="flex items-start justify-between gap-6">
                    <div className="flex-1 space-y-3">
                      <Skeleton className="h-4 w-[42%]" />
                      <Skeleton className="h-3 w-[68%]" />
                      <Skeleton className="h-3 w-[30%]" />
                    </div>
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </div>
                </Card>
              ))}
            </div>
          ) : projectPool.length ? (
            <>
              <BusinessProjectCategoryTabs
                items={projectCategories}
                value={activeFilter}
                onChange={setActiveFilter}
                ariaLabel={projectsCopy.title}
              />

              <div className="business-project-cards">
                {pagedProjects.map((project) => {
                  const collected = Number(project.questionnaire?.responseCount || 0);
                  const target = Number(project.targetParticipants || 0);
                  const percent = target ? Math.min((collected / target) * 100, 100) : 0;
                  const paid = Number(project.latestPayment?.amount || 0);
                  const nextStep = clientNextStep(project, language);
                  const released = isReportReleased(project);
                  const questionnaireLabel = project.questionnaire?.status === 'PUBLISHED'
                    ? pick(language, '打开问卷', 'Open questionnaire', '開啟問卷')
                    : projectsCopy.openDraft;
                  return (
                    <article
                      className="business-project-card"
                      key={project.id}
                      onClick={() => setDetailProjectId(project.id)}
                    >
                      <header>
                        <Badge variant={statusBadgeVariant(project.status)}>{workspaceStatusLabel(project.status)}</Badge>
                        <button type="button" className="business-project-card-more" onClick={(event) => { event.stopPropagation(); setProjectMenuId((current) => current === project.id ? '' : project.id); }} aria-label={projectsCopy.actions.replace('{title}', project.title)} aria-expanded={projectMenuId === project.id}><MoreHorizontal size={17} /></button>
                        {projectMenuId === project.id && (
                          <div className="business-project-card-menu">
                            <button type="button" onClick={() => { setBriefProject(project); setProjectMenuId(''); }}><FileText size={14} /> {projectsCopy.viewBrief}</button>
                            {project.status === 'DRAFT' && <button type="button" onClick={() => openEditProject(project)}><Pencil size={14} /> {projectsCopy.editBrief}</button>}
                            {canDeleteProject(project) && <button className="is-danger" type="button" onClick={() => deleteProject(project)}><Trash2 size={14} /> {pick(language, '删除项目', 'Delete project', '刪除專案')}</button>}
                          </div>
                        )}
                      </header>
                      <h2>
                        <button type="button" className="business-project-card-title" onClick={(event) => { event.stopPropagation(); setDetailProjectId(project.id); }}>
                          {project.title}
                        </button>
                      </h2>
                      <p className="business-project-card-meta">
                        {({ SURVEY: pick(language, '自助调查', 'Self-serve survey', '自助調查'),
                            CUSTOM_RESEARCH: pick(language, '定制研究', 'Managed research', '客製研究'),
                            QUALITATIVE_SUPPORT: pick(language, '定性支持', 'Qualitative support', '質性支持'),
                          })[projectCategory(project)]}<span>·</span>
                        {studyFormatLabel(project.studyFormat)}<span>·</span>
                        {pick(language, '更新于 ', 'Updated ', '更新於 ')}{project.updatedAt || project.createdAt ? new Date(project.updatedAt || project.createdAt).toLocaleDateString(language.startsWith('zh') ? 'zh-CN' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                      </p>
                      <div className="business-project-card-progress">
                        <span>{collected} / {target || '—'}</span>
                        <Progress value={percent} className="h-1 bg-[#f2f1ec]" />
                      </div>
                      {/* The card turns over on hover: information while
                          resting, actions while pointed at — the way YouGov's
                          recent-surveys card behaves. It is a real element, not
                          display:none, so Tab reaches it and :focus-within
                          turns the card over for keyboard users. */}
                      <div className="business-project-card-actions" onClick={(event) => event.stopPropagation()}>
                        {nextStep && (
                          <button type="button" className="business-project-card-cta" onClick={() => runClientStep(project, nextStep.kind)} disabled={clientBusy === project.id}>
                            {clientBusy === project.id ? <LoaderCircle className="animate-spin" size={14} /> : nextStep.label}
                          </button>
                        )}
                        <button type="button" className="business-project-card-row" onClick={() => setDetailProjectId(project.id)}>
                          {projectViewDetailsCopy[language] || projectViewDetailsCopy['en-US']} <ArrowRight size={14} aria-hidden="true" />
                        </button>
                        {released ? (
                          <Link className="business-project-card-row" to={withLanguage(`/business/projects/${project.id}/results`, language)}>
                            {projectsCopy.viewResults} <ArrowRight size={14} aria-hidden="true" />
                          </Link>
                        ) : project.questionnaire && (
                          <Link className="business-project-card-row" to={withLanguage(`/business/projects/${project.id}`, language)}>
                            {questionnaireLabel} <ArrowRight size={14} aria-hidden="true" />
                          </Link>
                        )}
                        {canDeleteProject(project) && (
                          <button type="button" className="business-project-card-row is-danger" onClick={() => deleteProject(project)}>
                            {pick(language, '删除项目', 'Delete project', '刪除專案')} <Trash2 size={14} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
                {!visibleProjects.length && (
                  <div className="business-project-filter-empty">
                    <strong>{normalizedQuery
                      ? pick(language, '没有匹配的项目', 'No matching projects', '沒有符合的專案')
                      : pick(language, '暂无项目', 'No projects yet', '暫無項目')}</strong>
                  </div>
                )}
              </div>
              {projectPageCount > 1 && (
                <Pagination className="mt-8">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        onClick={(event) => { event.preventDefault(); setProjectPage((page) => Math.max(1, page - 1)); }}
                        className={projectPage === 1 ? 'pointer-events-none opacity-50' : ''}
                      />
                    </PaginationItem>
                    {Array.from({ length: projectPageCount }, (_, index) => index + 1).map((page) => (
                      <PaginationItem key={page}>
                        <PaginationLink
                          href="#"
                          isActive={page === projectPage}
                          onClick={(event) => { event.preventDefault(); setProjectPage(page); }}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(event) => { event.preventDefault(); setProjectPage((page) => Math.min(projectPageCount, page + 1)); }}
                        className={projectPage === projectPageCount ? 'pointer-events-none opacity-50' : ''}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </>
          ) : (
            <Empty className="business-projects-empty">
              <EmptyHeader><EmptyMedia variant="icon"><FolderPlus size={24} /></EmptyMedia><EmptyTitle>{pick(language, '暂无项目', 'No projects yet', '暫無項目')}</EmptyTitle><EmptyDescription>{pick(language, '您尚未创建任何项目。立即创建您的第一个项目吧！', 'You have not created any project yet. Create your first project now.', '您尚未建立任何專案。立即建立您的第一個專案吧！')}</EmptyDescription></EmptyHeader>
              <EmptyContent><Button type="button" onClick={openNewProject}>{pick(language, '开展一项研究', 'Start a study', '開展一項研究')}</Button></EmptyContent>
            </Empty>
          )}
        </section>}
      </div>

      {activeView === 'home' && <BusinessWorkspaceFooter />}

      {customSubmitted && (
        <div className="business-custom-submission" role="dialog" aria-modal="true" aria-labelledby="business-custom-submission-title">
          <section>
            <span className="business-custom-submission-icon" aria-hidden="true"><Check size={48} strokeWidth={1.6} /></span>
            <h2 id="business-custom-submission-title">{customSuccessCopy.title}</h2>
            <p>{customSuccessCopy.body}</p>
            <button type="button" onClick={dismissCustomSubmitted} autoFocus>
              {customSuccessCopy.action} <ArrowRight size={18} strokeWidth={2} />
            </button>
          </section>
        </div>
      )}

      {openChooser && (
        <div className="business-project-modal business-project-modal--chooser" role="dialog" aria-modal="true" aria-labelledby="business-project-chooser-title">
          <section>
            <button className="business-modal-close" type="button" onClick={() => setOpenChooser(false)} aria-label={briefCopy.close}><X size={18} /></button>
            <h2 id="business-project-chooser-title">{chooserCopy.title}</h2>
            <p className="business-form-intro">{chooserCopy.intro}</p>
            <div className="business-product-list">
              {chooserProducts.map(({ key, type, icon: Icon }) => {
                const item = chooserCopy.products[key];
                if (!item) return null;
                return (
                  <button
                    type="button"
                    key={key}
                    className={key === 'selfService' ? 'is-self-service' : ''}
                    onClick={() => chooseProduct({ type })}
                  >
                    <span className="business-product-icon"><Icon size={20} /></span>
                    <span className="business-product-copy">
                      <span className="business-product-title">
                        <strong>{item.title}</strong>
                      </span>
                      <small>{item.description}</small>
                    </span>
                    <span className="business-product-action">{item.action} <ArrowRight size={16} /></span>
                  </button>
                );
              })}
            </div>
            <p className="business-product-note">{chooserCopy.note}</p>
          </section>
        </div>
      )}

      {openForm && (
        <div className="business-project-modal" role="dialog" aria-modal="true" aria-labelledby="business-project-title">
          <form onSubmit={submit}>
            <Tooltip><TooltipTrigger asChild><button className="business-modal-close" type="button" onClick={() => setOpenForm(false)} aria-label={briefCopy.close}><X size={18} /></button></TooltipTrigger><TooltipContent>{pick(language, '关闭', 'Close', '關閉')}</TooltipContent></Tooltip>
            <p className="business-eyebrow">{editingProject ? briefCopy.editKicker : selectedTypeCopy.eyebrow}</p>
            <h2 id="business-project-title">{editingProject ? briefCopy.editTitle : selectedTypeCopy.modalTitle}</h2>
            <p className="business-form-intro">
              {selectedTypeCopy.intro}
            </p>

            <label>
              {selectedTypeCopy.projectLabel}
              <Input name="title" value={form.title} onChange={update} placeholder={selectedTypeCopy.projectPlaceholder} required />
            </label>
            <section className="business-brief-section">
              <p>{briefCopy.decisionKicker}</p>
              <h3>{briefCopy.decisionTitle}</h3>
              <span>{briefCopy.decisionIntro}</span>
            </section>
            <label>
              {briefCopy.decisionLabel}
              <Textarea name="researchGoal" value={form.researchGoal} onChange={update} placeholder={briefCopy.decisionPlaceholder} required />
            </label>
            <label>
              {briefCopy.audienceLabel}
              <Textarea name="audienceDescription" value={form.audienceDescription} onChange={update} placeholder={briefCopy.audiencePlaceholder} required />
            </label>

            <div className="business-form-grid">
              <label>
                {briefCopy.marketLabel}
                <Input name="countries" value={form.countries} onChange={update} placeholder={briefCopy.marketPlaceholder} />
                <small>{briefCopy.marketHelp}</small>
              </label>
              <label>
                {briefCopy.languagesLabel}
                <Input name="languages" value={form.languages} onChange={update} placeholder={briefCopy.languagesPlaceholder} />
                <small>{briefCopy.languagesHelp}</small>
              </label>
            </div>

            <section className="business-brief-section">
              <p>{briefCopy.scopeKicker}</p>
              <h3>{briefCopy.scopeTitle}</h3>
              <span>{briefCopy.scopeIntro}</span>
            </section>
            <div className="business-form-grid">
              {isQuestionnaire ? (
                <label>
                  {selectedTypeCopy.timeLabel}
                  <Input name="estimatedMinutes" type="number" min="1" value={form.estimatedMinutes} onChange={update} placeholder={briefCopy.optionalPlaceholder} />
                </label>
              ) : (
                <>
                  <label>
                    {briefCopy.methodLabel}
                    <Select value={form.studyFormat} onValueChange={(value) => setForm((current) => ({ ...current, studyFormat: value }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {briefCopy.methods.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </label>
                  <label>
                    {selectedTypeCopy.timeLabel}
                    <Input name="estimatedMinutes" type="number" min="1" value={form.estimatedMinutes} onChange={update} placeholder={briefCopy.optionalPlaceholder} />
                  </label>
                </>
              )}
              <label>
                {briefCopy.participantsLabel}
                <Input name="targetParticipants" type="number" min="1" value={form.targetParticipants} onChange={update} placeholder={briefCopy.optionalPlaceholder} />
                <small>{briefCopy.participantsHelp}</small>
              </label>
              <label>
                {briefCopy.timelineLabel}
                <Input name="timeline" value={form.timeline} onChange={update} placeholder={briefCopy.timelinePlaceholder} />
              </label>
              <label>
                {briefCopy.incentiveLabel}
                <Select value={form.incentiveBudget} onValueChange={(value) => setForm((current) => ({ ...current, incentiveBudget: value }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {briefCopy.incentives.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </label>
            </div>

            <section className="business-brief-callout">
              <div>
                <p>{briefCopy.nextKicker}</p>
                <strong>{briefCopy.nextTitle}</strong>
                <span>{briefCopy.nextBody}</span>
              </div>
              <Sparkles size={20} />
            </section>

            <label>
              {briefCopy.contextLabel}
              <Textarea name="additionalContext" value={form.additionalContext} onChange={update} placeholder={selectedTypeCopy.contextPlaceholder} />
            </label>
            <button className="business-button" type="submit" disabled={submitting}>
              {submitting ? <LoaderCircle className="animate-spin" size={17} /> : editingProject ? briefCopy.saveChanges : briefCopy.save}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>
        </div>
      )}
      {briefProject && <div className="business-project-modal" role="dialog" aria-modal="true" aria-labelledby="business-brief-title"><section className="business-brief-dialog"><button className="business-modal-close" type="button" onClick={() => setBriefProject(null)} aria-label={projectsCopy.briefDialog.close}><X size={18} /></button><p className="business-eyebrow">{projectsCopy.briefDialog.eyebrow}</p><h2 id="business-brief-title">{briefProject.title}</h2><p>{briefProject.researchGoal}</p><dl><div><dt>{projectsCopy.briefDialog.audience}</dt><dd>{briefProject.audienceDescription}</dd></div><div><dt>{projectsCopy.briefDialog.format}</dt><dd>{studyFormatLabel(briefProject.studyFormat)}</dd></div>{briefProject.countries && <div><dt>{projectsCopy.briefDialog.market}</dt><dd>{briefProject.countries}</dd></div>}{briefProject.languages && <div><dt>{projectsCopy.briefDialog.languages}</dt><dd>{briefProject.languages}</dd></div>}{briefProject.targetParticipants && <div><dt>{projectsCopy.briefDialog.participants}</dt><dd>{briefProject.targetParticipants}</dd></div>}{briefProject.estimatedMinutes && <div><dt>{briefProject.studyFormat === 'SURVEY' ? projectsCopy.briefDialog.completionTime : projectsCopy.briefDialog.sessionTime}</dt><dd>{projectsCopy.briefDialog.minutes.replace('{minutes}', briefProject.estimatedMinutes)}</dd></div>}{briefProject.timeline && <div><dt>{projectsCopy.briefDialog.timing}</dt><dd>{briefProject.timeline}</dd></div>}<div><dt>{projectsCopy.briefDialog.incentives}</dt><dd>{projectsCopy.briefDialog.incentiveLabels[briefProject.incentiveBudget] || projectsCopy.briefDialog.incentiveLabels.NEED_GUIDANCE}</dd></div></dl>{briefProject.additionalContext && <section><strong>{projectsCopy.briefDialog.additional}</strong><p>{briefProject.additionalContext}</p></section>}<div className="business-brief-dialog-actions"><button type="button" onClick={() => setBriefProject(null)}>{projectsCopy.briefDialog.close}</button>{briefProject.status === 'DRAFT' && <button type="button" className="business-button" onClick={() => { setBriefProject(null); openEditProject(briefProject); }}>{projectsCopy.briefDialog.edit} <Pencil size={15} /></button>}</div></section></div>}
      {quoteProject?.latestQuote && <div className="business-project-modal" role="dialog" aria-modal="true" aria-labelledby="business-quote-title"><section className="business-quote-dialog"><button className="business-modal-close" type="button" onClick={() => setQuoteProject(null)} aria-label={briefCopy.close}><X size={18} /></button><p className="business-eyebrow">{projectsCopy.quote.eyebrow}</p><h2 id="business-quote-title">{projectsCopy.quote.title}</h2><p className="business-form-intro">{projectsCopy.quote.intro}</p><dl><div><dt>{projectsCopy.quote.project}</dt><dd>{quoteProject.title}</dd></div><div><dt>{projectsCopy.quote.quote}</dt><dd>{new Intl.NumberFormat(language, { style: 'currency', currency: quoteProject.latestQuote.currency || 'USD' }).format(quoteProject.latestQuote.amount || 0)}</dd></div>{quoteProject.latestQuote.validUntil && <div><dt>{projectsCopy.quote.validUntil}</dt><dd>{new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(new Date(quoteProject.latestQuote.validUntil))}</dd></div>}</dl><section className="business-quote-scope"><strong>{projectsCopy.quote.scope}</strong><p>{quoteProject.latestQuote.scope}</p>{quoteProject.latestQuote.terms && <><strong>{projectsCopy.quote.terms}</strong><p>{quoteProject.latestQuote.terms}</p></>}</section>{quoteDecision === 'DECLINE' && <label className="business-quote-decline">{projectsCopy.quote.declineQuestion}<Textarea value={declineReason} onChange={(event) => setDeclineReason(event.target.value)} maxLength={800} placeholder={projectsCopy.quote.declinePlaceholder} /></label>}<div className="business-quote-actions">{quoteDecision === 'DECLINE' ? <><button type="button" onClick={() => setQuoteDecision('')}>{projectsCopy.quote.keepReviewing}</button><button type="button" className="business-quote-decline-button" disabled={submitting} onClick={() => decideQuote('DECLINE')}>{submitting ? <LoaderCircle className="animate-spin" size={16} /> : projectsCopy.quote.declineQuote}</button></> : <><button type="button" onClick={() => setQuoteDecision('DECLINE')}>{projectsCopy.quote.decline}</button><button type="button" className="business-button" disabled={submitting} onClick={() => decideQuote('ACCEPT')}>{submitting ? <LoaderCircle className="animate-spin" size={16} /> : projectsCopy.quote.accept} <Check size={16} /></button></>}</div></section></div>}
      {editorStarterOpen && <div className="business-project-modal business-editor-starter-modal" role="dialog" aria-modal="true" aria-labelledby="business-editor-starter-title"><form onSubmit={createEditorDraft}><button className="business-modal-close" type="button" onClick={() => setEditorStarterOpen(false)} aria-label={briefCopy.close}><X size={18} /></button><p className="business-eyebrow">{ui.editorStarterEyebrow}</p><h2 id="business-editor-starter-title">{ui.editorStarterTitle}</h2><p className="business-form-intro">{ui.editorStarterIntro}</p><label>{ui.editorStarterName}<Input required minLength="3" value={editorStarter.title} onChange={(event) => setEditorStarter((current) => ({ ...current, title: event.target.value }))} placeholder={ui.editorStarterNamePlaceholder} /></label><label>{ui.editorStarterGoal}<Textarea required minLength="20" value={editorStarter.researchGoal} onChange={(event) => setEditorStarter((current) => ({ ...current, researchGoal: event.target.value }))} placeholder={ui.editorStarterGoalPlaceholder} /></label><label>{ui.editorStarterAudience}<Textarea required minLength="10" value={editorStarter.audienceDescription} onChange={(event) => setEditorStarter((current) => ({ ...current, audienceDescription: event.target.value }))} placeholder={ui.editorStarterAudiencePlaceholder} /></label><button className="business-button" type="submit" disabled={submitting}>{submitting ? <LoaderCircle className="animate-spin" size={16} /> : ui.editorStarterSubmit} {!submitting && <ArrowRight size={16} />}</button></form></div>}
      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => { if (!open) setPendingDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pick(language, '删除这个项目？', 'Delete this project?', '刪除這個專案？')}</AlertDialogTitle>
            <AlertDialogDescription>{feedbackCopy.deleteConfirm.replace('{title}', pendingDelete?.title || '')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{pick(language, '取消', 'Cancel', '取消')}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={confirmDeleteProject}>{pick(language, '删除', 'Delete', '刪除')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Toaster position="top-right" />
      {BUSINESS_TOUR_ENABLED && tourOpen && <BusinessTour open language={language} onClose={closeTour} onFinish={finishTour} />}
      {/* 引导：压在模糊工作区上的大弹窗（用户 2026-10-17，参照 YouGov）。
          背景是真工作区，答完这几问才关掉它并弹出欢迎弹窗。
          版式：顶部通栏进度条 → 字标 + 01/03 → 大标题 → 说明 → 卡片（图标砖 + 选中勾）→ 页脚按钮。 */}
      <CompletionDialog
        open={cryptoPendingOpen}
        title={language.startsWith('zh') ? '加密货币支付确认中' : 'Crypto payment confirming'}
        label={language.startsWith('zh') ? '加密货币支付确认中' : 'Crypto payment confirming'}
        onClose={() => setCryptoPendingOpen(false)}
        actions={(
          <button type="button" className="is-primary" onClick={() => setCryptoPendingOpen(false)}>
            {language.startsWith('zh') ? '知道了' : 'Got it'}
          </button>
        )}
      >
        <p>
          {language.startsWith('zh')
            ? '付款正在由托管方确认，到账后余额会自动更新，不需要再付一次。'
            : 'The custodian is confirming the payment. The balance updates automatically once it clears; there is no need to pay again.'}
        </p>
      </CompletionDialog>

      {welcomeOpen && (
        <div className="business-welcome" role="dialog" aria-modal="true" aria-labelledby="business-welcome-title">
          <section className="business-welcome-dialog">
            <button className="business-welcome-close" type="button" onClick={skipWelcome} aria-label={ui.welcomeDismiss}>
              <X size={16} />
            </button>
            <div className="business-welcome-copy">
              <header className="business-welcome-head">
                <Logo size="sm" variant="dark" />
              </header>
              <h1 id="business-welcome-title">{String(ui.welcomeHeading || '').replace('{name}', displayName)}</h1>
              <p className="business-welcome-body">{ui.welcomeBody}</p>
              <ul className="business-welcome-points">
                {[ui.welcomePoint1, ui.welcomePoint2, ui.welcomePoint3].map((point) => (
                  <li key={point}><Check size={15} aria-hidden="true" />{point}</li>
                ))}
              </ul>
              <footer className="business-welcome-actions">
                <button type="button" className="business-welcome-start" onClick={startWelcomeTour}>
                  {ui.welcomeStart}
                  <ArrowRight size={15} />
                </button>
              </footer>
            </div>
            <figure className="business-welcome-figure">
              <img src={welcomeMarketImage} alt="" />
            </figure>
          </section>
        </div>
      )}
      {wizardOpen && (
        <div className="business-onboarding" role="dialog" aria-modal="true" aria-labelledby="business-onboarding-title">
          <section className="business-onboarding-dialog">
            <header className="business-onboarding-head">
              <Logo size="sm" variant="dark" />
            </header>
            {/* 问卷模板的问句版式：细进度条 → 右侧 Step x of y → 问句（无衬线）→ 说明（衬线）→ 选项。无眉标。 */}
            <div className="business-onboarding-progress" role="progressbar" aria-valuemin="1" aria-valuemax={onboardingTotal} aria-valuenow={onboardingStep + 1} aria-label={onboardingStepLabel}>
              <span style={{ width: `${((onboardingStep + 1) / onboardingTotal) * 100}%` }} />
            </div>
            <span className="business-onboarding-step">{onboardingStepLabel}</span>
            <h1 id="business-onboarding-title">{onboardingTitle}</h1>
            <p className="business-onboarding-intro">{copy.onboarding.intros[onboardingStep]}</p>
            {onboardingStep === 0 && <div className="business-onboarding-options">
              <button type="button" className={onboarding.researchRole === 'INDEPENDENT' ? 'is-selected' : ''} onClick={() => setOnboarding((current) => ({ ...current, researchRole: 'INDEPENDENT', organizationType: 'INDEPENDENT_RESEARCHER' }))}>
                <strong>{copy.onboarding.individual[0]}</strong>
                <small>{copy.onboarding.individual[1]}</small>
                <span className="business-onboarding-option-check" aria-hidden="true"><Check size={16} /></span>
              </button>
              <button type="button" className={onboarding.researchRole === 'ORGANIZATION' ? 'is-selected' : ''} onClick={() => setOnboarding((current) => ({ ...current, researchRole: 'ORGANIZATION', organizationType: current.organizationType === 'INDEPENDENT_RESEARCHER' ? '' : current.organizationType }))}>
                <strong>{copy.onboarding.organisation[0]}</strong>
                <small>{copy.onboarding.organisation[1]}</small>
                <span className="business-onboarding-option-check" aria-hidden="true"><Check size={16} /></span>
              </button>
            </div>}
            {onboardingStep === 1 && <div className="business-onboarding-options">
              <button type="button" className={onboarding.researchIntent === 'INDEPENDENT_RESEARCH' ? 'is-selected' : ''} onClick={() => setOnboarding((current) => ({ ...current, researchIntent: 'INDEPENDENT_RESEARCH' }))}>
                <strong>{copy.onboarding.intents[0][0]}</strong>
                <small>{copy.onboarding.intents[0][1]}</small>
                <span className="business-onboarding-option-check" aria-hidden="true"><Check size={16} /></span>
              </button>
              <button type="button" className={onboarding.researchIntent === 'MARKET_EXPLORATION' ? 'is-selected' : ''} onClick={() => setOnboarding((current) => ({ ...current, researchIntent: 'MARKET_EXPLORATION' }))}>
                <strong>{copy.onboarding.intents[1][0]}</strong>
                <small>{copy.onboarding.intents[1][1]}</small>
                <span className="business-onboarding-option-check" aria-hidden="true"><Check size={16} /></span>
              </button>
              <button type="button" className={onboarding.researchIntent === 'MARKET_DECISION' ? 'is-selected' : ''} onClick={() => setOnboarding((current) => ({ ...current, researchIntent: 'MARKET_DECISION' }))}>
                <strong>{copy.onboarding.intents[2][0]}</strong>
                <small>{copy.onboarding.intents[2][1]}</small>
                <span className="business-onboarding-option-check" aria-hidden="true"><Check size={16} /></span>
              </button>
            </div>}
            {onboardingStep === 2 && <div className="business-onboarding-options">
              {organizationTypeOptions.map(({ value }, index) => <button type="button" key={value} className={onboarding.organizationType === value ? 'is-selected' : ''} onClick={() => setOnboarding((current) => ({ ...current, organizationType: value }))}>
                <strong>{copy.onboarding.organisationTypes[index][0]}</strong>
                <small>{copy.onboarding.organisationTypes[index][1]}</small>
                <span className="business-onboarding-option-check" aria-hidden="true"><Check size={16} /></span>
              </button>)}
            </div>}
            {onboardingError && <p className="business-onboarding-error" role="alert">{onboardingError}</p>}
            <footer className="business-onboarding-actions">
              <div className="business-onboarding-left">
                {onboardingStep > 0 && <button className="business-onboarding-back" type="button" onClick={() => setOnboardingStep((current) => current - 1)}>{copy.onboarding.back}</button>}
                <button className="business-onboarding-skip" type="button" onClick={skipOnboarding}>{copy.onboarding.skip || 'Skip'}</button>
              </div>
              <button className="business-onboarding-next" type="button" disabled={(onboardingStep === 0 && !onboarding.researchRole) || (onboardingStep === 1 && !onboarding.researchIntent) || (onboardingStep === 2 && !onboarding.organizationType) || onboardingSaving} onClick={advanceOnboarding}>
                {onboardingSaving ? <LoaderCircle className="animate-spin" size={16} /> : onboardingStep === (onboarding.researchRole === 'ORGANIZATION' ? 2 : 1) ? copy.onboarding.enter : copy.onboarding.continue}
                {!onboardingSaving && <ArrowRight size={15} />}
              </button>
            </footer>
          </section>
        </div>
      )}
      {detailProjectId && <BusinessProjectSheet projectId={detailProjectId} onClose={() => setDetailProjectId('')} onClientAction={runClientStep} onChanged={() => setReloadKey((value) => value + 1)} />}
    </main>
    </TooltipProvider>
  );
}
