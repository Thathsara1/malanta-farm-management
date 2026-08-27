requireAuth();
renderLayout('employees');

let shopsCache = [];

async function loadShopsCache() {
  const { data } = await api.get('/shops');
  shopsCache = data;
}

function shopStatusBadge(shop) {
  if (!shop) return '<span class="text-muted small">No shop</span>';
  const paid = Number(shop.current_balance) <= 0;
  return `
    <div class="small">
      <div class="fw-semibold">${shop.shop_name}</div>
      <div>${formatCurrency(shop.current_balance)}
        <span class="badge ${paid ? 'badge-status-paid' : 'badge-status-pending'}">${paid ? 'Paid' : 'Unpaid'}</span>
      </div>
      <button class="btn btn-sm btn-link p-0" onclick="viewEmployeeShopLedger(${shop.id})">View ledger</button>
    </div>`;
}

function renderRows(rows) {
  // Simple gray-circle-with-initial placeholder as a data URI, so the app
  // never needs the internet just to show a missing employee photo.
  const noPhotoSvg = (initial) => `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" rx="20" fill="#d1d5db"/><text x="20" y="26" font-size="16" text-anchor="middle" fill="#374151" font-family="Arial">${initial}</text></svg>`
  )}`;

  document.getElementById('empBody').innerHTML = rows.length
    ? rows.map(e => {
        const shop = shopsCache.find(s => s.employee_id === e.id);
        return `
      <tr>
        <td><img src="${e.photo || noPhotoSvg((e.full_name || '?').charAt(0).toUpperCase())}" width="40" height="40" style="border-radius:50%;object-fit:cover;"></td>
        <td>${e.full_name}</td>
        <td>${e.nic}</td>
        <td>${e.job_position || '-'}</td>
        <td>${e.phone || '-'}</td>
        <td>${formatCurrency(e.basic_salary)}</td>
        <td><span class="badge badge-status-${e.status === 'active' ? 'active' : 'inactive'}">${e.status}</span></td>
        <td>${shopStatusBadge(shop)}</td>
        <td>
          <button class="btn btn-sm btn-outline-primary" onclick="editEmployee(${e.id})"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteEmployee(${e.id})"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`;
      }).join('')
    : '<tr><td colspan="9" class="text-center text-muted">No employees found</td></tr>';
}

async function loadEmployees() {
  await loadShopsCache();
  const { data } = await api.get('/employees');
  renderRows(data);
}

function populateShopDropdown(selectedShopId, currentEmployeeId) {
  const select = document.getElementById('empLinkedShop');
  // Only offer shops that are unlinked, or already linked to THIS employee
  const available = shopsCache.filter(s => !s.employee_id || s.employee_id === currentEmployeeId);
  select.innerHTML = '<option value="">None</option>' +
    available.map(s => `<option value="${s.id}" ${s.id === selectedShopId ? 'selected' : ''}>${s.shop_name}</option>`).join('');
}

function openNewEmployee() {
  document.getElementById('empModalTitle').textContent = 'Add Employee';
  document.getElementById('empForm').reset();
  document.getElementById('empId').value = '';
  populateShopDropdown(null, null);
}

async function editEmployee(id) {
  const { data } = await api.get(`/employees/${id}`);
  document.getElementById('empModalTitle').textContent = 'Edit Employee';
  document.getElementById('empId').value = data.id;
  document.getElementById('empName').value = data.full_name;
  document.getElementById('empNic').value = data.nic;
  document.getElementById('empPhone').value = data.phone || '';
  document.getElementById('empPosition').value = data.job_position || '';
  document.getElementById('empAddress').value = data.address || '';
  document.getElementById('empSalary').value = data.basic_salary;
  document.getElementById('empSalaryDate').value = data.salary_date;
  document.getElementById('empStatus').value = data.status;

  const linkedShop = shopsCache.find(s => s.employee_id === data.id);
  populateShopDropdown(linkedShop ? linkedShop.id : null, data.id);

  new bootstrap.Modal(document.getElementById('empModal')).show();
}

document.getElementById('empForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('empId').value;
  const formData = new FormData();
  formData.append('full_name', document.getElementById('empName').value);
  formData.append('nic', document.getElementById('empNic').value);
  formData.append('phone', document.getElementById('empPhone').value);
  formData.append('job_position', document.getElementById('empPosition').value);
  formData.append('address', document.getElementById('empAddress').value);
  formData.append('basic_salary', document.getElementById('empSalary').value);
  formData.append('salary_date', document.getElementById('empSalaryDate').value);
  formData.append('status', document.getElementById('empStatus').value);
  const photoFile = document.getElementById('empPhoto').files[0];
  if (photoFile) formData.append('photo', photoFile);

  const selectedShopId = document.getElementById('empLinkedShop').value;

  try {
    let employeeId = id;
    if (id) {
      await api.put(`/employees/${id}`, formData, true);
      toast('Employee updated successfully.');
    } else {
      const res = await api.post('/employees', formData, true);
      employeeId = res.id;
      toast('Employee added successfully.');
    }

    // Unlink any shop that was previously linked to this employee but no longer selected
    const previousShop = shopsCache.find(s => s.employee_id === Number(employeeId));
    if (previousShop && String(previousShop.id) !== selectedShopId) {
      await api.put(`/shops/${previousShop.id}/assign-employee`, { employee_id: null });
    }
    // Link the newly selected shop
    if (selectedShopId) {
      await api.put(`/shops/${selectedShopId}/assign-employee`, { employee_id: employeeId });
    }

    bootstrap.Modal.getInstance(document.getElementById('empModal')).hide();
    loadEmployees();
  } catch (err) { toast(err.message, 'error'); }
});

async function deleteEmployee(id) {
  const confirmed = await confirmDelete();
  if (!confirmed) return;
  try {
    await api.delete(`/employees/${id}`);
    toast('Employee deleted.');
    loadEmployees();
  } catch (err) { toast(err.message, 'error'); }
}

async function viewEmployeeShopLedger(shopId) {
  const { data } = await api.get(`/shops/${shopId}/ledger`);
  const deliveriesRows = data.deliveries.map(d => `
    <tr><td>${d.invoice_number}</td><td>${formatDate(d.delivery_date)}</td><td>${formatCurrency(d.grand_total)}</td><td>${formatCurrency(d.paid_amount)}</td><td>${formatCurrency(d.balance)}</td></tr>
  `).join('') || '<tr><td colspan="5" class="text-center text-muted">No purchases yet</td></tr>';

  const paymentsRows = data.payments.map(p => `
    <tr><td>${formatDate(p.payment_date)}</td><td>${formatCurrency(p.amount)}</td><td>${p.method}</td><td>${p.reference_no || '-'}</td></tr>
  `).join('') || '<tr><td colspan="4" class="text-center text-muted">No payments</td></tr>';

  document.getElementById('empLedgerBody').innerHTML = `
    <h6>Purchases (from farm deliveries)</h6>
    <table class="table table-sm"><thead><tr><th>Invoice</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th></tr></thead><tbody>${deliveriesRows}</tbody></table>
    <h6 class="mt-3">Payment History</h6>
    <table class="table table-sm"><thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Reference</th></tr></thead><tbody>${paymentsRows}</tbody></table>
  `;
  new bootstrap.Modal(document.getElementById('empLedgerModal')).show();
}

let searchTimer;
document.getElementById('empSearch').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(async () => {
    const term = e.target.value.trim();
    if (!term) return loadEmployees();
    const { data } = await api.get(`/employees/search?term=${encodeURIComponent(term)}`);
    renderRows(data);
  }, 300);
});

loadEmployees();
