import { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import AdminList from './admin/AdminList';
import { MODULES } from './admin/modules';
import TestProjectSheet from '../components/TestProjectSheet';
import { Button } from '../components/ui/button';

export default function AdminProjects() {
  const [testOpen, setTestOpen] = useState(false);
  return (
    <>
      <AdminList
        config={MODULES.projects}
        headerExtra={<Button type="button" onClick={() => setTestOpen(true)}><FlaskConical size={14} /> 新建测试项目</Button>}
      />
      <TestProjectSheet open={testOpen} onOpenChange={setTestOpen} />
    </>
  );
}
