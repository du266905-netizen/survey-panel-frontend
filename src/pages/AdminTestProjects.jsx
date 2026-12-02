import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, FlaskConical, LoaderCircle, Plus, RefreshCcw } from 'lucide-react';
import { createAdminTestSurvey, getAdminTestSurveys } from '../api/realApi';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import './AdminConsole.css';

const defaultForm = () => ({
  partnerSlug: 'market-mirror',
  externalId: `TEST-MMI-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}`,
  surveyName: 'MMI callback + quota test',
  country: 'IN',
  language: 'en',
  loi: '5',
  sampleSize: '2',
  remaining: '2',
  entryUrl: 'https://www.guanyisearch.com/questionnaire-test/',
  startsAt: '',
  endsAt: '',
});

const formatDate = (value) => value ? new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium' }).format(new Date(value)) : '—';

export default function AdminTestProjects() {
  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getAdminTestSurveys();
      setSurveys(response.data.surveys || []);
    } catch (caughtError) {
      setError(caughtError.response?.data?.message || '测试项目接口没有返回数据。');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        loi: Number(form.loi),
        sampleSize: Number(form.sampleSize),
        remaining: Number(form.remaining),
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      };
      const response = await createAdminTestSurvey(payload);
      setCreated(response.data.survey);
      setOpen(false);
      setForm(defaultForm());
      await load();
    } catch (caughtError) {
      setFormError(caughtError.response?.data?.message || '创建失败，检查字段后再试。');
    } finally {
      setSaving(false);
    }
  };

  const copy = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(''), 1600);
    } catch {
      setCopied('');
    }
  };

  return (
    <div className="con-body">
      <header className="con-head">
        <div>
          <h1>测试项目</h1>
          <p className="mt-1 text-sm text-slate-500">给合作方或供应商开的测试 Survey。创建后 partner feed 会直接返回这条记录。</p>
        </div>
        <div className="con-head-actions">
          <Button type="button" variant="outline" onClick={load} disabled={loading}>
            <RefreshCcw size={14} className={loading ? 'is-spinning' : ''} /> 刷新
          </Button>
          <Button type="button" onClick={() => { setFormError(''); setOpen(true); }}>
            <Plus size={14} /> 新建测试项目
          </Button>
        </div>
      </header>

      {error ? <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}

      {created ? (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-emerald-700 text-white"><Check size={14} /></span>
            <div className="min-w-0">
              <strong>测试项目已创建，partner feed 已可拉取。</strong>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-emerald-900/80">
                <span>Survey ID：<code className="font-mono text-[12px]">{created.id}</code></span>
                <button type="button" className="inline-flex items-center gap-1 underline underline-offset-2" onClick={() => copy(created.id, 'id')}>
                  <Copy size={12} /> {copied === 'id' ? '已复制' : '复制'}
                </button>
                <a className="inline-flex items-center gap-1 underline underline-offset-2" href={created.entryUrl} target="_blank" rel="noreferrer">
                  <ExternalLink size={12} /> 打开测试问卷
                </a>
              </div>
            </div>
            <button type="button" className="ml-auto text-lg leading-none text-emerald-900/50" onClick={() => setCreated(null)} aria-label="关闭">×</button>
          </div>
        </section>
      ) : null}

      <section className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>项目</TableHead>
              <TableHead>合作方</TableHead>
              <TableHead>配额</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>测试入口</TableHead>
              <TableHead className="text-right">创建时间</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {surveys.length ? surveys.map((survey) => (
              <TableRow key={survey.id}>
                <TableCell>
                  <strong className="block text-sm text-slate-950">{survey.surveyName}</strong>
                  <span className="mt-0.5 block font-mono text-[11px] text-slate-500">{survey.externalId}</span>
                </TableCell>
                <TableCell className="text-sm text-slate-600">{survey.partner?.name || survey.partner?.slug || '—'}</TableCell>
                <TableCell className="text-sm text-slate-600">{survey.remaining} / {survey.quota}</TableCell>
                <TableCell><span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">{survey.status}</span></TableCell>
                <TableCell>
                  {survey.entryUrl ? <a className="inline-flex max-w-[220px] items-center gap-1 truncate text-sm text-emerald-800 underline underline-offset-2" href={survey.entryUrl} target="_blank" rel="noreferrer"><ExternalLink size={12} className="shrink-0" /> <span className="truncate">{survey.entryUrl}</span></a> : <span className="text-sm text-slate-400">—</span>}
                </TableCell>
                <TableCell className="text-right text-sm text-slate-500">{formatDate(survey.createdAt)}</TableCell>
              </TableRow>
            )) : (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <FlaskConical className="mx-auto text-slate-300" size={28} />
                  <p className="mt-3 text-sm font-semibold text-slate-700">{loading ? '读取中…' : '还没有测试项目'}</p>
                  {!loading ? <p className="mt-1 text-sm text-slate-500">新建一条，把模板的公网地址作为测试入口。</p> : null}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>

      <Sheet open={open} onOpenChange={(next) => { setOpen(next); if (!next) setFormError(''); }}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[560px]">
          <SheetHeader>
            <SheetTitle>新建测试项目</SheetTitle>
            <SheetDescription>只用于回调和配额测试，不要发给正式受访者。测试入口必须是公网 HTTPS 地址。</SheetDescription>
          </SheetHeader>
          <form className="mt-6 grid gap-4" onSubmit={submit}>
            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              项目名称
              <Input value={form.surveyName} onChange={(event) => change('surveyName', event.target.value)} required minLength={3} maxLength={120} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                External ID
                <Input value={form.externalId} onChange={(event) => change('externalId', event.target.value)} required minLength={4} maxLength={80} className="font-mono text-[13px]" />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                合作方
                <Select value={form.partnerSlug} onValueChange={(value) => change('partnerSlug', value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="market-mirror">Market Mirror</SelectItem>
                  </SelectContent>
                </Select>
              </label>
            </div>
            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              测试入口 URL
              <Input type="url" value={form.entryUrl} onChange={(event) => change('entryUrl', event.target.value)} placeholder="https://www.guanyisearch.com/..." required />
              <span className="text-xs font-normal text-slate-500">把已上线的问卷模板地址贴在这里。feed 里的 entryUrl 会用它。</span>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                国家代码
                <Input value={form.country} onChange={(event) => change('country', event.target.value.toUpperCase())} required minLength={2} maxLength={2} placeholder="IN" />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                语言
                <Input value={form.language} onChange={(event) => change('language', event.target.value)} required minLength={2} maxLength={16} placeholder="en" />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                目标样本
                <Input type="number" min="1" max="1000000" value={form.sampleSize} onChange={(event) => change('sampleSize', event.target.value)} required />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                剩余配额
                <Input type="number" min="0" max="1000000" value={form.remaining} onChange={(event) => change('remaining', event.target.value)} required />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                LOI（分钟）
                <Input type="number" min="1" max="180" value={form.loi} onChange={(event) => change('loi', event.target.value)} required />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                开始时间
                <Input type="datetime-local" value={form.startsAt} onChange={(event) => change('startsAt', event.target.value)} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                结束时间
                <Input type="datetime-local" value={form.endsAt} onChange={(event) => change('endsAt', event.target.value)} />
              </label>
            </div>
            {formError ? <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p> : null}
            <div className="mt-2 flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={saving}>取消</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <LoaderCircle size={14} className="animate-spin" /> : <Plus size={14} />}
                创建测试项目
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
