import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { googleLogin, login, register, sendEmailCode } from '../api/realApi';
import { useAuth } from './AuthContext';
import { useLanguage, withLanguage } from './LanguageContext';
import TurnstileWidget from './TurnstileWidget';
import './PublicAuthPanel.css';

const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client?hl=en';
const codeCooldownSeconds = 60;
let googleScriptPromise;

const authCopy = {
  'en-US': { googleUnavailable: 'Google sign-in is unavailable on this network', signIn: 'Sign in', create: 'Create account', welcome: 'Welcome back', loginTitle: 'Continue where you left off.', join: 'Join the verified panel', registerTitle: 'Your perspective belongs here.', loginIntro: 'Sign in to continue to your workspace.', registerIntro: 'Create a participant account, verify your email, and begin your first survey.', consentLogin: 'By signing in, you agree to the', consentRegister: 'By creating an account, you agree to the', and: 'and', privacy: 'Privacy Policy', email: 'Email address', password: 'Password', forgot: 'Forgot password?', google: 'Continue with Google', emailOption: 'or continue with email', continueEmail: 'Continue with email', displayName: 'Display name', displayPlaceholder: 'How should we call you?', code: 'Email code', sendCode: 'Send verification code', createButton: 'Create account', authIncomplete: 'We could not complete sign-in. Please try again.', showPassword: 'Show password', hidePassword: 'Hide password', back: 'Other sign-up options' },
  'zh-CN': { googleUnavailable: '当前网络无法使用 Google 登录', signIn: '登录', create: '创建账户', welcome: '欢迎回来', loginTitle: '继续你未完成的旅程。', join: '加入经过验证的社群', registerTitle: '你的观点属于这里。', loginIntro: '登录后继续进入你的工作区。', registerIntro: '创建参与者账户、验证邮箱，然后开始第一项问卷。', consentLogin: '登录即表示你同意', consentRegister: '创建账户即表示你同意', and: '和', privacy: '隐私政策', email: '邮箱地址', password: '密码', forgot: '忘记密码？', google: '使用 Google 继续', emailOption: '或使用邮箱继续', continueEmail: '使用邮箱继续', displayName: '显示名称', displayPlaceholder: '我们该如何称呼你？', code: '邮箱验证码', sendCode: '发送验证码', createButton: '创建账户', authIncomplete: '登录没有完成，请重试。', showPassword: '显示密码', hidePassword: '隐藏密码', back: '其他注册方式' },
  'zh-Hant': { googleUnavailable: '目前網路無法使用 Google 登入', signIn: '登入', create: '建立帳戶', welcome: '歡迎回來', loginTitle: '繼續你未完成的旅程。', join: '加入經驗證的社群', registerTitle: '你的觀點屬於這裡。', loginIntro: '登入後繼續進入你的工作區。', registerIntro: '建立參與者帳戶、驗證電郵，然後開始第一項問卷。', consentLogin: '登入即表示你同意', consentRegister: '建立帳戶即表示你同意', and: '及', privacy: '隱私政策', email: '電郵地址', password: '密碼', forgot: '忘記密碼？', google: '使用 Google 繼續', emailOption: '或使用電郵繼續', continueEmail: '使用電郵繼續', displayName: '顯示名稱', displayPlaceholder: '我們該如何稱呼你？', code: '電郵驗證碼', sendCode: '發送驗證碼', createButton: '建立帳戶', authIncomplete: '登入沒有完成，請重試。', showPassword: '顯示密碼', hidePassword: '隱藏密碼', back: '其他註冊方式' },
  de: { googleUnavailable: 'Google-Anmeldung ist in diesem Netzwerk nicht verfügbar', signIn: 'Anmelden', create: 'Konto erstellen', welcome: 'Willkommen zurück', loginTitle: 'Machen Sie dort weiter, wo Sie aufgehört haben.', join: 'Dem verifizierten Panel beitreten', registerTitle: 'Ihre Perspektive gehört hierher.', loginIntro: 'Melden Sie sich an, um fortzufahren.', registerIntro: 'Erstellen Sie ein Teilnehmerkonto und bestätigen Sie Ihre E-Mail.', consentLogin: 'Mit der Anmeldung stimmen Sie den', consentRegister: 'Mit der Kontoerstellung stimmen Sie den', and: 'und der', privacy: 'Datenschutzerklärung', email: 'E-Mail-Adresse', password: 'Passwort', forgot: 'Passwort vergessen?', google: 'Mit Google fortfahren', emailOption: 'oder mit E-Mail fortfahren', continueEmail: 'Mit E-Mail fortfahren', displayName: 'Anzeigename', displayPlaceholder: 'Wie sollen wir Sie nennen?', code: 'E-Mail-Code', sendCode: 'Bestätigungscode senden', createButton: 'Konto erstellen', authIncomplete: 'Die Anmeldung konnte nicht abgeschlossen werden. Bitte versuchen Sie es erneut.', showPassword: 'Passwort anzeigen', hidePassword: 'Passwort ausblenden', back: 'Andere Anmeldeoptionen' },
  fr: { googleUnavailable: 'La connexion Google est indisponible sur ce réseau', signIn: 'Se connecter', create: 'Créer un compte', welcome: 'Bon retour', loginTitle: 'Reprenez là où vous vous êtes arrêté.', join: 'Rejoindre le panel vérifié', registerTitle: 'Votre point de vue a sa place ici.', loginIntro: 'Connectez-vous pour continuer.', registerIntro: 'Créez un compte participant et vérifiez votre e-mail.', consentLogin: 'En vous connectant, vous acceptez les', consentRegister: 'En créant un compte, vous acceptez les', and: 'et la', privacy: 'Politique de confidentialité', email: 'Adresse e-mail', password: 'Mot de passe', forgot: 'Mot de passe oublié ?', google: 'Continuer avec Google', emailOption: 'ou continuer avec l’e-mail', continueEmail: 'Continuer avec l’e-mail', displayName: 'Nom affiché', displayPlaceholder: 'Comment devons-nous vous appeler ?', code: 'Code e-mail', sendCode: 'Envoyer le code', createButton: 'Créer un compte', authIncomplete: 'La connexion n’a pas pu aboutir. Veuillez réessayer.', showPassword: 'Afficher le mot de passe', hidePassword: 'Masquer le mot de passe', back: 'Autres options' },
  es: { googleUnavailable: 'El inicio de sesión con Google no está disponible en esta red', signIn: 'Iniciar sesión', create: 'Crear cuenta', welcome: 'Bienvenido de nuevo', loginTitle: 'Continúa donde lo dejaste.', join: 'Únete al panel verificado', registerTitle: 'Tu perspectiva pertenece aquí.', loginIntro: 'Inicia sesión para continuar.', registerIntro: 'Crea una cuenta de participante y verifica tu correo.', consentLogin: 'Al iniciar sesión, aceptas los', consentRegister: 'Al crear una cuenta, aceptas los', and: 'y la', privacy: 'Política de privacidad', email: 'Correo electrónico', password: 'Contraseña', forgot: '¿Olvidaste la contraseña?', google: 'Continuar con Google', emailOption: 'o continúa con correo electrónico', continueEmail: 'Continuar con correo electrónico', displayName: 'Nombre visible', displayPlaceholder: '¿Cómo debemos llamarte?', code: 'Código por correo', sendCode: 'Enviar código', createButton: 'Crear cuenta', authIncomplete: 'No se pudo completar el inicio de sesión. Inténtalo de nuevo.', showPassword: 'Mostrar contraseña', hidePassword: 'Ocultar contraseña', back: 'Otras opciones' },
  it: { googleUnavailable: 'L’accesso con Google non è disponibile su questa rete', signIn: 'Accedi', create: 'Crea un account', welcome: 'Bentornato', loginTitle: 'Riprendi da dove eri rimasto.', join: 'Unisciti al panel verificato', registerTitle: 'La tua prospettiva è importante.', loginIntro: 'Accedi per continuare.', registerIntro: 'Crea un account partecipante e verifica l’e-mail.', consentLogin: 'Accedendo accetti i', consentRegister: 'Creando un account accetti i', and: 'e l’', privacy: 'Informativa sulla privacy', email: 'Indirizzo e-mail', password: 'Password', forgot: 'Password dimenticata?', google: 'Continua con Google', emailOption: 'oppure continua con e-mail', continueEmail: 'Continua con e-mail', displayName: 'Nome visualizzato', displayPlaceholder: 'Come possiamo chiamarti?', code: 'Codice e-mail', sendCode: 'Invia codice', createButton: 'Crea account', authIncomplete: 'Impossibile completare l’accesso. Riprova.', showPassword: 'Mostra password', hidePassword: 'Nascondi password', back: 'Altre opzioni' },
  ja: { googleUnavailable: 'このネットワークでは Google ログインを利用できません', signIn: 'ログイン', create: 'アカウントを作成', welcome: 'お帰りなさい', loginTitle: '前回の続きから始めましょう。', join: '認証済みパネルに参加', registerTitle: 'あなたの視点はここにあります。', loginIntro: 'ログインして続けます。', registerIntro: '参加者アカウントを作成し、メールを確認してください。', consentLogin: 'ログインすると、', consentRegister: 'アカウントを作成すると、', and: 'および', privacy: 'プライバシーポリシー', email: 'メールアドレス', password: 'パスワード', forgot: 'パスワードをお忘れですか？', google: 'Google で続行', emailOption: 'またはメールで続行', continueEmail: 'メールで続行', displayName: '表示名', displayPlaceholder: 'お呼びする名前を教えてください', code: 'メール認証コード', sendCode: '認証コードを送信', createButton: 'アカウントを作成', authIncomplete: 'ログインを完了できませんでした。もう一度お試しください。', showPassword: 'パスワードを表示', hidePassword: 'パスワードを隠す', back: '他の登録方法' },
  ko: { googleUnavailable: '이 네트워크에서는 Google 로그인을 사용할 수 없습니다', signIn: '로그인', create: '계정 만들기', welcome: '다시 오신 것을 환영합니다', loginTitle: '멈춘 곳에서 계속하세요.', join: '검증된 패널 참여', registerTitle: '당신의 관점이 필요한 곳입니다.', loginIntro: '계속하려면 로그인하세요.', registerIntro: '참여자 계정을 만들고 이메일을 인증하세요.', consentLogin: '로그인하면', consentRegister: '계정을 만들면', and: '및', privacy: '개인정보 처리방침', email: '이메일 주소', password: '비밀번호', forgot: '비밀번호를 잊으셨나요?', google: 'Google로 계속하기', emailOption: '또는 이메일로 계속', continueEmail: '이메일로 계속', displayName: '표시 이름', displayPlaceholder: '어떻게 불러 드릴까요?', code: '이메일 인증 코드', sendCode: '인증 코드 보내기', createButton: '계정 만들기', authIncomplete: '로그인을 완료하지 못했습니다. 다시 시도해 주세요.', showPassword: '비밀번호 표시', hidePassword: '비밀번호 숨기기', back: '다른 가입 방법' },
  pt: { googleUnavailable: 'O início de sessão com Google não está disponível nesta rede', signIn: 'Entrar', create: 'Criar conta', welcome: 'Bem-vindo de volta', loginTitle: 'Continue de onde parou.', join: 'Junte-se ao painel verificado', registerTitle: 'A sua perspetiva pertence aqui.', loginIntro: 'Entre para continuar.', registerIntro: 'Crie uma conta de participante e confirme o e-mail.', consentLogin: 'Ao entrar, concorda com os', consentRegister: 'Ao criar uma conta, concorda com os', and: 'e a', privacy: 'Política de privacidade', email: 'E-mail', password: 'Palavra-passe', forgot: 'Esqueceu a palavra-passe?', google: 'Continuar com Google', emailOption: 'ou continue com e-mail', continueEmail: 'Continuar com e-mail', displayName: 'Nome de apresentação', displayPlaceholder: 'Como devemos chamar-lhe?', code: 'Código por e-mail', sendCode: 'Enviar código', createButton: 'Criar conta', authIncomplete: 'Não foi possível concluir a sessão. Tente novamente.', showPassword: 'Mostrar palavra-passe', hidePassword: 'Ocultar palavra-passe', back: 'Outras opções' },
  ru: { googleUnavailable: 'Вход через Google недоступен в этой сети', signIn: 'Войти', create: 'Создать аккаунт', welcome: 'С возвращением', loginTitle: 'Продолжите с того места, где остановились.', join: 'Присоединиться к проверенной панели', registerTitle: 'Ваше мнение важно здесь.', loginIntro: 'Войдите, чтобы продолжить.', registerIntro: 'Создайте аккаунт участника и подтвердите e-mail.', consentLogin: 'Входя, вы соглашаетесь с', consentRegister: 'Создавая аккаунт, вы соглашаетесь с', and: 'и', privacy: 'Политикой конфиденциальности', email: 'Адрес электронной почты', password: 'Пароль', forgot: 'Забыли пароль?', google: 'Продолжить с Google', emailOption: 'или продолжить с e-mail', continueEmail: 'Продолжить с e-mail', displayName: 'Отображаемое имя', displayPlaceholder: 'Как к вам обращаться?', code: 'Код из e-mail', sendCode: 'Отправить код', createButton: 'Создать аккаунт', authIncomplete: 'Не удалось завершить вход. Попробуйте ещё раз.', showPassword: 'Показать пароль', hidePassword: 'Скрыть пароль', back: 'Другие варианты' },
};

const sharedAuthCopy = { nl: { googleUnavailable: 'Inloggen met Google is niet beschikbaar op dit netwerk', signIn: 'Inloggen', create: 'Account maken', welcome: 'Welkom terug', loginTitle: 'Ga verder waar je was gebleven.', join: 'Word lid van het geverifieerde panel', registerTitle: 'Jouw perspectief hoort hier.', loginIntro: 'Log in om verder te gaan.', registerIntro: 'Maak een deelnemersaccount en verifieer je e-mail.' }, da: { googleUnavailable: 'Google-login er ikke tilgængeligt på dette netværk', signIn: 'Log ind', create: 'Opret konto', welcome: 'Velkommen tilbage', loginTitle: 'Fortsæt, hvor du slap.', join: 'Deltag i det verificerede panel', registerTitle: 'Dit perspektiv hører hjemme her.', loginIntro: 'Log ind for at fortsætte.', registerIntro: 'Opret en deltagerkonto og bekræft din e-mail.' }, fi: { googleUnavailable: 'Google-kirjautuminen ei ole käytettävissä tässä verkossa', signIn: 'Kirjaudu', create: 'Luo tili', welcome: 'Tervetuloa takaisin', loginTitle: 'Jatka siitä, mihin jäit.', join: 'Liity vahvistettuun paneeliin', registerTitle: 'Näkökulmasi kuuluu tänne.', loginIntro: 'Kirjaudu jatkaaksesi.', registerIntro: 'Luo osallistujatili ja vahvista sähköpostisi.' }, no: { googleUnavailable: 'Google-innlogging er ikke tilgjengelig i dette nettverket', signIn: 'Logg inn', create: 'Opprett konto', welcome: 'Velkommen tilbake', loginTitle: 'Fortsett der du slapp.', join: 'Bli med i det bekreftede panelet', registerTitle: 'Ditt perspektiv hører hjemme her.', loginIntro: 'Logg inn for å fortsette.', registerIntro: 'Opprett en deltakerkonto og bekreft e-posten din.' }, sv: { googleUnavailable: 'Google-inloggning är inte tillgänglig i detta nätverk', signIn: 'Logga in', create: 'Skapa konto', welcome: 'Välkommen tillbaka', loginTitle: 'Fortsätt där du slutade.', join: 'Gå med i den verifierade panelen', registerTitle: 'Ditt perspektiv hör hemma här.', loginIntro: 'Logga in för att fortsätta.', registerIntro: 'Skapa ett deltagarkonto och verifiera din e-post.' }, tr: { googleUnavailable: 'Bu ağda Google ile giriş kullanılamıyor', signIn: 'Giriş yap', create: 'Hesap oluştur', welcome: 'Tekrar hoş geldiniz', loginTitle: 'Kaldığınız yerden devam edin.', join: 'Doğrulanmış panele katılın', registerTitle: 'Bakış açınız burada önemli.', loginIntro: 'Devam etmek için giriş yapın.', registerIntro: 'Katılımcı hesabı oluşturun ve e-postanızı doğrulayın.' } };

Object.entries(sharedAuthCopy).forEach(([language, copy]) => {
  authCopy[language] = { ...authCopy['en-US'], ...copy };
});

function codeCooldownStorageKey(email) {
  return `guanyi-email-code-cooldown:${String(email || '').trim().toLowerCase()}`;
}

function readCodeCooldown(email) {
  const storedUntil = Number(window.localStorage.getItem(codeCooldownStorageKey(email)));
  return Number.isFinite(storedUntil) ? Math.max(0, Math.ceil((storedUntil - Date.now()) / 1000)) : 0;
}

function formatWaitTime(seconds) {
  const roundedSeconds = Math.max(1, Math.ceil(Number(seconds) || codeCooldownSeconds));
  if (roundedSeconds < 60) return `${roundedSeconds} seconds`;
  const minutes = Math.ceil(roundedSeconds / 60);
  return `${minutes} minute${minutes === 1 ? '' : 's'}`;
}

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GOOGLE_SCRIPT_SRC}"]`);
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', () => reject(new Error('Google sign-in failed to load')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = GOOGLE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Google sign-in failed to load'));
    document.head.appendChild(script);
  });

  return googleScriptPromise;
}

function GoogleGlyph() {
  return (
    <svg className="google-glyph" width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.6 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.5l6.2 5.2C41.7 35.1 44 30 44 24c0-1.3-.1-2.3-.4-3.5z" />
    </svg>
  );
}

export function GoogleButton({ mode, onCredential, onError, language, label, note, theme = 'filled_black', variant = 'button' }) {
  const containerRef = useRef(null);
  const handlersRef = useRef({ onCredential, onError });
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  /* 为什么要这个状态：Google 的按钮是 accounts.google.com 的 iframe。在到不了 Google 的网络里
     （用户 2026-10-16 实测：本机直连 accounts.google.com 失败、走代理才通），脚本要么加载失败、
     要么加载了但 iframe 永远不出现 —— 结果是面板上留一个 44px 空白槽，用户"看不到谷歌登录"。
     这里改成：失败或超时就在原位显示一行可见说明，不留空白、也不假装按钮在。 */
  const [failed, setFailed] = useState(false);
  /* GSI 的 iframe 定型前会以默认尺寸画一帧，看起来像残影。iframe 没出现之前
     整块不可见，出现后 0.2s 淡入。 */
  const [ready, setReady] = useState(false);

  useEffect(() => {
    handlersRef.current = { onCredential, onError };
  }, [onCredential, onError]);

  useEffect(() => {
    if (!clientId || !containerRef.current) return undefined;
    let active = true;
    /* 兜底二选一：脚本 reject，或 5 秒内 iframe 没出现，都算"到不了 Google"。 */
    const bail = setTimeout(() => {
      if (!active) return;
      const container = containerRef.current;
      if (container && !container.querySelector('iframe')) setFailed(true);
    }, 5000);
    loadGoogleScript()
      .then(() => {
        if (!active || !containerRef.current || !window.google?.accounts?.id) return;
        const container = containerRef.current;
        container.replaceChildren();
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (!response.credential) {
              handlersRef.current.onError('Google did not return a sign-in credential. Please try again.');
              return;
            }
            handlersRef.current.onCredential(response.credential);
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        window.google.accounts.id.renderButton(container, {
          type: 'standard',
          theme,
          size: 'large',
          text: mode === 'login' ? 'signin_with' : 'signup_with',
          shape: 'pill',
          width: Math.min(container.clientWidth || 360, 380),
          logo_alignment: 'left',
          locale: language === 'zh-CN' ? 'zh_CN' : language === 'zh-Hant' ? 'zh_TW' : language.split('-')[0],
        });
        const waitForFrame = (tries = 30) => {
          if (!active) return;
          if (containerRef.current?.querySelector('iframe')) { setReady(true); return; }
          if (tries <= 0) return;
          window.setTimeout(() => waitForFrame(tries - 1), 50);
        };
        waitForFrame();
      })
      .catch(() => {
        if (active) setFailed(true);
        handlersRef.current.onError('Google sign-in could not be loaded. Please use email instead.');
      });
    return () => {
      active = false;
      clearTimeout(bail);
      containerRef.current?.replaceChildren();
    };
  }, [clientId, mode, language, theme]);

  /* 三种情况都显示"可见的一行"，不留空白槽：没配 client id、脚本失败、或 iframe 迟迟不来。 */
  if (!clientId || failed) {
    if (variant === 'field') {
      return (
        <>
          <button
            className="google-field google-field--fallback"
            type="button"
            disabled
            title={clientId ? note : 'Set VITE_GOOGLE_CLIENT_ID to enable Google sign-in'}
          >
            <GoogleGlyph />
            <span>{label}</span>
          </button>
          {clientId && failed && <p className="public-auth-google-note">{note}</p>}
        </>
      );
    }
    return (
      <>
        <button
          className="public-auth-google-disabled"
          type="button"
          disabled
          title={clientId ? note : 'Set VITE_GOOGLE_CLIENT_ID to enable Google sign-in'}
        >
          <span className="grid h-5 w-5 place-items-center rounded-full border border-slate-300 text-[10px] font-black text-slate-500">G</span>
          {label}
        </button>
        {clientId && failed && <p className="public-auth-google-note">{note}</p>}
      </>
    );
  }

  if (variant === 'field') {
    return (
      <div className="google-field">
        <span className="google-field-visual" aria-hidden="true"><GoogleGlyph /><span>{label}</span></span>
        <div className="google-field-hit">
          <div ref={containerRef} className="notranslate min-h-11" translate="no" data-translate="no" />
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className={`notranslate min-h-11${ready ? ' is-ready' : ''}`} translate="no" data-translate="no" />;
}

export default function PublicAuthPanel({ mode = 'register', onModeChange, accountType = 'PARTICIPANT', initialEmail = '' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const panelRef = useRef(null);
  const { setUser } = useAuth();
  const { language, publicCopy } = useLanguage();
  const copy = authCopy[language] || authCopy['en-US'];
  const businessCopy = publicCopy.workspace.business.access;
  const [registerExpanded, setRegisterExpanded] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ displayName: '', email: '', password: '', verificationCode: '' });
  const [turnstileToken, setTurnstileToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [codeCooldown, setCodeCooldown] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [businessLoginMissing, setBusinessLoginMissing] = useState(false);
  const referredBy = new URLSearchParams(location.search).get('ref') || undefined;
  /* Invite links hand back the page to return to after sign-in. Only internal
     paths are followed; anything else falls through to the role's home. */
  const requestedNext = String(new URLSearchParams(location.search).get('next') || '');
  const nextPath = requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '';
  /* 2026-10-25：从首页那块入口过来时，邮箱已经打过一遍，这里接住它；
     登录和注册两个表单都填上，用户在面板里切换模式也不用重打。 */
  const seededEmail = String(initialEmail || '').trim();

  useEffect(() => {
    if (!seededEmail) return;
    // The participant register step normally hides the form behind
    // "Continue with email"; arriving with an address already typed means the
    // user has done that step, so open it rather than ask them to press again.
    setRegisterExpanded(true);
    setLoginForm((current) => (current.email ? current : { ...current, email: seededEmail }));
    setRegisterForm((current) => (current.email ? current : { ...current, email: seededEmail }));
  }, [seededEmail]);

  useEffect(() => {
    if (!codeCooldown) return undefined;
    const timer = window.setTimeout(() => setCodeCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [codeCooldown]);

  useEffect(() => {
    setCodeCooldown(readCodeCooldown(registerForm.email));
  }, [registerForm.email]);

  useEffect(() => {
    setError('');
    setMessage('');
    setShowPassword(false);
    setBusinessLoginMissing(false);
  }, [mode]);

  const showError = useCallback((value) => {
    setMessage('');
    setError(value);
  }, []);

  const startCodeCooldown = (email, seconds = codeCooldownSeconds) => {
    const normalizedSeconds = Math.max(1, Math.ceil(Number(seconds) || codeCooldownSeconds));
    window.localStorage.setItem(codeCooldownStorageKey(email), String(Date.now() + normalizedSeconds * 1000));
    setCodeCooldown(normalizedSeconds);
  };

  const clearTurnstileToken = useCallback(() => {
    setTurnstileToken('');
  }, []);

  const resetFormScroll = useCallback(() => {
    window.requestAnimationFrame(() => panelRef.current?.closest('.landing-access-inner')?.scrollTo({ top: 0, behavior: 'auto' }));
  }, []);

  const finishAuth = useCallback(
    (response) => {
      /* A 2xx without a session (user or token) must not look like a success:
         the old code read `.user.role` and sent the person to /dashboard while
         the session stayed empty. */
      const authedUser = response?.data?.user;
      const token = response?.data?.token;
      if (!authedUser || !token) {
        showError(copy.authIncomplete);
        return;
      }
      setUser(authedUser);
      const role = String(authedUser.role || '').toUpperCase();
      const destination = nextPath || (role === 'BUSINESS' ? '/business/workspace' : '/dashboard');
      navigate(withLanguage(destination, language), { replace: true });
    },
    [copy.authIncomplete, language, navigate, nextPath, setUser, showError]
  );

  const handleGoogleCredential = useCallback(
    async (credential) => {
      setLoading(true);
      setError('');
      try {
        const response = await googleLogin({ credential, agreedToTermsAt: new Date().toISOString(), referredBy });
        finishAuth(response);
      } catch (caughtError) {
        showError(caughtError.response?.data?.message || 'Google sign-in failed. Please try email instead.');
      } finally {
        setLoading(false);
      }
    },
    [finishAuth, mode, referredBy, showError]
  );

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      finishAuth(await login(loginForm));
    } catch (caughtError) {
      if (accountType === 'BUSINESS' && [401, 404].includes(caughtError.response?.status)) {
        setBusinessLoginMissing(true);
        showError('We could not find a client workspace for those details. Check your email and password, or create a workspace.');
      } else {
        showError(caughtError.response?.data?.message || 'Login failed. Please check your email and password.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendCode = async () => {
    if (!registerForm.email || codeCooldown || sendingCode) return;
    setSendingCode(true);
    setError('');
    try {
      await sendEmailCode({ email: registerForm.email });
      startCodeCooldown(registerForm.email);
      setMessage('Verification code sent. Check your inbox and spam folder.');
    } catch (caughtError) {
      const code = caughtError.response?.data?.error || caughtError.response?.data?.code;
      const retryAfterSeconds = Number(caughtError.response?.data?.retryAfterSeconds || caughtError.response?.headers?.['retry-after']);
      if (code === 'EMAIL_CODE_RATE_LIMITED' || caughtError.response?.status === 429) {
        const waitSeconds = Math.max(1, Math.ceil(retryAfterSeconds || codeCooldownSeconds));
        startCodeCooldown(registerForm.email, waitSeconds);
        setMessage(`Please wait ${formatWaitTime(waitSeconds)} before requesting another code.`);
      } else if (code === 'EMAIL_CODE_SEND_FAILED') {
        showError('Email delivery is temporarily unavailable. Please try again shortly.');
      } else {
        showError('Unable to send a verification code. Please check the address and try again.');
      }
    } finally {
      setSendingCode(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(registerForm.verificationCode)) return showError('Enter the 6-digit email verification code.');
    if (!turnstileToken) return showError('Please complete the security check before creating an account.');
    setLoading(true);
    setError('');
    try {
      finishAuth(
        await register({
          ...registerForm,
          turnstileToken,
          agreedToTermsAt: new Date().toISOString(),
          referredBy,
          accountType,
        })
      );
    } catch (caughtError) {
      showError(caughtError.response?.data?.message || 'Registration failed. Please check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  const changeMode = (nextMode) => {
    // Keep the email step open when an address came in with the page.
    setRegisterExpanded(nextMode === 'register' ? registerExpanded || Boolean(seededEmail) : false);
    onModeChange(nextMode);
    resetFormScroll();
  };

  const isLogin = mode === 'login';
  const businessTermsPath = withLanguage(accountType === 'BUSINESS' ? '/business/terms' : '/terms', language);
  const privacyPath = withLanguage('/privacy', language);
  const termsLabel = accountType === 'BUSINESS' ? businessCopy.businessTerms : language === 'zh-CN' ? '服务条款' : language === 'zh-Hant' ? '服務條款' : 'Terms of Service';

  return (
    <section ref={panelRef} className="public-auth-panel notranslate" translate="no" data-translate="no" aria-labelledby="public-auth-title">
      <div className="public-auth-tabs" role="tablist" aria-label="Account access">
        <button className={isLogin ? 'is-active' : ''} onClick={() => changeMode('login')} type="button" role="tab" aria-selected={isLogin}>{copy.signIn}</button>
        <button className={!isLogin ? 'is-active' : ''} onClick={() => changeMode('register')} type="button" role="tab" aria-selected={!isLogin}>{copy.create}</button>
      </div>

      <div className="public-auth-content">
        <p className="public-auth-eyebrow">{isLogin ? copy.welcome : accountType === 'BUSINESS' ? businessCopy.businessEyebrow : copy.join}</p>
        <h2 id="public-auth-title">{isLogin ? copy.loginTitle : accountType === 'BUSINESS' ? businessCopy.businessTitle : copy.registerTitle}</h2>
        {/* 说明那行只在登录页留（用户 2026-10-17：注册页那行小字没必要，
            标题下面再叠一句等于把同一句话说两遍）。 */}
        {isLogin && <p className="public-auth-intro">{copy.loginIntro}</p>}

        <p className="public-auth-consent">{isLogin ? copy.consentLogin : copy.consentRegister} <Link to={businessTermsPath} target="_blank" rel="noopener noreferrer">{termsLabel}</Link> {copy.and} <Link to={privacyPath} target="_blank" rel="noopener noreferrer">{copy.privacy}</Link>.</p>

        <div className={loading ? 'pointer-events-none opacity-60' : ''}>
          {accountType !== 'BUSINESS' ? <GoogleButton mode={mode} onCredential={handleGoogleCredential} onError={showError} language={language} label={copy.google} note={copy.googleUnavailable} variant="field" /> : null}
        </div>

        {accountType !== 'BUSINESS' ? <div className="public-auth-divider"><span>{copy.emailOption}</span></div> : null}

        {isLogin ? (
          <form className="public-auth-form" onSubmit={handleLogin}>
            <label><span>{copy.email}</span><span className="public-auth-input"><Mail size={17} /><input type="email" autoComplete="email" placeholder="you@example.com" value={loginForm.email} onChange={(event) => setLoginForm({ ...loginForm, email: event.target.value })} required /></span></label>
            <label><span>{copy.password}</span><span className="public-auth-input"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder={copy.password} value={loginForm.password} onChange={(event) => setLoginForm({ ...loginForm, password: event.target.value })} required /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? copy.hidePassword : copy.showPassword}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
            <div className="public-auth-secondary"><Link to={withLanguage(accountType === 'BUSINESS' ? '/business/forgot-password' : '/forgot-password', language)}>{copy.forgot}</Link></div>
            <button className="public-auth-submit" type="submit" disabled={loading}>{loading ? <LoaderCircle className="animate-spin" size={18} /> : copy.signIn}{!loading && <Check size={17} />}</button>
            {businessLoginMissing && <button className="public-auth-email-cta" type="button" onClick={() => changeMode('register')}>{businessCopy.createWorkspace}</button>}
          </form>
        ) : !registerExpanded && accountType !== 'BUSINESS' ? (
          <button className="public-auth-email-cta" type="button" onClick={() => { setRegisterExpanded(true); resetFormScroll(); }}><Mail size={18} /> {copy.continueEmail}</button>
        ) : (
          <form className="public-auth-form public-auth-register-form" onSubmit={handleRegister}>
            {accountType !== 'BUSINESS' && <button className="public-auth-back" type="button" onClick={() => { setRegisterExpanded(false); resetFormScroll(); }}><ChevronLeft size={16} /> {copy.back}</button>}
            <label><span>{accountType === 'BUSINESS' ? businessCopy.contactName : copy.displayName}</span><span className="public-auth-input"><input type="text" autoComplete="name" placeholder={accountType === 'BUSINESS' ? businessCopy.contactPlaceholder : copy.displayPlaceholder} value={registerForm.displayName} onChange={(event) => setRegisterForm({ ...registerForm, displayName: event.target.value })} required /></span></label>
            <label><span>{copy.email}</span><span className="public-auth-input"><Mail size={17} /><input type="email" autoComplete="email" placeholder="you@example.com" value={registerForm.email} onChange={(event) => setRegisterForm({ ...registerForm, email: event.target.value, verificationCode: '' })} required /></span></label>
            <><button className="public-auth-code" type="button" onClick={handleSendCode} disabled={!registerForm.email || sendingCode || codeCooldown}>{sendingCode ? businessCopy.sendingCode : codeCooldown ? businessCopy.resendCode.replace('{seconds}', codeCooldown) : accountType === 'BUSINESS' ? businessCopy.sendCode : copy.sendCode}</button><label><span>{accountType === 'BUSINESS' ? businessCopy.emailCode : copy.code}</span><span className="public-auth-input"><input inputMode="numeric" autoComplete="one-time-code" maxLength="6" placeholder={accountType === 'BUSINESS' ? businessCopy.codePlaceholder : '6-digit code'} value={registerForm.verificationCode} onChange={(event) => setRegisterForm({ ...registerForm, verificationCode: event.target.value.replace(/\D/g, '').slice(0, 6) })} required /></span></label></>
            <label><span>{copy.password}</span><span className="public-auth-input"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength="10" placeholder={accountType === 'BUSINESS' ? businessCopy.passwordPlaceholder : 'At least 10 characters'} value={registerForm.password} onChange={(event) => setRegisterForm({ ...registerForm, password: event.target.value })} required /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? copy.hidePassword : copy.showPassword}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
            <TurnstileWidget theme="dark" onVerify={setTurnstileToken} onExpire={clearTurnstileToken} onError={clearTurnstileToken} />
            <button className="public-auth-submit" type="submit" disabled={loading || !turnstileToken}>{loading ? <LoaderCircle className="animate-spin" size={18} /> : copy.createButton}{!loading && <Check size={17} />}</button>
          </form>
        )}

        {message && <p className="public-auth-message is-success">{message}</p>}
        {error && <p className="public-auth-message">{error}</p>}
      </div>
    </section>
  );
}
