/**
 * Renders the shared sidebar + topbar into any page that includes:
 *   <div id="app-sidebar"></div>  and  <div id="app-topbar"></div>
 * Pass the current page key (e.g. 'dashboard') to highlight the active nav link.
 */
function renderLayout(activePage) {
  const user = getUser();

  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: 'fa-gauge-high', href: '/pages/dashboard/index.html' },
    { key: 'deliveries', label: 'Deliveries', icon: 'fa-truck-fast', href: '/pages/deliveries/index.html' },
    { key: 'shops', label: 'Shops', icon: 'fa-store', href: '/pages/shops/index.html' },
    { key: 'myshop', label: 'My Shop', icon: 'fa-shop', href: '/pages/myshop/index.html' },
    { key: 'employees', label: 'Employees', icon: 'fa-users', href: '/pages/employees/index.html' },
    { key: 'salary', label: 'Salary', icon: 'fa-money-check-dollar', href: '/pages/salary/index.html' },
    { key: 'expenses', label: 'Expenses', icon: 'fa-file-invoice-dollar', href: '/pages/expenses/index.html' },
    { key: 'reports', label: 'Reports', icon: 'fa-chart-column', href: '/pages/reports/index.html' },
    { key: 'settings', label: 'Settings', icon: 'fa-gear', href: '/pages/settings/index.html' }
  ];

  const sidebarHTML = `
    <div class="brand"><i class="fa-solid fa-kiwi-bird"></i> Malanta Farm</div>
    <nav class="nav flex-column">
      ${navItems.map(item => `
        <a class="nav-link ${activePage === item.key ? 'active' : ''}" href="${item.href}">
          <i class="fa-solid ${item.icon}"></i> ${item.label}
        </a>
      `).join('')}
      <hr class="text-secondary mx-3">
      <a class="nav-link" href="#" onclick="handleLogout(event)">
        <i class="fa-solid fa-right-from-bracket"></i> Logout
      </a>
    </nav>
  `;

  const topbarHTML = `
    <button class="btn btn-light d-lg-none" onclick="document.querySelector('.app-sidebar').classList.toggle('show')">
      <i class="fa-solid fa-bars"></i>
    </button>
    <h5 class="mb-0 text-capitalize d-none d-lg-block">${activePage.replace('-', ' ')}</h5>
    <div class="d-flex align-items-center gap-3">
      <button class="btn btn-light btn-sm" id="themeToggleBtn" onclick="toggleTheme()" title="Toggle light/dark mode">
        <i class="fa-solid fa-moon" id="themeToggleIcon"></i>
      </button>
      <i class="fa-regular fa-bell fs-5 text-secondary" role="button" title="Notifications"></i>
      <div class="d-flex align-items-center gap-2">
        <div class="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center" style="width:36px;height:36px;">
          ${(user?.full_name || 'U').charAt(0).toUpperCase()}
        </div>
        <div class="d-none d-md-block">
          <div class="fw-semibold small">${user?.full_name || 'User'}</div>
          <div class="text-muted small text-capitalize">${user?.role || ''}</div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('app-sidebar').innerHTML = sidebarHTML;
  document.getElementById('app-topbar').innerHTML = topbarHTML;
  updateThemeIcon();
}

// ---------------- Theme (Light / Dark Mode) ----------------
// Applied on every page load (called at the bottom of this file, outside
// renderLayout, so it takes effect even before the topbar button exists —
// avoiding a flash of the wrong theme).
function applyStoredTheme() {
  const stored = localStorage.getItem('cfms_theme');
  if (stored === 'dark') {
    document.body.classList.add('dark-mode');
  } else {
    document.body.classList.remove('dark-mode');
  }
}

function toggleTheme() {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('cfms_theme', isDark ? 'dark' : 'light');
  updateThemeIcon();
}

function updateThemeIcon() {
  const icon = document.getElementById('themeToggleIcon');
  if (!icon) return;
  const isDark = document.body.classList.contains('dark-mode');
  icon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
}

applyStoredTheme();

function handleLogout(e) {
  e.preventDefault();
  Swal.fire({
    title: 'Log out?',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Yes, log out'
  }).then((res) => { if (res.isConfirmed) logout(); });
}
