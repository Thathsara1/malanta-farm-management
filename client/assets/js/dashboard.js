requireAuth();
renderLayout('dashboard');

const kpiConfig = [
  { key: 'todaySales', label: "Today's Sales", icon: 'fa-sack-dollar', color: '#d97706', money: true },
  { key: 'todayExpenses', label: "Today's Expenses", icon: 'fa-receipt', color: '#dc2626', money: true },
  { key: 'todayProfit', label: "Today's Profit", icon: 'fa-chart-line', color: '#16a34a', money: true },
  { key: 'weeklySales', label: 'Weekly Sales', icon: 'fa-calendar-week', color: '#2563eb', money: true },
  { key: 'monthlySales', label: 'Monthly Sales', icon: 'fa-calendar-days', color: '#7c3aed', money: true },
  { key: 'yearlySales', label: 'Yearly Sales', icon: 'fa-calendar', color: '#0891b2', money: true },
  { key: 'totalChickenSoldKg', label: 'Chicken Sold (Kg)', icon: 'fa-drumstick-bite', color: '#ca8a04', money: false },
  { key: 'totalDeliveries', label: 'Total Deliveries', icon: 'fa-truck', color: '#4338ca', money: false },
  { key: 'outstandingCustomerBalance', label: 'Outstanding Balance', icon: 'fa-hand-holding-dollar', color: '#e11d48', money: true },
  { key: 'salaryDue', label: 'Salary Due', icon: 'fa-money-check-dollar', color: '#059669', money: true }
];

async function loadDashboard() {
  try {
    const { data } = await api.get('/dashboard/summary');
    renderKPIs(data);
    renderTables(data);
    await renderCharts();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderKPIs(data) {
  const row = document.getElementById('kpiRow');
  row.innerHTML = kpiConfig.map(cfg => `
    <div class="col-6 col-md-4 col-xl-3">
      <div class="card kpi-card p-3 h-100">
        <div class="d-flex align-items-center gap-3">
          <div class="kpi-icon" style="background:${cfg.color}22; color:${cfg.color};">
            <i class="fa-solid ${cfg.icon}"></i>
          </div>
          <div>
            <div class="text-muted small">${cfg.label}</div>
            <div class="fw-bold fs-5">${cfg.money ? formatCurrency(data[cfg.key]) : Number(data[cfg.key] || 0).toLocaleString()}</div>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

function renderTables(data) {
  document.getElementById('recentDeliveriesBody').innerHTML = data.recentDeliveries.length
    ? data.recentDeliveries.map(d => `
        <tr>
          <td>${d.invoice_number}</td>
          <td>${d.shop_name}</td>
          <td>${formatDate(d.delivery_date)}</td>
          <td class="text-end">${formatCurrency(d.grand_total)}</td>
        </tr>`).join('')
    : '<tr><td colspan="4" class="text-center text-muted">No deliveries yet</td></tr>';

  document.getElementById('topCustomersBody').innerHTML = data.topCustomers.length
    ? data.topCustomers.map(c => `
        <tr><td>${c.shop_name}</td><td class="text-end">${formatCurrency(c.total_purchases)}</td></tr>`).join('')
    : '<tr><td colspan="2" class="text-center text-muted">No data yet</td></tr>';

  document.getElementById('recentExpensesBody').innerHTML = data.recentExpenses.length
    ? data.recentExpenses.map(e => `
        <tr><td>${formatDate(e.expense_date)}</td><td>${e.category}</td><td class="text-end">${formatCurrency(e.amount)}</td></tr>`).join('')
    : '<tr><td colspan="3" class="text-center text-muted">No expenses yet</td></tr>';

  document.getElementById('upcomingSalaryBody').innerHTML = data.upcomingSalaries.length
    ? data.upcomingSalaries.map(s => `
        <tr><td>${s.full_name}</td><td>${s.job_position || '-'}</td><td>${s.salary_date}</td><td class="text-end">${formatCurrency(s.basic_salary)}</td></tr>`).join('')
    : '<tr><td colspan="4" class="text-center text-muted">No employees yet</td></tr>';
}

async function renderCharts() {
  const daily = await api.get('/dashboard/charts?type=daily');
  new Chart(document.getElementById('dailySalesChart'), {
    type: 'line',
    data: {
      labels: daily.data.map(r => formatDate(r.delivery_date)),
      datasets: [{ label: 'Sales', data: daily.data.map(r => r.total), borderColor: '#d97706', backgroundColor: '#d9770633', tension: 0.35, fill: true }]
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
  });

  const expense = await api.get('/dashboard/charts?type=expense');
  new Chart(document.getElementById('expenseChart'), {
    type: 'doughnut',
    data: {
      labels: expense.data.map(r => r.category),
      datasets: [{ data: expense.data.map(r => r.total), backgroundColor: ['#d97706','#16a34a','#2563eb','#dc2626','#7c3aed','#0891b2','#ca8a04','#4338ca'] }]
    }
  });

  const monthly = await api.get('/dashboard/charts?type=monthly');
  new Chart(document.getElementById('monthlySalesChart'), {
    type: 'bar',
    data: {
      labels: monthly.data.map(r => r.month),
      datasets: [{ label: 'Sales', data: monthly.data.map(r => r.total), backgroundColor: '#16a34a' }]
    },
    options: { plugins: { legend: { display: false } } }
  });

  const chicken = await api.get('/dashboard/charts?type=chicken');
  new Chart(document.getElementById('chickenTypeChart'), {
    type: 'bar',
    data: {
      labels: chicken.data.map(r => r.chicken_type),
      datasets: [{ label: 'Kg Sold', data: chicken.data.map(r => r.total_kg), backgroundColor: '#d97706' }]
    },
    options: { indexAxis: 'y', plugins: { legend: { display: false } } }
  });
}

loadDashboard();
