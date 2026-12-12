import nodemailer from 'nodemailer';

const escapeHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Email is sent through Amazon SES over SMTP. Set these in server/.env:
// SMTP_HOST=email-smtp.us-east-1.amazonaws.com, SMTP_PORT=587, SMTP_SECURE=false (STARTTLS),
// SMTP_USER / SMTP_PASS = SES SMTP credentials, EMAIL_FROM = a verified SES identity.
const BRAND = 'AMMAX Records';

// Builds a plain-text copy of the HTML so every email has both parts (HTML-only mail is a spam signal).
const htmlToText = html => String(html || '')
  .replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, '$2: $1')
  .replace(/<\/(p|tr|h[1-6]|div|table)>/gi, '\n')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<\/t[hd]>/gi, '  ')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

// Wraps the message body in a complete HTML document with a short footer.
const layout = (title, body) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head><body style="margin:0;padding:24px;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#222;font-size:14px;line-height:1.5"><div style="max-width:640px;margin:0 auto;background:#fff;padding:24px;border-radius:6px">${body}<p style="margin-top:24px;color:#777;font-size:12px">This is an automatic notification from the ${BRAND} system. You are receiving it because you have an account in ${BRAND}.</p></div></body></html>`;

// Email is sent through Amazon SES over SMTP. Set these in server/.env:
// SMTP_HOST=email-smtp.us-east-1.amazonaws.com, SMTP_PORT=587, SMTP_SECURE=false (STARTTLS),
// SMTP_USER / SMTP_PASS = SES SMTP credentials, EMAIL_FROM = an address on an SES verified domain,
// EMAIL_REPLY_TO = optional address that replies should go to.
export async function sendEmail({ to, subject, html, text }) {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const host = process.env.SMTP_HOST?.trim() || 'email-smtp.us-east-1.amazonaws.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = String(process.env.SMTP_SECURE ?? (port === 465 ? 'true' : 'false')).toLowerCase() === 'true';
  let from = process.env.EMAIL_FROM?.trim();
  const replyTo = process.env.EMAIL_REPLY_TO?.trim() || undefined;
  if (!user || !pass) return { skipped: true, reason: 'SMTP (AWS SES) is not configured' };
  if (!from) return { skipped: true, reason: 'EMAIL_FROM is not set (must be an SES verified identity)' };
  if (!from.includes('<')) from = `"${BRAND}" <${from}>`;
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
  const fullHtml = /<html/i.test(html) ? html : layout(subject, html);
  return transporter.sendMail({ from, to, replyTo, subject, html: fullHtml, text: text || htmlToText(html) });
}

export const checklistChangesEmail = ({ agentName, transaction, changes }) => {
  const appUrl = (process.env.APP_URL || 'https://ammax-reality-record-management.vercel.app').replace(/\/$/, '');
  const rows = changes.map(change => `<tr><td style="padding:8px;border:1px solid #ddd">${escapeHtml(change.documentation)}</td><td style="padding:8px;border:1px solid #ddd">${escapeHtml(change.from)}</td><td style="padding:8px;border:1px solid #ddd"><strong>${escapeHtml(change.to)}</strong></td><td style="padding:8px;border:1px solid #ddd;white-space:pre-wrap">${escapeHtml(change.comments || '—')}</td></tr>`).join('');
  return {
    subject: `Checklist update for ${transaction.address || 'your transaction'}${transaction.dealNumber ? ` (Deal ${transaction.dealNumber})` : ''}`,
    html: `<p>Hello ${escapeHtml(agentName)},</p><p>An administrator updated checklist statuses for <strong>${escapeHtml(transaction.address)}</strong>.</p><table style="border-collapse:collapse"><tr><th style="padding:8px;border:1px solid #ddd">Document</th><th style="padding:8px;border:1px solid #ddd">Previous</th><th style="padding:8px;border:1px solid #ddd">New</th><th style="padding:8px;border:1px solid #ddd">Comments</th></tr>${rows}</table><p><a href="${appUrl}/transactions/${transaction._id}">Open the transaction in AMMAX Records</a></p><p>Thank you,<br>AMMAX Records</p>`
  };
};

export const dailyReminderEmail = ({ agentName, items }) => {
  const appUrl = (process.env.APP_URL || 'https://ammax-reality-record-management.vercel.app').replace(/\/$/, '');
  const rows = items.map(item => `<tr><td style="padding:8px;border:1px solid #ddd">${escapeHtml(item.address)}</td><td style="padding:8px;border:1px solid #ddd">${escapeHtml(item.documentation)}</td><td style="padding:8px;border:1px solid #ddd"><strong>${escapeHtml(item.status)}</strong></td><td style="padding:8px;border:1px solid #ddd;white-space:pre-wrap">${escapeHtml(item.comments || '—')}</td><td style="padding:8px;border:1px solid #ddd"><a href="${appUrl}/transactions/${item.transactionId}">Open</a></td></tr>`).join('');
  return { subject: `Checklist reminder: ${items.length} pending item${items.length === 1 ? '' : 's'}`, html: `<p>Hello ${escapeHtml(agentName)},</p><p>The following checklist items still require attention:</p><table style="border-collapse:collapse"><tr><th style="padding:8px;border:1px solid #ddd">Transaction</th><th style="padding:8px;border:1px solid #ddd">Document</th><th style="padding:8px;border:1px solid #ddd">Status</th><th style="padding:8px;border:1px solid #ddd">Comments</th><th style="padding:8px;border:1px solid #ddd">Link</th></tr>${rows}</table><p>Please open each transaction to update these items.</p><p>Thank you,<br>AMMAX Records</p>` };
};

export const newTransactionAdminEmail = ({ agentName, transaction }) => {
  const appUrl = (process.env.APP_URL || 'https://ammax-reality-record-management.vercel.app').replace(/\/$/, '');
  const salePrice = transaction.salePrice ? `$${Number(transaction.salePrice).toLocaleString('en-CA', { minimumFractionDigits: 2 })}` : '—';
  return {
    subject: `New transaction from ${agentName}${transaction.dealNumber ? ` (Deal ${transaction.dealNumber})` : ''}`,
    html: `<p>Hello Administrator,</p><p><strong>${escapeHtml(agentName)}</strong> created a new transaction.</p><table style="border-collapse:collapse"><tr><th style="padding:8px;border:1px solid #ddd;text-align:left">Deal Number</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(transaction.dealNumber || '—')}</td></tr><tr><th style="padding:8px;border:1px solid #ddd;text-align:left">Address</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(transaction.address || '—')}</td></tr><tr><th style="padding:8px;border:1px solid #ddd;text-align:left">Buyer</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(transaction.buyer || '—')}</td></tr><tr><th style="padding:8px;border:1px solid #ddd;text-align:left">Sale Price</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(salePrice)}</td></tr><tr><th style="padding:8px;border:1px solid #ddd;text-align:left">Type</th><td style="padding:8px;border:1px solid #ddd">${escapeHtml(transaction.type || '—')}</td></tr></table><p><a href="${appUrl}/transactions/${transaction._id}">Review the transaction in AMMAX Records</a></p><p>Thank you,<br>AMMAX Records</p>`
  };
};
