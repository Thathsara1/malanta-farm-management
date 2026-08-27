requireAuth();
renderLayout('deliveries');

let itemRowCount = 0;
let shopsCache = [];
let dataTable;

async function loadShopsDropdown() {
  const { data } = await api.get('/shops');
  shopsCache = data;
  const select = document.getElementById('deliveryShop');
  select.innerHTML = data.map(s => `<option value="${s.id}">${s.shop_name}</option>`).join('');
}

function addItemRow(item = {}) {
  itemRowCount++;
  const row = document.createElement('tr');
  row.dataset.rowId = itemRowCount;
  row.innerHTML = `
    <td><input type="text" class="form-control chicken-type" value="${item.chicken_type || ''}" placeholder="e.g. Broiler" required></td>
    <td><input type="number" step="0.01" class="form-control weight-kg" value="${item.weight_kg || ''}" oninput="calculateRow(${itemRowCount})" required></td>
    <td><input type="number" step="0.01" class="form-control price-kg" value="${item.price_per_kg || ''}" oninput="calculateRow(${itemRowCount})" required></td>
    <td><input type="text" class="form-control subtotal-display" value="0.00" readonly></td>
    <td><button type="button" class="btn btn-sm btn-outline-danger" onclick="this.closest('tr').remove(); calculateGrandTotal();"><i class="fa-solid fa-trash"></i></button></td>
  `;
  document.getElementById('itemsBody').appendChild(row);
  if (item.weight_kg) calculateRow(itemRowCount);
}

function calculateRow(rowId) {
  const row = document.querySelector(`tr[data-row-id="${rowId}"]`);
  const weight = parseFloat(row.querySelector('.weight-kg').value) || 0;
  const price = parseFloat(row.querySelector('.price-kg').value) || 0;
  row.querySelector('.subtotal-display').value = (weight * price).toFixed(2);
  calculateGrandTotal();
}

function calculateGrandTotal() {
  let total = 0;
  document.querySelectorAll('.subtotal-display').forEach(el => total += parseFloat(el.value) || 0);
  const paid = parseFloat(document.getElementById('deliveryPaidAmount').value) || 0;
  document.getElementById('grandTotalDisplay').textContent = formatCurrency(total);
  document.getElementById('balanceDisplay').textContent = formatCurrency(total - paid);
  return total;
}

document.getElementById('deliveryPaidAmount').addEventListener('input', calculateGrandTotal);

function openNewInvoice() {
  document.getElementById('deliveryModalTitle').textContent = 'New Delivery Invoice';
  document.getElementById('deliveryForm').reset();
  document.getElementById('deliveryId').value = '';
  document.getElementById('itemsBody').innerHTML = '';
  document.getElementById('deliveryDate').value = new Date().toISOString().slice(0, 10);
  addItemRow();
  calculateGrandTotal();
}

async function editInvoice(id) {
  const { data } = await api.get(`/deliveries/${id}`);
  document.getElementById('deliveryModalTitle').textContent = `Edit Invoice ${data.invoice_number}`;
  document.getElementById('deliveryId').value = data.id;
  document.getElementById('deliveryShop').value = data.shop_id;
  document.getElementById('deliveryDate').value = data.delivery_date;
  document.getElementById('deliveryPaymentMethod').value = data.payment_method;
  document.getElementById('deliveryPaidAmount').value = data.paid_amount;
  document.getElementById('deliveryRemarks').value = data.remarks || '';
  document.getElementById('itemsBody').innerHTML = '';
  data.items.forEach(item => addItemRow(item));
  calculateGrandTotal();

  new bootstrap.Modal(document.getElementById('deliveryModal')).show();
}

document.getElementById('deliveryForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const items = [...document.querySelectorAll('#itemsBody tr')].map(row => ({
    chicken_type: row.querySelector('.chicken-type').value,
    weight_kg: row.querySelector('.weight-kg').value,
    price_per_kg: row.querySelector('.price-kg').value
  }));

  if (items.length === 0) return toast('Add at least one item row.', 'warning');

  const payload = {
    shop_id: document.getElementById('deliveryShop').value,
    delivery_date: document.getElementById('deliveryDate').value,
    payment_method: document.getElementById('deliveryPaymentMethod').value,
    paid_amount: document.getElementById('deliveryPaidAmount').value,
    remarks: document.getElementById('deliveryRemarks').value,
    items
  };

  const id = document.getElementById('deliveryId').value;

  try {
    if (id) {
      await api.put(`/deliveries/${id}`, payload);
      toast('Invoice updated successfully.');
    } else {
      await api.post('/deliveries', payload);
      toast('Invoice saved successfully.');
    }
    bootstrap.Modal.getInstance(document.getElementById('deliveryModal')).hide();
    loadDeliveries();
  } catch (err) {
    toast(err.message, 'error');
  }
});

async function deleteInvoice(id) {
  const confirmed = await confirmDelete('This invoice will be permanently deleted.');
  if (!confirmed) return;
  try {
    await api.delete(`/deliveries/${id}`);
    toast('Invoice deleted.');
    loadDeliveries();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function printInvoice(id) {
  const { data } = await api.get(`/deliveries/${id}`);
  const itemsRows = data.items.map(i => `
    <tr><td>${i.chicken_type}</td><td>${i.weight_kg}</td><td>${formatCurrency(i.price_per_kg)}</td><td>${formatCurrency(i.subtotal)}</td></tr>
  `).join('');

  document.getElementById('printInvoice').innerHTML = `
    <div style="padding:40px;font-family:Arial,sans-serif;">
      <h2>Malanta Farm - Delivery Invoice</h2>
      <p><strong>Invoice #:</strong> ${data.invoice_number} &nbsp; <strong>Date:</strong> ${formatDate(data.delivery_date)}</p>
      <p><strong>Shop:</strong> ${data.shop_name} &nbsp; <strong>Phone:</strong> ${data.phone || '-'}</p>
      <table border="1" cellpadding="8" cellspacing="0" style="width:100%;border-collapse:collapse;margin-top:20px;">
        <thead><tr><th>Chicken Type</th><th>Weight (Kg)</th><th>Price/Kg</th><th>Subtotal</th></tr></thead>
        <tbody>${itemsRows}</tbody>
      </table>
      <h4 style="text-align:right;margin-top:20px;">Grand Total: ${formatCurrency(data.grand_total)}</h4>
      <h5 style="text-align:right;">Paid: ${formatCurrency(data.paid_amount)} | Balance: ${formatCurrency(data.balance)}</h5>
      <p><strong>Payment Method:</strong> ${data.payment_method}</p>
      <p><strong>Remarks:</strong> ${data.remarks || '-'}</p>
    </div>
  `;
  document.getElementById('printInvoice').style.display = 'block';
  window.print();
  document.getElementById('printInvoice').style.display = 'none';
}

function paymentStatusBadge(d) {
  const balance = Number(d.balance);
  const total = Number(d.grand_total);
  if (balance <= 0) return '<span class="badge badge-status-paid">Paid</span>';
  if (Number(d.paid_amount) > 0) return '<span class="badge badge-status-pending">Partial</span>';
  return '<span class="badge bg-danger">Unpaid</span>';
}

function renderRows(rows) {
  document.getElementById('deliveriesBody').innerHTML = rows.length
    ? rows.map(d => `
      <tr>
        <td>${d.invoice_number}</td>
        <td>${formatDate(d.delivery_date)}</td>
        <td>${d.shop_name}</td>
        <td><span class="badge bg-light text-dark">${d.payment_method}</span></td>
        <td class="text-end">${formatCurrency(d.grand_total)}</td>
        <td class="text-end">${formatCurrency(d.paid_amount)}</td>
        <td class="text-end ${d.balance > 0 ? 'text-danger fw-semibold' : ''}">${formatCurrency(d.balance)}</td>
        <td>${paymentStatusBadge(d)}</td>
        <td class="no-print">
          <button class="btn btn-sm btn-outline-primary" onclick="editInvoice(${d.id})" title="Edit"><i class="fa-solid fa-pen"></i></button>
          ${d.balance > 0 ? `<button class="btn btn-sm btn-outline-warning" onclick="addItemsToInvoice(${d.id})" title="Add more items to this bill"><i class="fa-solid fa-cart-plus"></i></button>` : ''}
          ${d.balance > 0 ? `<button class="btn btn-sm btn-outline-success" onclick="openPaymentModal(${d.id})" title="Record a payment"><i class="fa-solid fa-money-bill-wave"></i></button>` : ''}
          <button class="btn btn-sm btn-outline-secondary" onclick="printInvoice(${d.id})" title="Print"><i class="fa-solid fa-print"></i></button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteInvoice(${d.id})" title="Delete"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="9" class="text-center text-muted">No deliveries found</td></tr>';
}

// "Add items to this bill" — opens the same edit flow as a normal edit (which already
// loads the existing items and lets you add new rows), but with a clear heads-up so
// it's obvious you're topping up an existing unpaid invoice rather than starting fresh.
async function addItemsToInvoice(id) {
  await editInvoice(id);
  toast('Existing items are shown below — add new rows for what they\'re taking today, then update Paid Amount if they\'re paying anything now.', 'info');
}

// ---------------- Daily Delivery Cost Summary (weight, commission, fuel, helper) ----------------

document.getElementById('summaryDate').value = new Date().toISOString().slice(0, 10);
document.getElementById('summaryDate').addEventListener('change', () => { loadDailySummary(); renderFuelChart(); });

async function loadDailySummary() {
  const date = document.getElementById('summaryDate').value;
  const { data } = await api.get(`/deliveries/daily-summary?date=${date}`);
  document.getElementById('summaryWeight').textContent = `${Number(data.totalWeight).toLocaleString()} kg`;
  document.getElementById('summaryCommission').textContent = formatCurrency(data.commission);
  document.getElementById('summaryRate').textContent = Number(data.commissionRate).toFixed(2);
  document.getElementById('summaryFuel').textContent = formatCurrency(data.fuelCost);
  document.getElementById('summaryHelper').textContent = formatCurrency(data.helperCost);
  document.getElementById('summaryTotal').textContent = formatCurrency(data.grandTotal);
}

async function editCommissionRate() {
  const { value: rate } = await Swal.fire({
    title: 'Change Commission Rate',
    input: 'number',
    inputLabel: 'Rate per Kg delivered (Rs.)',
    inputValue: document.getElementById('summaryRate').textContent,
    inputAttributes: { step: '0.01', min: '0' },
    showCancelButton: true,
    confirmButtonText: 'Save'
  });

  if (rate === undefined || rate === '') return;

  try {
    await api.put('/settings/commission-rate', { commission_rate: rate });
    toast('Commission rate updated.');
    loadDailySummary();
  } catch (err) { toast(err.message, 'error'); }
}

document.getElementById('fuelForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    expense_date: document.getElementById('summaryDate').value,
    category: 'Fuel',
    description: 'Daily delivery fuel cost',
    amount: document.getElementById('fuelAmount').value,
    paid_to: ''
  };

  try {
    await api.post('/expenses', payload, false);
    toast('Fuel cost logged to Expenses.');
    document.getElementById('fuelAmount').value = '';
    loadDailySummary();
    renderFuelChart();
  } catch (err) { toast(err.message, 'error'); }
});

document.getElementById('helperForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    expense_date: document.getElementById('summaryDate').value,
    category: 'Helper Payment',
    description: 'Delivery helper payment',
    amount: document.getElementById('helperAmount').value,
    paid_to: ''
  };

  try {
    await api.post('/expenses', payload, false);
    toast('Helper payment logged to Expenses.');
    document.getElementById('helperAmount').value = '';
    loadDailySummary();
  } catch (err) { toast(err.message, 'error'); }
});

let fuelChartInstance;
async function renderFuelChart() {
  const { data } = await api.get('/dashboard/charts?type=fuel');
  const ctx = document.getElementById('fuelChart');
  if (fuelChartInstance) fuelChartInstance.destroy();
  fuelChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(r => formatDate(r.expense_date)),
      datasets: [{ label: 'Fuel Cost', data: data.map(r => r.total), borderColor: '#d97706', backgroundColor: '#d9770633', tension: 0.35, fill: true }]
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
  });
}

// ---------------- Record Payment (installments on credit invoices) ----------------

let currentPaymentDelivery = null;

async function openPaymentModal(deliveryId) {
  const { data } = await api.get(`/deliveries/${deliveryId}`);
  currentPaymentDelivery = data;

  document.getElementById('paymentInvoiceLabel').textContent = `${data.invoice_number} (${data.shop_name})`;
  document.getElementById('paymentGrandTotal').textContent = formatCurrency(data.grand_total);
  document.getElementById('paymentPaidSoFar').textContent = formatCurrency(data.paid_amount);
  document.getElementById('paymentBalanceDue').textContent = formatCurrency(data.balance);
  document.getElementById('paymentDeliveryId').value = data.id;
  document.getElementById('paymentDate').value = new Date().toISOString().slice(0, 10);
  document.getElementById('paymentAmount').value = '';
  document.getElementById('paymentAmount').max = data.balance;
  document.getElementById('paymentReference').value = '';
  document.getElementById('paymentRemarks').value = '';

  await loadPaymentHistory(deliveryId);
  new bootstrap.Modal(document.getElementById('paymentModal')).show();
}

async function loadPaymentHistory(deliveryId) {
  const { data } = await api.get(`/deliveries/${deliveryId}/payments`);
  document.getElementById('paymentHistoryBody').innerHTML = data.length
    ? data.map(p => `
      <tr>
        <td>${formatDate(p.payment_date)}</td>
        <td>${formatCurrency(p.amount)}</td>
        <td>${p.method}</td>
        <td>${p.reference_no || '-'}</td>
        <td><button class="btn btn-sm btn-outline-danger" onclick="removePayment(${deliveryId}, ${p.id})"><i class="fa-solid fa-trash"></i></button></td>
      </tr>`).join('')
    : '<tr><td colspan="5" class="text-center text-muted">No payments recorded yet</td></tr>';
}

document.getElementById('paymentForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const deliveryId = document.getElementById('paymentDeliveryId').value;
  const payload = {
    payment_date: document.getElementById('paymentDate').value,
    amount: document.getElementById('paymentAmount').value,
    method: document.getElementById('paymentMethod').value,
    reference_no: document.getElementById('paymentReference').value,
    remarks: document.getElementById('paymentRemarks').value
  };

  try {
    await api.post(`/deliveries/${deliveryId}/payments`, payload);
    toast('Payment recorded successfully.');
    await openPaymentModal(deliveryId); // refresh the modal's own totals + history
    loadDeliveries();
  } catch (err) { toast(err.message, 'error'); }
});

async function removePayment(deliveryId, paymentId) {
  const confirmed = await confirmDelete('This will restore the amount back onto the invoice balance.');
  if (!confirmed) return;
  try {
    await api.delete(`/deliveries/${deliveryId}/payments/${paymentId}`);
    toast('Payment removed.');
    await openPaymentModal(deliveryId);
    loadDeliveries();
  } catch (err) { toast(err.message, 'error'); }
}

async function loadDeliveries() {
  const { data } = await api.get('/deliveries');
  renderRows(data);
}

async function searchDeliveries() {
  const params = new URLSearchParams({
    invoice: document.getElementById('filterInvoice').value,
    shop: document.getElementById('filterShop').value,
    chickenType: document.getElementById('filterChicken').value,
    dateFrom: document.getElementById('filterDateFrom').value,
    dateTo: document.getElementById('filterDateTo').value
  });
  const { data } = await api.get(`/deliveries/search?${params}`);
  renderRows(data);
}

function clearFilters() {
  document.querySelectorAll('#filterInvoice, #filterShop, #filterChicken, #filterDateFrom, #filterDateTo').forEach(el => el.value = '');
  loadDeliveries();
}

loadShopsDropdown();
loadDeliveries();
loadDailySummary();
renderFuelChart();
