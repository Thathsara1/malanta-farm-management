requireAuth();
renderLayout('myshop');

function calcEntrySubtotal() {
  const weight = parseFloat(document.getElementById('entryWeight').value) || 0;
  const price = parseFloat(document.getElementById('entryPrice').value) || 0;
  document.getElementById('entrySubtotalDisplay').textContent = formatCurrency(weight * price);
}

function openNewEntry() {
  document.getElementById('entryModalTitle').textContent = 'Add Stock Entry';
  document.getElementById('entryForm').reset();
  document.getElementById('entryId').value = '';
  document.getElementById('entryDate').value = new Date().toISOString().slice(0, 10);
  document.getElementById('entryType').value = 'Chicken';
  calcEntrySubtotal();
}

async function editEntry(id) {
  const { data } = await api.get('/my-shop');
  const entry = data.find(e => e.id === id);
  if (!entry) return;

  document.getElementById('entryModalTitle').textContent = 'Edit Stock Entry';
  document.getElementById('entryId').value = entry.id;
  document.getElementById('entryDate').value = entry.entry_date;
  document.getElementById('entryType').value = entry.chicken_type || 'Chicken';
  document.getElementById('entryWeight').value = entry.weight_kg;
  document.getElementById('entryPrice').value = entry.price_per_kg;
  document.getElementById('entryPaymentStatus').value = entry.payment_status;
  document.getElementById('entryPaymentMethod').value = entry.payment_method || '';
  document.getElementById('entryRemarks').value = entry.remarks || '';
  calcEntrySubtotal();

  new bootstrap.Modal(document.getElementById('entryModal')).show();
}

document.getElementById('entryForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('entryId').value;
  const payload = {
    entry_date: document.getElementById('entryDate').value,
    chicken_type: document.getElementById('entryType').value,
    weight_kg: document.getElementById('entryWeight').value,
    price_per_kg: document.getElementById('entryPrice').value,
    payment_status: document.getElementById('entryPaymentStatus').value,
    payment_method: document.getElementById('entryPaymentMethod').value,
    remarks: document.getElementById('entryRemarks').value
  };

  try {
    if (id) {
      await api.put(`/my-shop/${id}`, payload);
      toast('Entry updated successfully.');
    } else {
      await api.post('/my-shop', payload);
      toast('Entry saved successfully.');
    }
    bootstrap.Modal.getInstance(document.getElementById('entryModal')).hide();
    loadEntries();
  } catch (err) { toast(err.message, 'error'); }
});

async function deleteEntry(id) {
  const confirmed = await confirmDelete();
  if (!confirmed) return;
  try {
    await api.delete(`/my-shop/${id}`);
    toast('Entry deleted.');
    loadEntries();
  } catch (err) { toast(err.message, 'error'); }
}

function buildFilterParams() {
  const params = new URLSearchParams();
  const dateFrom = document.getElementById('filterDateFrom').value;
  const dateTo = document.getElementById('filterDateTo').value;
  if (dateFrom) params.append('dateFrom', dateFrom);
  if (dateTo) params.append('dateTo', dateTo);
  return params;
}

async function loadEntries() {
  const params = buildFilterParams();
  const [{ data: entries }, { data: summary }] = await Promise.all([
    api.get(`/my-shop?${params}`),
    api.get(`/my-shop/summary?${params}`)
  ]);

  document.getElementById('summaryKg').textContent = Number(summary.total_kg).toLocaleString();
  document.getElementById('summaryAmount').textContent = formatCurrency(summary.total_amount);
  document.getElementById('summaryDue').textContent = formatCurrency(summary.total_due);

  document.getElementById('entriesBody').innerHTML = entries.length
    ? entries.map(e => `
      <tr>
        <td>${formatDate(e.entry_date)}</td>
        <td>${e.chicken_type || '-'}</td>
        <td>${e.weight_kg}</td>
        <td>${formatCurrency(e.price_per_kg)}</td>
        <td class="text-end">${formatCurrency(e.subtotal)}</td>
        <td>${e.payment_method || '-'}</td>
        <td><span class="badge ${e.payment_status === 'paid' ? 'badge-status-paid' : 'badge-status-pending'}">${e.payment_status}</span></td>
        <td>${e.remarks || '-'}</td>
        <td>
          <button class="btn btn-sm btn-outline-primary" onclick="editEntry(${e.id})"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteEntry(${e.id})"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="9" class="text-center text-muted">No entries logged yet. Click "Add Entry" to log stock taken to your shop.</td></tr>';
}

function clearFilters() {
  document.getElementById('filterDateFrom').value = '';
  document.getElementById('filterDateTo').value = '';
  loadEntries();
}

loadEntries();
