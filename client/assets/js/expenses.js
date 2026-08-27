requireAuth();
renderLayout('expenses');

function openNewExpense() {
  document.getElementById('expenseModalTitle').textContent = 'Add Expense';
  document.getElementById('expenseForm').reset();
  document.getElementById('expenseId').value = '';
  document.getElementById('expenseDate').value = new Date().toISOString().slice(0, 10);
}

async function editExpense(id) {
  const { data } = await api.get(`/expenses/${id}`);
  document.getElementById('expenseModalTitle').textContent = 'Edit Expense';
  document.getElementById('expenseId').value = data.id;
  document.getElementById('expenseDate').value = data.expense_date;
  document.getElementById('expenseCategory').value = data.category;
  document.getElementById('expenseDescription').value = data.description || '';
  document.getElementById('expenseAmount').value = data.amount;
  document.getElementById('expensePaidTo').value = data.paid_to || '';
  new bootstrap.Modal(document.getElementById('expenseModal')).show();
}

document.getElementById('expenseForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('expenseId').value;
  const formData = new FormData();
  formData.append('expense_date', document.getElementById('expenseDate').value);
  formData.append('category', document.getElementById('expenseCategory').value);
  formData.append('description', document.getElementById('expenseDescription').value);
  formData.append('amount', document.getElementById('expenseAmount').value);
  formData.append('paid_to', document.getElementById('expensePaidTo').value);
  const receiptFile = document.getElementById('expenseReceipt').files[0];
  if (receiptFile) formData.append('receipt', receiptFile);

  try {
    if (id) {
      await api.put(`/expenses/${id}`, formData, true);
      toast('Expense updated successfully.');
    } else {
      await api.post('/expenses', formData, true);
      toast('Expense added successfully.');
    }
    bootstrap.Modal.getInstance(document.getElementById('expenseModal')).hide();
    loadExpenses();
  } catch (err) { toast(err.message, 'error'); }
});

async function deleteExpense(id) {
  const confirmed = await confirmDelete();
  if (!confirmed) return;
  try {
    await api.delete(`/expenses/${id}`);
    toast('Expense deleted.');
    loadExpenses();
  } catch (err) { toast(err.message, 'error'); }
}

async function loadExpenses() {
  const { data } = await api.get('/expenses');
  let total = 0;
  document.getElementById('expenseBody').innerHTML = data.length
    ? data.map(x => {
        total += Number(x.amount);
        return `
        <tr>
          <td>${formatDate(x.expense_date)}</td>
          <td><span class="badge bg-light text-dark">${x.category}</span></td>
          <td>${x.description || '-'}</td>
          <td>${x.paid_to || '-'}</td>
          <td class="text-end">${formatCurrency(x.amount)}</td>
          <td>
            <button class="btn btn-sm btn-outline-primary" onclick="editExpense(${x.id})"><i class="fa-solid fa-pen"></i></button>
            <button class="btn btn-sm btn-outline-danger" onclick="deleteExpense(${x.id})"><i class="fa-solid fa-trash"></i></button>
          </td>
        </tr>`;
      }).join('')
    : '<tr><td colspan="6" class="text-center text-muted">No expenses found</td></tr>';

  document.getElementById('totalExpenses').textContent = formatCurrency(total);
}

loadExpenses();
