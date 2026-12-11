import nodemailer from 'nodemailer';

const escapeHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Email is sent through Amazon SES over SMTP. Set these in server/.env:
// SMTP_HOST=email-smtp.us-east-1.amazonaws.com, SMTP_PORT=587, SMTP_SECURE=false (STARTTLS),
// SMTP_USER / SMTP_PASS = SES SMTP credentials, EMAIL_FROM = a verified SES identity.
export async function sendEmail({ to, subject, html }) {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const host = process.env.SMTP_HOST?.trim() || 'email-smtp.us-east-1.amazonaws.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = String(process.env.SMTP_SECURE ?? (port === 465 ? 'true' : 'false')).toLowerCase() === 'true';
  const from = process.env.EMAIL_FROM?.trim();
  if (!user || !pass) return { skipped: true, reason: 'SMTP (AWS SES) is not configured' };
  if (!from) return { skipped: true, reason: 'EMAIL_FROM is not set (must be an SES verified identity)' };
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000
  });
  return transporter.sendMail({ from, to, subject, html });
}

export const checklistChangesEmail = ({ agentName, transaction, changes }) => {
  const appUrl = (process.env.APP_URL || 'https://ammax-reality-record-management.vercel.app').replace(/\/$/, '');
  const rows = changes.map(change => `<tr><td style="padding:8px;border:1px solid #ddd">${escapeHtml(change.documentation)}</td><td style="padding:8px;border:1px solid #ddd">${escapeHtml(change.from)}</td><td style="padding:8px;border:1px solid #ddd"><strong>${escapeHtml(change.to)}</strong></td><td style="padding:8px;border:1px solid #ddd;white-space:pre-wrap">${escapeHtml(change.comments || '—')}</td></tr>`).join('');
  return {
    subject: `Checklist updated — Deal ${transaction.dealNumber || ''}`,
    html: `<p>Hello ${escapeHtml(agentName)},</p><p>An administrator updated checklist statuses for <strong>${escapeHtml(transaction.address)}</strong>.</p><table style="border-collapse:collapse"><tr><th style="padding:8px;border:1px solid #ddd">Document</th><th style="padding:8px;border:1px solid #ddd">Previous</th><th style="padding:8px;border:1px solid #ddd">New</th><th style="padding:8px;border:1px solid #ddd">Comments</th></tr>${rows}</table><p><a href="${appUrl}/transactions/${transaction._id}">Open transaction</a></p>`
  };
};

export const dailyReminderEmail = ({ agentName, items }) => {
  const appUrl = (process.env.APP_URL || 'https://ammax-reality-record-management.vercel.app').replace(/\/$/, '');
  const rows = items.map(item => `<tr><td style="padding:8px;border:1px solid #ddd">${escapeHtml(item.address)}</td><td style="padding:8px;border:1px solid #ddd">${escapeHtml(item.documentation)}</td><td style="padding:8px;border:1px solid #ddd"><strong>${escapeHtml(item.status)}</strong></td><td style="padding:8px;border:1px solid #ddd;white-space:pre-wrap">${escapeHtml(item.comments || '—')}</td><td style="padding:8px;border:1px solid #ddd"><a href="${appUrl}/transactions/${item.transactionId}">Open</a></td></tr>`).join('');
  return { subject: 'AMMAX daily checklist reminders', html: `<p>Hello ${escapeHtml(agentName)},</p><p>The following checklist items still require attention:</p><table style="border-collapse:collapse"><tr><th style="padding:8px;border:1px solid #ddd">Transaction</th><th style="padding:8px;border:1px solid #ddd">Document</th><th style="padding:8px;border:1px solid #ddd">Status</th><th style="padding:8px;border:1px solid #ddd">Comments</th><th style="padding:8px;border:1px solid #ddd">Link</th></tr>${rows}</table>` };
};

export const newTransactionAdminEmail = ({ agentName, transaction }) => {
  const appUrl = (process.env.APP_URL || 'https://ammax-reality-record-management.vercel.app').replace(/\/$/, '');
  const salePrice = transaction.salePrice ? `$${Number(transaction.salePrice).toLocaleString('en-CA', { minimumFractionDigits: 2 })}` : '—';
  return {
    subject: `New transaction created — Deal ${transaction.dealNumber || ''}`,
    html: `<p>Hello Administrator,</p><p><strong>${escapeHtml(agentName)}</strong> created a new transaction.</p><table style="border-collapse:collapse"><tr><th style="padding:8px;border:1px solid #ddd;text-align:left">Deal Number</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(transaction.dealNumber || '—')}</td></tr><tr><th style="padding:8px;border:1px solid #ddd;text-align:left">Address</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(transaction.address || '—')}</td></tr><tr><th style="padding:8px;border:1px solid #ddd;text-align:left">Buyer</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(transaction.buyer || '—')}</td></tr><tr><th style="padding:8px;border:1px solid #ddd;text-align:left">Sale Price</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(salePrice)}</td></tr><tr><th style="padding:8px;border:1px solid #ddd;text-align:left">Type</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(transaction.type || '—')}</td></tr></table><p><a href="${appUrl}/transactions/${transaction._id}">Review transaction</a></p>`
  };
};
