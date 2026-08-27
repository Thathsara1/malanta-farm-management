requireAuth();
renderLayout('reports');

// default to current month
const today = new Date();
document.getElementById('reportFrom').value = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
document.getElementById('reportTo').value = today.toISOString().slice(0, 10);

async function generateReport(format) {
  const type = document.getElementById('reportType').value;
  const dateFrom = document.getElementById('reportFrom').value;
  const dateTo = document.getElementById('reportTo').value;

  if (!dateFrom || !dateTo) return toast('Please select a date range.', 'warning');

  if (format === 'json') {
    try {
      const res = await api.get(`/reports/${type}?dateFrom=${dateFrom}&dateTo=${dateTo}&format=json`);
      renderTable(res.columns, res.data);
    } catch (err) { toast(err.message, 'error'); }
    return;
  }

  // For PDF/Excel: trigger a file download via a fetch + blob (keeps the Authorization header working)
  try {
    const res = await fetch(`/api/reports/${type}?dateFrom=${dateFrom}&dateTo=${dateTo}&format=${format}`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    });
    if (!res.ok) throw new Error('Failed to generate report file.');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}-report.${format === 'excel' ? 'xlsx' : 'pdf'}`;
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderTable(columns, rows) {
  document.getElementById('reportHead').innerHTML = columns.map(c => `<th>${c}</th>`).join('');
  document.getElementById('reportBody').innerHTML = rows.length
    ? rows.map(row => `<tr>${Object.values(row).map(v => `<td>${v ?? '-'}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${columns.length}" class="text-center text-muted">No data found for this period</td></tr>`;
}
