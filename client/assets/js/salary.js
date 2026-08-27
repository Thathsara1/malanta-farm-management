requireAuth();
renderLayout('salary');

let employeesCache = [];

async function loadEmployeesDropdown() {
  const { data } = await api.get('/employees');
  employeesCache = data;
  const optionsHTML = data.map(e => `<option value="${e.id}" data-salary="${e.basic_salary}">${e.full_name} (${e.job_position || 'N/A'})</option>`).join('');
  document.getElementById('salaryEmployee').innerHTML = optionsHTML;
  document.getElementById('txnEmployee').innerHTML = optionsHTML;
  document.getElementById('logFilterEmployee').innerHTML = '<option value="">All Employees</option>' + optionsHTML;
}

function prefillBasicSalary() {
  const select = document.getElementById('salaryEmployee');
  const salary = select.options[select.selectedIndex]?.dataset.salary || 0;
  document.getElementById('salaryBasic').value = salary;
  calcNetSalary();
}

async function prefillFromLog() {
  const employeeId = document.getElementById('salaryEmployee').value;
  const monthYear = document.getElementById('salaryMonth').value;
  if (!employeeId || !monthYear) return;

  try {
    const { data } = await api.get(`/salary-transactions/summary?employee_id=${employeeId}&month_year=${monthYear}`);
    document.getElementById('salaryAdvance').value = data.advance;
    document.getElementById('salaryLeaveDeduction').value = data.leave;
    calcNetSalary();
  } catch (err) {
    // Non-fatal: if this fails, the fields just stay at their current values.
  }
}

document.getElementById('salaryEmployee').addEventListener('change', prefillFromLog);
document.getElementById('salaryMonth').addEventListener('change', prefillFromLog);

function addExtraDeductionRow(label = '', amount = '') {
  const table = document.getElementById('extraDeductionsTable');
  table.style.display = 'table';
  const row = document.createElement('tr');
  row.innerHTML = `
    <td><input type="text" class="form-control form-control-sm extra-deduction-label" placeholder="e.g. Uniform cost" value="${label}"></td>
    <td><input type="number" step="0.01" class="form-control form-control-sm extra-deduction-amount" placeholder="0.00" value="${amount}" oninput="calcNetSalary()"></td>
    <td><button type="button" class="btn btn-sm btn-outline-danger" onclick="this.closest('tr').remove(); calcNetSalary(); toggleExtraDeductionsTable();"><i class="fa-solid fa-trash"></i></button></td>
  `;
  document.getElementById('extraDeductionsBody').appendChild(row);
}

function toggleExtraDeductionsTable() {
  const hasRows = document.querySelectorAll('#extraDeductionsBody tr').length > 0;
  document.getElementById('extraDeductionsTable').style.display = hasRows ? 'table' : 'none';
}

function getExtraDeductions() {
  return [...document.querySelectorAll('#extraDeductionsBody tr')].map(row => ({
    label: row.querySelector('.extra-deduction-label').value || 'Other',
    amount: parseFloat(row.querySelector('.extra-deduction-amount').value) || 0
  })).filter(d => d.amount > 0);
}

function sumExtraDeductions() {
  return getExtraDeductions().reduce((sum, d) => sum + d.amount, 0);
}

function calcNetSalary() {
  const basic = parseFloat(document.getElementById('salaryBasic').value) || 0;
  const bonus = parseFloat(document.getElementById('salaryBonus').value) || 0;
  const advance = parseFloat(document.getElementById('salaryAdvance').value) || 0;
  const leave = parseFloat(document.getElementById('salaryLeaveDeduction').value) || 0;
  const late = parseFloat(document.getElementById('salaryLateDeduction').value) || 0;
  const other = parseFloat(document.getElementById('salaryOtherDeduction').value) || 0;
  const extra = sumExtraDeductions();
  const net = basic + bonus - advance - leave - late - other - extra;
  document.getElementById('netSalaryDisplay').textContent = formatCurrency(net);
  return net;
}

function openNewSalary() {
  document.getElementById('salaryForm').reset();
  document.getElementById('salaryMonth').value = new Date().toISOString().slice(0, 7);
  document.getElementById('extraDeductionsBody').innerHTML = '';
  document.getElementById('extraDeductionsTable').style.display = 'none';
  prefillBasicSalary();
  prefillFromLog();
}

document.getElementById('salaryForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const otherFixed = parseFloat(document.getElementById('salaryOtherDeduction').value) || 0;
  const extras = getExtraDeductions();
  const combinedOtherDeduction = otherFixed + extras.reduce((sum, d) => sum + d.amount, 0);

  // Store a full breakdown (fixed "Other" amount + each custom row) so it can be
  // reviewed or printed later, even though the total is what feeds net_salary.
  const breakdown = [];
  if (otherFixed > 0) breakdown.push({ label: 'Other', amount: otherFixed });
  breakdown.push(...extras);

  const payload = {
    employee_id: document.getElementById('salaryEmployee').value,
    month_year: document.getElementById('salaryMonth').value,
    basic_salary: document.getElementById('salaryBasic').value,
    bonus: document.getElementById('salaryBonus').value,
    advance_salary: document.getElementById('salaryAdvance').value,
    leave_deduction: document.getElementById('salaryLeaveDeduction').value,
    late_deduction: document.getElementById('salaryLateDeduction').value,
    other_deduction: combinedOtherDeduction,
    other_deduction_details: JSON.stringify(breakdown),
    remarks: document.getElementById('salaryRemarks').value
  };

  try {
    await api.post('/salaries', payload);
    toast('Salary record saved successfully.');
    bootstrap.Modal.getInstance(document.getElementById('salaryModal')).hide();
    loadSalaries(); loadDueOverview();
  } catch (err) { toast(err.message, 'error'); }
});

async function markAsPaid(id) {
  try {
    await api.put(`/salaries/${id}/pay`, { paid_date: new Date().toISOString().slice(0, 10) });
    toast('Marked as paid.');
    loadSalaries(); loadDueOverview();
  } catch (err) { toast(err.message, 'error'); }
}

async function deleteSalary(id) {
  const confirmed = await confirmDelete();
  if (!confirmed) return;
  try {
    await api.delete(`/salaries/${id}`);
    toast('Salary record deleted.');
    loadSalaries(); loadDueOverview();
  } catch (err) { toast(err.message, 'error'); }
}

async function loadSalaries() {
  const { data } = await api.get('/salaries');
  document.getElementById('salaryBody').innerHTML = data.length
    ? data.map(s => {
        const totalDeductions = Number(s.advance_salary) + Number(s.leave_deduction) + Number(s.late_deduction) + Number(s.other_deduction);
        let breakdown = [];
        try { breakdown = s.other_deduction_details ? JSON.parse(s.other_deduction_details) : []; } catch (e) { breakdown = []; }
        const breakdownAttr = encodeURIComponent(JSON.stringify(breakdown));
        return `
      <tr>
        <td>${s.full_name}</td>
        <td>${s.month_year}</td>
        <td>${formatCurrency(s.basic_salary)}</td>
        <td>${formatCurrency(s.bonus)}</td>
        <td>
          ${formatCurrency(totalDeductions)}
          ${breakdown.length ? `<button type="button" class="btn btn-sm btn-link p-0 ms-1" onclick="showDeductionBreakdown('${breakdownAttr}')" title="View breakdown"><i class="fa-solid fa-circle-info"></i></button>` : ''}
        </td>
        <td class="fw-semibold">${formatCurrency(s.net_salary)}</td>
        <td><span class="badge badge-status-${s.status}">${s.status}</span></td>
        <td>
          ${s.status === 'pending' ? `<button class="btn btn-sm btn-outline-success" onclick="markAsPaid(${s.id})"><i class="fa-solid fa-check"></i></button>` : ''}
          <button class="btn btn-sm btn-outline-danger" onclick="deleteSalary(${s.id})"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`;
      }).join('')
    : '<tr><td colspan="8" class="text-center text-muted">No salary records yet</td></tr>';
}

function showDeductionBreakdown(encodedBreakdown) {
  const breakdown = JSON.parse(decodeURIComponent(encodedBreakdown));
  const rows = breakdown.map(d => `<tr><td>${d.label}</td><td class="text-end">${formatCurrency(d.amount)}</td></tr>`).join('');
  Swal.fire({
    title: 'Deduction Breakdown',
    html: `<table class="table table-sm"><tbody>${rows}</tbody></table>`,
    confirmButtonText: 'Close'
  });
}

// ---------------- Advance & Leave Log ----------------

function openNewTransaction() {
  document.getElementById('transactionForm').reset();
  document.getElementById('txnDate').value = new Date().toISOString().slice(0, 10);
}

document.getElementById('transactionForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    employee_id: document.getElementById('txnEmployee').value,
    transaction_date: document.getElementById('txnDate').value,
    type: document.getElementById('txnType').value,
    amount: document.getElementById('txnAmount').value,
    remarks: document.getElementById('txnRemarks').value
  };

  try {
    await api.post('/salary-transactions', payload);
    toast('Entry recorded successfully.');
    bootstrap.Modal.getInstance(document.getElementById('transactionModal')).hide();
    loadTransactions();
  } catch (err) { toast(err.message, 'error'); }
});

async function deleteTransaction(id) {
  const confirmed = await confirmDelete();
  if (!confirmed) return;
  try {
    await api.delete(`/salary-transactions/${id}`);
    toast('Entry deleted.');
    loadTransactions();
  } catch (err) { toast(err.message, 'error'); }
}

async function loadTransactions() {
  const employeeId = document.getElementById('logFilterEmployee').value;
  const monthYear = document.getElementById('logFilterMonth').value;

  const params = new URLSearchParams();
  if (employeeId) params.append('employee_id', employeeId);
  if (monthYear) params.append('month_year', monthYear);

  const { data } = await api.get(`/salary-transactions?${params}`);
  document.getElementById('transactionBody').innerHTML = data.length
    ? data.map(t => `
      <tr>
        <td>${formatDate(t.transaction_date)}</td>
        <td>${t.full_name}</td>
        <td><span class="badge ${t.type === 'advance' ? 'bg-warning text-dark' : 'bg-info text-dark'}">${t.type === 'advance' ? 'Advance' : 'Leave'}</span></td>
        <td class="text-end">${formatCurrency(t.amount)}</td>
        <td>${t.remarks || '-'}</td>
        <td><button class="btn btn-sm btn-outline-danger" onclick="deleteTransaction(${t.id})"><i class="fa-solid fa-trash"></i></button></td>
      </tr>`).join('')
    : '<tr><td colspan="6" class="text-center text-muted">No entries logged yet</td></tr>';

  const totalAdvance = data.filter(t => t.type === 'advance').reduce((sum, t) => sum + Number(t.amount), 0);
  const totalLeave = data.filter(t => t.type === 'leave').reduce((sum, t) => sum + Number(t.amount), 0);
  document.getElementById('logTotalAdvance').textContent = formatCurrency(totalAdvance);
  document.getElementById('logTotalLeave').textContent = formatCurrency(totalLeave);

  loadDueOverview();
}

// ---------------- Live "This Month's Salary Due" Overview ----------------

async function loadDueOverview() {
  const monthYear = document.getElementById('dueMonthFilter').value;
  if (!monthYear || employeesCache.length === 0) return;

  const activeEmployees = employeesCache.filter(e => e.status === 'active');

  // Pull existing processed salary records for this month (if any) so we can
  // show the finalized amount instead of a live estimate once it's been processed.
  const { data: allSalaries } = await api.get('/salaries');
  const processedThisMonth = allSalaries.filter(s => s.month_year === monthYear);

  const rows = await Promise.all(activeEmployees.map(async (emp) => {
    const processed = processedThisMonth.find(s => s.employee_id === emp.id || s.full_name === emp.full_name);
    if (processed) {
      return { emp, processed, advances: Number(processed.advance_salary), leave: Number(processed.leave_deduction), due: Number(processed.net_salary) };
    }
    const { data: summary } = await api.get(`/salary-transactions/summary?employee_id=${emp.id}&month_year=${monthYear}`);
    const due = Number(emp.basic_salary) - summary.advance - summary.leave;
    return { emp, processed: null, advances: summary.advance, leave: summary.leave, due };
  }));

  document.getElementById('dueOverviewBody').innerHTML = rows.length
    ? rows.map(r => `
      <tr>
        <td>${r.emp.full_name}</td>
        <td class="text-end">${formatCurrency(r.emp.basic_salary)}</td>
        <td class="text-end">${formatCurrency(r.advances)}</td>
        <td class="text-end">${formatCurrency(r.leave)}</td>
        <td class="text-end fw-semibold">${formatCurrency(r.due)}</td>
        <td>${r.processed
          ? `<span class="badge badge-status-${r.processed.status}">${r.processed.status === 'paid' ? 'Paid' : 'Processed - Pending'}</span>`
          : '<span class="badge bg-secondary">Not processed yet</span>'}
        </td>
      </tr>`).join('')
    : '<tr><td colspan="6" class="text-center text-muted">No active employees</td></tr>';
}

document.getElementById('dueMonthFilter').addEventListener('change', loadDueOverview);


loadEmployeesDropdown().then(loadTransactions);
loadSalaries();
document.getElementById('dueMonthFilter').value = new Date().toISOString().slice(0, 7);
