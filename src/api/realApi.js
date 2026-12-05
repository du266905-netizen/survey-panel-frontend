import { apiClient, getStoredUser, normalizeUser, persistSession } from './client';
import { isAdminRole } from '../utils/roles';

const channelPalette = ['#10b981', '#2563eb', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6', '#7c3aed', '#0f766e'];
const channelNames = ['Channel A', 'Channel B', 'Channel C', 'Channel D', 'Channel E', 'Channel F', 'Channel G', 'Channel H'];
const partnerSlugs = ['gwss', 'za-survey', 'wwi', 'opx', 'mr', 'bitlabs', 'cpx-research', 'theoremreach', 'cpalead'];
const realPartnerSlugs = new Set(['cpx-research', 'theoremreach', 'bitlabs', 'cpalead']);

const isAdmin = () => isAdminRole(getStoredUser()?.role);

const codeForIndex = (index) => {
  const safeIndex = Math.max(0, index);
  return {
    codeName: channelNames[safeIndex % channelNames.length],
    channelColor: channelPalette[safeIndex % channelPalette.length],
    channelLetter: String.fromCharCode(65 + (safeIndex % channelNames.length)),
  };
};

const codeForPartner = (partner, fallbackIndex = 0) => {
  const slugIndex = partnerSlugs.indexOf(partner?.slug);
  return codeForIndex(slugIndex >= 0 ? slugIndex : fallbackIndex);
};

const displayPartnerName = (partner) => {
  if (isAdmin()) return partner?.name || '-';
  return codeForPartner(partner).codeName;
};

const statusToUi = (status) => String(status || '').toLowerCase();

const maskSurveyId = (value, index) => {
  if (isAdmin()) return value || '-';
  return `Survey-${String(index + 1).padStart(3, '0')}`;
};

const publicSurveyCode = (value, index = 0) => {
  const source = String(value || index + 1);
  let hash = 0;
  for (let position = 0; position < source.length; position += 1) {
    hash = (hash * 31 + source.charCodeAt(position)) % 90000000;
  }
  return `Survey #${String(hash + 10000000).slice(0, 8)}`;
};

const mapRecord = (record, index = 0) => {
  const rawSurveyId = record.survey?.externalId || record.surveyId;
  const displaySurveyCode = publicSurveyCode(rawSurveyId, index);
  return {
    ...record,
    rawSurveyId,
    surveyNumber: isAdmin() ? maskSurveyId(rawSurveyId, index) : displaySurveyCode,
    surveyId: isAdmin() ? rawSurveyId : displaySurveyCode,
    pid: isAdmin() ? record.survey?.clientId || record.surveyId || '-' : undefined,
    platform: isAdmin() ? displayPartnerName(record.partner) || record.partnerId : 'Channel A',
    employee: record.user?.displayName || record.user?.email || '-',
    ip: record.ipAddress,
    coins: record.coinsEarned,
    coinsReward: record.coinsEarned,
    amountUsd: record.amountUsd,
    payoutUsd: Number(record.amountUsd || 0),
    postbackStatus: record.postbackStatus || '-',
    transId: isAdmin() ? record.transId || '-' : undefined,
    status: statusToUi(record.status),
    time: record.auditTime || record.createdAt,
    startTime: record.startTime,
    auditTime: record.auditTime || '-',
  };
};

const mapSurvey = (survey, partnerContext, index = 0) => ({
  ...survey,
  pid: survey.clientId || survey.id,
  surveyId: survey.externalId,
  displayName: isAdmin() ? survey.surveyName || survey.externalId : `Survey ${index + 1}`,
  partnerId: survey.partnerId || partnerContext?.id,
  partnerDisplayName: partnerContext?.displayName || partnerContext?.name || survey.partner?.name,
  partnerCodeName: partnerContext?.codeName,
  channelColor: partnerContext?.channelColor,
  clicks: survey.clicks ?? Math.max(0, survey.sampleSize - survey.remaining),
  completes: survey.completes ?? 0,
  quota: survey.sampleSize,
});

const mapSurveyWallItem = (survey, index = 0) => ({
  ...survey,
  id: survey.id || survey.externalId,
  surveyId: survey.externalId || survey.id,
  displayName: `Survey ${index + 1}`,
  publicSurveyCode: survey.publicSurveyCode || publicSurveyCode(survey.externalId || survey.id, index),
  loi: Number(survey.loi || 0),
  reward: Number(survey.reward || 0),
  status: survey.status || 'ACTIVE',
});

const mapSurveyWallSection = (section, index = 0) => ({
  ...section,
  id: section.id || `survey-section-${index + 1}`,
  items: (section.items || []).map((item, itemIndex) =>
    item.kind === 'entry'
      ? {
          ...item,
          kind: 'entry',
          id: item.id || `survey-opportunity-${itemIndex + 1}`,
          opportunityId: item.opportunityId || item.id,
        }
      : mapSurveyWallItem(item, itemIndex)
  ),
});

const mapEmployee = (user) => ({
  ...user,
  name: user.displayName || user.name || '-',
  tag: user.groupName || '',
  roleValue: ['PANELIST', 'USER'].includes(String(user.role || '').toUpperCase()) ? 'PANELIST' : String(user.role || 'EMPLOYEE').toUpperCase() === 'ADMIN' ? 'ADMIN' : 'EMPLOYEE',
  roleLabel:
    String(user.role || 'EMPLOYEE').toUpperCase() === 'ADMIN'
      ? 'Admin'
      : ['PANELIST', 'USER'].includes(String(user.role || '').toUpperCase())
        ? 'Panelist'
        : 'Employee',
  isActive: user.isActive !== false,
});

export const login = async ({ email, password }) => {
  const response = await apiClient.post('/api/auth/login', { email, password });
  persistSession(response.data);

  return {
    data: {
      ...response.data,
      user: normalizeUser(response.data.user),
    },
  };
};

const getReferralDeviceId = () => {
  const storageKey = 'surveyReferralDeviceId';
  const existing = window.localStorage.getItem(storageKey);
  if (existing) return existing;
  const value = window.crypto?.randomUUID?.().replace(/-/g, '') || `${Date.now()}${Math.random().toString(36).slice(2)}`;
  window.localStorage.setItem(storageKey, value);
  return value;
};

export const googleLogin = async ({ credential, agreedToTermsAt, referredBy }) => {
  const response = await apiClient.post('/api/auth/google', { credential, agreedToTermsAt, referredBy, referralDeviceId: getReferralDeviceId() });
  persistSession(response.data);

  return {
    data: {
      ...response.data,
      user: normalizeUser(response.data.user),
    },
  };
};

export const register = async ({ email, password, displayName, verificationCode, turnstileToken, agreedToTermsAt, referredBy, accountType, organizationType, region }) => {
  const response = await apiClient.post('/api/auth/register', {
    email,
    password,
    displayName,
    verificationCode,
    turnstileToken,
    agreedToTermsAt,
    referredBy,
    referralDeviceId: getReferralDeviceId(),
    accountType,
    organizationType,
    region,
  });
  persistSession(response.data);

  return {
    data: {
      ...response.data,
      user: normalizeUser(response.data.user),
    },
  };
};

export const getBusinessQuestionnaireDrafts = async () => {
  const response = await apiClient.get('/api/business/questionnaire-drafts');
  return response.data;
};

export const getBusinessWorkspace = async () => {
  const response = await apiClient.get('/api/business/workspace');
  return { data: response.data };
};

export const completeBusinessResearchOnboarding = async (payload) => {
  const response = await apiClient.put('/api/business/workspace/research-onboarding', payload);
  return { data: response.data };
};

export const getResearchBriefGuidance = async (payload) => {
  const response = await apiClient.post('/api/business/ai-brief/guidance', payload);
  return { data: response.data };
};

export const createBusinessProject = async (payload) => {
  const response = await apiClient.post('/api/business/projects', payload);
  return { data: response.data };
};

export const getBusinessProject = async (projectId) => {
  const response = await apiClient.get(`/api/business/projects/${projectId}`);
  return { data: response.data };
};

export const updateBusinessAudience = async (projectId, targeting) => {
  const response = await apiClient.patch(`/api/business/projects/${projectId}/audience`, { targeting });
  return { data: response.data };
};

export const updateBusinessProject = async (projectId, payload) => {
  const response = await apiClient.put(`/api/business/projects/${projectId}`, payload);
  return { data: response.data };
};

export const deleteBusinessProject = async (projectId) => {
  await apiClient.delete(`/api/business/projects/${projectId}`);
};

/* Report release gate: the client only gets a results page after this returns
   APPROVED. Contract: docs/后端-报告放行-接口.md */
/* Contract, questionnaire sign-off and report delivery: we prepare the
   document, the client accepts it, the state moves. Spec:
   docs/流程审计-项目状态机.md */
export const sendBusinessContract = async (projectId) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/contract/send`);
  return { data: response.data };
};

export const requestQuestionnaireApproval = async (projectId) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/questionnaire/submit-review`);
  return { data: response.data };
};

export const sendBusinessReport = async (projectId) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/report/send`);
  return { data: response.data };
};

/* Client side of the same documents: sign, confirm, accept. */
export const signBusinessContract = async (projectId) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/contract/sign`);
  return { data: response.data };
};

export const approveBusinessQuestionnaire = async (projectId) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/questionnaire/client-approve`);
  return { data: response.data };
};

export const acceptBusinessProject = async (projectId) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/accept`);
  return { data: response.data };
};

export const releaseBusinessProjectReport = async (projectId, status) => {
  const response = await apiClient.patch(`/api/business/projects/${projectId}/report`, { status });
  return { data: response.data };
};

export const getBusinessQuestionnaireResponses = async (projectId) => {
  const response = await apiClient.get(`/api/business/projects/${projectId}/questionnaire/responses`);
  return { data: response.data };
};

export const saveBusinessQuestionnaire = async (projectId, payload) => {
  const response = await apiClient.put(`/api/business/projects/${projectId}/questionnaire`, payload);
  return { data: response.data };
};

export const publishBusinessQuestionnaire = async (projectId, { sensitiveDataAcknowledged = false } = {}) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/questionnaire/publish`, { sensitiveDataAcknowledged });
  return { data: response.data };
};

/* Start a first-party sample dispatch for a published questionnaire. The body
   is a target count; the server rejects a questionnaire that is not live. */
export const dispatchQuestionnairePanel = async ({ questionnaireId, totalTarget, expectedIncidenceRate, dailyCap }) => {
  const response = await apiClient.post(
    `/api/business/questionnaires/${encodeURIComponent(questionnaireId)}/panel-dispatches`,
    {
      totalTarget,
      ...(expectedIncidenceRate === undefined || expectedIncidenceRate === null ? {} : { expectedIncidenceRate }),
      ...(dailyCap === undefined || dailyCap === null ? {} : { dailyCap }),
    },
  );
  return response.data;
};

export const archiveBusinessQuestionnaire = async (projectId) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/questionnaire/archive`);
  return { data: response.data };
};

export const duplicateBusinessQuestionnaire = async (projectId) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/questionnaire/duplicate`);
  return { data: response.data };
};

export const getAdminBusinessQuestionnaires = async (status = 'PENDING_REVIEW') => {
  const response = await apiClient.get('/api/admin/business-questionnaires', { params: { status } });
  return { data: response.data };
};

export const reviewAdminBusinessQuestionnaire = async (id, status) => {
  const response = await apiClient.patch(`/api/admin/business-questionnaires/${id}/review`, { status });
  return { data: response.data };
};

export const createAdminTestSurvey = async (payload) => {
  const response = await apiClient.post('/api/admin/surveys', payload);
  return { data: response.data };
};

export const getAdminBusinessProjects = async (status = 'ALL') => {
  const response = await apiClient.get('/api/admin/business-projects', { params: { status } });
  return { data: response.data };
};

export const updateAdminBusinessProject = async (id, status) => {
  const response = await apiClient.patch(`/api/admin/business-projects/${id}`, { status });
  return { data: response.data };
};

export const createAdminBusinessQuote = async (id, payload) => {
  const response = await apiClient.post(`/api/admin/business-projects/${id}/quotes`, payload);
  return { data: response.data };
};

export const decideBusinessProjectQuote = async (projectId, quoteId, payload) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/quotes/${quoteId}/decision`, payload);
  return { data: response.data };
};

export const createBusinessPayment = async (projectId) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/payment`, {}, {
    headers: { 'X-Idempotency-Key': `business-payment:${projectId}` },
  });
  return { data: response.data };
};

export const createSelfServeQuote = async (projectId) => {
  const response = await apiClient.post('/api/business/quotes', { projectId });
  return { data: response.data };
};

export const paySelfServeQuote = async (quoteId, idempotencyKey) => {
  const key = idempotencyKey || `quote-pay:${quoteId}:${Date.now()}`;
  const response = await apiClient.post(
    `/api/business/quotes/${encodeURIComponent(quoteId)}/pay`,
    { method: 'balance' },
    { headers: { 'X-Idempotency-Key': key } },
  );
  return { data: response.data };
};

export const submitBusinessProject = async (projectId) => {
  const response = await apiClient.post(`/api/business/projects/${projectId}/submit`);
  return { data: response.data };
};

export const getNotifications = async () => {
  const response = await apiClient.get('/api/notifications');
  return { data: response.data };
};

export const markNotificationRead = async (id) => {
  const response = await apiClient.patch(`/api/notifications/${id}/read`);
  return { data: response.data };
};

export const markAllNotificationsRead = async () => {
  const response = await apiClient.patch('/api/notifications/read-all');
  return { data: response.data };
};

export const getPublicBusinessQuestionnaire = async (publicId) => {
  const response = await apiClient.get(`/api/business/public/${publicId}`);
  return { data: response.data };
};

export const submitPublicBusinessQuestionnaire = async (publicId, payload) => {
  const response = await apiClient.post(`/api/business/public/${publicId}/responses`, payload);
  return { data: response.data };
};

export const submitBusinessInquiry = async ({ contactName, email, organizationType, region, phone, content }) => {
  const response = await apiClient.post('/api/support/handoff', {
    contactEmail: email,
    contactName,
    category: 'BUSINESS',
    subject: 'Business research enquiry',
    source: 'BUSINESS_SALES',
    messages: [{
      role: 'user',
      content: `Organisation type: ${organizationType}\nRegion: ${region}${phone ? `\nPhone: ${phone}` : ''}\n\n${content}`,
    }],
  });
  return { data: response.data };
};

export const submitJobApplication = async ({ contactName, contactEmail, subject, coverLetter, resume }) => {
  const response = await apiClient.post('/api/support/job-applications', {
    contactName,
    contactEmail,
    subject,
    coverLetter,
    resume,
  });
  return { data: response.data };
};

export const sendEmailCode = async ({ email }) => {
  const response = await apiClient.post('/api/auth/send-email-code', { email });
  return { data: response.data };
};

export const verifyEmailCode = async ({ email, code }) => {
  const response = await apiClient.post('/api/auth/verify-email-code', { email, code });
  return { data: response.data };
};

export const changePassword = async ({ currentPassword, password }) => {
  const response = await apiClient.post('/api/auth/change-password', { currentPassword, password });
  return { data: response.data };
};

export const requestPasswordReset = async ({ email, accountType }) => {
  const response = await apiClient.post('/api/auth/forgot-password', accountType ? { email, accountType } : { email });
  return { data: response.data };
};

export const resetPassword = async ({ email, token, password }) => {
  const response = await apiClient.post('/api/auth/reset-password', { email, token, password });
  return { data: response.data };
};

export const getCurrentUser = async () => {
  const response = await apiClient.get('/api/auth/me');
  return {
    data: {
      ...response.data,
      user: normalizeUser(response.data.user),
    },
  };
};

export const updateProfile = async ({ displayName }) => {
  const response = await apiClient.put('/api/auth/profile', { displayName });
  return {
    data: {
      ...response.data,
      user: normalizeUser(response.data.user),
    },
  };
};

export const getPanelProfile = async () => {
  const response = await apiClient.get('/api/panel-profile');
  return { data: response.data };
};

export const savePanelProfileProgress = async ({ answers, currentStep }) => {
  const response = await apiClient.patch('/api/panel-profile', { answers, currentStep });
  return { data: response.data };
};

export const reconcilePanelProfileReward = async () => {
  const response = await apiClient.post('/api/panel-profile/reconcile-reward');
  return { data: response.data };
};

export const getResearchOpportunities = async () => {
  const response = await apiClient.get('/api/research-opportunities');
  return { data: response.data };
};

export const applyToResearchOpportunity = async ({ opportunityId, memberNote }) => {
  const response = await apiClient.post(`/api/research-opportunities/${opportunityId}/applications`, {
    ...(memberNote ? { memberNote } : {}),
  });
  return { data: response.data };
};

export const getAdminResearchOpportunities = async () => {
  const response = await apiClient.get('/api/admin/research-opportunities');
  return { data: response.data };
};

export const createAdminResearchOpportunity = async (opportunity) => {
  const response = await apiClient.post('/api/admin/research-opportunities', opportunity);
  return { data: response.data };
};

export const updateAdminResearchOpportunity = async ({ opportunityId, ...update }) => {
  const response = await apiClient.patch(`/api/admin/research-opportunities/${opportunityId}`, update);
  return { data: response.data };
};

export const getAdminResearchApplications = async (opportunityId) => {
  const response = await apiClient.get(`/api/admin/research-opportunities/${opportunityId}/applications`);
  return { data: response.data };
};

export const updateAdminResearchApplication = async ({ opportunityId, applicationId, ...update }) => {
  const response = await apiClient.patch(`/api/admin/research-opportunities/${opportunityId}/applications/${applicationId}`, update);
  return { data: response.data };
};

export const getWallet = async () => {
  const response = await apiClient.get('/api/wallet');
  return { data: response.data };
};

export const getReferralSummary = async () => {
  const response = await apiClient.get('/api/referrals/me');
  return { data: response.data.referral };
};

export const redeemReward = async ({ provider = 'manual', rewardType = 'gift_card', amountCoins, note }) => {
  const response = await apiClient.post('/api/wallet/redeem', {
    provider,
    rewardType,
    amountCoins: Number(amountCoins),
    note,
  });
  return { data: response.data };
};

export const getRewardOrders = async (params = {}) => {
  const response = await apiClient.get('/api/admin/rewards/orders', {
    params: { pageSize: 100, ...params },
  });
  return { data: response.data };
};

export const getRewardProviders = async () => {
  const response = await apiClient.get('/api/admin/rewards/providers');
  return { data: response.data.providers || [] };
};

export const updateRewardOrder = async (orderId, payload) => {
  const response = await apiClient.patch(`/api/admin/rewards/orders/${orderId}`, payload);
  return { data: response.data };
};

export const updateRewardProvider = async (name, payload) => {
  const response = await apiClient.patch(`/api/admin/rewards/providers/${name}`, payload);
  return { data: response.data };
};

const getAllPanelistRecords = async () => {
  const firstResponse = await apiClient.get('/api/records', { params: { pageSize: 100 } });
  const firstItems = firstResponse.data.items || [];
  const totalPages = Number(firstResponse.data.meta?.totalPages || 1);

  if (totalPages <= 1) return firstItems;

  const remainingResponses = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) => apiClient.get('/api/records', { params: { page: index + 2, pageSize: 100 } }))
  );

  return firstItems.concat(...remainingResponses.map((response) => response.data.items || []));
};

export const getDashboard = async () => {
  const [statsResponse, records] = await Promise.all([
    apiClient.get('/api/records/stats'),
    getAllPanelistRecords(),
  ]);

  return {
    data: {
      stats: {
        completedOffers: statsResponse.data.totalCompleted,
        coinsEarned: statsResponse.data.coinsEarned,
        pendingEarnings: statsResponse.data.pendingEarnings,
        failedEarnings: statsResponse.data.failedEarnings,
      },
      records: records.map(mapRecord),
    },
  };
};

export const getPartners = async () => {
  const response = await apiClient.get('/api/partners');
  const partners = (response.data.partners || response.data.items || []).filter((partner) => realPartnerSlugs.has(partner.slug));

  return {
    data: partners.map((partner, index) => {
      const channelCode = codeForPartner(partner, index);
      const isConnected = ['cpx-research', 'cpalead'].includes(partner.slug);
      const partnerStatus = partner.slug === 'theoremreach' ? 'In discussion' : partner.slug === 'bitlabs' ? 'Promoting' : partner.conversion || 'Connected';

      return {
        ...partner,
        ...channelCode,
        displayName: partner.name,
        name: isAdmin() ? partner.name : channelCode.codeName,
        activeSurveys: isConnected ? partner.activeSurveys ?? partner.surveyCount ?? partner._count?.surveys ?? 0 : 0,
        conversion: partnerStatus,
        isConnected,
      };
    }),
  };
};

export const getSurveysByPartner = async (partnerId) => {
  const [partnerResponse, response] = await Promise.all([
    apiClient.get(`/api/partners/${partnerId}`),
    apiClient.get(`/api/partners/${partnerId}/surveys`, {
      params: { pageSize: 100 },
    }),
  ]);
  const partner = partnerResponse.data.partner;
  const partnerCode = codeForPartner(partner);
  const partnerContext = partner
    ? {
        ...partner,
        displayName: isAdmin() ? partner.name : partnerCode.codeName,
        codeName: partnerCode.codeName,
        channelColor: partnerCode.channelColor,
      }
    : null;

  return {
    data: (response.data.items || []).map((survey, index) => mapSurvey(survey, partnerContext, index)),
  };
};

export const getSurveyWall = async ({ forceRefresh = false } = {}) => {
  const response = await apiClient.get('/api/survey/list', {
    params: { pageSize: 100, ...(forceRefresh ? { refresh: 'true' } : {}) },
  });

  return {
    data: {
      sections: (response.data.sections || []).map(mapSurveyWallSection),
    },
  };
};

export const getNewsWall = async (params = {}) => {
  const response = await apiClient.get('/api/news', { params });
  return { data: response.data.items || [], meta: response.data.meta || null };
};

export const getNewsBrief = async (params = {}) => {
  const response = await apiClient.get('/api/news/brief', { params });
  return { data: response.data.brief };
};

export const getMarketingAssets = async (params = {}) => {
  const response = await apiClient.get('/api/admin/marketing-assets', { params });
  return { data: response.data };
};

export const previewMarketingCampaign = async ({ template, locale }) => {
  const response = await apiClient.post('/api/admin/marketing-campaigns/preview', { template, locale });
  return { data: response.data };
};

export const sendMarketingCampaign = async ({ template, locale, recipientText, confirmMarketingConsent }) => {
  const response = await apiClient.post('/api/admin/marketing-campaigns/send', {
    template,
    locale,
    recipientText,
    confirmMarketingConsent,
  });
  return { data: response.data };
};

export const unsubscribeMarketingEmail = async (token) => {
  const response = await apiClient.post('/api/marketing/unsubscribe', { token });
  return { data: response.data };
};

export const getMarketingDeliveries = async (params = {}) => apiClient.get('/api/admin/marketing-campaigns/deliveries', { params });

/* 交易邮件发件箱与管理端公告 */
export const getEmailOutbox = async (params = {}) => apiClient.get('/api/admin/email-outbox', { params });
export const getEmailLogs = async (params = {}) => apiClient.get('/api/admin/email-logs', { params });

/* 统一只读列表：invoices / questionnaires / ai-usage / refunds / deliveries / suppliers */
export const listAdminResource = async (resource, params = {}) => apiClient.get(`/api/admin/${resource}`, { params });
export const getEmailOutboxStats = async () => apiClient.get('/api/admin/email-outbox/stats');
export const sendEmailOutboxItem = async (id) => apiClient.post(`/api/admin/email-outbox/${id}/send`);
export const cancelEmailOutboxItem = async (id) => apiClient.post(`/api/admin/email-outbox/${id}/cancel`);
export const retryEmailOutboxItem = async (id) => apiClient.post(`/api/admin/email-outbox/${id}/retry`);
export const getBroadcasts = async () => apiClient.get('/api/admin/notifications/broadcast');
export const sendBroadcast = async (payload) => apiClient.post('/api/admin/notifications/broadcast', payload);
export const getMarketingContacts = async () => apiClient.get('/api/admin/marketing-contacts');
export const saveMarketingContact = async ({ email, consentSource }) => apiClient.post('/api/admin/marketing-contacts', { email, consentSource, confirmMarketingConsent: true });

export const getNewsArticle = async (articleId) => {
  const response = await apiClient.get(`/api/news/${articleId}`);
  return { data: response.data.article };
};

export const voteNewsArticle = async (articleId, stance) => {
  const response = await apiClient.post(`/api/news/${articleId}/vote`, { stance });
  return { data: response.data.article };
};

export const saveNewsResearchSignal = (articleId) => voteNewsArticle(articleId, 'approve');

export const getNewsPreferences = async () => {
  const response = await apiClient.get('/api/news/preferences');
  return { data: response.data.preferences };
};

export const updateNewsPreferences = async (categories) => {
  const response = await apiClient.put('/api/news/preferences', { categories });
  return { data: response.data.preferences };
};

export const getRecords = async () => {
  const endpoint = isAdmin() ? '/api/admin/records' : '/api/records';
  const response = await apiClient.get(endpoint, {
    params: { pageSize: 100 },
  });

  return {
    data: (response.data.items || []).map(mapRecord),
  };
};

export const getSurveyOutcome = async (recordId) => {
  const response = await apiClient.get(`/api/records/${encodeURIComponent(recordId)}/outcome`);
  return { data: response.data.result };
};

export const startSurvey = async ({ surveyId, opportunityId, partnerId, proxyIp, fingerprintBrowser, operatingSystem, linkType }) =>
  apiClient.post('/api/survey/start', {
    surveyId,
    opportunityId,
    partnerId,
    proxyIp,
    fingerprintBrowser,
    operatingSystem,
    linkType,
  });

export const getAdminDashboard = async () => {
  const [statsResponse, trafficQualityResponse, riskResponse, partnersResponse] = await Promise.all([
    apiClient.get('/api/admin/stats'),
    apiClient.get('/api/admin/traffic-quality', { params: { days: 7 } }),
    apiClient.get('/api/admin/risk'),
    apiClient.get('/api/partners'),
  ]);
  const classificationColors = {
    'High Quality': '#06b6d4',
    'Medium Risk': '#f59e0b',
    'High Risk': '#ef4444',
  };
  const partners = (partnersResponse.data.partners || partnersResponse.data.items || []).filter((partner) => realPartnerSlugs.has(partner.slug));

  return {
    data: {
      stats: statsResponse.data,
      trafficQuality: trafficQualityResponse.data,
      riskClassification: (riskResponse.data.classification || []).map((item) => ({
        ...item,
        fill: classificationColors[item.name] || '#64748b',
      })),
      geographicRisk: (riskResponse.data.geographic || []).map((item) => ({
        country: item.country,
        value: item.value,
      })),
      panelistRegions: (trafficQualityResponse.data.regions || []).map((item) => ({
        country: item.country,
        value: item.value,
      })),
      partnerPerformance: partners.map((partner, index) => {
        const isConnected = ['cpx-research', 'cpalead'].includes(partner.slug);
        return {
          ...partner,
          displayName: partner.name,
          activeSurveys: isConnected ? partner.activeSurveys ?? partner.surveyCount ?? partner._count?.surveys ?? 0 : 0,
          businessStatus: partner.slug === 'theoremreach' ? 'In discussion' : partner.slug === 'bitlabs' ? 'Promoting' : 'Connected',
          channel: `Channel ${String.fromCharCode(65 + index)}`,
        };
      }),
    },
  };
};

export const getDatabaseExplorer = async ({ table, limit = 20 } = {}) => {
  const response = await apiClient.get('/api/admin/database', {
    params: { table, limit },
  });

  return {
    data: response.data,
  };
};

export const getEmployees = async () => {
  const response = await apiClient.get('/api/admin/users', {
    params: { pageSize: 100 },
  });

  return {
    data: (response.data.items || []).map(mapEmployee),
  };
};

export const getAdminUserProfile = async (id) => {
  const response = await apiClient.get(`/api/admin/users/${id}/profile`);
  return { data: response.data };
};

export const getAdminPanelists = async (params = {}) => {
  const response = await apiClient.get('/api/admin/panelists', { params: { pageSize: 25, ...params } });
  return { data: response.data };
};

export const createEmployee = async ({ name, email, password, role, tag, groupName }) => {
  const response = await apiClient.post('/api/admin/users', {
    name,
    email,
    password,
    role: role || 'EMPLOYEE',
    groupName: tag || groupName || '',
  });

  return {
    data: mapEmployee(response.data.user),
  };
};

export const updateEmployee = async (id, payload) => {
  const response = await apiClient.put(`/api/admin/users/${id}`, payload);

  return {
    data: mapEmployee(response.data.user),
  };
};

export const deleteEmployee = async (id) => apiClient.delete(`/api/admin/users/${id}`);

export const getTrafficSummary = async () => {
  const response = await apiClient.get('/api/traffic/summary');
  return response.data;
};

export const getTrafficDiagnostics = async () => {
  const response = await apiClient.get('/api/traffic/diagnostics');
  return response.data;
};

export const getTrafficWorkers = async () => {
  const response = await apiClient.get('/api/traffic/workers');
  return response.data;
};

export const getTrafficWorker = async (workerId) => {
  const response = await apiClient.get(`/api/traffic/workers/${workerId}`);
  return response.data;
};

export const importWorkerTrafficTask = async (workerId, payload) => {
  const response = await apiClient.post(`/api/traffic/workers/${workerId}/tasks/import`, payload);
  return response.data;
};

export const bindWorkerTrafficProfile = async (workerId, profileId, payload = {}) => {
  const response = await apiClient.post(`/api/traffic/workers/${workerId}/profiles/${profileId}/bind`, payload);
  return response.data;
};

export const updateWorkerDevice = async (workerId, agentId, payload = {}) => {
  const response = await apiClient.patch(`/api/traffic/workers/${workerId}/devices/${agentId}`, payload);
  return response.data;
};


export const getTrafficTasks = async (params = {}) => {
  const response = await apiClient.get('/api/traffic/tasks', { params });
  return response.data;
};

export const getTrafficSettlementReview = async () => {
  const response = await apiClient.get('/api/traffic/settlement-review');
  return response.data;
};

export const importTrafficTask = async (payload) => {
  const response = await apiClient.post('/api/traffic/tasks/import', payload);
  return response.data;
};

export const assignTrafficTask = async (taskId, payload) => {
  const response = await apiClient.post(`/api/traffic/tasks/${taskId}/assign`, payload);
  return response.data;
};

export const releaseTrafficTask = async (taskId, payload = {}) => {
  const response = await apiClient.post(`/api/traffic/tasks/${taskId}/release`, payload);
  return response.data;
};

export const markTrafficOutcome = async (taskId, payload) => {
  const response = await apiClient.post(`/api/traffic/tasks/${taskId}/outcome`, payload);
  return response.data;
};

export const runTrafficScheduler = async (payload = {}) => {
  const response = await apiClient.post('/api/traffic/scheduler/tick', payload);
  return response.data;
};

export const getTrafficProfiles = async (params = {}) => {
  const response = await apiClient.get('/api/traffic/profiles', { params });
  return response.data;
};

export const createTrafficProfile = async (payload) => {
  const response = await apiClient.post('/api/traffic/profiles', payload);
  return response.data;
};

export const bulkCreateTrafficProfiles = async (payload) => {
  const response = await apiClient.post('/api/traffic/profiles/bulk', payload);
  return response.data;
};

export const updateTrafficProfile = async (profileId, payload) => {
  const response = await apiClient.put(`/api/traffic/profiles/${profileId}`, payload);
  return response.data;
};

export const launchTrafficProfile = async (profileId) => {
  const response = await apiClient.post(`/api/traffic/profiles/${profileId}/launch`);
  return response.data;
};

export const closeTrafficProfile = async (profileId, payload = {}) => {
  const response = await apiClient.post(`/api/traffic/profiles/${profileId}/close`, payload);
  return response.data;
};

export const getTrafficLogs = async (params = {}) => {
  const response = await apiClient.get('/api/traffic/logs', { params });
  return response.data;
};

/* Business account balance — the ledger the crypto recharge flow already writes
 * to (GET /api/business/account/balance). Auth is carried by apiClient. */
export const getBusinessAccountBalance = async () => {
  const response = await apiClient.get('/api/business/account/balance');
  return response.data;
};

/* --- Balance top-up: the crypto line (Cryptomus) ---------------------------
 * Creates a recharge order and hands back a checkout URL to redirect to. */

/* PayPal balance top-up. The create call is the only browser-initiated order:
 * it must carry the caller-generated idempotency key. The return call sends
 * only PayPal's provider token; the backend resolves the order by (user, token). */
export const createPaypalRecharge = async ({ amountUsd, idempotencyKey }) => {
  const response = await apiClient.post(
    '/api/business/account/recharge/paypal',
    { amountUsd },
    idempotencyKey ? { headers: { 'x-idempotency-key': idempotencyKey } } : undefined,
  );
  return response.data;
};

export const capturePaypalReturn = async (token) => {
  const response = await apiClient.post('/api/business/account/recharge/paypal/return', { token });
  return response.data;
};

export const getPaypalRecharge = async (orderId) => {
  const response = await apiClient.get(`/api/business/account/recharge/paypal/${encodeURIComponent(orderId)}`);
  return response.data;
};

/* Billing profile: the name, country and tax details that go on an invoice.
 * It belongs to the account, not to a payment method (INTEGRATION-TASKS §8),
 * so it is read and written outside any checkout. */
/* --- Bank transfer: the manual channel ------------------------------------
 * The account details come from the server so a moved account does not need a
 * redeploy; the claim is the customer saying "I sent it", and only finance can
 * turn that into a balance. */

export const getBankTransferAccount = async () => {
  const response = await apiClient.get('/api/business/account/bank-transfer/account');
  return response.data;
};

export const createBankTransferClaim = async ({ amountUsd, payerName, transferDate, last4, note }, idempotencyKey) => {
  const response = await apiClient.post(
    '/api/business/account/bank-transfer/claims',
    { amountUsd, payerName, transferDate, last4, note },
    idempotencyKey ? { headers: { 'x-idempotency-key': idempotencyKey } } : undefined,
  );
  return response.data;
};

export const listBankTransferClaims = async (limit = 20) => {
  const response = await apiClient.get('/api/business/account/bank-transfer/claims', { params: { limit } });
  return response.data;
};

/* --- Payment links ---------------------------------------------------------
 * A link is an immutable snapshot plus an unguessable token. The public read
 * carries no auth and no customer identity. */

export const createPaymentLink = async ({ amountCents, currency, purpose, expiresAt }, idempotencyKey) => {
  const response = await apiClient.post(
    '/api/business/payment-links',
    { amountCents, currency, purpose, expiresAt },
    idempotencyKey ? { headers: { 'x-idempotency-key': idempotencyKey } } : undefined,
  );
  return response.data;
};

/* --- Subscribing to a plan ------------------------------------------------
 * Deducts from the account ledger and writes the subscription. Contract:
 * docs/接口-套餐订阅.md. The price is never sent by the browser — the server
 * looks it up from `plan` + `cycle` and compares it with amountCents only to
 * refuse a stale tab.
 */

export const subscribePlan = async ({ plan, cycle, method, amountCents, currency }, idempotencyKey) => {
  const response = await apiClient.post(
    '/api/business/plans/subscribe',
    { plan, cycle, method, amountCents, currency },
    idempotencyKey ? { headers: { 'x-idempotency-key': idempotencyKey } } : undefined,
  );
  return response.data;
};

export const getPublicPaymentLink = async (token) => {
  const response = await apiClient.get(`/api/payment-links/${encodeURIComponent(token)}`);
  return response.data;
};

/* --- Paying a link ---------------------------------------------------------
 * Same providers as a signed-in top-up, but every call is scoped to the token
 * instead of the session: the payer may have no account here. */

export const getLinkPaypalConfig = async (token) => {
  const response = await apiClient.get(`/api/payment-links/${encodeURIComponent(token)}/paypal/advanced/config`);
  /* The public route nests the keys under `paypal`; the signed-in route returns
     them flat. The checkout component reads `clientId` off the top level, so
     unwrap here rather than teaching it two shapes. */
  return response.data?.paypal || response.data;
};

export const createLinkPaypalOrder = async (token, { fundingSource, idempotencyKey }) => {
  const response = await apiClient.post(
    `/api/payment-links/${encodeURIComponent(token)}/paypal/advanced/orders`,
    { fundingSource },
    idempotencyKey ? { headers: { 'x-idempotency-key': idempotencyKey } } : undefined,
  );
  return response.data?.payment || response.data;
};

export const captureLinkPaypalOrder = async (token, paypalOrderId) => {
  const response = await apiClient.post(
    `/api/payment-links/${encodeURIComponent(token)}/paypal/advanced/orders/${encodeURIComponent(paypalOrderId)}/capture`,
    {},
  );
  return response.data?.payment || response.data;
};

export const createLinkCryptoPayment = async (token, idempotencyKey) => {
  const response = await apiClient.post(
    `/api/payment-links/${encodeURIComponent(token)}/crypto`,
    {},
    idempotencyKey ? { headers: { 'x-idempotency-key': idempotencyKey } } : undefined,
  );
  return response.data?.payment || response.data;
};

export const getLinkBankAccount = async (token) => {
  const response = await apiClient.get(`/api/payment-links/${encodeURIComponent(token)}/bank-transfer/account`);
  return response.data;
};

export const createLinkBankClaim = async (token, body, idempotencyKey) => {
  const response = await apiClient.post(
    `/api/payment-links/${encodeURIComponent(token)}/bank-transfer/claims`,
    body,
    idempotencyKey ? { headers: { 'x-idempotency-key': idempotencyKey } } : undefined,
  );
  return response.data;
};

export const revokePaymentLink = async (id) => {
  const response = await apiClient.post(`/api/business/payment-links/${encodeURIComponent(id)}/revoke`, {});
  return response.data;
};

export const getBillingProfile = async () => {
  const response = await apiClient.get('/api/business/account/billing-profile');
  return response.data;
};

export const saveBillingProfile = async (profile) => {
  /* Optional fields left blank are omitted rather than sent as "": a schema
     that types `taxIdType` as an enum rejects the empty string outright. */
  const payload = Object.fromEntries(
    Object.entries(profile).filter(([, value]) => String(value ?? '').trim() !== ''),
  );
  const response = await apiClient.put('/api/business/account/billing-profile', payload);
  return response.data;
};

export const createCryptoRecharge = async ({ amountUsd, idempotencyKey }) => {
  const response = await apiClient.post(
    '/api/business/account/recharge',
    { amountUsd },
    idempotencyKey ? { headers: { 'x-idempotency-key': idempotencyKey } } : undefined,
  );
  return response.data;
};


/* Team ------------------------------------------------------------------ */

export const getBusinessTeam = async () => {
  const response = await apiClient.get('/api/business/team');
  return response.data;
};

export const updateBusinessTeam = async (payload) => {
  const response = await apiClient.patch('/api/business/team', payload);
  return response.data;
};

export const createTeamInvitation = async ({ email, role }) => {
  const response = await apiClient.post('/api/business/team/invitations', { email, role });
  return response.data;
};

export const revokeTeamInvitation = async (invitationId) => {
  const response = await apiClient.delete(`/api/business/team/invitations/${encodeURIComponent(invitationId)}`);
  return response.data;
};

export const updateTeamMemberRole = async (memberId, role) => {
  const response = await apiClient.patch(`/api/business/team/members/${encodeURIComponent(memberId)}`, { role });
  return response.data;
};

export const removeTeamMember = async (memberId) => {
  const response = await apiClient.delete(`/api/business/team/members/${encodeURIComponent(memberId)}`);
  return response.data;
};

export const acceptTeamInvitation = async (token) => {
  const response = await apiClient.post(`/api/business/team/invitations/${encodeURIComponent(token)}/accept`);
  return response.data;
};


export const getBusinessOnboarding = async () => {
  const response = await apiClient.get('/api/business/onboarding');
  return response.data;
};

export const saveBusinessOnboarding = async ({ researchRole, researchIntent }) => {
  const response = await apiClient.put('/api/business/onboarding', { researchRole, researchIntent });
  return response.data;
};
