import { useState } from 'react';
import { Check, Copy, ExternalLink, LoaderCircle, Plus } from 'lucide-react';
import { createAdminTestSurvey } from '../api/realApi';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from './ui/sheet';

const defaultForm = () => ({
  partnerSlug: 'market-mirror',
  externalId: `TEST-MMI-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}`,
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

export default function TestProjectSheet({ open, onOpenChange, onCreated }) {
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);

  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const close = (next) => {
    onOpenChange(next);
    if (!next) {
      setError('');
      setCreated(null);
      setCopied(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError('');
    setSaving(true);
    try {
      const response = await createAdminTestSurvey({
        ...form,
        loi: Number(form.loi),
        sampleSize: Number(form.sampleSize),
        remaining: Number(form.remaining),
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      });
      setCreated(response.data.survey);
      onCreated?.(response.data.survey);
    } catch (caughtError) {
      setError(caughtError.response?.data?.message || '创建失败，检查字段后再试。');
    } finally {
      setSaving(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(created.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={close}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-[560px]">
        <SheetHeader>
          <SheetTitle>{created ? '测试项目已创建' : '新建测试项目'}</SheetTitle>
          <SheetDescription>
            {created ? 'partner feed 会直接返回这条记录。' : '只用于回调和配额测试，不要发给正式受访者。测试入口必须是公网 HTTPS 地址。'}
          </SheetDescription>
        </SheetHeader>

        {created ? (
          <div className="mt-6 grid gap-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-emerald-700 text-white"><Check size={14} /></span>
                <div className="min-w-0">
                  <strong>{created.surveyName}</strong>
                  <div className="mt-2 grid gap-1 text-emerald-900/80">
                    <span>Survey ID：<code className="font-mono text-[12px]">{created.id}</code></span>
                    <span>配额：{created.remaining} / {created.quota}</span>
                    <span>状态：{created.status}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={copy}><Copy size={14} /> {copied ? '已复制' : '复制 Survey ID'}</Button>
              {created.entryUrl ? <Button type="button" variant="outline" asChild><a href={created.entryUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} /> 打开测试问卷</a></Button> : null}
              <Button type="button" onClick={() => { setCreated(null); setForm(defaultForm()); }}><Plus size={14} /> 再建一个</Button>
            </div>
            <Button type="button" variant="ghost" onClick={() => close(false)}>关闭</Button>
          </div>
        ) : (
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
                  <SelectContent><SelectItem value="market-mirror">Market Mirror</SelectItem></SelectContent>
                </Select>
              </label>
            </div>
            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              测试入口 URL
              <Input type="url" value={form.entryUrl} onChange={(event) => change('entryUrl', event.target.value)} required />
              <span className="text-xs font-normal text-slate-500">feed 里的 entryUrl 会用它。</span>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                国家代码
                <Input value={form.country} onChange={(event) => change('country', event.target.value.toUpperCase())} required minLength={2} maxLength={2} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                语言
                <Input value={form.language} onChange={(event) => change('language', event.target.value)} required minLength={2} maxLength={16} />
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
            {error ? <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
            <div className="mt-2 flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => close(false)} disabled={saving}>取消</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <LoaderCircle size={14} className="animate-spin" /> : <Plus size={14} />}
                创建测试项目
              </Button>
            </div>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}
