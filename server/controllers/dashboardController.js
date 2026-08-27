const DeliveryModel = require('../models/deliveryModel');
const ExpenseModel = require('../models/expenseModel');
const ShopModel = require('../models/shopModel');
const SalaryModel = require('../models/salaryModel');
const db = require('../config/db');

function formatDate(d) {
  return d.toISOString().slice(0, 10);
}

exports.getSummary = async (req, res, next) => {
  try {
    const today = new Date();
    const todayStr = formatDate(today);

    const weekStart = new Date(today); weekStart.setDate(today.getDate() - 7);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const yearStart = new Date(today.getFullYear(), 0, 1);

    const [todayStats, weekStats, monthStats, yearStats, todayExpenses, kgSold, outstanding] = await Promise.all([
      DeliveryModel.getStatsBetween(todayStr, todayStr),
      DeliveryModel.getStatsBetween(formatDate(weekStart), todayStr),
      DeliveryModel.getStatsBetween(formatDate(monthStart), todayStr),
      DeliveryModel.getStatsBetween(formatDate(yearStart), todayStr),
      ExpenseModel.getTotalBetween(todayStr, todayStr),
      DeliveryModel.totalKgSoldBetween(formatDate(monthStart), todayStr),
      db.query(`SELECT COALESCE(SUM(current_balance),0) AS total FROM shops`)
    ]);

    const currentMonthYear = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const salaryDue = await SalaryModel.getTotalDueForMonth(currentMonthYear);
    const upcomingSalaries = await SalaryModel.getUpcomingSalaryDates();
    const topCustomers = await ShopModel.topCustomers(5);
    const topChickenType = await DeliveryModel.topChickenType(5);

    const [recentDeliveries] = await db.query(
      `SELECT d.id, d.invoice_number, d.delivery_date, d.grand_total, s.shop_name
       FROM deliveries d JOIN shops s ON s.id = d.shop_id ORDER BY d.id DESC LIMIT 5`
    );
    const [recentExpenses] = await db.query(
      `SELECT id, expense_date, category, amount FROM expenses ORDER BY id DESC LIMIT 5`
    );
    const [recentPayments] = await db.query(
      `SELECT p.id, p.payment_date, p.amount, p.method, s.shop_name
       FROM payments p JOIN shops s ON s.id = p.shop_id ORDER BY p.id DESC LIMIT 5`
    );

    res.json({
      success: true,
      data: {
        todaySales: todayStats.total_sales,
        todayExpenses,
        todayProfit: todayStats.total_sales - todayExpenses,
        weeklySales: weekStats.total_sales,
        monthlySales: monthStats.total_sales,
        yearlySales: yearStats.total_sales,
        totalChickenSoldKg: kgSold,
        totalDeliveries: monthStats.total_deliveries,
        outstandingCustomerBalance: outstanding[0][0].total,
        salaryDue,
        upcomingSalaries,
        recentDeliveries,
        recentExpenses,
        recentPayments,
        topCustomers,
        topChickenType
      }
    });
  } catch (err) { next(err); }
};

// GET /api/dashboard/charts?type=daily|monthly|expense|chicken
exports.getChartData = async (req, res, next) => {
  try {
    const { type } = req.query;

    if (type === 'daily') {
      const data = await DeliveryModel.salesChartData(30);
      return res.json({ success: true, data });
    }

    if (type === 'monthly') {
      const [rows] = await db.query(
        `SELECT DATE_FORMAT(delivery_date, '%Y-%m') AS month, SUM(grand_total) AS total
         FROM deliveries GROUP BY month ORDER BY month ASC LIMIT 12`
      );
      return res.json({ success: true, data: rows });
    }

    if (type === 'expense') {
      const today = new Date();
      const monthStart = formatDate(new Date(today.getFullYear(), today.getMonth(), 1));
      const data = await ExpenseModel.getByCategoryBetween(monthStart, formatDate(today));
      return res.json({ success: true, data });
    }

    if (type === 'chicken') {
      const data = await DeliveryModel.topChickenType(10);
      return res.json({ success: true, data });
    }

    if (type === 'fuel') {
      const [rows] = await db.query(
        `SELECT expense_date, SUM(amount) AS total FROM expenses
         WHERE category = 'Fuel' AND expense_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         GROUP BY expense_date ORDER BY expense_date ASC`
      );
      return res.json({ success: true, data: rows });
    }

    res.status(400).json({ success: false, message: 'Invalid chart type. Use daily, monthly, expense, chicken, or fuel.' });
  } catch (err) { next(err); }
};
