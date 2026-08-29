const CONTACT_TO_EMAIL = process.env.CONTACT_TO_EMAIL || 'nasrollahinegar00@gmail.com';
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'Negar Skin Studio <onboarding@resend.dev>';

function escapeHtml(value = '') {
  return String(value).replace(/[&<>'"]/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[c]));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing RESEND_API_KEY environment variable.' });
  }

  let data = req.body || {};
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch (_) { data = {}; }
  }

  const ignored = new Set(['_subject', '_formName']);
  const rows = Object.entries(data)
    .filter(([key, value]) => !ignored.has(key) && value !== undefined && value !== null && String(value).trim() !== '')
    .map(([key, value]) => `<tr><td style="padding:10px 12px;border-bottom:1px solid #eee;font-weight:600;color:#633b2c;vertical-align:top;">${escapeHtml(key)}</td><td style="padding:10px 12px;border-bottom:1px solid #eee;color:#101011;white-space:pre-wrap;">${escapeHtml(value)}</td></tr>`)
    .join('');

  const subjectName = data.Name || data.name || data.Email || data.email || 'Website Lead';
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.5;color:#101011;">
      <h2 style="color:#633b2c;margin:0 0 12px;">New Negar Skin Studio Contact</h2>
      <table style="border-collapse:collapse;width:100%;max-width:680px;background:#fffdf9;border:1px solid #eee;border-radius:12px;overflow:hidden;">
        ${rows || '<tr><td style="padding:12px;">No fields submitted.</td></tr>'}
      </table>
    </div>`;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to: CONTACT_TO_EMAIL,
      subject: `New website contact: ${subjectName}`,
      html
    })
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    return res.status(502).json({ error: 'Email provider error', details: result });
  }

  return res.status(200).json({ ok: true });
};
