const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const DeliveryModel = require('../models/deliveryModel');
const ExpenseModel = require('../models/expenseModel');
const SettingsModel = require('../models/settingsModel');
const db = require('../config/db');

// Shared helper: pull report rows based on type + date range
async function getReportRows(type, dateFrom, dateTo) {
  switch (type) {
    case 'sales': {
      const [rows] = await db.query(
        `SELECT d.invoice_number, d.delivery_date, s.shop_name, d.payment_method, d.grand_total, d.paid_amount, d.balance
         FROM deliveries d JOIN shops s ON s.id = d.shop_id
         WHERE d.delivery_date BETWEEN ? AND ? ORDER BY d.delivery_date`,
        [dateFrom, dateTo]
      );
      return { columns: ['Invoice', 'Date', 'Shop', 'Payment Method', 'Total', 'Paid', 'Balance'], rows };
    }
    case 'expense': {
      const [rows] = await db.query(
        `SELECT expense_date, category, description, amount, paid_to FROM expenses
         WHERE expense_date BETWEEN ? AND ? ORDER BY expense_date`,
        [dateFrom, dateTo]
      );
      return { columns: ['Date', 'Category', 'Description', 'Amount', 'Paid To'], rows };
    }
    case 'salary': {
      const [rows] = await db.query(
        `SELECT e.full_name, sh.month_year, sh.basic_salary, sh.net_salary, sh.status
         FROM salary_history sh JOIN employees e ON e.id = sh.employee_id
         WHERE sh.month_year BETWEEN ? AND ? ORDER BY sh.month_year`,
        [dateFrom, dateTo]
      );
      return { columns: ['Employee', 'Month', 'Basic Salary', 'Net Salary', 'Status'], rows };
    }
    case 'outstanding': {
      const [rows] = await db.query(
        `SELECT shop_name, owner_name, phone, current_balance FROM shops WHERE current_balance > 0 ORDER BY current_balance DESC`
      );
      return { columns: ['Shop', 'Owner', 'Phone', 'Outstanding Balance'], rows };
    }
    case 'profit': {
      const salesTotal = (await DeliveryModel.getStatsBetween(dateFrom, dateTo)).total_sales;
      const expenseTotal = await ExpenseModel.getTotalBetween(dateFrom, dateTo);
      return {
        columns: ['Metric', 'Amount'],
        rows: [
          { Metric: 'Total Sales', Amount: salesTotal },
          { Metric: 'Total Expenses', Amount: expenseTotal },
          { Metric: 'Net Profit', Amount: salesTotal - expenseTotal }
        ]
      };
    }
    case 'commission': {
      const settings = await SettingsModel.get();
      const rate = Number(settings?.commission_rate || 0.25);

      const [weightRows] = await db.query(
        `SELECT d.delivery_date AS date, COALESCE(SUM(di.weight_kg),0) AS total_weight
         FROM deliveries d JOIN delivery_items di ON di.delivery_id = d.id
         WHERE d.delivery_date BETWEEN ? AND ? GROUP BY d.delivery_date`,
        [dateFrom, dateTo]
      );
      const [fuelRows] = await db.query(
        `SELECT expense_date AS date, COALESCE(SUM(amount),0) AS fuel FROM expenses
         WHERE category = 'Fuel' AND expense_date BETWEEN ? AND ? GROUP BY expense_date`,
        [dateFrom, dateTo]
      );
      const [helperRows] = await db.query(
        `SELECT expense_date AS date, COALESCE(SUM(amount),0) AS helper FROM expenses
         WHERE category = 'Helper Payment' AND expense_date BETWEEN ? AND ? GROUP BY expense_date`,
        [dateFrom, dateTo]
      );

      // Merge all three per-day sources (a date might have weight but no fuel logged, etc.)
      const byDate = {};
      const ensure = (date) => byDate[date] || (byDate[date] = { date, weight: 0, fuel: 0, helper: 0 });
      weightRows.forEach(r => { ensure(r.date).weight = Number(r.total_weight); });
      fuelRows.forEach(r => { ensure(r.date).fuel = Number(r.fuel); });
      helperRows.forEach(r => { ensure(r.date).helper = Number(r.helper); });

      const rows = Object.values(byDate)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .map(r => {
          const commission = r.weight * rate;
          return {
            Date: r.date,
            'Weight (Kg)': r.weight,
            'Rate (Rs/Kg)': rate,
            Commission: commission.toFixed(2),
            'Fuel Cost': r.fuel.toFixed(2),
            'Helper Payment': r.helper.toFixed(2),
            'Total (Commission+Fuel+Helper)': (commission + r.fuel + r.helper).toFixed(2)
          };
        });

      return {
        columns: ['Date', 'Weight (Kg)', 'Rate (Rs/Kg)', 'Commission', 'Fuel Cost', 'Helper Payment', 'Total (Commission+Fuel+Helper)'],
        rows
      };
    }
    default:
      throw Object.assign(new Error('Unknown report type.'), { statusCode: 400 });
  }
}

// GET /api/reports/:type?dateFrom=&dateTo=&format=json|pdf|excel
exports.generateReport = async (req, res, next) => {
  try {
    const { type } = req.params;
    const { dateFrom, dateTo, format = 'json' } = req.query;

    if (!dateFrom || !dateTo) {
      return res.status(400).json({ success: false, message: 'dateFrom and dateTo query parameters are required.' });
    }

    const { columns, rows } = await getReportRows(type, dateFrom, dateTo);

    if (format === 'json') {
      return res.json({ success: true, type, dateFrom, dateTo, columns, data: rows });
    }

    if (format === 'excel') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet(type);
      sheet.addRow(columns);
      sheet.getRow(1).font = { bold: true };
      rows.forEach((row) => sheet.addRow(Object.values(row)));
      sheet.columns.forEach((col) => { col.width = 20; });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.xlsx`);
      await workbook.xlsx.write(res);
      return res.end();
    }

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.pdf`);
      doc.pipe(res);

      doc.fontSize(18).text(`Malanta Farm - ${type.toUpperCase()} Report`, { align: 'center' });
      doc.fontSize(10).text(`Period: ${dateFrom} to ${dateTo}`, { align: 'center' });
      doc.moveDown(1.5);

      const colWidth = 500 / columns.length;
      let y = doc.y;

      doc.fontSize(10).font('Helvetica-Bold');
      columns.forEach((col, i) => doc.text(col, 40 + i * colWidth, y, { width: colWidth }));
      doc.moveDown();
      doc.font('Helvetica');

      rows.forEach((row) => {
        y = doc.y;
        Object.values(row).forEach((val, i) => {
          doc.text(String(val ?? ''), 40 + i * colWidth, y, { width: colWidth });
        });
        doc.moveDown();
        if (doc.y > 750) doc.addPage();
      });

      doc.end();
      return;
    }

    res.status(400).json({ success: false, message: 'Invalid format. Use json, pdf, or excel.' });
  } catch (err) { next(err); }
};
