const STORAGE_KEY = 'guanyisearch-questionnaire-demo-v1';

const SCREENER = {
  question: 'How often do you take part in online surveys?',
  hint: 'This helps us understand the mix of people taking part. Choose one option.',
  options: [
    { value: 'first', label: 'This is my first time' },
    { value: 'few', label: 'A few times a year' },
    { value: 'monthly', label: 'About once a month' },
    { value: 'weekly', label: 'Weekly or more' }
  ]
};

const SCALE = [
  { value: '1', label: 'Very inaccurate' },
  { value: '2', label: 'Moderately inaccurate' },
  { value: '3', label: 'Neither accurate nor inaccurate' },
  { value: '4', label: 'Moderately accurate' },
  { value: '5', label: 'Very accurate' }
];

// Mini-IPIP (Donnellan et al., 2006). Items from the International
// Personality Item Pool; the Mini-IPIP is a public-domain instrument.
const ITEMS = [
  { id: 'e1', text: 'Am the life of the party.' },
  { id: 'a1', text: "Sympathize with others' feelings." },
  { id: 'c1', text: 'Get chores done right away.' },
  { id: 'n1', text: 'Have frequent mood swings.' },
  { id: 'o1', text: 'Have a vivid imagination.' },
  { id: 'e2', text: "Don't talk a lot." },
  { id: 'a2', text: "Am not interested in other people's problems." },
  { id: 'c2', text: 'Often forget to put things back in their proper place.' },
  { id: 'n2', text: 'Am relaxed most of the time.' },
  { id: 'o2', text: 'Am not interested in abstract ideas.' },
  { id: 'e3', text: 'Talk to a lot of different people at parties.' },
  { id: 'a3', text: 'Have a soft heart.' },
  { id: 'c3', text: 'Like order.' },
  { id: 'n3', text: 'Get upset easily.' },
  { id: 'o3', text: 'Have difficulty understanding abstract ideas.' },
  { id: 'e4', text: 'Keep in the background.' },
  { id: 'a4', text: 'Am not really interested in others.' },
  { id: 'c4', text: 'Make a mess of things.' },
  { id: 'n4', text: 'Seldom feel blue.' },
  { id: 'o4', text: 'Do not have a good imagination.' }
];

const TOTAL = ITEMS.length + 1;

const main = document.getElementById('main');
const saveExit = document.getElementById('saveExit');
const progressShell = document.getElementById('progressShell');
const progressBar = document.getElementById('progressBar');
const progressFill = document.getElementById('progressFill');
const stepLabel = document.getElementById('stepLabel');
const toast = document.getElementById('toast');

let state = {
  started: false,
  paused: false,
  step: 0,
  answers: {},
  completed: false,
  responseId: null
};
let resume = null;
let currentKey = null;
let toastTimer = null;
let transitioning = false;
let pendingEntrance = '';

loadSavedState();
render();

function loadSavedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (
      saved &&
      saved.started === true &&
      saved.completed !== true &&
      Number.isInteger(saved.step) &&
      saved.step >= 0 &&
      saved.step < TOTAL
    ) {
      resume = saved;
    }
  } catch {
    /* localStorage can be unavailable; the page still works without it. */
  }
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* Ignore unavailable storage. */
  }
}

function clearSaved() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* Ignore unavailable storage. */
  }
}

function render() {
  currentKey = null;

  if (state.completed) {
    renderComplete();
  } else if (!state.started || state.paused) {
    renderWelcome();
  } else if (state.step === 0) {
    renderScreener();
  } else {
    renderItem(state.step - 1);
  }

  updateChrome();
  focusScreen();

  const screen = main.querySelector('.screen');
  if (screen && pendingEntrance) {
    screen.classList.add(pendingEntrance);
    pendingEntrance = '';
  }
}

function runTransition(update, direction = 'forward') {
  if (transitioning) return;

  const current = main.querySelector('.screen');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!current || reduceMotion) {
    update();
    render();
    return;
  }

  transitioning = true;
  current.classList.remove('is-entering-forward', 'is-entering-back');
  current.classList.add(direction === 'back' ? 'is-leaving-back' : 'is-leaving-forward');

  window.setTimeout(() => {
    pendingEntrance = direction === 'back' ? 'is-entering-back' : 'is-entering-forward';
    update();
    render();
    window.setTimeout(() => { transitioning = false; }, 340);
  }, 200);
}

function updateChrome() {
  const active = state.started && !state.completed && !state.paused;
  saveExit.hidden = !active;
  progressShell.hidden = !active;

  if (!active) return;

  const stepIndex = Math.min(state.step, TOTAL - 1);
  progressFill.style.width = `${((stepIndex + 1) / TOTAL) * 100}%`;
  progressBar.setAttribute('aria-valuenow', String(stepIndex + 1));
  stepLabel.textContent = `${stepIndex + 1} of ${TOTAL}`;
}

function focusScreen() {
  window.scrollTo(0, 0);
  const heading = main.querySelector('h1');
  if (heading) {
    window.requestAnimationFrame(() => heading.focus({ preventScroll: true }));
  }
}

function renderWelcome() {
  const hasSaved = Boolean(resume) || (state.started && !state.completed);

  main.innerHTML = `
    <section class="screen welcome" aria-labelledby="welcome-title">
      <h1 id="welcome-title" tabindex="-1">How do you see yourself?</h1>
      <p class="intro">
        A short study of personality and work. First, one quick question about you;
        then 20 statements about how you see yourself. There are no right or wrong
        answers — just answer honestly, and take your time.
      </p>
      <p class="meta">
        <span>20 statements</span>
        <span class="dot">·</span>
        <span>about 4 minutes</span>
      </p>
      ${hasSaved ? `
        <div class="welcome-actions">
          <button class="primary" type="button" data-action="resume">Resume where I left off</button>
          <button class="text-link" type="button" data-action="start-over">Start over</button>
        </div>
        <p class="fine">Your previous answers are saved in this browser. Nothing is sent to a server.</p>
      ` : `
        <label class="consent">
          <input type="checkbox" id="consent">
          <span>I'm happy to take part. My answers will help with this study, and I can stop at any time.</span>
        </label>
        <p class="privacy-note">We respect your privacy and protect your answers. <a href="https://www.guanyisearch.com/privacy" target="_blank" rel="noreferrer">What we do with your answers</a></p>
        <p class="error" id="consent-error" role="alert" hidden></p>
        <div class="welcome-actions">
          <button class="primary" type="button" data-action="start">Start</button>
        </div>
      `}
    </section>
  `;
}

function renderScreener() {
  currentKey = 'screener';
  const selected = state.answers[currentKey];

  main.innerHTML = `
    <section class="screen" aria-labelledby="question-title">
      <fieldset class="question" id="question-fieldset" aria-describedby="question-hint q-error">
        <legend>
          <h1 id="question-title" tabindex="-1">${SCREENER.question}</h1>
        </legend>
        <p class="hint" id="question-hint">${SCREENER.hint}</p>
        <div class="options" id="options">
          ${SCREENER.options.map((option) => optionMarkup(option.value, option.label, selected)).join('')}
        </div>
        <p class="error" id="q-error" role="alert" hidden></p>
      </fieldset>
      <div class="nav">
        <span></span>
        <button class="primary" type="button" data-action="continue">Continue</button>
      </div>
    </section>
  `;
}

function renderItem(index) {
  const item = ITEMS[index];
  currentKey = `item_${item.id}`;
  const selected = state.answers[currentKey];
  const isLast = index === ITEMS.length - 1;

  main.innerHTML = `
    <section class="screen" aria-labelledby="question-title">
      <fieldset class="question" id="question-fieldset" aria-describedby="question-hint q-error">
        <legend>
          <h1 id="question-title" tabindex="-1">${item.text}</h1>
        </legend>
        <p class="hint" id="question-hint">How accurately does this describe you?</p>
        <div class="options" id="options">
          ${SCALE.map((option) => optionMarkup(option.value, option.label, selected)).join('')}
        </div>
        <p class="error" id="q-error" role="alert" hidden></p>
      </fieldset>
      <div class="nav">
        <button class="back" type="button" data-action="back">
          <span class="arrow" aria-hidden="true">←</span> Back
        </button>
        <button class="primary" type="button" data-action="continue">${isLast ? 'Submit' : 'Continue'}</button>
      </div>
    </section>
  `;
}

function optionMarkup(value, label, selected) {
  const checked = String(selected ?? '') === String(value) ? ' checked' : '';
  return `
    <label class="option">
      <input type="radio" name="question" value="${value}"${checked}>
      <span class="option-label">${label}</span>
      <span class="option-check" aria-hidden="true">
        <svg viewBox="0 0 16 16" focusable="false"><path d="M3 8.4l3.1 3.1L13 4.9"/></svg>
      </span>
    </label>
  `;
}

function renderComplete() {
  main.innerHTML = `
    <section class="screen complete" aria-labelledby="complete-title">
      <div class="check" aria-hidden="true">✓</div>
      <h1 id="complete-title" tabindex="-1">Thank you.</h1>
      <p class="complete-lede">Your answers are in, and we really appreciate your time.</p>

      <div class="complete-next">
        <p>Every voice matters to us. If you'd like to take part in more surveys, we'd love to have you.</p>
        <div class="complete-actions">
          <a class="primary" href="https://www.guanyisearch.com/join" target="_blank" rel="noreferrer">Take part in more surveys</a>
        </div>
        <div class="complete-socials" aria-label="guanyisearch on social media">
          <a class="social-link" href="https://www.linkedin.com/company/guanyisearch/" target="_blank" rel="noreferrer" aria-label="guanyisearch on LinkedIn">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5.15 7.25A2.6 2.6 0 1 1 5.18 2a2.6 2.6 0 0 1-.03 5.25ZM2.78 22V9.22h4.78V22H2.78Zm7.12 0V9.22h4.58v1.75h.06c.64-1.12 2.08-2.14 4.17-2.14 4.1 0 5.02 2.7 5.02 6.2V22h-4.78v-6.25c0-1.5-.03-3.43-2.1-3.43-2.1 0-2.18 1.67-2.18 3.34V22H9.9Z"/></svg>
          </a>
          <a class="social-link" href="https://x.com/GUANYISEARCH" target="_blank" rel="noreferrer" aria-label="guanyisearch on X">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z"/></svg>
          </a>
        </div>
        <p class="complete-contact">If you have a question, email <a class="inline-mail" href="mailto:support@guanyisearch.com?subject=Question%20from%20the%20survey">support@guanyisearch.com</a>.</p>
      </div>

    </section>
  `;
}

function startSurvey() {
  const consent = document.getElementById('consent');
  if (!consent || !consent.checked) {
    const error = document.getElementById('consent-error');
    if (error) {
      error.textContent = 'Please confirm that you agree to take part before starting.';
      error.hidden = false;
    }
    consent?.focus();
    return;
  }

  runTransition(() => {
    state = {
      started: true,
      paused: false,
      step: 0,
      answers: {},
      completed: false,
      responseId: null
    };
    resume = null;
    persist();
  }, 'forward');
}

function resumeSurvey() {
  if (!resume) {
    resume = state.started && !state.completed ? state : null;
  }
  if (!resume) return;
  runTransition(() => {
    state = { ...resume, paused: false };
    resume = null;
    persist();
  }, 'forward');
}

function startOver() {
  state = {
    started: false,
    paused: false,
    step: 0,
    answers: {},
    completed: false,
    responseId: null
  };
  resume = null;
  clearSaved();
  render();
}

function goBack() {
  if (!state.started || state.completed) return;
  if (state.step > 0) {
    runTransition(() => {
      state.step -= 1;
      persist();
    }, 'back');
  }
}

function continueSurvey() {
  if (!currentKey) return;
  const value = state.answers[currentKey];

  if (value === undefined || value === null || value === '') {
    showQuestionError();
    return;
  }

  if (state.step >= TOTAL - 1) {
    runTransition(() => {
      state.completed = true;
      state.paused = false;
      state.responseId = `GS-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      persist();
    }, 'forward');
    return;
  }

  runTransition(() => {
    state.step += 1;
    persist();
  }, 'forward');
}

function showQuestionError() {
  const error = document.getElementById('q-error');
  if (error) {
    error.textContent = 'Choose one option to continue.';
    error.hidden = false;
  }
  const fieldset = document.getElementById('question-fieldset');
  fieldset?.classList.add('has-error');
  document.querySelector('#options input[type="radio"]')?.focus();
}

main.addEventListener('change', (event) => {
  if (event.target.id === 'consent') {
    const consentError = document.getElementById('consent-error');
    if (consentError) consentError.hidden = true;
    return;
  }

  const input = event.target.closest('input[type="radio"]');
  if (!input || !currentKey) return;

  state.answers[currentKey] = input.value;
  persist();

  document.getElementById('question-fieldset')?.classList.remove('has-error');
  const error = document.getElementById('q-error');
  if (error) error.hidden = true;
});

main.addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;

  if (action === 'start') startSurvey();
  if (action === 'resume') resumeSurvey();
  if (action === 'start-over') startOver();
  if (action === 'continue') continueSurvey();
  if (action === 'back') goBack();
});

saveExit.addEventListener('click', () => {
  if (!state.started || state.completed) return;
  runTransition(() => {
    state.paused = true;
    resume = { ...state };
    persist();
  }, 'back');
  window.setTimeout(() => showToast('Progress saved in this browser.'), 230);
});

document.addEventListener('keydown', (event) => {
  if (!state.started || state.completed || state.paused) return;

  if (event.key === 'Enter') {
    if (event.target.closest('button, a, select, textarea')) return;
    event.preventDefault();
    continueSurvey();
    return;
  }

  if (/^[1-5]$/.test(event.key) && !event.target.closest('select, textarea')) {
    const inputs = [...document.querySelectorAll('#options input[type="radio"]')];
    const input = inputs[Number(event.key) - 1];
    if (input) {
      input.checked = true;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
});

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  window.requestAnimationFrame(() => toast.classList.add('is-visible'));
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
    window.setTimeout(() => { toast.hidden = true; }, 180);
  }, 2400);
}
