import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Info, Lock, Wallet } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createBusinessPayment,
  createSelfServeQuote,
  getBusinessAccountBalance,
  getBusinessProject,
  paySelfServeQuote,
} from '../../api/realApi';
import { useLanguage, withLanguage } from '../../components/LanguageContext';
import CompletionDialog from '../../components/CompletionDialog';
import { BUSINESS_BALANCE_REFRESH_EVENT } from '../../components/BusinessBalanceChip';
import './BusinessQuote.css';
import { quoteFor, incidenceFor } from '../../content/rateCard';

/* Step three: what the study costs and how it is paid.
 *
 * The number is computed in the page for now, with the same shape the pricing
 * service will return: a per-complete price derived from incidence and length,
 * times completes, plus the payment fee. It is labelled as an estimate because
 * the service does not exist yet — when it does, this page swaps the local
 * calculation for the response and the markup stays.
 *
 * Fixed rules shown to the customer: the price holds for seven days, unfilled
 * completes are refunded, and replacements for bad data are free. */


const copy = {
  'zh-CN': {
    back: '返回项目', flow: '流程',
    stepAudience: '受众', stepQuestions: '问卷构建', stepQuote: '报价与付款', stepLaunch: '发布投放',
    title: '报价与付款', intro: '价格按份数、人群难度和问卷时长算。签下来就是最终价。',
    briefTitle: '本次研究', completes: '份有效回答', minutes: '分钟问卷', questions: '道题',
    incidence: '预计符合比例', incidenceHint: '条件越多，符合的人越少，单价越高。',
    breakdown: '价格构成', unit: '单份价格', count: '份数', sample: '样本费用',
    fee: '支付手续费', total: '合计', estimateNote: '这个价格在签约时锁定，期间不变，不另出报价单。',
    notSelfServe: '这个人群不在自助出价的范围内——符合比例太低，接入前要先确认可行性。',
    notSelfServeBody: '把条件放宽一点，或者联系我们按项目报价。',
    notSelfServeCta: '联系报价',
    guarantees: '我们的承诺', g1: '收不满按实际完成收费', g2: '数据有问题免费补', g3: '价格锁定 7 天',
    balance: '账户余额', pay: '去付款', notEnough: '余额不足，先去充值', topUp: '充值',
    payUnavailable: '在线付款暂时不可用，请稍后再试或联系我们。', payFailed: '付款没有完成，请重试。',
    refundHold: '账户正处于退款对账期，结清欠款后才能继续支付。',
    stateChanged: '项目状态已变更，报价不再可支付，请刷新确认。',
    lockLine: '这个价格锁到 {date}，期间不会变。',
    locked: '报价已锁定，不能再改。',
    paidTitle: '付款成功', paidBody: '款项已从账户余额扣除，问卷现在可以发布了。',
    goPublish: '立即去发布问卷', later: '稍后', topUpNow: '去充值',
  },
  en: {
    back: 'Back to project', flow: 'Flow',
    stepAudience: 'Audience', stepQuestions: 'Build', stepQuote: 'Quote and payment', stepLaunch: 'Launch',
    title: 'Quote and payment', intro: 'Priced by completes, how hard the audience is, and how long the questionnaire runs. What you sign is the final price.',
    briefTitle: 'This study', completes: 'completes', minutes: 'minute questionnaire', questions: 'questions',
    incidence: 'Estimated incidence', incidenceHint: 'More conditions mean fewer eligible people, and a higher price per complete.',
    breakdown: 'Breakdown', unit: 'Price per complete', count: 'Completes', sample: 'Sample',
    fee: 'Payment fee', total: 'Total', estimateNote: 'The price is locked when you sign and does not change.',
    notSelfServe: 'This audience is outside self-serve pricing — incidence is too low to promise completes without a feasibility check.',
    notSelfServeBody: 'Relax a condition, or talk to us for a project quote.',
    notSelfServeCta: 'Request a quote',
    guarantees: 'What we commit to', g1: 'Pay for completes delivered', g2: 'Free replacements for bad data', g3: 'Price locked for seven days',
    balance: 'Account balance', pay: 'Pay', notEnough: 'Not enough balance — top up first', topUp: 'Top up',
    payUnavailable: 'Online payment is unavailable right now. Try again later or contact us.', payFailed: 'The payment did not complete. Try again.',
    refundHold: 'This account is under refund reconciliation. Top up to settle the shortfall before spending.',
    stateChanged: 'This project or quote is no longer payable. Refresh to check its latest status.',
    lockLine: 'This price holds until {date}.',
    locked: 'The quote is locked and cannot change.',
    paidTitle: 'Payment successful', paidBody: 'The amount was taken from your account balance. The questionnaire can be published now.',
    goPublish: 'Publish the questionnaire now', later: 'Later', topUpNow: 'Top up',
  },
};

const lockUntil = () => {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return date;
};

const isEnglish = (language) => String(language || '').toLowerCase().startsWith('en');

const money = (value, language) => new Intl.NumberFormat(isEnglish(language) ? 'en-US' : 'zh-CN', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 2,
}).format(value);

export default function BusinessQuote() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const text = copy[language] || copy.en;

  const [project, setProject] = useState(null);
  const [serverQuote, setServerQuote] = useState(null);
  const [notSelfServeFromServer, setNotSelfServeFromServer] = useState(false);
  const [balance, setBalance] = useState(null);
  const [spendingBlocked, setSpendingBlocked] = useState(false);
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [paidOpen, setPaidOpen] = useState(false);
  const [shortfall, setShortfall] = useState(null);
  const payAttemptKeyRef = useRef('');

  useEffect(() => {
    let alive = true;
    setServerQuote(null);
    setNotSelfServeFromServer(false);
    payAttemptKeyRef.current = '';
    getBusinessProject(projectId)
      .then((response) => {
        if (!alive) return;
        const loaded = response.data.project;
        setProject(loaded);
        const canSelfServe = loaded?.studyFormat === 'SURVEY' && ['DRAFT', 'QUOTE_REQUIRED'].includes(loaded?.status);
        if (canSelfServe) {
          createSelfServeQuote(projectId)
            .then((quoteRes) => {
              if (!alive) return;
              setServerQuote(quoteRes.data);
              setNotSelfServeFromServer(false);
            })
            .catch((err) => {
              if (!alive) return;
              if (err?.response?.data?.code === 'NOT_SELF_SERVE') {
                setNotSelfServeFromServer(true);
              } else {
                /* Do not swallow a failed quote call: the page would show a
                   self-serve price that the server never agreed to. */
                setPayError(err?.response?.data?.message || text.payFailed);
              }
            });
        }
      })
      .catch(() => { if (alive) setLoadFailed(true); });
    getBusinessAccountBalance()
      .then((payload) => {
        if (!alive) return;
        const amount = Number(payload?.balance?.balance);
        if (Number.isFinite(amount)) setBalance(amount);
        setSpendingBlocked(Boolean(payload?.balance?.spendingBlocked));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [projectId]);

  const criteria = useMemo(() => {
    const targeting = project?.targeting || {};
    /* Count distinct conditions. The targeting object can carry the same age /
       industry value both at the top level and under filters; adding the two
       lengths would price the same condition twice. */
    const pairs = new Set();
    ['age', 'industry', 'urbanity'].forEach((key) => {
      (Array.isArray(targeting[key]) ? targeting[key] : []).forEach((value) => pairs.add(`${key}:${value}`));
    });
    Object.entries(targeting.filters || {}).forEach(([key, values]) => {
      (Array.isArray(values) ? values : []).forEach((value) => pairs.add(`${key}:${value}`));
    });
    return pairs.size;
  }, [project]);

  const completes = Number(project?.targeting?.completes || project?.targetParticipants || 500);
  const minutes = Number(project?.estimatedMinutes || 8);
  const questions = Array.isArray(project?.questionnaire?.questions) ? project.questionnaire.questions.length : 0;

  const incidence = incidenceFor(criteria);
  const quotaCells = Array.isArray(project?.questionnaire?.quotas) ? project.questionnaire.quotas.length : 1;
  const fallbackPriced = quoteFor({ incidence, minutes, quotaCells, completes });
  const isSelfServeEligible = notSelfServeFromServer ? false : (serverQuote ? true : fallbackPriced.selfServe);
  const priced = serverQuote
    ? {
      selfServe: true,
      unitCents: serverQuote.unitCents,
      sampleCents: serverQuote.sampleCents,
      feeCents: serverQuote.feeCents,
      totalCents: serverQuote.totalCents,
    }
    : { ...fallbackPriced, selfServe: isSelfServeEligible };
  const unitPrice = priced.selfServe ? priced.unitCents / 100 : 0;
  const sampleCost = priced.selfServe ? priced.sampleCents / 100 : 0;
  const fee = priced.selfServe ? priced.feeCents / 100 : 0;
  const total = priced.selfServe ? priced.totalCents / 100 : 0;
  const lockDate = (serverQuote?.expiresAt ? new Date(serverQuote.expiresAt) : lockUntil())
    .toLocaleDateString(isEnglish(language) ? 'en-GB' : 'zh-CN', { month: 'long', day: 'numeric' });

  /* Self-serve SURVEY quotes settle via POST /api/business/quotes + POST /api/business/quotes/:id/pay.
     Custom non-survey projects keep createBusinessPayment after contract sign-off. */
  const pay = async () => {
    if (payBusy) return;
    /* A quote that is no longer payable must not look pressable. */
    if (!['DRAFT', 'QUOTE_REQUIRED'].includes(String(project?.status || 'DRAFT'))) return;
    if (spendingBlocked) {
      setPayError(text.refundHold);
      return;
    }
    if (balance !== null && priced.selfServe && total > balance) {
      setShortfall(Math.max(1, Math.ceil(total - balance)));
      setPayError(text.notEnough);
      return;
    }
    setPayBusy(true);
    setPayError('');
    setShortfall(null);
    try {
      const isSurveySelfServe = project?.studyFormat === 'SURVEY'
        && String(project?.serviceCategory || 'SURVEY').toUpperCase() === 'SURVEY';
      if (isSurveySelfServe) {
        let activeQuote = serverQuote;
        if (!activeQuote?.quoteId) {
          const created = await createSelfServeQuote(projectId);
          activeQuote = created.data;
          setServerQuote(activeQuote);
        }
        if (!payAttemptKeyRef.current) {
          payAttemptKeyRef.current = `quote-pay:${activeQuote.quoteId}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
        }
        const paidRes = await paySelfServeQuote(activeQuote.quoteId, payAttemptKeyRef.current);
        if (String(paidRes.data?.status || '').toUpperCase() === 'PAID') {
          window.dispatchEvent(new Event(BUSINESS_BALANCE_REFRESH_EVENT));
          setPaidOpen(true);
          return;
        }
        setPayError(text.payUnavailable);
        return;
      }

      const response = await createBusinessPayment(projectId);
      const payment = response.data?.payment;
      if (payment?.checkoutUrl) {
        window.location.assign(payment.checkoutUrl);
        return;
      }
      if (['PAID', 'SUCCEEDED', 'COMPLETED', 'CAPTURED'].includes(String(payment?.status || '').toUpperCase())) {
        window.dispatchEvent(new Event(BUSINESS_BALANCE_REFRESH_EVENT));
        navigate(withLanguage(`/business/projects/${projectId}`, language));
        return;
      }
      setPayError(text.payUnavailable);
    } catch (error) {
      const statusCode = error?.response?.status;
      const errCode = error?.response?.data?.code;
      if (statusCode === 402 || errCode === 'INSUFFICIENT_BALANCE') {
        setShortfall(Number.isFinite(total) ? Math.max(1, Math.ceil(total - (Number.isFinite(balance) ? balance : 0))) : null);
        setPayError(text.notEnough);
      } else if (errCode === 'BUSINESS_ACCOUNT_REFUND_HOLD') {
        setSpendingBlocked(true);
        setPayError(text.refundHold);
      } else if (['PROJECT_STATE_INVALID', 'QUOTE_NOT_PAYABLE', 'QUOTE_STATE_INVALID'].includes(errCode)) {
        payAttemptKeyRef.current = '';
        setPayError(text.stateChanged);
      } else if (errCode === 'NOT_SELF_SERVE') {
        setNotSelfServeFromServer(true);
      } else if (errCode === 'IDEMPOTENCY_KEY_CONFLICT') {
        payAttemptKeyRef.current = '';
        setPayError(text.payFailed);
      } else {
        setPayError(statusCode === 404 ? text.payUnavailable : text.payFailed);
      }
    } finally {
      setPayBusy(false);
    }
  };

  if (loadFailed) {
    const zh = String(language).startsWith('zh');
    return (
      <main className="business-builder-loading">
        <strong>{zh ? '这个项目打不开，可能已被删除。' : 'This project cannot be opened. It may have been deleted.'}</strong>
        <Link to={withLanguage('/business/workspace', language)}>{zh ? '返回工作区' : 'Back to workspace'}</Link>
      </main>
    );
  }

  const status = project?.status || 'DRAFT';
  const locked = !['DRAFT', 'QUOTE_REQUIRED'].includes(status);

  return (
    <main className="sq-page bq-page">
      <header className="sq-top">
        <button type="button" className="sq-icon" onClick={() => navigate(withLanguage(`/business/projects/${projectId}`, language))} aria-label={text.back}>
          <ArrowLeft size={17} aria-hidden="true" />
        </button>
        <div className="sq-title">
          <strong>{project?.title || '—'}</strong>
          <span className="sq-status">{text.title}</span>
        </div>
      </header>

      <div className="sq-shell">
        <nav className="sq-nav" aria-label={text.flow}>
          <a href={withLanguage(`/business/projects/${projectId}/audience`, language)}>
            <span className="bq-step-n">1</span> {text.stepAudience}
          </a>
          <a href={withLanguage(`/business/projects/${projectId}`, language)}>
            <span className="bq-step-n">2</span> {text.stepQuestions}
          </a>
          <span className="is-active"><span className="bq-step-n">3</span> {text.stepQuote}</span>
          <span className="is-todo"><span className="bq-step-n">4</span> {text.stepLaunch}</span>
        </nav>

        <section className="bq-canvas">
          <h1>{text.title}</h1>
          <p className="bq-intro">{text.intro}</p>

          <section className="bq-summary">
            <h2>{text.briefTitle}</h2>
            <dl>
              <div><dt>{project?.title || '—'}</dt><dd>{completes} {text.completes}</dd></div>
              <div><dt>{questions} {text.questions}</dt><dd>{minutes} {text.minutes}</dd></div>
            </dl>
            <p className="bq-incidence">
              {text.incidence} <strong>{Math.round(incidence * 100)}%</strong>
              <span>{text.incidenceHint}</span>
            </p>
          </section>

          <section className="bq-breakdown">
            <h2>{text.breakdown}</h2>
            {!priced.selfServe ? (
              <div className="bq-noself">
                <p><strong>{text.notSelfServe}</strong></p>
                <p>{text.notSelfServeBody}</p>
              </div>
            ) : (
            <dl>
              <div><dt>{text.unit}</dt><dd>{money(unitPrice, language)}</dd></div>
              <div><dt>{text.count}</dt><dd>{completes.toLocaleString(isEnglish(language) ? 'en-US' : 'zh-CN')}</dd></div>
              <div><dt>{text.sample}</dt><dd>{money(sampleCost, language)}</dd></div>
              <div><dt>{text.fee}</dt><dd>{money(fee, language)}</dd></div>
              <div className="is-total"><dt>{text.total}</dt><dd>{money(total, language)}</dd></div>
            </dl>
            )}
            <p className="bq-note"><Info size={13} aria-hidden="true" /> {text.estimateNote}</p>
          </section>

          <section className="bq-guarantees">
            <h2>{text.guarantees}</h2>
            <ul>
              <li><Check size={14} aria-hidden="true" /> {text.g1}</li>
              <li><Check size={14} aria-hidden="true" /> {text.g2}</li>
              <li><Lock size={14} aria-hidden="true" /> {text.g3}</li>
            </ul>
          </section>
        </section>

        <aside className="bq-side">
          <section className="bq-side-block">
            <h2>{text.total}</h2>
            <strong className="bq-total">{priced.selfServe ? money(total, language) : '—'}</strong>
            {locked ? <p className="bq-locked">{text.locked}</p> : null}
            {priced.selfServe ? (
              <button
                type="button"
                className="sq-btn is-primary bq-pay"
                onClick={pay}
                disabled={payBusy || locked}
              >
                <Wallet size={15} aria-hidden="true" /> {text.pay} <ArrowRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <a className="sq-btn is-primary bq-pay" href="mailto:support@guanyisearch.com?subject=Research%20quote">
                {text.notSelfServeCta} <ArrowRight size={15} aria-hidden="true" />
              </a>
            )}
            {payError ? <p className="bq-error" role="alert">{payError}</p> : null}
            {shortfall !== null ? (
              <button
                type="button"
                className="sq-btn bq-topup"
                onClick={() => navigate(withLanguage(`/business/add-funds?amount=${shortfall}&returnTo=${encodeURIComponent(`/business/projects/${projectId}/quote`)}`, language))}
              >
                {text.topUpNow}
              </button>
            ) : null}
            <p className="bq-note-small">{text.lockLine.replace('{date}', lockDate)}</p>
          </section>

          <section className="bq-side-block">
            <h2>{text.balance}</h2>
            <p className="bq-balance">{balance === null ? '—' : money(balance, language)}</p>
            <button type="button" className="sq-btn" onClick={() => navigate(withLanguage('/business/add-funds', language))}>
              {text.topUp}
            </button>
          </section>
        </aside>
      </div>

      <CompletionDialog
        open={paidOpen}
        title={text.paidTitle}
        label={text.paidTitle}
        onClose={() => setPaidOpen(false)}
        actions={(
          <>
            <button type="button" onClick={() => setPaidOpen(false)}>{text.later}</button>
            <button
              type="button"
              className="is-primary"
              onClick={() => {
                setPaidOpen(false);
                navigate(withLanguage(`/business/projects/${projectId}`, language));
              }}
            >
              {text.goPublish}
            </button>
          </>
        )}
      >
        <p>{text.paidBody}</p>
      </CompletionDialog>
    </main>
  );
}
