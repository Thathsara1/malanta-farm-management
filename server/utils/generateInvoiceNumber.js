/**
 * Generates the next sequential invoice number, e.g. INV-0001, INV-0002...
 */
const db = require('../config/db');

async function generateInvoiceNumber() {
  const [rows] = await db.query(
    `SELECT invoice_number FROM deliveries ORDER BY id DESC LIMIT 1`
  );

  if (rows.length === 0) {
    return 'INV-0001';
  }

  const lastNumber = parseInt(rows[0].invoice_number.split('-')[1], 10);
  const nextNumber = lastNumber + 1;
  return `INV-${String(nextNumber).padStart(4, '0')}`;
}

module.exports = generateInvoiceNumber;
