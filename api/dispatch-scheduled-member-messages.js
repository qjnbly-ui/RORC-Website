const SUPABASE_URL = (process.env.SUPABASE_URL || "https://aedvuofiodtsgijcxyqx.supabase.co").replace(/\/+$/, "");
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER || "+15416526065";
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL || "RORC App <no-reply@ruthobenchainrc.com>";
const { announcementMessageToPlainText, renderAnnouncementMessageHtml } = require("./_announcement-formatting");
const { optedOutPhoneSet } = require("./_rorc-sms");
const { sendResendBatchEmails } = require("./_resend");
const { requireCronAuthorization } = require("./_automation-security");

module.exports = async (req, res) => {
  if (!["GET", "POST"].includes(req.method)) {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  if (!SERVICE_ROLE_KEY) {
    return res.status(500).json({ success: false, error: "Service role key is not configured" });
  }

  if (!requireCronAuthorization(req, res)) return;

  try {
    const results = [];
    for (let count = 0; count < 20; count += 1) {
      const job = await claimScheduledMessage();
      if (!job) break;
      results.push(await dispatchScheduledMessage(job));
    }

    return res.status(200).json({
      success: true,
      processed: results.length,
      results
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server error" });
  }
};

async function dispatchScheduledMessage(job) {
  const jobId = job?.id;
  const dispatchId = String(job?.dispatch_id || jobId || "").trim();
  const channels = job?.channels || {};
  const memberIds = Array.isArray(job?.member_ids) ? job.member_ids.map((id) => String(id || "").trim()).filter(Boolean) : [];
  const plainMessage = announcementMessageToPlainText(job?.message);

  try {
    const members = await loadMembers(memberIds);
    const sendText = Boolean(channels.text);
    const sendEmail = Boolean(channels.email);
    const sendInApp = Boolean(channels.inApp);
    const selectedPhones = [...new Set(members.map((member) => normalizePhone(member.phone_number)).filter(Boolean))];
    const optedOutPhones = sendText ? await optedOutPhoneSet(selectedPhones) : new Set();
    const uniquePhones = selectedPhones.filter((phone) => !optedOutPhones.has(phone));
    const skippedOptOutCount = members.filter((member) => optedOutPhones.has(normalizePhone(member.phone_number))).length;
    const emailMembers = members.filter((member) => member.announcement_email_enabled !== false);
    const emailRecipients = collectEmailRecipients(emailMembers);

    let sentTextCount = 0;
    let sentEmailCount = 0;
    let sentInAppCount = 0;
    const errors = [];
    if (sendEmail && emailMembers.length < members.length) {
      errors.push(`Skipped ${members.length - emailMembers.length} unsubscribed email recipient(s).`);
    }
    if (skippedOptOutCount) {
      errors.push(`Skipped ${skippedOptOutCount} opted-out ${skippedOptOutCount === 1 ? "member" : "members"} from text delivery.`);
    }

    if (sendText) {
      if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
        errors.push("Twilio credentials are not configured.");
      } else if (!uniquePhones.length) {
        if (!selectedPhones.length) errors.push("No selected members have phone numbers.");
      } else {
        for (const phone of uniquePhones) {
          try {
            await sendTwilioText(phone, buildTextMessageBody(job.title, job.message));
            sentTextCount += 1;
          } catch (error) {
            errors.push(`SMS to ${phone} failed: ${error.message}`);
          }
        }
      }
    }

    if (sendEmail) {
      if (!RESEND_API_KEY) {
        errors.push("Resend API key is not configured.");
      } else if (!emailRecipients.valid.length) {
        if (emailRecipients.invalid.length) {
          errors.push(`Skipped invalid email ${emailRecipients.invalid.length === 1 ? "address" : "addresses"} for ${formatInvalidEmailMembers(emailRecipients.invalid)}.`);
        }
        errors.push("No selected members have valid email addresses.");
      } else {
        if (emailRecipients.invalid.length) {
          errors.push(`Skipped invalid email ${emailRecipients.invalid.length === 1 ? "address" : "addresses"} for ${formatInvalidEmailMembers(emailRecipients.invalid)}.`);
        }
        try {
          const result = await sendResendBatchEmails({
            apiKey: RESEND_API_KEY,
            emails: buildScheduledMessageEmails(emailRecipients.valid, job.title, job.message),
            idempotencyKeyPrefix: `scheduled-message-${dispatchId || jobId}`
          });
          sentEmailCount += result.sentCount;
        } catch (error) {
          errors.push(`Email batch failed: ${error.message}`);
        }
      }
    }

    try {
      await createMessageHistoryRows({
        memberIds: members.map((member) => member.id),
        title: job.title,
        message: plainMessage,
        createdByMemberId: job.created_by_member_id,
        channels: {
          text: sendText,
          email: sendEmail,
          inApp: sendInApp,
          dispatchHistory: true,
          dispatchId,
          recipientCount: members.length,
          sentTextCount,
          sentEmailCount,
          sentInAppCount: sendInApp ? members.length : 0,
          skippedOptOutCount,
          scheduledMessageId: jobId,
          scheduledFor: job.scheduled_for,
          scheduleLabel: job.schedule_label || "",
          rentalRequestId: job.rental_request_id || "",
          source: job.rental_request_id ? "rental" : "",
          errorMessages: errors
        }
      });
      if (sendInApp) sentInAppCount = members.length;
    } catch (error) {
      errors.push(sendInApp
        ? `In-app notifications failed: ${error.message}`
        : `Message history failed: ${error.message}`);
    }

    const delivered = sentTextCount + sentEmailCount + sentInAppCount;
    const fullySkippedByTextPreference = sendText
      && selectedPhones.length > 0
      && uniquePhones.length === 0
      && skippedOptOutCount > 0
      && !sendEmail
      && !sendInApp;
    const emailOnlySkipped = sendEmail && !sendText && !sendInApp && members.length > 0 && !emailMembers.length;
    const status = delivered > 0 || emailOnlySkipped || fullySkippedByTextPreference || !errors.length ? "sent" : "failed";
    await updateScheduledJob(jobId, {
      status,
      sent_at: status === "sent" ? new Date().toISOString() : null,
      last_error: errors.join("; ") || null
    });

    return {
      id: jobId,
      status,
      sentTextCount,
      sentEmailCount,
      sentInAppCount,
      skippedOptOutCount,
      warnings: errors
    };
  } catch (error) {
    await updateScheduledJob(jobId, {
      status: "failed",
      last_error: error.message || "Scheduled dispatch failed"
    }).catch(() => {});
    return {
      id: jobId,
      status: "failed",
      error: error.message || "Scheduled dispatch failed"
    };
  }
}

async function claimScheduledMessage() {
  const rows = await supabaseRest("rpc/claim_scheduled_member_message", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}"
  });
  if (!Array.isArray(rows)) throw new Error("Scheduled-message claim returned an invalid response.");
  return rows[0] || null;
}

async function updateScheduledJob(id, patch) {
  if (!id) return;
  const response = await fetch(`${SUPABASE_URL}/rest/v1/scheduled_member_messages?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(patch)
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Could not update scheduled message: ${response.status} ${text}`);
  }
}

async function loadMembers(memberIds) {
  const idList = memberIds
    .map((id) => id.replace(/[^a-zA-Z0-9-_]/g, ""))
    .filter(Boolean)
    .join(",");
  if (!idList) return [];

  return supabaseRest(`account_members?select=id,member_name,phone_number,email_address,announcement_email_enabled&id=in.(${idList})`);
}

function collectEmailRecipients(members) {
  const valid = [];
  const seen = new Set();
  const invalid = [];

  for (const member of members || []) {
    const rawEmail = String(member?.email_address || "").trim();
    if (!rawEmail) continue;

    const email = rawEmail.toLowerCase();
    if (!isValidEmailAddress(email)) {
      invalid.push({
        name: String(member?.member_name || "Unknown member").trim() || "Unknown member",
        email: rawEmail
      });
      continue;
    }

    if (!seen.has(email)) {
      seen.add(email);
      valid.push(email);
    }
  }

  return { valid, invalid };
}

function isValidEmailAddress(value) {
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(String(value || ""));
}

function formatInvalidEmailMembers(invalidRecipients) {
  return invalidRecipients
    .slice(0, 5)
    .map((recipient) => `${recipient.name} (${recipient.email})`)
    .join(", ")
    + (invalidRecipients.length > 5 ? `, and ${invalidRecipients.length - 5} more` : "");
}

async function sendTwilioText(to, body) {
  const auth = Buffer
    .from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`)
    .toString("base64");

  const params = new URLSearchParams({
    To: to,
    From: TWILIO_FROM_NUMBER,
    Body: body
  });

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params.toString()
    }
  );

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result?.message || "Twilio request failed.");
  }
}

function buildTextMessageBody(title, message) {
  const body = announcementMessageToPlainText(message);
  return body || String(title || "").trim();
}

function buildScheduledMessageEmails(recipients, subject, message) {
  const safeSubject = escapeHtml(subject);
  const html = buildEmailTemplate({
    title: safeSubject,
    bodyHtml: renderAnnouncementMessageHtml(message)
  });
  return (recipients || []).map((to) => ({
      from: RESEND_FROM_EMAIL,
      to: [to],
      subject,
      text: announcementMessageToPlainText(message),
      html
  }));
}

async function createMessageHistoryRows({
  memberIds,
  title,
  message,
  createdByMemberId,
  channels
}) {
  const payload = memberIds.map((memberId) => ({
    recipient_member_id: memberId,
    title,
    message,
    created_by_member_id: createdByMemberId || null,
    channels: channels || {}
  }));

  const response = await fetch(`${SUPABASE_URL}/rest/v1/member_notifications`, {
    method: "POST",
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Could not create notifications: ${response.status} ${text}`);
  }
}

function buildEmailTemplate({ title, bodyHtml }) {
  return `
    <div style="font-family:Arial,sans-serif;background:#111;color:#f5f5f5;padding:28px;line-height:1.55;text-align:center;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#1b1b1b;border:1px solid #333;border-radius:14px;overflow:hidden;text-align:center;">
        <tr>
          <td style="padding:28px 28px 16px;border-bottom:1px solid #333;text-align:center;">
            <h2 style="margin:0;color:#fff;font-size:32px;line-height:1.15;text-align:center;">${title}</h2>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 28px;text-align:center;">
            ${bodyHtml}
          </td>
        </tr>
        <tr>
          <td style="padding:24px 28px;border-top:1px solid #333;color:#888;font-size:13px;line-height:1.6;text-align:center;">
            <p style="margin:0 0 8px;text-align:center;">&copy; 2026 Ruth Obenchain Recreation Center</p>
            <p style="margin:0 0 8px;text-align:center;">
              <a href="https://ruthobenchainrc.com/support/" style="color:#bbb;text-decoration:none;">Support</a>
              &nbsp;|&nbsp;
              <a href="https://ruthobenchainrc.com/privacy-policy/" style="color:#bbb;text-decoration:none;">Privacy Policy</a>
              &nbsp;|&nbsp;
              <a href="https://ruthobenchainrc.com/terms-of-service/" style="color:#bbb;text-decoration:none;">Terms of Service</a>
            </p>
            <p style="margin:0;text-align:center;">Operated by Bly Community Action Team<br />Designed &amp; Built by N3XRA</p>
          </td>
        </tr>
      </table>
    </div>
  `;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function normalizePhone(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("+")) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return "";
}

async function supabaseRest(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`REST request failed: ${response.status} ${text}`);
  }

  return response.json();
}

module.exports.claimScheduledMessage = claimScheduledMessage;
module.exports.dispatchScheduledMessage = dispatchScheduledMessage;
