
/* ==========================================
   WYOMING SCHOOL — ADMINISTRATION
========================================== */

const db = window.wyomingSupabase;

let currentUser = null;
let profiles = [];
let enrollments = [];
let currentFilter = "all";

const pageTitles = {
  overview: "Visão geral",
  students: "Alunos",
  enrollments: "Matrículas",
  courses: "Cursos",
  certificates: "Certificados"
};

const alertBox = document.getElementById("admin-alert");

// ==========================================
// UTILITIES
// ==========================================

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function formatCurrency(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(value);
}

function formatDate(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(new Date(value));
}

function getStatusLabel(status) {
  const labels = {
    pending: "Pendente",
    active: "Aprovada",
    blocked: "Bloqueada"
  };

  return labels[status] || "Indefinido";
}

function getStatusBadge(status) {
  return `
    <span class="status-badge status-${escapeHTML(status)}">
      ${getStatusLabel(status)}
    </span>
  `;
}

function showAdminAlert(message, type = "success") {
  if (!alertBox) return;

  alertBox.textContent = message;
  alertBox.className = `admin-alert ${type}`;
  alertBox.hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function hideAdminAlert() {
  if (!alertBox) return;

  alertBox.hidden = true;
  alertBox.textContent = "";
}

// ==========================================
// AUTHORIZATION
// ==========================================

async function checkAdminAccess() {
  if (!db) {
    window.location.href = "acesso.html?modo=login";
    return;
  }

  const { data: sessionData, error: sessionError } =
    await db.auth.getSession();

  if (sessionError || !sessionData.session) {
    window.location.href = "acesso.html?modo=login";
    return;
  }

  currentUser = sessionData.session.user;

  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", currentUser.id)
    .single();

  if (profileError || !profile || profile.role !== "admin") {
    await db.auth.signOut();
    window.location.href = "acesso.html?modo=login";
    return;
  }

  const name = profile.full_name || "Administrador";

  document.getElementById("admin-name").textContent = name;
  document.getElementById("admin-avatar").textContent =
    name.trim().charAt(0).toUpperCase() || "W";

  await loadDashboard();
}

// ==========================================
// LOAD DATA
// ==========================================

async function loadDashboard() {
  hideAdminAlert();

  const [profilesResult, enrollmentsResult] = await Promise.all([
    db
      .from("profiles")
      .select("id, full_name, phone, role, created_at")
      .order("created_at", { ascending: false }),

    db
      .from("enrollments")
      .select("id, user_id, amount_cents, status, payment_method, created_at, paid_at, approved_at")
      .order("created_at", { ascending: false })
  ]);

  if (profilesResult.error) {
    console.error(profilesResult.error);
    showAdminAlert(
      "Não foi possível carregar os alunos. Verifique as permissões do Supabase.",
      "error"
    );
    return;
  }

  if (enrollmentsResult.error) {
    console.error(enrollmentsResult.error);
    showAdminAlert(
      "Não foi possível carregar as matrículas. Verifique as permissões do Supabase.",
      "error"
    );
    return;
  }

  profiles = profilesResult.data || [];
  enrollments = enrollmentsResult.data || [];

  renderDashboard();
}

// ==========================================
// DASHBOARD METRICS
// ==========================================

function renderDashboard() {
  const students = profiles.filter(profile => profile.role === "student");

  const pending = enrollments.filter(item => item.status === "pending");
  const active = enrollments.filter(item => item.status === "active");

  const revenue = active.reduce(
    (total, item) => total + (item.amount_cents || 0),
    0
  );

  document.getElementById("stat-students").textContent = students.length;
  document.getElementById("stat-active").textContent = active.length;
  document.getElementById("stat-pending").textContent = pending.length;
  document.getElementById("stat-revenue").textContent =
    formatCurrency(revenue / 100);

  renderRecentEnrollments();
  renderStudents();
  renderEnrollments();
}

// ==========================================
// DATA HELPERS
// ==========================================

function getProfile(userId) {
  return profiles.find(profile => profile.id === userId);
}

function getEnrollment(userId) {
  return enrollments.find(item => item.user_id === userId);
}

function getStudentName(userId) {
  const profile = getProfile(userId);
  return profile?.full_name || "Aluno sem nome";
}

// ==========================================
// RECENT ENROLLMENTS
// ==========================================

function renderRecentEnrollments() {
  const container = document.getElementById("recent-enrollments");

  const recent = enrollments.slice(0, 5);

  if (!recent.length) {
    container.innerHTML = `
      <div class="empty-state">
        Nenhuma matrícula cadastrada até o momento.
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Aluno</th>
          <th>Data</th>
          <th>Valor</th>
          <th>Status</th>
        </tr>
      </thead>

      <tbody>
        ${recent.map(item => `
          <tr>
            <td>
              <div class="student-cell">
                <strong>${escapeHTML(getStudentName(item.user_id))}</strong>
              </div>
            </td>

            <td>${formatDate(item.created_at)}</td>
            <td>${formatCurrency(item.amount_cents / 100)}</td>
            <td>${getStatusBadge(item.status)}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

// ==========================================
// STUDENTS
// ==========================================

function renderStudents() {
  const container = document.getElementById("students-table");
  const search = document
    .getElementById("student-search")
    .value.trim()
    .toLowerCase();

  const students = profiles
    .filter(profile => profile.role === "student")
    .filter(profile => {
      const name = (profile.full_name || "").toLowerCase();
      const phone = (profile.phone || "").toLowerCase();

      return name.includes(search) || phone.includes(search);
    });

  document.getElementById("students-count").textContent =
    `${students.length} aluno(s) encontrado(s)`;

  if (!students.length) {
    container.innerHTML = `
      <div class="empty-state">
        Nenhum aluno encontrado.
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Aluno</th>
          <th>WhatsApp</th>
          <th>Cadastro</th>
          <th>Matrícula</th>
        </tr>
      </thead>

      <tbody>
        ${students.map(student => {
          const enrollment = getEnrollment(student.id);
          const status = enrollment?.status || "pending";

          return `
            <tr>
              <td>
                <div class="student-cell">
                  <strong>${escapeHTML(student.full_name || "Sem nome")}</strong>
                  <span>${escapeHTML(student.id.slice(0, 8))}</span>
                </div>
              </td>

              <td>${escapeHTML(student.phone || "—")}</td>
              <td>${formatDate(student.created_at)}</td>
              <td>${getStatusBadge(status)}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;
}

// ==========================================
// ENROLLMENTS
// ==========================================

function renderEnrollments() {
  const container = document.getElementById("enrollments-table");

  const search = document
    .getElementById("enrollment-search")
    .value.trim()
    .toLowerCase();

  const filtered = enrollments.filter(item => {
    const profile = getProfile(item.user_id);

    const name = (profile?.full_name || "").toLowerCase();
    const phone = (profile?.phone || "").toLowerCase();

    const matchesSearch =
      name.includes(search) || phone.includes(search);

    const matchesFilter =
      currentFilter === "all" || item.status === currentFilter;

    return matchesSearch && matchesFilter;
  });

  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-state">
        Nenhuma matrícula encontrada.
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Aluno</th>
          <th>Data</th>
          <th>Valor</th>
          <th>Status</th>
          <th>Ação</th>
        </tr>
      </thead>

      <tbody>
        ${filtered.map(item => {
          const profile = getProfile(item.user_id);

          let action = "";

          if (item.status === "pending") {
            action = `
              <button
                class="table-action"
                data-action="approve"
                data-id="${escapeHTML(item.id)}"
              >
                Aprovar pagamento
              </button>
            `;
          } else if (item.status === "active") {
            action = `
              <button
                class="table-action danger"
                data-action="block"
                data-id="${escapeHTML(item.id)}"
              >
                Bloquear acesso
              </button>
            `;
          } else if (item.status === "blocked") {
            action = `
              <button
                class="table-action"
                data-action="reactivate"
                data-id="${escapeHTML(item.id)}"
              >
                Reativar acesso
              </button>
            `;
          }

          return `
            <tr>
              <td>
                <div class="student-cell">
                  <strong>${escapeHTML(profile?.full_name || "Aluno sem nome")}</strong>
                  <span>${escapeHTML(profile?.phone || "Sem WhatsApp")}</span>
                </div>
              </td>

              <td>${formatDate(item.created_at)}</td>
              <td>${formatCurrency(item.amount_cents / 100)}</td>
              <td>${getStatusBadge(item.status)}</td>
              <td>${action}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;
}

// ==========================================
// APPROVE / BLOCK / REACTIVATE
// ==========================================

async function updateEnrollment(enrollmentId, action) {
  const enrollment = enrollments.find(item => item.id === enrollmentId);

  if (!enrollment) return;

  const actions = {
    approve: {
      status: "active",
      message: "Confirma que o pagamento deste aluno foi recebido?"
    },
    block: {
      status: "blocked",
      message: "Deseja realmente bloquear o acesso deste aluno?"
    },
    reactivate: {
      status: "active",
      message: "Deseja reativar o acesso deste aluno?"
    }
  };

  const selectedAction = actions[action];

  if (!selectedAction) return;

  if (!window.confirm(selectedAction.message)) return;

  const button = document.querySelector(
    `[data-id="${enrollmentId}"]`
  );

  if (button) {
    button.disabled = true;
    button.textContent = "Atualizando...";
  }

  const updates = {
    status: selectedAction.status
  };

  if (action === "approve" || action === "reactivate") {
    updates.paid_at = enrollment.paid_at || new Date().toISOString();
    updates.approved_at = new Date().toISOString();
    updates.approved_by = currentUser.id;
  }

  const { error } = await db
    .from("enrollments")
    .update(updates)
    .eq("id", enrollmentId);

  if (error) {
    console.error("Erro ao atualizar matrícula:", error);

    showAdminAlert(
      "Não foi possível atualizar a matrícula. Tente novamente.",
      "error"
    );

    if (button) button.disabled = false;
    return;
  }

  const messages = {
    approve: "Pagamento aprovado. O acesso do aluno foi liberado.",
    block: "Acesso do aluno bloqueado.",
    reactivate: "Acesso do aluno reativado."
  };

  await loadDashboard();
  showAdminAlert(messages[action], "success");
}

// ==========================================
// NAVIGATION
// ==========================================

function openView(viewName) {
  if (!pageTitles[viewName]) return;

  document.querySelectorAll(".admin-view").forEach(view => {
    view.classList.remove("active");
  });

  document.getElementById(`view-${viewName}`)?.classList.add("active");

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === viewName
    );
  });

  document.getElementById("page-title").textContent =
    pageTitles[viewName];

  hideAdminAlert();
  if (viewName === "courses") window.WyomingCMS?.open();
  if (viewName === "certificates") window.WyomingCertificateAdmin?.open();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    openView(button.dataset.view);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    openView(button.dataset.go);
  });
});

// ==========================================
// FILTERS AND SEARCH
// ==========================================

document.getElementById("student-search")
  .addEventListener("input", renderStudents);

document.getElementById("enrollment-search")
  .addEventListener("input", renderEnrollments);

document.querySelectorAll(".filter-tab").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;

    document.querySelectorAll(".filter-tab").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });

    renderEnrollments();
  });
});

// Event delegation for enrollment actions
document.getElementById("enrollments-table")
  .addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    updateEnrollment(button.dataset.id, button.dataset.action);
  });

// ==========================================
// LOGOUT
// ==========================================

document.getElementById("logout-button")
  .addEventListener("click", async () => {
    const { error } = await db.auth.signOut();

    if (error) {
      showAdminAlert("Não foi possível sair da conta.", "error");
      return;
    }

    window.location.href = "acesso.html?modo=login";
  });

// ==========================================
// INITIALIZATION
// ==========================================

checkAdminAccess().catch(error => {
  console.error("Erro ao iniciar painel:", error);

  showAdminAlert(
    "Ocorreu um erro ao carregar o painel administrativo.",
    "error"
  );
});