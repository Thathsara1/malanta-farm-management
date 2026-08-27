requireAuth();
renderLayout('settings');

const currentUser = getUser();

// ---------------- Appearance ----------------

function setTheme(mode) {
  const isDark = mode === 'dark';
  document.body.classList.toggle('dark-mode', isDark);
  localStorage.setItem('cfms_theme', isDark ? 'dark' : 'light');
  updateThemeIcon();
  highlightThemeButtons();
}

function highlightThemeButtons() {
  const isDark = document.body.classList.contains('dark-mode');
  document.getElementById('lightModeBtn').classList.toggle('active', !isDark);
  document.getElementById('darkModeBtn').classList.toggle('active', isDark);
}

highlightThemeButtons();

// ---------------- Change Password ----------------

document.getElementById('passwordForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;

  if (newPassword !== confirmPassword) {
    return toast('New password and confirmation do not match.', 'warning');
  }

  try {
    await api.put('/auth/change-password', { currentPassword, newPassword });
    toast('Password changed successfully.');
    document.getElementById('passwordForm').reset();
  } catch (err) {
    toast(err.message, 'error');
  }
});

// ---------------- User Management (admin only) ----------------

if (currentUser?.role === 'admin') {
  document.getElementById('userManagementSection').style.display = 'block';
  loadUsers();
}

async function loadUsers() {
  try {
    const { data } = await api.get('/auth/users');
    document.getElementById('usersBody').innerHTML = data.length
      ? data.map(u => `
        <tr>
          <td>${u.full_name}</td>
          <td>${u.username}</td>
          <td>${u.email || '-'}</td>
          <td><span class="badge bg-light text-dark text-capitalize">${u.role}</span></td>
          <td><span class="badge badge-status-${u.status === 'active' ? 'active' : 'inactive'}">${u.status}</span></td>
          <td>
            ${u.id === currentUser.id
              ? '<span class="text-muted small">(you)</span>'
              : `<button class="btn btn-sm btn-outline-${u.status === 'active' ? 'danger' : 'success'}" onclick="toggleUserStatus(${u.id}, '${u.status}')">
                   ${u.status === 'active' ? 'Deactivate' : 'Activate'}
                 </button>`}
          </td>
        </tr>`).join('')
      : '<tr><td colspan="6" class="text-center text-muted">No users found</td></tr>';
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openNewUser() {
  document.getElementById('userForm').reset();
}

document.getElementById('userForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    full_name: document.getElementById('newUserFullName').value,
    username: document.getElementById('newUserUsername').value,
    email: document.getElementById('newUserEmail').value,
    password: document.getElementById('newUserPassword').value,
    role: document.getElementById('newUserRole').value
  };

  try {
    await api.post('/auth/register', payload);
    toast('User created successfully.');
    bootstrap.Modal.getInstance(document.getElementById('userModal')).hide();
    loadUsers();
  } catch (err) {
    toast(err.message, 'error');
  }
});

async function toggleUserStatus(id, currentStatus) {
  const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
  const confirmed = await confirmAction(
    `This user will be ${newStatus === 'active' ? 're-enabled' : 'unable to log in'}.`,
    newStatus === 'active' ? 'Yes, activate' : 'Yes, deactivate'
  );
  if (!confirmed) return;

  try {
    await api.put(`/auth/users/${id}/status`, { status: newStatus });
    toast(`User ${newStatus === 'active' ? 'activated' : 'deactivated'}.`);
    loadUsers();
  } catch (err) {
    toast(err.message, 'error');
  }
}
