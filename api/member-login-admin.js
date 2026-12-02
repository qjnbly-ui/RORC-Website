// Account Manager tools for a member's sign-in (Supabase Auth) account.
// Member profiles (account_members) and logins (auth.users) are stored apart,
// so these actions let staff see and repair the login behind a profile without
// ever seeing or setting the member's password.
const SUPABASE_URL = (process.env.SUPABASE_URL || "https://aedvuofiodtsgijcxyqx.supabase.co").replace(/\/+$/, "");
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SITE_URL = (process.env.RORC_SITE_URL || "https://ruthobenchainrc.com").replace(/\/+$/, "");
const REDIRECT_URL = `${SITE_URL}/member-dashboard/`;
const ACTIONS = new Set(["status", "sendReset", "sendLoginLink", "syncEmail", "createLogin"]);

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  if (!SERVICE_ROLE_KEY) return send(res, 500, { error: "Supabase service role key is not configured" });

  try {
    const token = bearerToken(req);
    if (!token) return send(res, 401, { error: "Missing Supabase session" });

    const user = await getSupabaseUser(token);
    const manager = await getManagerByAuthUserId(user.id);
    if (!manager) return send(res, 403, { error: "Only account managers can manage member logins." });

    const action = String(req.body?.action || "").trim();
    const memberId = String(req.body?.memberId || "").trim();
    if (!ACTIONS.has(action) || !memberId) return send(res, 400, { error: "A valid action and memberId are required." });

    const member = await getMember(memberId);
    if (!member) return send(res, 404, { error: "Member not found." });

    const login = member.auth_user_id ? await getAuthUser(member.auth_user_id) : null;
    const memberEmail = normalizeEmail(member.email_address);

    if (action === "status") return send(res, 200, { login: describeLogin(member, login) });

    if (action === "createLogin") {
      if (login) return send(res, 409, { error: "This member already has a login." });
      if (!isEmail(memberEmail)) return send(res, 400, { error: "Add a valid email address to this member before creating a login." });
      const invited = await authRequest("invite", {
        method: "POST",
        query: { redirect_to: REDIRECT_URL },
        body: { email: memberEmail }
      });
      if (!invited.ok) {
        if (isEmailTaken(invited)) {
          return send(res, 409, { error: `A login for ${memberEmail} already exists but is linked to a different profile, or to none. Check for a duplicate member before creating another.` });
        }
        throw authError(invited, "Could not create the login.");
      }
      await linkMemberToLogin(member.id, invited.data.id);
      return send(res, 200, {
        message: `Login created. An invitation email was sent to ${memberEmail}.`,
        login: describeLogin({ ...member, auth_user_id: invited.data.id }, invited.data)
      });
    }

    const automaticSync = Object.prototype.hasOwnProperty.call(req.body || {}, "onlyIfLoginEmail");
    if (!login && action === "syncEmail" && automaticSync) {
      return send(res, 200, { changed: false, skipped: true, login: describeLogin(member, login) });
    }
    if (!login) return send(res, 409, { error: "This member has no login yet. Create one first." });
    const loginEmail = normalizeEmail(login.email);

    if (action === "sendReset" || action === "sendLoginLink") {
      if (!isEmail(loginEmail)) return send(res, 409, { error: "This login has no email address to send to." });
      const result = action === "sendReset"
        ? await authRequest("recover", { method: "POST", query: { redirect_to: REDIRECT_URL }, body: { email: loginEmail } })
        : await authRequest("otp", { method: "POST", query: { redirect_to: REDIRECT_URL }, body: { email: loginEmail, create_user: false } });
      if (!result.ok) {
        if (result.status === 429) return send(res, 429, { error: "An email was sent to this member very recently. Wait a minute and try again." });
        throw authError(result, "Could not send the email.");
      }
      return send(res, 200, {
        message: action === "sendReset"
          ? `Password reset email sent to ${loginEmail}.`
          : `Login link sent to ${loginEmail}.`
      });
    }

    // syncEmail: make the login use the email saved on the member profile.
    if (!isEmail(memberEmail)) return send(res, 400, { error: "This member has no valid email address saved." });
    if (memberEmail === loginEmail) return send(res, 200, { changed: false, login: describeLogin(member, login) });

    // When Edit changes a profile's email it passes the old address, so a login
    // that was deliberately set to a different email is left alone.
    if (automaticSync) {
      if (normalizeEmail(req.body.onlyIfLoginEmail) !== loginEmail) {
        return send(res, 200, { changed: false, skipped: true, login: describeLogin(member, login) });
      }
    }

    const updated = await authRequest(`admin/users/${encodeURIComponent(login.id)}`, {
      method: "PUT",
      body: { email: memberEmail, email_confirm: true }
    });
    if (!updated.ok) {
      if (isEmailTaken(updated)) return send(res, 409, { error: `Another login already uses ${memberEmail}.` });
      throw authError(updated, "Could not change the login email.");
    }
    return send(res, 200, {
      changed: true,
      message: `Login email changed to ${memberEmail}. The member's password did not change.`,
      login: describeLogin(member, updated.data)
    });
  } catch (error) {
    return send(res, 500, { error: error.message || "Server error" });
  }
};

function describeLogin(member, login) {
  if (!login) {
    return { exists: false, missingLinkedUser: Boolean(member.auth_user_id), memberEmail: normalizeEmail(member.email_address) };
  }
  const loginEmail = normalizeEmail(login.email);
  const memberEmail = normalizeEmail(member.email_address);
  return {
    exists: true,
    loginEmail,
    memberEmail,
    emailMatches: Boolean(memberEmail) && loginEmail === memberEmail,
    confirmed: Boolean(login.email_confirmed_at || login.confirmed_at),
    invitedAt: login.invited_at || null,
    lastSignInAt: login.last_sign_in_at || null,
    createdAt: login.created_at || null
  };
}

function send(res, status, body) {
  return res.status(status).json({ success: status < 400, ...body });
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isEmailTaken(result) {
  const text = `${result.data?.error_code || ""} ${result.data?.code || ""} ${result.data?.msg || ""} ${result.data?.message || ""}`.toLowerCase();
  return result.status === 422 && (text.includes("email_exists") || text.includes("already been registered") || text.includes("already registered"));
}

function authError(result, fallback) {
  const detail = result.data?.msg || result.data?.message || result.data?.error_description || "";
  return new Error(detail ? `${fallback} ${detail}` : fallback);
}

function bearerToken(req) {
  const header = req.headers.authorization || req.headers.Authorization || "";
  const match = String(header).match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

async function getSupabaseUser(token) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${token}` }
  });
  if (!response.ok) throw new Error("Invalid Supabase session");
  return response.json();
}

async function getManagerByAuthUserId(authUserId) {
  const params = new URLSearchParams({
    select: "id,account_type",
    auth_user_id: `eq.${authUserId}`
  });
  const rows = await supabaseRest(`account_members?${params.toString()}`);
  return rows.find((row) => row.account_type === "Account Manager") || null;
}

async function getMember(memberId) {
  const params = new URLSearchParams({
    select: "id,email_address,auth_user_id",
    id: `eq.${memberId}`,
    limit: "1"
  });
  const rows = await supabaseRest(`account_members?${params.toString()}`);
  return rows[0] || null;
}

async function getAuthUser(userId) {
  const result = await authRequest(`admin/users/${encodeURIComponent(userId)}`, { method: "GET" });
  if (result.status === 404) return null;
  if (!result.ok) throw authError(result, "Could not read the member's login.");
  return result.data;
}

async function linkMemberToLogin(memberId, authUserId) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/account_members?id=eq.${encodeURIComponent(memberId)}&auth_user_id=is.null`, {
    method: "PATCH",
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ auth_user_id: authUserId })
  });
  if (!response.ok) throw new Error(`The login was created but could not be linked to the member (${response.status}).`);
}

async function authRequest(path, { method, query, body }) {
  const url = new URL(`${SUPABASE_URL}/auth/v1/${path}`);
  Object.entries(query || {}).forEach(([key, value]) => url.searchParams.set(key, value));
  const response = await fetch(url.toString(), {
    method,
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

async function supabaseRest(path) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${SERVICE_ROLE_KEY}` }
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase REST request failed: ${response.status} ${text}`);
  }
  return response.json();
}
