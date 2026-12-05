/* First-run product tour copy.
 *
 * Six steps. Every sentence describes something that already ships in the
 * workspace: the top navigation groups, the primary action, the overview
 * counts, the balance chip and the account menu. No AI workflow is described —
 * the AI brief is parked, so the tour must not promise it.
 *
 * Only zh-CN and en-US are authored. Every other locale falls back to en-US on
 * purpose: a Chinese fallback turned English pages Chinese before
 * (FE-2026-10-28-01). Add locales by copying the en-US shape, never by reusing
 * the zh-CN strings.
 */

export const businessTourCopy = {
  'zh-CN': {
    close: '关闭介绍',
    next: '下一个',
    back: '上一个',
    skip: '跳过',
    finish: '开始使用',
    progress: '{current}/{total}',
    steps: [
      {
        title: '研究工作区',
        body: '研究项目、问卷和结果都保存在这里。用一分钟认路，之后随时可以从头像菜单重新打开。',
      },
      {
        title: '导航',
        body: '顶部四组：首页是工作区；研究是服务目录；交付下面放项目和结果；设置里是个人、团队、账单和预算。',
      },
      {
        title: '新建研究',
        body: '开始新项目从这里进：可以申请问卷设计，也可以申请定制研究支持。创建后项目保存在工作区。',
      },
      {
        title: '工作区总览',
        body: '这四张卡分别是项目、问卷草稿、进行中和已回收的答卷；点任意一张进入对应列表。',
      },
      {
        title: '余额与充值',
        body: '账户余额在右上角，点开可以充值；项目付款也从余额里扣。',
      },
      {
        title: '账户与帮助',
        body: '头像菜单里有个人设置、重新查看引导和退出登录；需要人工协助时，从顶部的帮助进入。',
      },
    ],
  },
  'en-US': {
    close: 'Close tour',
    next: 'Next',
    back: 'Back',
    skip: 'Skip',
    finish: 'Start using the workspace',
    progress: '{current}/{total}',
    steps: [
      {
        title: 'Your research workspace',
        body: 'Projects, questionnaires and results live here together. Take a minute to look around; you can replay this from the account menu at any time.',
      },
      {
        title: 'Navigation',
        body: 'Four groups across the top: Home is the workspace, Research is the service catalogue, Delivery holds projects and results, and Settings holds your account, team, billing and budget.',
      },
      {
        title: 'Start a study',
        body: 'Begin a new project here: request questionnaire design or managed research support. The project is saved in your workspace.',
      },
      {
        title: 'The overview',
        body: 'These four cards count projects, questionnaire drafts, work in progress and collected responses. Open any card to go straight to that list.',
      },
      {
        title: 'Balance and top-ups',
        body: 'Your balance sits at the top right and can be topped up from there. Project payments are taken from the same balance.',
      },
      {
        title: 'Account and help',
        body: 'The avatar menu has personal settings, replay this tour and sign out. For a person, open Help in the top navigation.',
      },
    ],
  },
};

export function getBusinessTourCopy(language) {
  return businessTourCopy[language] || businessTourCopy['en-US'];
}
