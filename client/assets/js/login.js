// Redirect to dashboard if already logged in
if (getToken()) window.location.href = '/pages/dashboard/index.html';

document.getElementById('togglePassword').addEventListener('click', () => {
  const input = document.getElementById('password');
  const icon = document.querySelector('#togglePassword i');
  input.type = input.type === 'password' ? 'text' : 'password';
  icon.classList.toggle('fa-eye');
  icon.classList.toggle('fa-eye-slash');
});

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  const btn = document.getElementById('loginBtn');

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Signing in...';

  try {
    const res = await api.post('/auth/login', { username, password });
    localStorage.setItem('cfms_token', res.token);
    localStorage.setItem('cfms_user', JSON.stringify(res.user));
    toast('Welcome back, ' + res.user.full_name + '!');
    setTimeout(() => window.location.href = '/pages/dashboard/index.html', 600);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Login failed', text: err.message });
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In';
  }
});

document.getElementById('forgotLink').addEventListener('click', async (e) => {
  e.preventDefault();
  const { value: email } = await Swal.fire({
    title: 'Reset Password',
    input: 'email',
    inputLabel: 'Enter your registered email',
    inputPlaceholder: 'you@example.com',
    showCancelButton: true,
    confirmButtonText: 'Send reset link'
  });

  if (email) {
    try {
      await api.post('/auth/forgot-password', { email });
      Swal.fire('Check your email', 'If that email exists, a password reset link has been sent.', 'success');
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    }
  }
});
