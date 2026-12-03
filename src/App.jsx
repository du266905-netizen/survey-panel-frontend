import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AppLayout from './components/AppLayout';
import { useAuth } from './components/AuthContext';
import AdminConsole from './pages/admin/AdminConsole';
import AdminList from './pages/admin/AdminList';
import AdminProjects from './pages/admin/AdminProjects';
import { MODULES } from './pages/admin/modules';
import AdminSupportTickets from './pages/admin/AdminSupportTickets';
import AdminChangelog from './pages/admin/AdminChangelog';
import AdminBroadcast from './pages/admin/AdminBroadcast';
import AdminCustomers from './pages/admin/AdminCustomers';
import AdminReviews from './pages/admin/AdminReviews';
import AdminFinance from './pages/admin/AdminFinance';
import AdminApprovals from './pages/admin/AdminApprovals';
import AdminDelivery from './pages/admin/AdminDelivery';
import AdminMessages from './pages/admin/AdminMessages';
import AdminAiUsage from './pages/admin/AdminAiUsage';
import AnnouncementModal from './components/AnnouncementModal';
import AdminCustomerDetail from './pages/admin/AdminCustomerDetail';
import AdminSandbox from './pages/admin/AdminSandbox';
import AdminBusinessQuestionnaires from './pages/admin/AdminBusinessQuestionnaires';
import AdminDeliveryCenter from './pages/admin/AdminDeliveryCenter';
import MarketingAssets from './pages/home/MarketingAssets';
import AdminPartners from './pages/admin/AdminPartners';
import AdminPanelists from './pages/admin/AdminPanelists';
import AdminResearchOpportunities from './pages/admin/AdminResearchOpportunities';
import AdminRewards from './pages/admin/AdminRewards';
import ActivityDashboard from './pages/shared/ActivityDashboard';
import Dashboard from './pages/shared/Dashboard';
import DatabaseExplorer from './pages/shared/DatabaseExplorer';
import ForgotPassword from './pages/shared/ForgotPassword';
import About from './pages/home/About';
import IconBoard from './pages/shared/IconBoard';
import MarketEntry from './pages/solutions/MarketEntry';
import Qualitative from './pages/solutions/Qualitative';
import Quantitative from './pages/solutions/Quantitative';
import Audience from './pages/solutions/Audience';
import ProductPricing from './pages/solutions/ProductPricing';
import BrandComms from './pages/solutions/BrandComms';
import ChannelRetail from './pages/solutions/ChannelRetail';
import CustomerExperience from './pages/solutions/CustomerExperience';
import MixedMethods from './pages/solutions/MixedMethods';
import Careers from './pages/home/Careers';
import JobDetail from './pages/home/JobDetail';
import Contact from './pages/home/Contact';
import Rewards from './pages/participant/Rewards';
import HomeAtlas from './pages/home/HomeAtlas';
import Landing from './pages/home/Landing';
import NewsWall from './pages/home/NewsWall';
import NewsArticlePage from './pages/home/NewsArticlePage';
import PanelProfilePage from './pages/participant/PanelProfilePage';
import Profile from './pages/participant/Profile';
import ResetPassword from './pages/shared/ResetPassword';
import ResearchActivities from './pages/shared/ResearchActivities';
import SettlementReview from './pages/shared/SettlementReview';
import Settings from './pages/participant/Settings';
import SurveyList from './pages/participant/SurveyList';
import SurveyComplete from './pages/participant/SurveyComplete';
import SurveyPartners from './pages/participant/SurveyPartners';
import Team from './pages/participant/Team';
import RouteScrollManager from './components/RouteScrollManager';
import PageMotion from './components/PageMotion';
import PublicSiteLayout from './components/PublicSiteLayout';
import Terms from './pages/home/Terms';
import LegalPdfRedirect from './pages/home/LegalPdfRedirect';
import TrafficConsole from './pages/shared/TrafficConsole';
import Wallet from './pages/participant/Wallet';
import WorkerDetail from './pages/shared/WorkerDetail';
import WorkerMonitor from './pages/shared/WorkerMonitor';
import AgentPrecheck from './pages/participant/AgentPrecheck';
import SupportChatWidget from './components/SupportChatWidget';
import ChatwootWidget from './components/ChatwootWidget';
import { isAdminRole, isPanelistRole } from './utils/roles';
import { isBusinessRole } from './utils/roles';
import BusinessAccess from './pages/research/BusinessAccess';
import BusinessWorkspace from './pages/research/BusinessWorkspace';
import BusinessResearch from './pages/research/BusinessResearch';
import BusinessAiBrief from './pages/research/BusinessAiBrief';
import BusinessAudiencePlan from './pages/research/BusinessAudiencePlan';
import BusinessCustomQuestionnaireRequest from './pages/research/BusinessCustomQuestionnaireRequest';
import BusinessResearchSupportRequest from './pages/research/BusinessResearchSupportRequest';
import BusinessAccount from './pages/research/BusinessAccount';
import BusinessSettingsLayout from './pages/research/BusinessSettingsLayout';
import BusinessTeam from './pages/research/BusinessTeam';
import BusinessInvite from './pages/research/BusinessInvite';
import BusinessBilling from './pages/research/BusinessBilling';
import BusinessInvoiceDetail from './pages/research/BusinessInvoiceDetail';
import BusinessBankTransfer from './pages/research/BusinessBankTransfer';
import BusinessAddFunds from './pages/research/BusinessAddFunds';
import PublicPaymentLink from './pages/shared/PublicPaymentLink';
import HelpCenter from './pages/home/HelpCenter';
import BusinessBudget from './pages/research/BusinessBudget';
import BusinessQuestionnaireStudio from './pages/research/BusinessQuestionnaireStudio';
import BusinessAudience from './pages/research/BusinessAudience';
import BusinessQuote from './pages/research/BusinessQuote';
import BusinessPlans from './pages/research/BusinessPlans';
import BusinessPlanCheckout from './pages/research/BusinessPlanCheckout';
import BusinessResultsDashboard from './pages/research/BusinessResultsDashboard';
import PublicBusinessQuestionnaire from './pages/participant/PublicBusinessQuestionnaire';
import ChinaMarketInsights from './pages/home/ChinaMarketInsights';
import IndustryAutomotive from './pages/home/IndustryAutomotive';
import IndustryTravel from './pages/home/IndustryTravel';
import IndustryConsumer from './pages/home/IndustryConsumer';
import IndustryHealthcare from './pages/home/IndustryHealthcare';
import IndustryFinance from './pages/home/IndustryFinance';
import IndustrySocial from './pages/home/IndustrySocial';
import IndustryIndustrial from './pages/home/IndustryIndustrial';
import IndustryTech from './pages/home/IndustryTech';
import IndustryMedia from './pages/home/IndustryMedia';
import IndustryEcommerce from './pages/home/IndustryEcommerce';
import MarketingUnsubscribe from './pages/home/MarketingUnsubscribe';

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function PublicEntry({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/dashboard" replace /> : children;
}

function AdminRoute({ children }) {
  const { user } = useAuth();
  return isAdminRole(user?.role) ? children : <Navigate to="/dashboard" replace />;
}

function MemberRoute({ children }) {
  const { user } = useAuth();
  if (isAdminRole(user?.role)) return <Navigate to="/admin" replace />;
  return isBusinessRole(user?.role) ? <Navigate to="/business/workspace" replace /> : children;
}

function BusinessRoute({ children }) {
  const { user } = useAuth();
  return isBusinessRole(user?.role)
    ? <div className="business-translate-guard notranslate" translate="no" data-translate="no">{children}<AnnouncementModal /></div>
    : <Navigate to="/business/access" replace />;
}

function PublicPage({ children }) {
  return <PublicSiteLayout>{children}</PublicSiteLayout>;
}

function NewsRoute() {
  const { user } = useAuth();
  if (isAdminRole(user?.role)) return <Navigate to="/admin" replace />;
  return user ? (
    <AppLayout>
      <NewsWall />
    </AppLayout>
  ) : (
    <PublicPage><NewsWall /></PublicPage>
  );
}

function NewsArticleRoute() {
  const { user } = useAuth();
  return user ? (
    <AppLayout>
      <NewsArticlePage />
    </AppLayout>
  ) : (
    <PublicPage><NewsArticlePage /></PublicPage>
  );
}

function SurveyCompleteRoute() {
  const { user } = useAuth();
  if (isAdminRole(user?.role)) return <Navigate to="/admin" replace />;
  return user ? (
    <AppLayout>
      <SurveyComplete />
    </AppLayout>
  ) : (
    <PublicPage><SurveyComplete /></PublicPage>
  );
}

function SurveyWallRoute() {
  const { user } = useAuth();
  if (isAdminRole(user?.role)) return <Navigate to="/admin" replace />;
  return user ? (
    <AppLayout>
      <SurveyPartners />
    </AppLayout>
  ) : (
    <PublicPage><SurveyPartners /></PublicPage>
  );
}

/** 服务端状态统一走 TanStack Query：缓存 30 秒、失败重试一次、窗口聚焦不重拉。 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
  },
});

export default function App() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <QueryClientProvider client={queryClient}>
    <>
      <RouteScrollManager />
      <PageMotion>
      <Routes>
        <Route path="/login" element={<PublicEntry><Landing initialAuthMode="login" authOnly /></PublicEntry>} />
        <Route path="/register" element={<PublicEntry><Landing initialAuthMode="register" authOnly /></PublicEntry>} />
        {/* /join 的两卡片页 2026-10-25 撤掉，入口统一走 /access；旧链接不断。 */}
        <Route path="/join" element={<Navigate to="/access" replace />} />
        {/* 2026-11-29: 过渡页已删；Sign up 改成导航上的悬浮卡，旧链接仍回首页。 */}
        <Route path="/access" element={<Navigate to="/" replace />} />
        <Route path="/china-market-insights" element={<ChinaMarketInsights />} />
        <Route path="/solutions/market-entry" element={<PublicPage><MarketEntry /></PublicPage>} />
        <Route path="/solutions/qualitative" element={<PublicPage><Qualitative /></PublicPage>} />
        <Route path="/solutions/quantitative" element={<PublicPage><Quantitative /></PublicPage>} />
        <Route path="/solutions/audience" element={<PublicPage><Audience /></PublicPage>} />
        <Route path="/solutions/product-pricing" element={<PublicPage><ProductPricing /></PublicPage>} />
        <Route path="/solutions/brand-comms" element={<PublicPage><BrandComms /></PublicPage>} />
        <Route path="/solutions/channel-retail" element={<PublicPage><ChannelRetail /></PublicPage>} />
        <Route path="/solutions/customer-experience" element={<PublicPage><CustomerExperience /></PublicPage>} />
        <Route path="/solutions/mixed" element={<PublicPage><MixedMethods /></PublicPage>} />
        <Route path="/business/access" element={<BusinessAccess />} />
        <Route path="/business/login" element={<BusinessAccess />} />
        <Route path="/business/register" element={<BusinessAccess />} />
        <Route path="/business/workspace" element={<BusinessRoute><BusinessWorkspace /></BusinessRoute>} />
        {/* Delivery: real routes, one merged project list, and delivered reports. */}
        <Route path="/business/projects" element={<BusinessRoute><BusinessWorkspace /></BusinessRoute>} />
        <Route path="/business/results" element={<BusinessRoute><BusinessWorkspace /></BusinessRoute>} />
        <Route path="/business/research" element={<BusinessRoute><BusinessResearch /></BusinessRoute>} />
        <Route path="/business/ai-brief" element={<BusinessRoute><BusinessAiBrief /></BusinessRoute>} />
        <Route path="/business/audience-plan" element={<BusinessRoute><BusinessAudiencePlan /></BusinessRoute>} />
        <Route path="/business/custom-questionnaire" element={<BusinessRoute><BusinessCustomQuestionnaireRequest /></BusinessRoute>} />
        <Route path="/business/research-support" element={<BusinessRoute><BusinessResearchSupportRequest /></BusinessRoute>} />
        {/* Prototype with fixed demo numbers ("选项 A 48%"). Not real data, so it must not be reachable by a client. */}
        <Route path="/business/delivery-preview" element={<Navigate to="/business/workspace" replace />} />
        <Route path="/business/projects/:projectId/results" element={<BusinessRoute><BusinessResultsDashboard /></BusinessRoute>} />
        <Route element={<BusinessRoute><BusinessSettingsLayout /></BusinessRoute>}>
          <Route path="/business/account" element={<BusinessAccount />} />
          <Route path="/business/team" element={<BusinessTeam />} />
          <Route path="/business/billing" element={<BusinessBilling />} />
          <Route path="/business/billing/invoices/:id" element={<BusinessInvoiceDetail />} />
          <Route path="/business/budget" element={<BusinessBudget />} />
        </Route>
        <Route path="/business/plans" element={<BusinessRoute><BusinessPlans /></BusinessRoute>} />
        <Route path="/business/plans/checkout" element={<BusinessRoute><BusinessPlanCheckout /></BusinessRoute>} />
        <Route path="/business/invite" element={<BusinessInvite />} />
        <Route path="/business/team/invitations/:token" element={<BusinessInvite />} />
        <Route path="/business/add-funds" element={<BusinessRoute><BusinessAddFunds /></BusinessRoute>} />
        <Route path="/business/add-funds/bank-transfer" element={<BusinessRoute><BusinessBankTransfer /></BusinessRoute>} />
        {/* Public: the payer may not have an account here at all. */}
        <Route path="/pay/:token" element={<PublicPaymentLink />} />
        <Route path="/help" element={<HelpCenter />} />
        {/* The old workspace help landing was a transition page in front of the
            centre; the entry now goes straight to the articles. */}
        <Route path="/business/help" element={<Navigate to="/help" replace />} />
        <Route path="/help/:slug" element={<HelpCenter />} />
        <Route path="/business/projects/:projectId" element={<BusinessRoute><BusinessQuestionnaireStudio /></BusinessRoute>} />
        <Route path="/business/projects/:projectId/audience" element={<BusinessRoute><BusinessAudience /></BusinessRoute>} />
        <Route path="/business/projects/:projectId/quote" element={<BusinessRoute><BusinessQuote /></BusinessRoute>} />
        <Route path="/business/s/:publicId" element={<PublicBusinessQuestionnaire />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/business/forgot-password" element={<ForgotPassword />} />
        <Route path="/business/reset-password" element={<ResetPassword />} />
        {/* 2026-11-12: legal pages removed — every old URL opens the PDF. */}
        <Route path="/privacy" element={<LegalPdfRedirect en="/legal/guanyisearch-privacy-2026-09-en.pdf" zh="/legal/guanyisearch-privacy-2026-09-zh.pdf" />} />
        <Route path="/terms" element={<LegalPdfRedirect en="/legal/guanyisearch-terms-of-service-2026-09-en.pdf" zh="/legal/guanyisearch-terms-of-service-2026-09-zh.pdf" />} />
        <Route path="/legal/acceptable-use" element={<LegalPdfRedirect en="/legal/guanyisearch-acceptable-use-2026-09-en.pdf" zh="/legal/guanyisearch-acceptable-use-2026-09-zh.pdf" />} />
        <Route path="/email/unsubscribe" element={<MarketingUnsubscribe />} />
        <Route path="/business/terms" element={<LegalPdfRedirect en="/legal/guanyisearch-research-terms-2026-09-en.pdf" zh="/legal/guanyisearch-research-terms-2026-09-zh.pdf" />} />
        <Route path="/about" element={<PublicPage><About /></PublicPage>} />
        <Route path="/__icons" element={<IconBoard />} />
        <Route path="/rewards" element={<PublicPage><Rewards /></PublicPage>} />
        <Route path="/contact" element={<PublicPage><Contact /></PublicPage>} />
        <Route path="/our-approach" element={<Navigate to="/about" replace />} />
        <Route path="/industries/automotive" element={<PublicPage><IndustryAutomotive /></PublicPage>} />
        <Route path="/industries/travel" element={<PublicPage><IndustryTravel /></PublicPage>} />
        <Route path="/industries/consumer" element={<PublicPage><IndustryConsumer /></PublicPage>} />
        <Route path="/industries/healthcare" element={<PublicPage><IndustryHealthcare /></PublicPage>} />
        <Route path="/industries/finance" element={<PublicPage><IndustryFinance /></PublicPage>} />
        <Route path="/industries/social" element={<PublicPage><IndustrySocial /></PublicPage>} />
        <Route path="/industries/industrial" element={<PublicPage><IndustryIndustrial /></PublicPage>} />
        <Route path="/industries/tech" element={<PublicPage><IndustryTech /></PublicPage>} />
        <Route path="/industries/media" element={<PublicPage><IndustryMedia /></PublicPage>} />
        <Route path="/industries/ecommerce" element={<PublicPage><IndustryEcommerce /></PublicPage>} />
        <Route path="/news" element={<NewsRoute />} />
        <Route path="/careers" element={<Careers />} />
        <Route path="/careers/:slug" element={<JobDetail />} />
        <Route path="/news/:articleId" element={<NewsArticleRoute />} />
        <Route path="/partners" element={<SurveyWallRoute />} />
        <Route path="/survey/complete" element={<SurveyCompleteRoute />} />
        <Route path="/panel-profile" element={<ProtectedRoute><MemberRoute><PanelProfilePage /></MemberRoute></ProtectedRoute>} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/onboarding" element={<MemberRoute><Navigate to="/panel-profile" replace /></MemberRoute>} />
          <Route path="/dashboard" element={<MemberRoute><Dashboard /></MemberRoute>} />
          <Route path="/activity" element={<MemberRoute><ActivityDashboard /></MemberRoute>} />
          <Route path="/research" element={<MemberRoute><ResearchActivities /></MemberRoute>} />
          <Route path="/partners/:partnerId/surveys" element={<MemberRoute><SurveyList /></MemberRoute>} />
          <Route path="/wallet" element={<MemberRoute><Wallet /></MemberRoute>} />
          <Route path="/referrals" element={<MemberRoute><Navigate to="/dashboard?referral=true" replace /></MemberRoute>} />
          <Route path="/records" element={<MemberRoute><Navigate to="/dashboard" replace /></MemberRoute>} />
          <Route path="/profile" element={<MemberRoute><Profile /></MemberRoute>} />
          <Route path="/settings" element={<MemberRoute><Settings /></MemberRoute>} />
          <Route
            path="/team"
            element={
              <AdminRoute>
                <Team />
              </AdminRoute>
            }
          />
          <Route
            path="/workers"
            element={
              <AdminRoute>
                <WorkerMonitor />
              </AdminRoute>
            }
          />
          <Route
            path="/workers/:workerId"
            element={
              <AdminRoute>
                <WorkerDetail />
              </AdminRoute>
            }
          />
          <Route
            path="/traffic"
            element={
              <AdminRoute>
                <TrafficConsole />
              </AdminRoute>
            }
          />
          <Route
            path="/orbit/settlement"
            element={
              <AdminRoute>
                <SettlementReview />
              </AdminRoute>
            }
          />
          <Route
            path="/agent-precheck"
            element={
              <AdminRoute>
                <AgentPrecheck />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/panelists"
            element={
              <AdminRoute>
                <AdminPanelists />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/research-opportunities"
            element={
              <AdminRoute>
                <AdminResearchOpportunities />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/rewards"
            element={
              <AdminRoute>
                <AdminRewards />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/partners"
            element={
              <AdminRoute>
                <AdminPartners />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/database"
            element={
              <AdminRoute>
                <DatabaseExplorer />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/marketing-assets"
            element={
              <AdminRoute>
                <MarketingAssets />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/business-questionnaires"
            element={<AdminRoute><AdminBusinessQuestionnaires /></AdminRoute>}
          />
          <Route path="/admin/customers" element={<AdminRoute><AdminCustomers /></AdminRoute>} />
          <Route path="/admin/customers/:key" element={<AdminRoute><AdminCustomerDetail /></AdminRoute>} />
          <Route path="/admin/business-projects" element={<AdminRoute><AdminProjects /></AdminRoute>} />
          <Route path="/admin/billing" element={<AdminRoute><AdminFinance /></AdminRoute>} />
          <Route path="/admin/reviews" element={<AdminRoute><AdminReviews /></AdminRoute>} />
          <Route path="/admin/delivery" element={<AdminRoute><AdminDelivery /></AdminRoute>} />
          <Route path="/admin/approvals" element={<AdminRoute><AdminApprovals /></AdminRoute>} />
          <Route path="/admin/roles" element={<AdminRoute><AdminList config={MODULES.roles} /></AdminRoute>} />
          <Route path="/admin/system" element={<AdminRoute><AdminList config={MODULES.system} /></AdminRoute>} />
          <Route path="/admin/messages" element={<AdminRoute><AdminMessages /></AdminRoute>} />
          <Route path="/admin/ai-usage" element={<AdminRoute><AdminAiUsage /></AdminRoute>} />
          <Route path="/admin/content" element={<AdminRoute><AdminList config={MODULES.content} /></AdminRoute>} />
          <Route
            path="/admin/delivery-centre"
            element={<AdminRoute><AdminDeliveryCenter /></AdminRoute>}
          />
          <Route
            path="/admin/support"
            element={
              <AdminRoute>
                <AdminSupportTickets />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/changelog"
            element={<AdminRoute><AdminChangelog /></AdminRoute>}
          />
          <Route
            path="/admin/broadcast"
            element={<AdminRoute><AdminBroadcast /></AdminRoute>}
          />
          <Route
            path="/admin/sandbox"
            element={<AdminRoute><AdminSandbox /></AdminRoute>}
          />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminConsole />
              </AdminRoute>
            }
          />
        </Route>
        <Route path="/" element={<HomeAtlas />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </PageMotion>
      {isPanelistRole(user?.role) && location.pathname !== '/' && <SupportChatWidget />}
      {/* 研究端的客服窗口由 Chatwoot 提供（2026-11-01 替掉自建那套）。
          只属于研究端：/business/* 之外不挂载；气泡挂在 body 上，卸载时自己收。 */}
      {isBusinessRole(user?.role) && location.pathname.startsWith('/business') && <ChatwootWidget />}
    </>
    </QueryClientProvider>
  );
}
