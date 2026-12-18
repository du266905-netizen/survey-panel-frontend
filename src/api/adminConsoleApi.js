import { apiClient } from './client';

export const getConsoleOverview = async () => {
  const { data } = await apiClient.get('/api/admin/console/overview');
  return data;
};

export const getConsolePanelPool = async (params = {}) => {
  const cleaned = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const { data } = await apiClient.get('/api/admin/console/panel-pool', { params: cleaned });
  return data;
};

export const setConsolePanelistExclusion = async (panelistId, { isExcluded, reason = null }) => {
  const { data } = await apiClient.patch(
    `/api/admin/console/panelists/${encodeURIComponent(panelistId)}/exclusion`,
    { isExcluded, reason }
  );
  return data;
};

export const getConsoleQuestionnaires = async (params = {}) => {
  const { data } = await apiClient.get('/api/admin/business-questionnaires', { params });
  return data;
};

export const routeConsoleQuestionnaire = async (questionnaireId, payload) => {
  const { data } = await apiClient.post(
    `/api/admin/console/questionnaires/${encodeURIComponent(questionnaireId)}/route`,
    payload
  );
  return data;
};

export const syncConsoleQuestionnaireOverflow = async (questionnaireId, totalTarget) => {
  const { data } = await apiClient.post(
    `/api/admin/console/questionnaires/${encodeURIComponent(questionnaireId)}/sync-overflow`,
    { totalTarget: Number(totalTarget) }
  );
  return data;
};

export const runConsoleQuestionnaireQc = async (
  questionnaireId,
  { aiOpenEndCheck = false, settlePanelists = true } = {}
) => {
  const { data } = await apiClient.post(
    `/api/admin/questionnaires/${encodeURIComponent(questionnaireId)}/qc/run`,
    { aiOpenEndCheck, settlePanelists }
  );
  return data;
};

export const exportConsoleQuestionnaireCsv = async (questionnaireId, { onlyAccepted = true } = {}) => {
  const response = await apiClient.get(
    `/api/admin/questionnaires/${encodeURIComponent(questionnaireId)}/export.csv`,
    { params: { onlyAccepted }, responseType: 'blob' }
  );
  return response.data;
};

export const getConsoleFinance = async (limit = 50) => {
  const { data } = await apiClient.get('/api/admin/console/finance', { params: { limit } });
  return data;
};

export const reviewConsoleBankTransfer = async (claimId, { decision, approvedAmountCents, rejectReason }) => {
  const { data } = await apiClient.post(
    `/api/admin/bank-transfer/claims/${encodeURIComponent(claimId)}/review`,
    {
      decision,
      ...(approvedAmountCents !== undefined ? { approvedAmountCents } : {}),
      ...(rejectReason ? { rejectReason } : {}),
    }
  );
  return data;
};

export const getConsolePartners = async () => {
  const { data } = await apiClient.get('/api/admin/partners');
  return data;
};
