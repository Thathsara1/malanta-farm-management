requireAuth();
renderLayout('shops');

function renderRows(rows) {
  document.getElementById('shopsBody').innerHTML = rows.length
    ? rows.map(s => `
      <tr>
        <td>${s.shop_name}</td>
        <td>${s.owner_name || '-'}</td>
        <td>${s.phone || '-'}</td>
        <td>${formatCurrency(s.credit_limit)}</td>
        <td class="${s.current_balance > 0 ? 'text-danger fw-semibold' : ''}">${formatCurrency(s.current_balance)}</td>
        <td><span class="badge badge-status-${s.status}">${s.status}</span></td>
        <td>
          <button class="btn btn-sm btn-outline-secondary" onclick="viewLedger(${s.id})" title="Ledger"><i class="fa-solid fa-book"></i></button>
          <button class="btn btn-sm btn-outline-primary" onclick="editShop(${s.id})" title="Edit"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteShop(${s.id})" title="Delete"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="7" class="text-center text-muted">No shops found</td></tr>';
}

async function loadShops() {
  const { data } = await api.get('/shops');
  renderRows(data);
}

function openNewShop() {
  document.getElementById('shopModalTitle').textContent = 'Add Shop';
  document.getElementById('shopForm').reset();
  document.getElementById('shopId').value = '';
  document.getElementById('statusWrapper').style.display = 'none';
}

async function editShop(id) {
  const { data } = await api.get(`/shops/${id}`);
  document.getElementById('shopModalTitle').textContent = 'Edit Shop';
  document.getElementById('shopId').value = data.id;
  document.getElementById('shopName').value = data.shop_name;
  document.getElementById('ownerName').value = data.owner_name || '';
  document.getElementById('shopAddress').value = data.address || '';
  document.getElementById('shopPhone').value = data.phone || '';
  document.getElementById('shopEmail').value = data.email || '';
  document.getElementById('creditLimit').value = data.credit_limit;
  document.getElementById('shopStatus').value = data.status;
  document.getElementById('statusWrapper').style.display = 'block';
  new bootstrap.Modal(document.getElementById('shopModal')).show();
}

document.getElementById('shopForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('shopId').value;
  const payload = {
    shop_name: document.getElementById('shopName').value,
    owner_name: document.getElementById('ownerName').value,
    address: document.getElementById('shopAddress').value,
    phone: document.getElementById('shopPhone').value,
    email: document.getElementById('shopEmail').value,
    credit_limit: document.getElementById('creditLimit').value,
    status: document.getElementById('shopStatus').value || 'active'
  };

  try {
    if (id) {
      await api.put(`/shops/${id}`, payload);
      toast('Shop updated successfully.');
    } else {
      await api.post('/shops', payload);
      toast('Shop added successfully.');
    }
    bootstrap.Modal.getInstance(document.getElementById('shopModal')).hide();
    loadShops();
  } catch (err) { toast(err.message, 'error'); }
});

async function deleteShop(id) {
  const confirmed = await confirmDelete();
  if (!confirmed) return;
  try {
    await api.delete(`/shops/${id}`);
    toast('Shop deleted.');
    loadShops();
  } catch (err) { toast(err.message, 'error'); }
}

async function viewLedger(id) {
  const { data } = await api.get(`/shops/${id}/ledger`);
  const deliveriesRows = data.deliveries.map(d => `
    <tr><td>${d.invoice_number}</td><td>${formatDate(d.delivery_date)}</td><td>${formatCurrency(d.grand_total)}</td><td>${formatCurrency(d.paid_amount)}</td><td>${formatCurrency(d.balance)}</td></tr>
  `).join('') || '<tr><td colspan="5" class="text-center text-muted">No deliveries</td></tr>';

  const paymentsRows = data.payments.map(p => `
    <tr><td>${formatDate(p.payment_date)}</td><td>${formatCurrency(p.amount)}</td><td>${p.method}</td><td>${p.reference_no || '-'}</td></tr>
  `).join('') || '<tr><td colspan="4" class="text-center text-muted">No payments</td></tr>';

  document.getElementById('ledgerBody').innerHTML = `
    <h6>Deliveries</h6>
    <table class="table table-sm"><thead><tr><th>Invoice</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th></tr></thead><tbody>${deliveriesRows}</tbody></table>
    <h6 class="mt-3">Payment History</h6>
    <table class="table table-sm"><thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Reference</th></tr></thead><tbody>${paymentsRows}</tbody></table>
  `;
  new bootstrap.Modal(document.getElementById('ledgerModal')).show();
}

let searchTimer;
document.getElementById('shopSearch').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(async () => {
    const term = e.target.value.trim();
    if (!term) return loadShops();
    const { data } = await api.get(`/shops/search?term=${encodeURIComponent(term)}`);
    renderRows(data);
  }, 300);
});

loadShops();
