
// ==========================================
// WYOMING SCHOOL — GENERAL FUNCTIONS
// ==========================================

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");

menuToggle?.addEventListener("click", () => {
  if (!mainNav) return;

  const isOpen = mainNav.classList.toggle("open");

  menuToggle.setAttribute("aria-expanded", String(isOpen));

  menuToggle.setAttribute(
    "aria-label",
    isOpen ? "Fechar menu" : "Abrir menu"
  );
});

mainNav?.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("open");

    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Abrir menu");
  });
});

const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}


// ==========================================
// REVEAL ANIMATIONS
// ==========================================

if ("IntersectionObserver" in window) {

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {

      entries.forEach(entry => {

        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }

      });

    },
    { threshold: 0.12 }
  );

  document.querySelectorAll(".reveal").forEach(element => {
    revealObserver.observe(element);
  });

} else {

  document.querySelectorAll(".reveal").forEach(element => {
    element.classList.add("visible");
  });

}


// ==========================================
// WYOMING SCHOOL — AUTHENTICATION
// ==========================================

const db = window.wyomingSupabase;

const signupForm = document.getElementById("signup-form");
const loginForm = document.getElementById("login-form");

const signupPanel = document.getElementById("signup-panel");
const loginPanel = document.getElementById("login-panel");

const authMessage = document.getElementById("auth-message");
const authTabs = document.querySelectorAll(".auth-tab");

const resendButton = document.getElementById(
  "resend-confirmation"
);

const loginEmail = document.getElementById("login-email");

let authBusy = false;


// ==========================================
// SYSTEM MESSAGES
// ==========================================

function showAuthMessage(message, type = "success") {

  if (!authMessage) return;

  authMessage.textContent = message;
  authMessage.className = "auth-message";

  if (type === "error") {
    authMessage.classList.add("error");
  }

  authMessage.hidden = false;

}

function clearAuthMessage() {

  if (!authMessage) return;

  authMessage.hidden = true;
  authMessage.textContent = "";
  authMessage.className = "auth-message";

}


// ==========================================
// ERROR TRANSLATION
// ==========================================

function translateAuthError(error) {

  const code = String(error?.code || "").toLowerCase();

  const message = String(
    error?.message || ""
  ).toLowerCase();

  if (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials")
  ) {
    return "E-mail ou senha incorretos. Confira seus dados ou utilize a recuperação de senha.";
  }

  if (
    code === "email_not_confirmed" ||
    message.includes("email not confirmed")
  ) {
    return "Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada ou solicite um novo link de confirmação.";
  }

  if (
    code === "over_email_send_rate_limit" ||
    message.includes("email rate limit") ||
    message.includes("rate limit exceeded") ||
    message.includes("for security purposes")
  ) {
    return "Muitas solicitações em pouco tempo. Aguarde alguns instantes antes de tentar novamente.";
  }

  if (
    code === "otp_expired" ||
    message.includes("expired") ||
    message.includes("invalid otp")
  ) {
    return "Este link é inválido ou expirou. Solicite um novo e-mail.";
  }

  if (
    code === "user_already_exists" ||
    message.includes("user already registered") ||
    message.includes("already registered")
  ) {
    return "Já existe uma conta com este e-mail. Utilize a opção Entrar.";
  }

  if (
    code === "weak_password" ||
    message.includes("password should be") ||
    message.includes("weak password")
  ) {
    return "Escolha uma senha mais segura, com pelo menos 8 caracteres.";
  }

  if (
    message.includes("error sending") ||
    message.includes("smtp")
  ) {
    return "Não foi possível enviar o e-mail neste momento. Tente novamente mais tarde.";
  }

  if (
    message.includes("failed to fetch") ||
    message.includes("network")
  ) {
    return "Não foi possível conectar ao sistema. Verifique sua conexão com a internet.";
  }

  return "Não foi possível concluir a operação. Tente novamente ou entre em contato com a Wyoming School.";

}


// ==========================================
// LOADING STATE
// ==========================================

const originalButtonContent = new WeakMap();

function setFormLoading(
  form,
  loading,
  loadingText = "Aguarde..."
) {

  const button = form?.querySelector(
    'button[type="submit"]'
  );

  if (!button) return;

  if (loading) {

    originalButtonContent.set(
      button,
      button.innerHTML
    );

    button.textContent = loadingText;
    button.disabled = true;

  } else {

    button.innerHTML =
      originalButtonContent.get(button) ||
      "Continuar";

    button.disabled = false;

  }

}

function setAuthBusy(busy) {

  authBusy = busy;

  authTabs.forEach(tab => {
    tab.disabled = busy;
  });

  if (resendButton) {
    resendButton.disabled = busy;
  }

}


// ==========================================
// AUTHENTICATION TABS
// ==========================================

function setAuthMode(mode) {

  if (!signupPanel || !loginPanel) return;

  const isSignup = mode === "cadastro";

  signupPanel.hidden = !isSignup;
  loginPanel.hidden = isSignup;

  authTabs.forEach(tab => {

    const isActive = tab.dataset.mode === mode;

    tab.classList.toggle("active", isActive);

    tab.setAttribute(
      "aria-pressed",
      String(isActive)
    );

  });

  clearAuthMessage();

}

authTabs.forEach(tab => {

  tab.addEventListener("click", () => {

    if (authBusy) return;

    setAuthMode(tab.dataset.mode);

  });

});


// ==========================================
// URL CONFIGURATION
// ==========================================

const urlParams = new URLSearchParams(
  window.location.search
);

const requestedMode = urlParams.get("modo");

if (requestedMode === "login") {

  setAuthMode("login");

} else if (signupPanel && loginPanel) {

  setAuthMode("cadastro");

}

function getConfirmationURL() {

  return new URL(
    "acesso.html?modo=login",
    window.location.href
  ).href;

}


// ==========================================
// CONFIRMATION LINK ERRORS
// ==========================================

function checkAuthURL() {

  if (!authMessage) return;

  const hashParams = new URLSearchParams(
    window.location.hash.substring(1)
  );

  const queryParams = new URLSearchParams(
    window.location.search
  );

  const errorCode =
    hashParams.get("error_code") ||
    queryParams.get("error_code");

  const error =
    hashParams.get("error") ||
    queryParams.get("error");

  if (!errorCode && !error) return;

  setAuthMode("login");

  if (errorCode === "otp_expired") {

    showAuthMessage(
      "Seu link de confirmação é inválido ou expirou. Informe seu e-mail e clique em Reenviar e-mail de confirmação.",
      "error"
    );

  } else {

    showAuthMessage(
      "Não foi possível validar este link. Solicite um novo e-mail de confirmação.",
      "error"
    );

  }

  const cleanURL = new URL(window.location.href);

  cleanURL.hash = "";

  cleanURL.searchParams.delete("error");
  cleanURL.searchParams.delete("error_code");
  cleanURL.searchParams.delete("error_description");
  cleanURL.searchParams.delete("sb");

  cleanURL.searchParams.set("modo", "login");

  window.history.replaceState(
    {},
    document.title,
    cleanURL.href
  );

}

checkAuthURL();


// ==========================================
// SIGN UP
// ==========================================

signupForm?.addEventListener("submit", async event => {

  event.preventDefault();

  if (authBusy) return;

  clearAuthMessage();

  if (!db) {

    showAuthMessage(
      "Não foi possível conectar ao sistema.",
      "error"
    );

    return;

  }

  const fullName = document
    .getElementById("signup-name")
    .value.trim();

  const email = document
    .getElementById("signup-email")
    .value.trim();

  const phone = document
    .getElementById("signup-phone")
    .value.trim();

  const password = document
    .getElementById("signup-password")
    .value;

  const confirmPassword = document
    .getElementById("signup-confirm")
    .value;

  if (!fullName || !phone) {

    showAuthMessage(
      "Preencha seu nome completo e WhatsApp.",
      "error"
    );

    return;

  }

  if (password.length < 8) {

    showAuthMessage(
      "Sua senha precisa ter pelo menos 8 caracteres.",
      "error"
    );

    return;

  }

  if (password !== confirmPassword) {

    showAuthMessage(
      "As senhas não coincidem.",
      "error"
    );

    return;

  }

  setAuthBusy(true);

  setFormLoading(
    signupForm,
    true,
    "Criando sua conta..."
  );

  try {

    const { data, error } = await db.auth.signUp({

      email,
      password,

      options: {

        data: {
          full_name: fullName,
          phone: phone
        },

        emailRedirectTo: getConfirmationURL()

      }

    });

    if (error) throw error;

    signupForm.reset();

    setAuthMode("login");

    if (loginEmail) {
      loginEmail.value = email;
    }

    if (data.session) {

      showAuthMessage(
        "Sua conta foi criada! Entre para acompanhar sua matrícula."
      );

    } else {

      showAuthMessage(
        "Se o cadastro estiver disponível, você receberá um e-mail de confirmação. Verifique sua caixa de entrada e confirme seu endereço antes de entrar."
      );

    }

  } catch (error) {

    console.error("Erro no cadastro:", error);

    showAuthMessage(
      translateAuthError(error),
      "error"
    );

  } finally {

    setFormLoading(signupForm, false);
    setAuthBusy(false);

  }

});


// ==========================================
// RESEND CONFIRMATION EMAIL
// ==========================================

resendButton?.addEventListener("click", async () => {

  if (authBusy) return;

  clearAuthMessage();

  if (!db) {

    showAuthMessage(
      "Não foi possível conectar ao sistema.",
      "error"
    );

    return;

  }

  const email = loginEmail?.value.trim();

  if (!email) {

    showAuthMessage(
      "Informe seu e-mail no campo acima para solicitar um novo link.",
      "error"
    );

    loginEmail?.focus();

    return;

  }

  if (!loginEmail.checkValidity()) {

    showAuthMessage(
      "Informe um endereço de e-mail válido.",
      "error"
    );

    loginEmail.focus();

    return;

  }

  setAuthBusy(true);

  const originalText = resendButton.textContent;

  resendButton.textContent = "Enviando...";

  try {

    const { error } = await db.auth.resend({

      type: "signup",

      email,

      options: {
        emailRedirectTo: getConfirmationURL()
      }

    });

    if (error) throw error;

    showAuthMessage(
      "Se sua conta estiver aguardando confirmação, você receberá um novo e-mail. Utilize o link mais recente."
    );

  } catch (error) {

    console.error(
      "Erro ao reenviar confirmação:",
      error
    );

    showAuthMessage(
      translateAuthError(error),
      "error"
    );

  } finally {

    resendButton.textContent = originalText;

    setAuthBusy(false);

  }

});


// ==========================================
// USER ACCESS ROUTING
// ==========================================

async function redirectUser(user) {

  if (!user?.id) {

    showAuthMessage(
      "Não foi possível identificar sua conta.",
      "error"
    );

    return;

  }

  // Consultar o perfil antes da matrícula.

  const {
    data: profile,
    error: profileError
  } = await db

    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) throw profileError;

  if (!profile) {

    showAuthMessage(
      "Não encontramos seu perfil. Entre em contato com a Wyoming School.",
      "error"
    );

    return;

  }


  // ========================================
  // ADMINISTRADOR
  // ========================================

  if (profile.role === "admin") {

    showAuthMessage(
      "Bem-vindo ao painel administrativo!"
    );

    window.location.replace("admin.html");

    return;

  }


  // ========================================
  // VALIDAR PERFIL DE ALUNO
  // ========================================

  if (profile.role !== "student") {

    showAuthMessage(
      "Seu perfil não possui uma permissão de acesso válida.",
      "error"
    );

    return;

  }


  // ========================================
  // CONSULTAR MATRÍCULA
  // ========================================

  const {
    data: enrollment,
    error: enrollmentError
  } = await db

    .from("enrollments")
    .select("status, amount_cents")
    .eq("user_id", user.id)
    .maybeSingle();

  if (enrollmentError) throw enrollmentError;

  if (!enrollment) {

    showAuthMessage(
      "Não encontramos uma matrícula vinculada à sua conta. Entre em contato com a escola.",
      "error"
    );

    return;

  }

  const firstName =
    profile.full_name?.trim().split(/\s+/)[0] ||
    "aluno";


  // ========================================
  // MATRÍCULA PENDENTE
  // ========================================

  if (enrollment.status === "pending") {

    const amount = new Intl.NumberFormat(
      "pt-BR",
      {
        style: "currency",
        currency: "BRL"
      }
    ).format(enrollment.amount_cents / 100);

    showAuthMessage(
      `Olá, ${firstName}! Sua conta está ativa, mas sua matrícula aguarda a confirmação do pagamento de ${amount}. Entre em contato com a Wyoming School para realizar o pagamento via Pix.`
    );

    return;

  }


  // ========================================
  // MATRÍCULA APROVADA
  // ========================================

  if (enrollment.status === "active") {
  showAuthMessage(
    `Bem-vindo, ${firstName}! Sua matrícula está ativa.`
  );

  window.location.replace("aluno.html");

  return;
}


  // ========================================
  // MATRÍCULA BLOQUEADA
  // ========================================

  if (enrollment.status === "blocked") {

    showAuthMessage(
      "Seu acesso está temporariamente bloqueado. Entre em contato com a Wyoming School.",
      "error"
    );

    return;

  }

  showAuthMessage(
    "Não foi possível identificar o status da sua matrícula.",
    "error"
  );

}


// ==========================================
// SIGN IN
// ==========================================

loginForm?.addEventListener("submit", async event => {

  event.preventDefault();

  if (authBusy) return;

  clearAuthMessage();

  if (!db) {

    showAuthMessage(
      "Não foi possível conectar ao sistema.",
      "error"
    );

    return;

  }

  const email = document
    .getElementById("login-email")
    .value.trim();

  const password = document
    .getElementById("login-password")
    .value;

  setAuthBusy(true);

  setFormLoading(
    loginForm,
    true,
    "Entrando..."
  );

  try {

    const { data, error } =
      await db.auth.signInWithPassword({

        email,
        password

      });

    if (error) throw error;

    await redirectUser(data.user);

  } catch (error) {

    console.error("Erro no login:", error);

    showAuthMessage(
      translateAuthError(error),
      "error"
    );

  } finally {

    setFormLoading(loginForm, false);
    setAuthBusy(false);

  }

});