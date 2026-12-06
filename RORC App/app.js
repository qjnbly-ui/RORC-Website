const appShell = document.querySelector(".app-shell");
const view = document.getElementById("view");
const screenTitle = document.getElementById("screenTitle");
const navControl = document.getElementById("navControl");
const navItems = [...document.querySelectorAll(".nav-item")];
const appDrawer = document.getElementById("appDrawer");
const drawerOverlay = document.getElementById("drawerOverlay");
const drawerNav = document.getElementById("drawerNav");
const drawerItems = [...document.querySelectorAll(".drawer-item")];
const authGate = document.getElementById("authGate");
const appLoginEmail = document.getElementById("appLoginEmail");
const appLoginPassword = document.getElementById("appLoginPassword");
const appLoginButton = document.getElementById("appLoginButton");
const appMagicLinkButton = document.getElementById("appMagicLinkButton");
const appResetPasswordButton = document.getElementById("appResetPasswordButton");
const appAuthMessage = document.getElementById("appAuthMessage");
const appLogoutButton = document.getElementById("appLogoutButton");
const drawerAvatar = document.getElementById("drawerAvatar");
const drawerUserEmail = document.getElementById("drawerUserEmail");
let linkedAccountChoices = [];
let selectedAccountIsPrimary = true;
async function freshAppToken() {
  const userId = currentAuthSession?.user?.id;
  const memberId = appState.authMemberId;
  if (!userId) throw new Error("Sign in to continue.");
  const client = await createSupabaseClient();
  // getSession waits for the SDK's refresh lock and renews an expiring token.
  const { data, error } = await client.auth.getSession();
  if (error) throw new Error("Could not renew your session. Check your connection and try again.");
  if (!data.session || data.session.user.id !== userId || currentAuthSession?.user?.id !== userId || appState.authMemberId !== memberId) {
    throw new Error("Your sign-in changed. Reopen this screen before continuing.");
  }
  return data.session.access_token;
}

async function appApiFetch(input, options = {}, send = window.fetch.bind(window)) {
  const url = new URL(input, window.location.href);
  const headers = new Headers(options.headers);
  if (url.origin === window.location.origin && url.pathname.startsWith("/api/") && headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${await freshAppToken()}`);
    return send(input, { ...options, headers });
  }
  return send(input, options);
}

function accountScopedFetch(input, options) {
  const scopedFetch = window.RORC_SUPABASE?.scopedFetch;
  if (!scopedFetch) return appApiFetch(input, options);
  const memberId = appState.authMemberId;
  return appApiFetch(input, options, (url, init) => scopedFetch(url, init, memberId));
}
const supabaseSettings = window.RORC_SUPABASE_CONFIG || {};
const NAVIGATION_ICON_MARKUP = Object.freeze({
  accountInfo: `<rect x="3" y="4" width="18" height="16" rx="3"></rect><circle cx="9" cy="10" r="2.5"></circle><path d="M5.5 16c.8-2 2-3 3.5-3s2.7 1 3.5 3"></path><path d="M15 9h3"></path><path d="M15 13h3"></path>`,
  myAccount: `<circle cx="12" cy="8" r="3.5"></circle><path d="M5 20c.8-4 3.1-6 7-6s6.2 2 7 6"></path>`,
  notifications: `<path d="M18 8a6 6 0 1 0-12 0c0 6-3 8-3 8h18s-3-2-3-8"></path><path d="M14 20a2.3 2.3 0 0 1-4 0"></path>`,
  otherUsers: `<circle cx="9" cy="8" r="3"></circle><path d="M3.5 20c.5-3.5 2.3-5.5 5.5-5.5s5 2 5.5 5.5"></path><circle cx="17" cy="9" r="2.2"></circle><path d="M15.5 15c3.2-.7 5.1 1 5.5 4"></path>`,
  feedback: `<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"></path><path d="M8 9h8"></path><path d="M8 13h5"></path>`,
  message: `<path d="M4 6h9"></path><path d="M17 6h3"></path><circle cx="15" cy="6" r="2"></circle><path d="M4 12h3"></path><path d="M11 12h9"></path><circle cx="9" cy="12" r="2"></circle><path d="M4 18h7"></path><path d="M15 18h5"></path><circle cx="13" cy="18" r="2"></circle>`,
  receptionistAnalytics: `<path d="M4 13v-1a8 8 0 0 1 16 0v1"></path><path d="M4 13h3v6H6a2 2 0 0 1-2-2Z"></path><path d="M20 13h-3v6h1a2 2 0 0 0 2-2Z"></path><path d="M17 19c-.8 1.3-1.8 2-3.5 2H12"></path>`,
  communications: `<path d="M8.5 4H5a2 2 0 0 0-2 2c0 8.3 6.7 15 15 15a2 2 0 0 0 2-2v-3.5l-4-1-1.2 2.4a13 13 0 0 1-7.7-7.7L9.5 8Z"></path><path d="M14 3h7v7"></path><path d="m21 3-6 6"></path>`,
  notificationsEmail: `<path d="M3 11v2a2 2 0 0 0 2 2h2l11 5V4L7 9H5a2 2 0 0 0-2 2Z"></path><path d="m8 15 1 5h3"></path><path d="M21 9v6"></path>`,
  contracts: `<rect x="5" y="4" width="14" height="17" rx="2"></rect><path d="M9 4.5V3h6v1.5"></path><path d="m9 13 2 2 4-5"></path><path d="M9 18h6"></path>`,
  rentalReviews: `<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M8 3v4"></path><path d="M16 3v4"></path><path d="M3 10h18"></path><path d="m9 16 2 2 4-5"></path>`,
  rentalAccounts: `<rect x="3" y="5" width="18" height="14" rx="2"></rect><circle cx="8" cy="11" r="2.5"></circle><path d="M5 16c.5-1.8 1.5-2.7 3-2.7s2.5.9 3 2.7"></path><path d="M14 10h4"></path><path d="M14 14h4"></path>`,
  advertisementBanners: `<rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="8" cy="9" r="2"></circle><path d="m3 17 5-5 3.5 3.5L14 13l7 7"></path>`,
  calendar: `<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M8 3v4"></path><path d="M16 3v4"></path><path d="M3 10h18"></path><path d="M8 14h.01"></path><path d="M12 14h.01"></path><path d="M16 14h.01"></path>`,
  myEvents: `<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M8 3v4"></path><path d="M16 3v4"></path><path d="M3 10h18"></path><path d="m8 16 2 2 5-5"></path>`,
  masterLogs: `<path d="M4 19V10"></path><path d="M10 19V5"></path><path d="M16 19v-7"></path><path d="M22 19V8"></path><path d="M2 21h22"></path>`,
  billing: `<rect x="5" y="3" width="14" height="18" rx="1"></rect><path d="M8 7h8M8 11h8M8 15h4M8 18h8"></path>`,
  billingRecords: `<rect x="3" y="5" width="18" height="14" rx="1"></rect><path d="M3 10h18M7 15h5"></path>`,
  billingPrices: `<path d="M20.5 13.5 13.5 20.5a2 2 0 0 1-2.8 0L3.5 13.3V4h9.3l7.7 6.7a2 2 0 0 1 0 2.8Z"></path><circle cx="8" cy="8.5" r="1.5"></circle><path d="M13 10v6"></path><path d="M15 11h-3a1.5 1.5 0 0 0 0 3h2a1.5 1.5 0 0 1 0 3h-3"></path>`,
  about: `<circle cx="12" cy="12" r="9"></circle><path d="M12 11v6"></path><path d="M12 7h.01"></path>`,
  share: `<circle cx="18" cy="5" r="2.5"></circle><circle cx="6" cy="12" r="2.5"></circle><circle cx="18" cy="19" r="2.5"></circle><path d="m8.2 10.8 7.5-4.5"></path><path d="m8.2 13.2 7.5 4.5"></path>`,
  memberSignIn: `<circle cx="9" cy="8" r="3.5"></circle><path d="M3 20c.7-3.7 2.7-5.7 6-5.7 1.7 0 3 .5 4 1.4"></path><path d="m15 18 2 2 4-5"></path>`,
  guestSignIn: `<circle cx="9" cy="8" r="3.5"></circle><path d="M3 20c.7-3.7 2.7-5.7 6-5.7 1.8 0 3.2.6 4.2 1.6"></path><path d="M18 14v6"></path><path d="M21 17h-6"></path>`,
  currentlySignedIn: `<circle cx="8" cy="8" r="3"></circle><path d="M2.5 20c.5-3.6 2.3-5.5 5.5-5.5s5 1.9 5.5 5.5"></path><circle cx="17" cy="9" r="2.5"></circle><path d="M14.5 15c3.7-.9 6.5 1 7 5"></path>`,
  access: `<path d="M5 21V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v17"></path><path d="M3 21h18"></path><circle cx="15" cy="12" r="1"></circle><path d="M8 6h7"></path>`,
  heaterRecords: `<path d="M14 14.8V5a4 4 0 0 0-8 0v9.8a5 5 0 1 0 8 0Z"></path><path d="M10 8v8"></path><circle cx="10" cy="17" r="1.8"></circle><path d="M17 7h4"></path><path d="M17 11h3"></path>`
});

function applyNavigationIcons() {
  [...drawerItems, ...navItems].forEach((item) => {
    const svg = item.querySelector("svg");
    const markup = NAVIGATION_ICON_MARKUP[item.dataset.route];
    if (!svg || !markup) return;
    svg.innerHTML = markup;
    svg.classList.remove("flame-icon");
    svg.classList.add("navigation-icon");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
  });
}

applyNavigationIcons();
const STRIPE_FALLBACK_PORTAL = "https://payments.ruthobenchainrc.com/p/login/eVaeWh2tN0vxgSs288";
const APP_REFRESH_ROUTE_KEY = "rorc-app-refresh-route";
const APP_INVALID_SESSION_REFRESH_KEY = "rorc-app-invalid-session-refreshing";
const FACILITY_TIME_ZONE = "America/Los_Angeles";
const DOOR_UNLOCK_COOLDOWN_MS = 5000;
const DOOR_ACTIONS = [
  {
    key: "unlock",
    label: "Unlock Door",
    statusLabel: "unlock request",
    icon: `<rect x="4" y="10" width="16" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 7.7-1.5"></path><path d="M12 14v3"></path>`
  },
  {
    key: "lock",
    label: "Lock Door",
    statusLabel: "lock request",
    icon: `<rect x="4" y="10" width="16" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path><path d="M12 14v3"></path>`
  },
  {
    key: "remain_unlocked",
    label: "Remain Unlocked",
    statusLabel: "remain unlocked request",
    icon: `<rect x="4" y="10" width="16" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 7.7-1.5"></path><path d="M12 14v3"></path><path d="M17 6h3v3"></path><path d="M20 6l-5 5"></path>`
  },
  {
    key: "remain_locked",
    label: "Remain Locked",
    statusLabel: "remain locked request",
    icon: `<rect x="4" y="10" width="16" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path><path d="M12 14v3"></path><path d="M17 6h3v3"></path><path d="M20 6l-5 5"></path>`
  }
];
let supabaseClient = null;
let currentAuthSession = null;
let deferredInstallPrompt = null;
let installFallbackTimer = null;
let appReloadingForUpdate = false;
let invalidSessionRefreshTimer = null;
let doorUnlockCooldownUntil = 0;
let doorUnlockCooldownTimer = null;

let accounts = [];
let accountMembers = [];
let globalMemberDirectory = [];
let timesheetEntries = [];
let heaterUseEntries = [];
let billingLineItems = [];
let doorAccessEntries = [];
let notificationDispatchRecords = [];
let memberNotifications = [];
let adminNotes = [];
let receptionistAnalyticsRange = "30d";
let communicationsPollTimer = null;
let communicationsCallTimer = null;
let communicationsVoiceDevice = null;
let communicationsActiveCall = null;
let twilioVoiceSdkPromise = null;
const communicationsState = {
  activeTab: "messages",
  threads: [],
  messages: [],
  selectedThreadId: "",
  pendingThreadPhone: "",
  draftPhone: "",
  draftBody: "",
  loading: false,
  callPhone: "",
  callStatus: "Ready to call",
  callStartedAt: null,
  callMuted: false,
  callBusy: false,
  preferences: [],
  preferenceSummary: { total: 0, optedOut: 0, optedIn: 0 },
  preferenceFilter: "opt_out",
  preferenceSearch: "",
  preferencesLoading: false,
  preferencesLoadedAt: 0,
  bookingAi: null,
  bookingAiSaving: false,
  contactPickerOpen: false,
  contactPickerIndex: -1
};
let pendingAdminEmailMemberId = "";
let sponsorSubmissions = [];
let kioskBroadcastChannel = null;
let notificationBroadcastChannel = null;
let notificationWakeCleanup = null;
let realtimeSyncController = null;
let realtimeAuthSubscription = null;
let appResourcesRegistered = false;
const pendingRenderedScopes = new Set();
let pendingScopeRenderTimer = null;
const stripeReconciliationByAccount = new Map();
const KIOSK_SYNC_SCOPES = Object.freeze(["attendance", "directory", "heater", "calendar", "settings"]);
const resourceCoordinator = window.RORC_RESOURCE_COORDINATOR?.createResourceCoordinator?.({
  onChange(name, state) {
    if (state.status === "error" && state.hasValue) {
      appState.syncStatus = "delayed";
      appState.dataError = state.error?.message || `Could not refresh ${name}.`;
    }
  }
}) || null;
let recentGuestWindowTimer = null;
let heaterCountdownTimer = null;
let thermostatStatus = null;
let thermostatStatusFetchedAt = 0;
const THERMOSTAT_STATUS_CACHE_MS = 60 * 1000;
const THERMOSTAT_SHUTDOWN_POLL_MS = 30 * 1000;
const THERMOSTAT_SHUTDOWN_LOCK_MAX_MS = 5 * 60 * 1000;
const GUEST_DAY_WINDOW_MS = 24 * 60 * 60 * 1000;
const pendingHeaterAutoOffIds = new Set();
let thermostatActionFeedback = null;
let thermostatShutdownPollTimer = null;
const unconfirmedThermostatShutdowns = new Map();
let notifiedIds = new Set();
let notificationUnreadCount = 0;
let contractReviewPendingCount = 0;
let rentalReviewsPendingCount = 0;
let sponsorSubmissionsPendingCount = 0;
let rentalAccountLoginMap = new Map();
let accountTypePolicies = defaultAccountTypePolicies();
let thermostatSystemAccess = defaultThermostatSystemAccess();
let gymLightsMode = "full";
let gymLightsModeFetchedAt = 0;
let gymLightsModeLoading = false;
let supportsMinorMemberFields = false;

const statusOrder = [
  "Account Manager",
  "Kiosk Account",
  "Special Access Account",
  "Active Membership",
  "Work Exchange Membership Program",
  "Weight Room Only",
  "Open Gym Only",
  "Rental Account",
  "Account Past Due NO ACCESS ALLOWED",
  "RESTRICTED ACCOUNT"
];

const accountTypeOptions = [
  "Account Manager",
  "Kiosk Account",
  "Special Access Account",
  "Active Membership",
  "Work Exchange Membership Program",
  "Weight Room Only",
  "Open Gym Only",
  "Account Past Due NO ACCESS ALLOWED",
  "RESTRICTED ACCOUNT"
];

function defaultAccountTypePolicies() {
  return {
    "Account Manager": {
      accountType: "Account Manager",
      canSignIn: true,
      bypassTimeWindows: true,
      allowedDays: [0, 1, 2, 3, 4, 5, 6],
      allowedStartTime: null,
      allowedEndTime: null
    },
    "Kiosk Account": {
      accountType: "Kiosk Account",
      canSignIn: true,
      bypassTimeWindows: true,
      allowedDays: [0, 1, 2, 3, 4, 5, 6],
      allowedStartTime: null,
      allowedEndTime: null
    },
    "Special Access Account": {
      accountType: "Special Access Account",
      canSignIn: true,
      bypassTimeWindows: true,
      allowedDays: [0, 1, 2, 3, 4, 5, 6],
      allowedStartTime: null,
      allowedEndTime: null
    },
    "Active Membership": {
      accountType: "Active Membership",
      canSignIn: true,
      bypassTimeWindows: false,
      allowedDays: [0, 1, 2, 3, 4, 5, 6],
      allowedStartTime: "06:50:00",
      allowedEndTime: "21:10:00"
    },
    "Work Exchange Membership Program": {
      accountType: "Work Exchange Membership Program",
      canSignIn: true,
      bypassTimeWindows: false,
      allowedDays: [0, 1, 2, 3, 4, 5, 6],
      allowedStartTime: "06:50:00",
      allowedEndTime: "21:10:00"
    },
    "Weight Room Only": {
      accountType: "Weight Room Only",
      canSignIn: true,
      bypassTimeWindows: false,
      allowedDays: [0, 1, 2, 3, 4, 5, 6],
      allowedStartTime: "06:50:00",
      allowedEndTime: "21:10:00"
    },
    "Open Gym Only": {
      accountType: "Open Gym Only",
      canSignIn: true,
      bypassTimeWindows: false,
      allowedDays: [2, 4],
      allowedStartTime: "17:50:00",
      allowedEndTime: "20:10:00"
    },
    "Rental Account": {
      accountType: "Rental Account",
      canSignIn: false,
      bypassTimeWindows: false,
      allowedDays: [],
      allowedStartTime: null,
      allowedEndTime: null
    },
    "RESTRICTED ACCOUNT": {
      accountType: "RESTRICTED ACCOUNT",
      canSignIn: false,
      bypassTimeWindows: false,
      allowedDays: [],
      allowedStartTime: null,
      allowedEndTime: null
    }
  };
}

function defaultThermostatSystemAccess() {
  return {
    heatEnabled: true,
    acEnabled: true
  };
}

function normalizeThermostatSystemAccess(config) {
  return {
    heatEnabled: config?.heat_enabled !== false,
    acEnabled: config?.ac_enabled !== false
  };
}

function isThermostatSystemEnabled(systemType) {
  return systemType === "ac" ? thermostatSystemAccess.acEnabled : thermostatSystemAccess.heatEnabled;
}

function hasAnyThermostatSystemEnabled() {
  return thermostatSystemAccess.heatEnabled || thermostatSystemAccess.acEnabled;
}


function canonicalAccountType(accountType) {
  const normalized = String(accountType || "").trim().toLowerCase();

  if (!normalized) return "Active Membership";
  if (normalized === "account manager") return "Account Manager";
  if (normalized === "kiosk account") return "Kiosk Account";
  if (normalized === "active membership") return "Active Membership";
  if (normalized === "work exchange membership program") return "Work Exchange Membership Program";
  if (normalized === "weight room only") return "Weight Room Only";
  if (normalized === "open gym only") return "Open Gym Only";
  if (normalized === "special access account") return "Special Access Account";
  if (normalized === "rental account") return "Rental Account";
  if (normalized === "restricted account") return "RESTRICTED ACCOUNT";
  if (normalized === "billed monthly") return "Special Access Account";
  if (normalized === "account past due no access allowed") return "Account Past Due NO ACCESS ALLOWED";

  return String(accountType || "").trim() || "Active Membership";
}

const appState = {
  selectedMemberId: "",
  detailReturnRoute: "accountInfo",
  currentRoute: "currentlySignedIn",
  masterLogsTab: "timesheet",
  masterLogsBillingFilter: "all",
  masterLogsBillingView: "accounts",
  masterLogsBillingMonth: "",
  notificationsHistoryFilter: "all",
  sponsorSubmissionsFilter: "active",
  sponsorWorkspaceView: "banners",
  dataStatus: "loading",
  dataError: "",
  syncStatus: "syncing",
  authMemberId: "",
  currentUserEmail: "",
  pendingThermostatSystem: ""
};

const accountManagerOnlyRoutes = new Set([
  "accountInfo",
  "gymProjects",
  "advertisementBanners",
  "message",
  "receptionistAnalytics",
  "communications",
  "notificationsEmail",
  "masterLogs",
  "billing",
  "billingRecords",
  "billingPrices",
  "closureCredits",
  "messageCompose",
  "contracts",
  "adminNotes",
  "rentalReviews",
  "rentalAccounts"
]);

const kioskAllowedRoutes = new Set([
  "memberSignIn",
  "guestSignIn",
  "currentlySignedIn",
  "heaterRecords",
  "heaterForm",
  "notifications",
  "feedback",
  "about",
  "calendar"
]);

const rentalAccountAllowedRoutes = new Set([
  "askRorc",
  "myAccount",
  "notifications",
  "feedback",
  "about",
  "share",
  "calendar",
  "myEvents"
]);

const restrictedAccountAllowedRoutes = new Set([
  "askRorc",
  "myAccount",
  "notifications",
  "feedback",
  "about"
]);

const drawerLayouts = {
  manager: [
    { title: "My Account", routes: ["notifications", "myAccount", "otherUsers", "myEvents"] },
    { title: "People & Accounts", routes: ["accountInfo", "contracts", "rentalAccounts"] },
    { title: "Communications", routes: ["communications", "notificationsEmail", "receptionistAnalytics"] },
    // Admin Notes is intentionally hidden from navigation because the standalone task list saw almost no use.
    // Before building another admin reminder/task feature, review the existing adminNotes route,
    // /api/admin-notes endpoint, and public.admin_notes table so the same feature is not duplicated.
    { title: "Facility & Scheduling", routes: ["rentalReviews", "calendar"] },
    { title: "Billing", routes: ["billing", "billingRecords", "billingPrices", "closureCredits"] },
    { title: "Reports & Logs", routes: ["masterLogs"] },
    { title: "App & Automation", routes: ["message", "advertisementBanners"] },
    { title: "Help", routes: ["askRorc", "feedback", "about", "share"] }
  ],
  member: [
    { title: "Account", routes: ["notifications", "myAccount", "otherUsers"] },
    { title: "Schedule", routes: ["calendar", "myEvents"] },
    { title: "Help", routes: ["askRorc", "feedback", "about", "share"] }
  ],
  kiosk: [
    { title: "Facility Information", routes: ["calendar", "notifications"] },
    { title: "Help", routes: ["feedback", "about"] }
  ],
  rental: [
    { title: "Account", routes: ["notifications", "myAccount"] },
    { title: "Rentals", routes: ["calendar", "myEvents"] },
    { title: "Help", routes: ["askRorc", "feedback", "about", "share"] }
  ],
  restricted: [
    { title: "Account Status", routes: ["notifications", "myAccount"] },
    { title: "Help", routes: ["askRorc", "feedback", "about"] }
  ]
};

let frontDoorSession = buildSession("");
let appUserSession = buildSession("");
let routeRenderSequence = 0;

const routes = {
  memberSignIn: {
    title: "Member Sign In",
    template: "memberSignInTemplate",
    formRoute: true,
    returnRoute: "currentlySignedIn",
    afterRender: () => renderSignInRoute("memberSignIn")
  },
  guestSignIn: {
    title: "Guest Sign In",
    template: "guestSignInTemplate",
    formRoute: true,
    returnRoute: "currentlySignedIn",
    afterRender: () => renderSignInRoute("guestSignIn")
  },
  currentlySignedIn: {
    title: "Currently Signed In",
    template: "currentlySignedInTemplate",
    afterRender: renderCurrentlySignedInRoute
  },
  heaterRecords: {
    title: "Thermostat",
    template: "heaterRecordsTemplate",
    afterRender: renderHeaterRecordsRoute
  },
  access: {
    title: "Access",
    template: "feedbackTemplate",
    afterRender: renderAccessPage
  },
  heaterForm: {
    title: "Heater Use",
    template: "heaterFormTemplate",
    formRoute: true,
    returnRoute: "heaterRecords",
    afterRender: populateHeaterForm
  },
  accountInfo: {
    title: "Membership & Accounts — Admin View",
    template: "accountInfoTemplate",
    afterRender: renderAccountInfo
  },
  accountDetails: {
    title: "Details",
    template: "accountDetailTemplate",
    detailRoute: true,
    afterRender: () => renderAccountDetailRoute(appState.selectedMemberId)
  },
  myAccount: {
    title: "My Account",
    template: "accountDetailTemplate",
    afterRender: () => renderAccountDetailRoute(appUserSession.memberId)
  },
  otherUsers: {
    title: "Account Members",
    template: "otherUsersTemplate",
    afterRender: renderOtherUsers
  },
  feedback: {
    title: "Feedback",
    template: "feedbackTemplate",
    afterRender: renderFeedbackPage
  },
  gymProjects: {
    title: "Gym Projects",
    template: "placeholderTemplate"
  },
  advertisementBanners: {
    title: "Sponsor Banners",
    template: "feedbackTemplate",
    afterRender: renderSponsorSubmissionsPage
  },
  message: {
    title: "Bot Settings",
    template: "feedbackTemplate",
    afterRender: renderAutomationSettingsPage
  },
  askRorc: {
    title: "Ask RORC",
    template: "askRorcTemplate",
    afterRender: bindAskRorc
  },
  receptionistAnalytics: {
    title: "AI Receptionist",
    template: "feedbackTemplate",
    afterRender: renderReceptionistAnalyticsPage
  },
  communications: {
    title: "Calls & Messages",
    template: "feedbackTemplate",
    afterRender: renderCommunicationsPage
  },
  notifications: {
    title: "My Notifications",
    template: "feedbackTemplate",
    afterRender: renderUserNotificationsPage
  },
  notificationsEmail: {
    title: "Announcements",
    template: "feedbackTemplate",
    afterRender: renderNotificationsPage
  },
  masterLogs: {
    title: "Reports & Logs",
    template: "feedbackTemplate",
    afterRender: renderMasterLogsRoute
  },
  closureCredits: {
    title: "Closure Credits",
    template: "feedbackTemplate",
    afterRender: () => window.RORC_CLOSURE_CREDITS.mount({
      root: document.getElementById("feedbackContent"),
      token: freshAppToken,
      confirm: openLinkedDeleteDialog
    })
  },
  billing: {
    title: "Billing",
    template: "feedbackTemplate",
    afterRender: () => window.RORC_MONTHLY_BILLING.mount({
      root: document.getElementById("feedbackContent"),
      token: freshAppToken,
      confirm: openLinkedDeleteDialog,
      openPayments: (month) => {
        appState.masterLogsBillingMonth = month;
        appState.masterLogsBillingFilter = "all";
        navigateTo("billingRecords");
      },
      isActive: () => appState.currentRoute === "billing",
      openRentals: (id) => {
        highlightRentalId = id || null;
        rentalActiveFilter = "all";
        navigateTo("rentalReviews");
      }
    })
  },
  billingRecords: {
    title: "Payments & Invoices",
    template: "feedbackTemplate",
    afterRender: async () => {
      appState.masterLogsTab = "billing";
      await fetchRentalRequestsForAdmin();
      if (appState.currentRoute === "billingRecords") await renderMasterLogsRoute();
    }
  },
  billingPrices: {
    title: "Pricing",
    template: "feedbackTemplate",
    afterRender: renderBillingPricesPage
  },
  messageCompose: {
    title: "New Announcement",
    template: "feedbackTemplate",
    formRoute: true,
    returnRoute: "notificationsEmail",
    afterRender: renderMessageComposerPage
  },
  contracts: {
    title: "Account Reviews",
    template: "feedbackTemplate",
    afterRender: renderContractReviewsPage
  },
  adminNotes: {
    title: "Admin Notes",
    template: "feedbackTemplate",
    afterRender: renderAdminNotesPage
  },
  rentalReviews: {
    title: "Rentals",
    template: "feedbackTemplate",
    afterRender: renderRentalReviewsPage
  },
  rentalAccounts: {
    title: "Rental Accounts",
    template: "feedbackTemplate",
    afterRender: renderRentalAccountsPage
  },
  calendar: {
    title: "Calendar",
    template: "feedbackTemplate",
    afterRender: renderCalendarPage
  },
  myEvents: {
    title: "My Events",
    template: "feedbackTemplate",
    afterRender: renderMyEventsPage
  },
  about: {
    title: "About",
    template: "feedbackTemplate",
    afterRender: renderAboutPage
  },
  share: {
    title: "Share",
    template: "shareTemplate",
    afterRender: renderSharePage
  }
};

function buildSession(memberId) {
  const member = findMember(memberId);

  return {
    memberId,
    memberName: member?.memberName || "",
    accountId: member?.accountId || "",
    accountNumber: displayAccountNumberForMember(member),
    accountType: member?.accountType || ""
  };
}

function findMember(memberId) {
  const localMember = accountMembers.find((member) => member.id === memberId);
  const directoryMember = globalMemberDirectory.find((member) => member.id === memberId);
  if (localMember && directoryMember) {
    return {
      ...directoryMember,
      ...localMember,
      mailingAddress: localMember.mailingAddress || directoryMember.mailingAddress || ""
    };
  }
  return localMember || directoryMember;
}

function accountForMember(member) {
  return accounts.find((account) => account.id === member?.accountId) || null;
}

function displayAccountNumberForMember(member) {
  if (!member) return "";
  return String(accountForMember(member)?.accountNumber || member.accountNumber || "").trim();
}

function guardianNameForMember(member) {
  if (!member?.guardianMemberId) return "Not set";
  return findMember(member.guardianMemberId)?.memberName || "Not set";
}

function ageFromDateOfBirth(value) {
  if (!value) return "";

  const birthDate = parseDateValue(value);
  if (Number.isNaN(birthDate.getTime())) return "";

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const birthdayThisYear = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());

  if (today < birthdayThisYear) {
    age -= 1;
  }

  return age >= 0 ? String(age) : "";
}

function isAccountManager(memberOrSession) {
  return canonicalAccountType(memberOrSession?.accountType) === "Account Manager";
}

function isAccountAdministrationContext() {
  return appState.currentRoute === "accountInfo"
    || (appState.currentRoute === "accountDetails" && appState.detailReturnRoute === "accountInfo");
}

function canUseAccountAdminTools() {
  return Boolean(isAccountManager(appUserSession) && isAccountAdministrationContext());
}

function canUseRecordAdminTools() {
  return Boolean(isAccountManager(appUserSession) && (
    ["masterLogs", "billingRecords"].includes(appState.currentRoute)
    || appState.currentRoute === "heaterRecords"
    || isAccountAdministrationContext()
  ));
}

function isKioskAccount(memberOrSession) {
  return canonicalAccountType(memberOrSession?.accountType) === "Kiosk Account";
}

function isSpecialAccessAccount(memberOrSession) {
  return canonicalAccountType(memberOrSession?.accountType) === "Special Access Account";
}

function isRentalAccount(memberOrSession) {
  return canonicalAccountType(memberOrSession?.accountType) === "Rental Account";
}

function canOwnCalendarEvents(memberOrSession) {
  const accountType = canonicalAccountType(memberOrSession?.accountType);
  return Boolean(memberOrSession?.memberId || memberOrSession?.id)
    && accountType !== "RESTRICTED ACCOUNT"
    && accountType !== "Kiosk Account"
    && accountType !== "Rental Account";
}

function canViewOwnedCalendarEvents(memberOrSession) {
  const accountType = canonicalAccountType(memberOrSession?.accountType);
  return Boolean(memberOrSession?.memberId || memberOrSession?.id)
    && accountType !== "RESTRICTED ACCOUNT"
    && accountType !== "Kiosk Account";
}

function isRestrictedAccount(memberOrSession) {
  return canonicalAccountType(memberOrSession?.accountType) === "RESTRICTED ACCOUNT";
}

function canViewCalendarRoute(memberOrSession = appUserSession) {
  return Boolean(memberOrSession?.memberId) && !isRestrictedAccount(memberOrSession);
}

function canRequestCalendarEventChanges(memberOrSession = appUserSession) {
  return canOwnCalendarEvents(memberOrSession) && !isAccountManager(memberOrSession);
}

function canViewMyEventsRoute(memberOrSession = appUserSession) {
  return canViewOwnedCalendarEvents(memberOrSession) && hasOwnedCalendarEvents;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}

function phoneHref(phoneNumber, scheme) {
  const digits = String(phoneNumber || "").replace(/[^\d+]/g, "");
  return digits ? `${scheme}:${digits}` : "";
}

function emailHref(emailAddress, subject = "RORC") {
  const email = String(emailAddress || "").trim();
  return email ? `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}` : "";
}

async function downloadMemberContact(member, button = null) {
  if (!isAccountManager(appUserSession)) {
    showDetailActionMessage("Only account managers can save member contacts.");
    return;
  }

  const token = currentAuthSession?.access_token || "";
  if (!token) {
    showDetailActionMessage("Log in again before saving a contact.");
    return;
  }

  const originalLabel = button?.textContent || "Save Contact";
  if (button) {
    button.disabled = true;
    button.textContent = "Opening Contact...";
  }
  try {
    const response = await appApiFetch("/api/member-contact", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ memberId: member?.id || "" })
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.success === false || !body.downloadUrl) {
      throw new Error(body.error || "Could not prepare this contact.");
    }

    window.location.assign(body.downloadUrl);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  }
}

function appUrl() {
  const url = new URL("/RORC%20App/", window.location.origin);
  url.search = "";
  url.hash = "";
  return url.toString();
}

function requestedInitialRoute() {
  const routeName = new URLSearchParams(window.location.search).get("route");
  return routes[routeName] ? routeName : "";
}

function isReloadNavigation() {
  const entry = performance.getEntriesByType?.("navigation")?.[0];
  return entry?.type === "reload";
}

function storedRefreshRoute() {
  if (!isReloadNavigation()) return "";
  try {
    const routeName = sessionStorage.getItem(APP_REFRESH_ROUTE_KEY) || "";
    return routes[routeName] ? routeName : "";
  } catch {
    return "";
  }
}

function rememberRefreshRoute(routeName) {
  if (!routes[routeName]) return;
  try {
    sessionStorage.setItem(APP_REFRESH_ROUTE_KEY, routeName);
  } catch {
    // Session storage can be unavailable in some private browsing contexts.
  }
}

function dashboardUrl() {
  return new URL("/member-dashboard/", window.location.origin).toString();
}

function installRequestedFromUrl() {
  return new URLSearchParams(window.location.search).get("install") === "1";
}

function cleanInstallUrl() {
  if (!installRequestedFromUrl()) return;

  const url = new URL(window.location.href);
  url.searchParams.delete("install");
  window.history.replaceState({}, "", url.toString());
}

function isAppleTouchDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function showInstallInstructions() {
  cleanInstallUrl();

  if (isAppleTouchDevice()) {
    showInstallSheet({
      title: "Install RORC App",
      message: "On iPhone, tap the Safari Share button, then choose Add to Home Screen.",
      primaryLabel: "Share App",
      primaryAction: shareRorcApp
    });
    return;
  }

  showInstallSheet({
    title: "Install RORC App",
    message: "If your browser does not show an install prompt, use the browser menu and choose Install app or Add to Home screen.",
    primaryLabel: "Share App",
    primaryAction: shareRorcApp
  });
}

function closeInstallSheet() {
  document.querySelector(".app-install-overlay")?.remove();
}

function showInstallSheet({ title, message, primaryLabel, primaryAction }) {
  closeInstallSheet();

  const overlay = document.createElement("div");
  overlay.className = "app-install-overlay";
  overlay.innerHTML = `
    <div class="app-install-card" role="dialog" aria-modal="true" aria-labelledby="appInstallTitle">
      <img src="../Images/LOGOS/LOGO.png" alt="RORC" />
      <p class="eyebrow">Web App</p>
      <h2 id="appInstallTitle">${escapeHtml(title)}</h2>
      <p>${escapeHtml(message)}</p>
      <div class="app-install-actions">
        <button class="app-install-secondary" type="button" data-install-close>Not Now</button>
        <button class="app-install-primary" type="button" data-install-primary>${escapeHtml(primaryLabel)}</button>
      </div>
    </div>
  `;

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay || event.target.closest("[data-install-close]")) {
      cleanInstallUrl();
      closeInstallSheet();
      return;
    }

    if (event.target.closest("[data-install-primary]")) {
      primaryAction?.();
      closeInstallSheet();
    }
  });

  document.body.appendChild(overlay);
}

async function requestAppInstall() {
  if (installFallbackTimer) {
    window.clearTimeout(installFallbackTimer);
    installFallbackTimer = null;
  }

  if (!deferredInstallPrompt) {
    showInstallInstructions();
    return;
  }

  const promptEvent = deferredInstallPrompt;
  deferredInstallPrompt = null;
  cleanInstallUrl();

  promptEvent.prompt();
  await promptEvent.userChoice.catch(() => null);
}

function scheduleInstallRequestIfNeeded() {
  if (!installRequestedFromUrl()) return;

  if (deferredInstallPrompt) {
    showInstallSheet({
      title: "Download RORC App",
      message: "Install the RORC App to your home screen for faster member sign-in, guest sign-in, and heater records.",
      primaryLabel: "Install App",
      primaryAction: requestAppInstall
    });
    return;
  }

  installFallbackTimer = window.setTimeout(() => {
    showInstallInstructions();
  }, 1400);
}

function appShareData() {
  return {
    title: "RORC App",
    text: "Open the Ruth Obenchain Recreation Center member app.",
    url: appUrl()
  };
}

async function shareRorcApp() {
  closeDrawer();

  const shareData = appShareData();

  try {
    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }

    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareData.url);
      showAppNotice("RORC App link copied.");
      return;
    }

    showAppNotice(`Copy the RORC App link:\n${shareData.url}`);
  } catch (error) {
    if (error?.name === "AbortError") return;
    showAppNotice("Could not open sharing. App link: " + shareData.url);
  }
}

async function copyAppLink() {
  const url = appUrl();

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      setShareStatus("App link copied.");
      return;
    }

    showAppNotice(`Copy the RORC App link:\n${url}`);
    setShareStatus("Copy the app link from the box.");
  } catch (error) {
    showAppNotice(`Copy the RORC App link:\n${url}`);
    setShareStatus("Copy the app link from the box.");
  }
}

function emailAppLink() {
  const subject = "RORC App";
  const body = [
    "Here is the Ruth Obenchain Recreation Center member app:",
    "",
    appUrl(),
    "",
    "Use the same account as your RORC website dashboard."
  ].join("\n");

  window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  setShareStatus("Opening your email app.");
}

async function inviteAccountUser(event) {
  event.preventDefault();

  const form = document.getElementById("shareInviteForm");
  const submitButton = form?.querySelector("button[type='submit']");
  const token = currentAuthSession?.access_token || "";

  if (!form || !token) {
    setShareStatus("Log in again before inviting an account user.");
    return;
  }

  const email = String(document.getElementById("shareInviteEmail")?.value || "").trim().toLowerCase();
  const memberName = String(document.getElementById("shareInviteName")?.value || "").trim();
  const dateOfBirth = String(document.getElementById("shareInviteDob")?.value || "").trim();
  const phoneNumber = String(document.getElementById("shareInvitePhone")?.value || "").trim();

  if (!dateOfBirth) {
    setShareStatus("Enter a date of birth.");
    return;
  }

  const age = Number(ageFromDateOfBirth(dateOfBirth));
  if (!email && !phoneNumber && !(age >= 0 && age < 13)) {
    setShareStatus("Enter an email or phone number for anyone 13 or older.");
    return;
  }

  if (!email && !memberName) {
    setShareStatus("Enter a name for under-13 users without an email.");
    return;
  }

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Inviting...";
  }
  setShareStatus("Creating account user...");

  try {
    const response = await accountScopedFetch("/api/account-invite", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        email,
        memberName,
        dateOfBirth,
        phoneNumber
      })
    });
    const body = await response.json().catch(() => ({}));

    if (!response.ok || body.success === false) {
      throw new Error(body.error || "Could not invite account user.");
    }

    form.reset();
    const deliveryErrors = Array.isArray(body.deliveryErrors) && body.deliveryErrors.length
      ? ` Delivery issue: ${body.deliveryErrors.join(" ")}`
      : "";
    setShareStatus(body.inviteUrl
      ? `${body.message || "Contract invite created."} ${body.inviteUrl}`
      : body.message || "Account user added."
    );
    if (deliveryErrors) {
      setShareStatus(`${document.getElementById("shareStatus")?.textContent || ""}${deliveryErrors}`);
    }
    refreshDirectoryResources().catch((error) => console.warn("Refresh after invite failed.", error));
  } catch (error) {
    setShareStatus(error.message || "Could not invite account user.");
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Create Invite";
    }
  }
}

function setShareStatus(message) {
  const status = document.getElementById("shareStatus");

  if (status) {
    status.textContent = message;
  }
}

function canInviteAccountUsers() {
  const currentMember = findMember(appUserSession.memberId);
  return Boolean(isAccountManager(appUserSession) || currentMember?.isBillingOwner);
}

function canManageBillingForMember(member) {
  const currentMember = findMember(appUserSession.memberId);

  return Boolean(
    member?.accountId
    && (
      isAccountManager(appUserSession)
      || (currentMember?.isBillingOwner && currentMember.accountId === member.accountId)
    )
  );
}

function renderSharePage() {
  const content = document.getElementById("shareContent");
  if (!content) return;

  const inviteAllowed = canInviteAccountUsers();
  const inviteCopy = inviteAllowed
    ? "Users 13 or older receive a contract link first. Under-13 users are added as supervised users without separate login access."
    : "Only account managers or billing owners will be able to invite users to a shared account.";

  content.innerHTML = `
    <div class="share-shell">
      <section class="share-hero">
        <img src="../Images/LOGOS/LOGO.png" alt="RORC" />
        <p class="eyebrow">Web App</p>
        <h2>Share RORC App</h2>
        <p>Send members directly to the installable RORC web app for sign-in, guest entries, heater records, calendar, and account access.</p>
        <div class="share-url-card">
          <code>${escapeHtml(appUrl())}</code>
          <button data-share-action="copy" type="button">Copy</button>
        </div>
      </section>

      <section class="share-action-grid" aria-label="Share app actions">
        <button class="share-action-card" data-share-action="native" type="button">
          <span>Share</span>
          <strong>Share App</strong>
          <small>Open the phone or browser share sheet.</small>
        </button>
        <button class="share-action-card" data-share-action="copy" type="button">
          <span>Copy</span>
          <strong>Copy App Link</strong>
          <small>Copy the app URL to paste anywhere.</small>
        </button>
        <button class="share-action-card" data-share-action="email" type="button">
          <span>Email</span>
          <strong>Email App Link</strong>
          <small>Open a prewritten email with the app link.</small>
        </button>
        <button class="share-action-card" data-share-action="install" type="button">
          <span>Install</span>
          <strong>Download App</strong>
          <small>Show the install prompt or phone instructions.</small>
        </button>
      </section>

      <section class="share-invite-card">
        <div>
          <p class="eyebrow">Account Access</p>
          <h3>Invite User To My Account</h3>
          <p>${escapeHtml(inviteCopy)}</p>
        </div>
        <form id="shareInviteForm" class="share-invite-form" ${inviteAllowed ? "" : 'aria-disabled="true"'}>
          <input id="shareInviteName" type="text" placeholder="Name required for under 13" ${inviteAllowed ? "" : "disabled"} />
          <input id="shareInviteEmail" type="email" placeholder="Email optional if phone is provided" ${inviteAllowed ? "" : "disabled"} />
          <input id="shareInviteDob" type="date" aria-label="Date of birth" ${inviteAllowed ? "required" : "disabled"} />
          <input id="shareInvitePhone" type="tel" placeholder="Phone optional if email is provided" ${inviteAllowed ? "" : "disabled"} />
          <button type="submit" ${inviteAllowed ? "" : "disabled"}>${inviteAllowed ? "Create Invite" : "Locked"}</button>
        </form>
      </section>

      <p id="shareStatus" class="share-status" aria-live="polite"></p>
    </div>
  `;

  bindSharePageActions();
}

function renderAccessPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;
  const doorActions = allowedDoorActionsForSession();

  root.innerHTML = `
    <div class="access-shell">
      <section class="access-hero">
        <p class="eyebrow">Entrance</p>
        <h2>Door Access</h2>
        <p>Send entrance door commands from your approved RORC account.</p>
      </section>

      <section class="access-control-card" aria-label="Door controls">
        <div class="door-action-grid">
          ${doorActions.map((action) => `
            <button class="door-action-button" type="button" data-door-action="${escapeAttribute(action.key)}">
              <svg viewBox="0 0 24 24" aria-hidden="true">${action.icon}</svg>
              <span>${escapeHtml(action.label)}</span>
            </button>
          `).join("")}
        </div>
        <p id="doorUnlockStatus" class="access-status" aria-live="polite">Ready.</p>
      </section>
    </div>
  `;

  bindDoorUnlockControl();
}

function allowedDoorActionsForSession(memberOrSession = appUserSession) {
  const accountType = canonicalAccountType(memberOrSession?.accountType);
  if (accountType === "Account Manager") {
    return DOOR_ACTIONS;
  }
  if (accountType === "Special Access Account") {
    return DOOR_ACTIONS.filter((action) => action.key !== "remain_locked");
  }
  return canUseDoorAccess(memberOrSession)
    ? DOOR_ACTIONS.filter((action) => action.key === "unlock")
    : [];
}

function doorUnlockCooldownSecondsLeft() {
  return Math.max(0, Math.ceil((doorUnlockCooldownUntil - Date.now()) / 1000));
}

function setDoorUnlockStatus(message, tone = "default") {
  const status = document.getElementById("doorUnlockStatus");
  if (!status) return;

  status.textContent = message;
  status.dataset.tone = tone;
}

function updateDoorUnlockButton() {
  const buttons = [...document.querySelectorAll("[data-door-action]")];
  if (!buttons.length) return;

  const secondsLeft = doorUnlockCooldownSecondsLeft();
  buttons.forEach((button) => {
    const label = button.querySelector("span");
    const action = DOOR_ACTIONS.find((item) => item.key === button.dataset.doorAction);
    button.disabled = secondsLeft > 0;
    if (label && action) {
      label.textContent = secondsLeft > 0 ? `Wait ${secondsLeft}s` : action.label;
    }
  });

  if (doorUnlockCooldownTimer) {
    window.clearTimeout(doorUnlockCooldownTimer);
    doorUnlockCooldownTimer = null;
  }

  if (secondsLeft > 0) {
    doorUnlockCooldownTimer = window.setTimeout(updateDoorUnlockButton, 250);
  }
}

function startDoorUnlockCooldown() {
  doorUnlockCooldownUntil = Date.now() + DOOR_UNLOCK_COOLDOWN_MS;
  updateDoorUnlockButton();
}

async function recordDoorAccessRequest(action) {
  const token = currentAuthSession?.access_token || "";
  if (!token) {
    throw new Error("Please sign in again before requesting door access.");
  }

  const response = await accountScopedFetch("/api/door-access", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      action,
      requestedAt: new Date().toISOString(),
      source: "app"
    })
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not save door access log.");
  }

  if (body.entry) {
    doorAccessEntries = [
      mapDoorAccessEntryRow(body.entry),
      ...doorAccessEntries.filter((entry) => entry.id !== body.entry.id)
    ];
  }

  return body.entry;
}

function bindDoorUnlockControl() {
  updateDoorUnlockButton();

  document.querySelectorAll("[data-door-action]").forEach((button) => button.addEventListener("click", async () => {
    if (doorUnlockCooldownSecondsLeft() > 0) return;

    const action = DOOR_ACTIONS.find((item) => item.key === button.dataset.doorAction);
    if (!action) return;

    startDoorUnlockCooldown();
    setDoorUnlockStatus(`Sending ${action.statusLabel}...`);

    try {
      await recordDoorAccessRequest(action.key);
      setDoorUnlockStatus(`${action.label} sent and logged.`, "success");
    } catch (error) {
      console.error("Door unlock request failed.", error);
      setDoorUnlockStatus(`${action.label} failed. Try again after the countdown.`, "error");
    }
  }));
}

function renderAboutPage() {
  const root = document.getElementById("feedbackContent");

  if (!root) return;

  root.innerHTML = `
    <section class="about-app-shell">
      <header class="about-app-hero">
        <img src="../Images/LOGOS/LOGO.png" alt="RORC" />
        <p class="eyebrow">Ruth Obenchain Recreation Center</p>
        <h2>About RORC</h2>
        <p>RORC is a community-operated gym in Bly, Oregon. This app supports member sign-in, guest access, heater records, account information, and calendar updates.</p>
      </header>

      <section class="about-app-grid" aria-label="About RORC details">
        <article class="about-app-card">
          <span>History</span>
          <h3>Built for Community Use</h3>
          <p>The facility has served as a local space where families, teams, and community groups can gather, stay active, and host events.</p>
        </article>
        <article class="about-app-card">
          <span>Operations</span>
          <h3>Membership and Events</h3>
          <p>Members use this app for sign-ins and account tools, while the website provides rentals, projects, and support pages for facility operations.</p>
        </article>
        <article class="about-app-card">
          <span>Location</span>
          <h3>Bly, Oregon</h3>
          <p>RORC is managed by the Bly Community Action Team and serves residents and visitors through open gym nights, contracts, and community programming.</p>
        </article>
      </section>

      <section class="about-app-links">
        <button class="about-app-link-card" data-about-action="website" type="button">
          <span>Visit</span>
          <strong>RORC Website</strong>
          <small>Open the main website homepage.</small>
        </button>
        <button class="about-app-link-card" data-about-action="fullAbout" type="button">
          <span>Read</span>
          <strong>Full About Page</strong>
          <small>View the complete RORC history and story page.</small>
        </button>
        <button class="about-app-link-card" data-about-action="support" type="button">
          <span>Contact</span>
          <strong>Support Page</strong>
          <small>Get contact details for memberships and facility questions.</small>
        </button>
      </section>

      <p class="about-app-credit">Built and maintained by <a href="https://n3xra.com" target="_blank" rel="noopener">N3XRA</a></p>
    </section>
  `;

  bindAboutPageActions();
}

function renderFeedbackPage() {
  const root = document.getElementById("feedbackContent");
  const member = findMember(appUserSession.memberId);
  const account = member ? accountForMember(member) : null;

  if (!root) return;

  root.innerHTML = `
    <section class="feedback-shell feedback-compose">
      <form id="feedbackForm" class="feedback-form">
        <input id="feedbackMemberName" type="hidden" value="${escapeAttribute(member?.memberName || "")}" />
        <input id="feedbackAccountNumber" type="hidden" value="${escapeAttribute(displayAccountNumberForMember(member))}" />

        <label>
          <span>Feedback type</span>
          <select id="feedbackType">
            <option value="Bug Report">Bug Report</option>
            <option value="Feature Request">Feature Request</option>
            <option value="Usability">Usability</option>
            <option value="General" selected>General</option>
          </select>
        </label>

        <label>
          <span>Subject (optional)</span>
          <input id="feedbackSubject" type="text" maxlength="120" />
        </label>

        <label class="feedback-message-field">
          <span>Message</span>
          <textarea id="feedbackMessage" rows="8" maxlength="4000" placeholder="Tell us what happened or what you’d like to improve…" required></textarea>
        </label>

        <div class="feedback-actions">
          <button id="feedbackSubmit" type="submit">Send Feedback</button>
          <p id="feedbackResult" class="feedback-result" aria-live="polite"></p>
        </div>
      </form>
    </section>
  `;

  bindFeedbackActions();
}

function setFeedbackResult(message, tone = "default") {
  const result = document.getElementById("feedbackResult");
  if (!result) return;
  result.textContent = message;
  result.dataset.tone = tone;
}

async function submitFeedback(event) {
  event.preventDefault();

  const submitButton = document.getElementById("feedbackSubmit");
  const feedbackType = String(document.getElementById("feedbackType")?.value || "General").trim();
  const subject = String(document.getElementById("feedbackSubject")?.value || "").trim();
  const message = String(document.getElementById("feedbackMessage")?.value || "").trim();
  const memberName = String(document.getElementById("feedbackMemberName")?.value || "").trim();
  const accountNumber = String(document.getElementById("feedbackAccountNumber")?.value || "").trim();
  const token = currentAuthSession?.access_token || "";

  if (!message) {
    setFeedbackResult("Please enter a message before sending.", "error");
    return;
  }

  if (!token) {
    setFeedbackResult("Your session expired. Please sign in again.", "error");
    return;
  }

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Sending...";
  }
  setFeedbackResult("Sending feedback...");

  try {
    const response = await appApiFetch("/api/app-feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        feedbackType,
        subject,
        message,
        memberName,
        accountNumber
      })
    });

    const body = await response.json().catch(() => ({}));

    if (!response.ok || body.success === false) {
      throw new Error(body.error || "Could not send feedback.");
    }

    const messageInput = document.getElementById("feedbackMessage");
    const subjectInput = document.getElementById("feedbackSubject");
    if (messageInput) messageInput.value = "";
    if (subjectInput) subjectInput.value = "";
    setFeedbackResult("Feedback sent. Thank you.", "success");
  } catch (error) {
    setFeedbackResult(error.message || "Could not send feedback.", "error");
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Send Feedback";
    }
  }
}

function bindFeedbackActions() {
  const form = document.getElementById("feedbackForm");
  if (!form) return;
  form.addEventListener("submit", submitFeedback);
}

async function loadAutomationSettings() {
  const token = currentAuthSession?.access_token || "";
  const response = await appApiFetch("/api/automation-settings", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not load automation settings.");
  }

  return body.settings || {};
}

async function saveAutomationSettings(settings) {
  const token = currentAuthSession?.access_token || "";
  const response = await appApiFetch("/api/automation-settings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ settings })
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not save automation settings.");
  }
}

async function loadThermostatSystemAccess() {
  const token = currentAuthSession?.access_token || "";
  if (!token) return defaultThermostatSystemAccess();
  const response = await appApiFetch("/api/thermostat-system-access", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not load thermostat access settings.");
  }
  return normalizeThermostatSystemAccess(body.settings || {});
}

async function renderAutomationSettingsPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;

  deferContentUntilReady(root);

  root.innerHTML = `
    <section class="feedback-shell automation-shell">
      <header class="feedback-hero automation-hero">
        <p class="eyebrow">Admin</p>
        <h2>Bot Settings</h2>
        <p>Control automations, alert recipients, and account access policy from one place.</p>
      </header>

      <form id="automationSettingsForm" class="feedback-form automation-form" autocomplete="off">
        <section class="automation-grid">
          <article id="gymLightsOnCard" class="automation-card">
            <h3>Gym Lights On</h3>
            <p>Triggers opening flow and optional AC fan assist.</p>
            <label class="automation-toggle">
              <input id="gymLightsOnEnabled" type="checkbox" />
              <span>Enable automation</span>
            </label>
            <label class="automation-toggle">
              <input id="gymLightsOnStep1Enabled" type="checkbox" />
              <span>Stage 1 Announcement</span>
            </label>
            <label class="automation-toggle">
              <input id="gymLightsOnStep2Enabled" type="checkbox" />
              <span>Stage 2 Trigger</span>
            </label>
            <label class="automation-toggle">
              <input id="gymLightsOnHalfLightsEnabled" type="checkbox" />
              <span>Use Half Lights Schedule</span>
            </label>
            <label>
              <span>Half Lights Start</span>
              <input id="gymLightsOnHalfLightsStartTime" type="time" />
            </label>
            <label>
              <span>Half Lights End</span>
              <input id="gymLightsOnHalfLightsEndTime" type="time" />
            </label>
            <label class="automation-toggle">
              <input id="gymLightsOnSmsEnabled" type="checkbox" />
              <span>Stage 3 SMS</span>
            </label>
            <label>
              <span>SMS recipients</span>
              <input id="gymLightsOnSmsRecipients" class="member-picker-value" type="hidden" />
              <button
                id="gymLightsOnSmsRecipientsPicker"
                class="member-picker-button multi-member-picker-button"
                data-member-multi-picker="gymLightsOnSmsRecipients"
                data-member-picker-source="adminSmsRecipients"
                data-member-picker-placeholder="Select admin contacts"
                data-member-picker-title="Opening SMS Recipients"
                type="button"
              >
                <span class="member-picker-selected">
                  <span class="member-picker-placeholder">Select admin contacts</span>
                </span>
                <span class="member-picker-plus" aria-hidden="true">+</span>
              </button>
            </label>
            <label class="automation-toggle">
              <input id="gymLightsOnAcFanEnabled" type="checkbox" />
              <span>Stage 4 Fan On</span>
            </label>
          </article>

          <article id="gymLightsOffCard" class="automation-card">
            <h3>Gym Lights Off</h3>
            <p>Triggers closing flow and optional AC fan reset.</p>
            <label class="automation-toggle">
              <input id="gymLightsOffEnabled" type="checkbox" />
              <span>Enable automation</span>
            </label>
            <label class="automation-toggle">
              <input id="gymLightsOffStep1Enabled" type="checkbox" />
              <span>Stage 1 Announcement</span>
            </label>
            <label class="automation-toggle">
              <input id="gymLightsOffStep2Enabled" type="checkbox" />
              <span>Stage 2 Trigger</span>
            </label>
            <label class="automation-toggle">
              <input id="gymLightsOffSmsEnabled" type="checkbox" />
              <span>Stage 3 SMS</span>
            </label>
            <label>
              <span>SMS recipients</span>
              <input id="gymLightsOffSmsRecipients" class="member-picker-value" type="hidden" />
              <button
                id="gymLightsOffSmsRecipientsPicker"
                class="member-picker-button multi-member-picker-button"
                data-member-multi-picker="gymLightsOffSmsRecipients"
                data-member-picker-source="adminSmsRecipients"
                data-member-picker-placeholder="Select admin contacts"
                data-member-picker-title="Closing SMS Recipients"
                type="button"
              >
                <span class="member-picker-selected">
                  <span class="member-picker-placeholder">Select admin contacts</span>
                </span>
                <span class="member-picker-plus" aria-hidden="true">+</span>
              </button>
            </label>
            <label class="automation-toggle">
              <input id="gymLightsOffAcFanEnabled" type="checkbox" />
              <span>Stage 4 Fan Off</span>
            </label>
          </article>

          <article class="automation-card">
            <h3>Heater Controls</h3>
            <p>Master switch controls for heating automations.</p>
            <label class="automation-toggle">
              <input id="heaterOnEnabled" type="checkbox" />
              <span>Enable heater-on sequence</span>
            </label>
            <label class="automation-toggle">
              <input id="heaterOffEnabled" type="checkbox" />
              <span>Enable heater-off sequence</span>
            </label>
            <label class="automation-toggle">
              <input id="thermostatHeatEnabled" type="checkbox" />
              <span>Allow Heat selection</span>
            </label>
            <label class="automation-toggle">
              <input id="thermostatAcEnabled" type="checkbox" />
              <span>Allow AC selection</span>
            </label>
          </article>
        </section>

        <div class="feedback-actions">
          <button id="automationSettingsSave" type="submit">Save Settings</button>
          <p id="automationSettingsResult" class="feedback-result" aria-live="polite"></p>
        </div>

        <hr class="settings-divider" />
        <header class="feedback-hero" style="margin-top:0;">
          <p class="eyebrow">Access</p>
          <h2>Account Type Access</h2>
          <p>Edit allowed days/times and temporarily restrict sign-in for each account type.</p>
        </header>

        ${renderAccountTypePolicyFields()}
      </form>
    </section>
  `;

  await ensureResource("directory");
  if (appState.currentRoute !== "message") return;
  await bindAutomationSettingsActions({ silentInitialLoad: true });
  revealReadyContent(root);
}

function renderAccountTypePolicyFields() {
  const orderedTypes = ["Account Manager", "Kiosk Account", "Special Access Account", "Active Membership", "Work Exchange Membership Program", "Weight Room Only", "Open Gym Only", "Rental Account", "RESTRICTED ACCOUNT"];
  const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];
  return `
    <section class="account-type-policy-grid">
      ${orderedTypes.map((type) => {
    const key = type.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    return `
          <article class="policy-card">
            <h3>${escapeHtml(type)}</h3>
            <label class="automation-toggle">
              <input id="policy_${key}_can_sign_in" type="checkbox" />
              <span>Allow sign-in</span>
            </label>
            <label class="automation-toggle">
              <input id="policy_${key}_bypass" type="checkbox" />
              <span>24/7 bypass time windows</span>
            </label>
            <fieldset class="policy-days" aria-label="Allowed days">
              <legend>Allowed days</legend>
              ${dayLabels.map((label, dayIndex) => `
                <label class="policy-day-chip">
                  <input id="policy_${key}_day_${dayIndex}" type="checkbox" />
                  <span>${label}</span>
                </label>
              `).join("")}
            </fieldset>
            <label>
              <span>Start time</span>
              <input id="policy_${key}_start" type="time" />
            </label>
            <label>
              <span>End time</span>
              <input id="policy_${key}_end" type="time" />
            </label>
          </article>
        `;
  }).join("")}
    </section>
  `;
}

async function renderContractReviewsPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;

  deferContentUntilReady(root);

  try {
    const token = currentAuthSession?.access_token || "";
    if (!token) throw new Error("Log in again before loading reviews.");

    const response = await appApiFetch("/api/signup-reviews", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.success === false) {
      throw new Error(body.error || "Could not load account reviews.");
    }

    renderContractReviewList(body.reviews || []);
  } catch (error) {
    revealReadyContent(root);
    root.innerHTML = `
      <section class="empty-state">
        <p>${escapeHtml(error.message || "Could not load account reviews.")}</p>
      </section>
    `;
  }
}

function renderContractReviewList(reviews) {
  const root = document.getElementById("feedbackContent");
  if (!root) return;
  revealReadyContent(root);

  const pending = reviews.filter((review) => review.adminReviewStatus === "pending");
  const reviewed = reviews.filter((review) => review.adminReviewStatus !== "pending").slice(0, 50);
  contractReviewPendingCount = pending.length;
  updateContractReviewBadge();

  root.innerHTML = `
    <section class="live-record-page">
      <header class="account-page-heading">
        <div>
          <p class="eyebrow">Admin Approval</p>
          <h2>Account Reviews</h2>
          <p>Pending accounts stay restricted until approved.</p>
        </div>
      </header>
      <p id="contractReviewResult" class="auth-message" aria-live="polite"></p>
      ${pending.length ? `
        <div class="detail-card">
          <ol class="record-list heater-record-list">
            ${pending.map(renderContractReviewCard).join("")}
          </ol>
        </div>
      ` : `
        <section class="empty-state">
          <p>No pending account reviews.</p>
        </section>
      `}
      ${reviewed.length ? `
        <header class="account-page-heading contract-review-history-heading">
          <div>
            <p class="eyebrow">History</p>
            <h2>Recent Reviews</h2>
          </div>
        </header>
        <div class="detail-card">
          <ol class="record-list heater-record-list">
            ${reviewed.map(renderContractReviewCard).join("")}
          </ol>
        </div>
      ` : ""}
    </section>
  `;

  bindContractReviewActions();
}

function renderContractReviewCard(review) {
  const pending = review.adminReviewStatus === "pending";
  const applicantName = review.applicantName || "this applicant";
  const statusLabel = pending ? "Pending" : review.adminReviewStatus === "approved" ? "Approved" : "Rejected";
  const statusClass = pending ? "pending" : review.adminReviewStatus === "approved" ? "paid" : "overdue";
  const meta = [
    review.source,
    review.accountNumber ? `Acct ${review.accountNumber}` : "",
    review.contractSignedAt ? `Signed ${formatShortDateTime(review.contractSignedAt)}` : `Created ${formatShortDateTime(review.createdAt)}`
  ].filter(Boolean).join(" · ");

  return `
    <li
      data-contract-review-id="${escapeAttribute(review.id)}"
      data-contract-review-email="${escapeAttribute(review.applicantEmail || "")}"
      data-contract-review-email-enabled="${review.reviewEmailWillSend ? "true" : "false"}"
    >
      <strong class="heater-record-event">${escapeHtml(review.applicantName || "Unknown applicant")}</strong>
      <span class="heater-record-meta">${escapeHtml(meta)}</span>
      <button class="heater-state-action is-${escapeAttribute(statusClass)}" type="button" disabled>${escapeHtml(statusLabel)}</button>
      <p class="heater-record-message">
        ${escapeHtml(review.applicantEmail || "No email")} · ${escapeHtml(review.applicantPhone || "No phone")}<br />
        Requested: ${escapeHtml(review.requestedAccountType || "Not set")} · Current: ${escapeHtml(review.currentAccountType || "Not set")}<br />
        Billing: ${escapeHtml(review.billingStatus || "none")} · Plan: ${escapeHtml(review.planLabel || "Not set")} · Children: ${review.householdCount || 0}
        ${review.adminReviewNotes ? `<br />Notes: ${escapeHtml(review.adminReviewNotes)}` : ""}
      </p>
      ${pending ? `
        <div class="contract-review-actions" aria-label="Review ${escapeAttribute(applicantName)}">
          <button class="contract-review-button is-reject" data-contract-review-action="reject" data-contract-review-id="${escapeAttribute(review.id)}" type="button">
            Reject ${escapeHtml(applicantName)}
          </button>
          <button class="contract-review-button is-approve" data-contract-review-action="approve" data-contract-review-id="${escapeAttribute(review.id)}" type="button">
            Approve ${escapeHtml(applicantName)}
          </button>
        </div>
        <div class="contract-review-action-panel" data-contract-review-panel="${escapeAttribute(review.id)}"></div>
      ` : ""}
    </li>
  `;
}

function bindContractReviewActions() {
  document.querySelectorAll("[data-contract-review-action]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.contractReviewAction === "approve") {
        approveContractReviewFromCard(button);
        return;
      }
      showContractReviewActionForm(button);
    });
  });
}

async function approveContractReviewFromCard(button) {
  const contractId = String(button.dataset.contractReviewId || "").trim();
  const row = button.closest("li[data-contract-review-id]");
  if (!contractId || !row) return;
  await showContractReviewPreview(row, contractId, "approve", "");
}

function showContractReviewActionForm(button) {
  const contractId = button.dataset.contractReviewId;
  const action = button.dataset.contractReviewAction;
  const row = button.closest("li[data-contract-review-id]");
  const panel = row?.querySelector(`[data-contract-review-panel="${CSS.escape(contractId)}"]`);
  if (!contractId || !action || !panel) return;

  const isReject = action === "reject";
  const hasEmail = Boolean(String(row.dataset.contractReviewEmail || "").trim());
  panel.innerHTML = `
      <div class="admin-message-action-form">
        <div class="admin-message-description">
          <span class="admin-message-label-row">
            <span>Description ${isReject ? "<mark>*</mark>" : ""}</span>
            ${hasEmail ? "" : "<span class=\"admin-delivery-notice is-muted\">No email address on file</span>"}
          </span>
          <textarea class="rental-action-textarea" id="contract-review-notes-${escapeAttribute(contractId)}" rows="3"
            placeholder="${isReject ? "Reason for rejecting this account..." : "Optional approval note..."}"></textarea>
        </div>
        <div class="rental-action-btns">
          <button class="rental-btn rental-btn-ghost" data-contract-review-back="${escapeAttribute(contractId)}" type="button">Back</button>
          <button class="rental-btn ${isReject ? "rental-btn-decline" : "rental-btn-confirm"}" data-contract-review-submit="${escapeAttribute(contractId)}" type="button">
            ${isReject ? "Reject Account" : "Approve Account"}
          </button>
        </div>
        <p class="rental-action-error" id="contract-review-error-${escapeAttribute(contractId)}" hidden></p>
    </div>
  `;

  const textarea = panel.querySelector(`#contract-review-notes-${CSS.escape(contractId)}`);
  const error = panel.querySelector(`#contract-review-error-${CSS.escape(contractId)}`);

  panel.querySelector("[data-contract-review-back]")?.addEventListener("click", () => {
    panel.innerHTML = "";
  });

  panel.querySelector("[data-contract-review-submit]")?.addEventListener("click", () => {
    const notes = textarea?.value.trim() || "";
    if (isReject && !notes) {
      if (error) {
        error.textContent = "Description is required when rejecting.";
        error.hidden = false;
      }
      return;
    }
    showContractReviewPreview(row, contractId, action, notes);
  });

  panel.scrollIntoView({ behavior: "smooth", block: "center" });
  window.setTimeout(() => textarea?.focus(), 250);
}

async function showContractReviewPreview(row, contractId, action, notes = "") {
  const panel = row?.querySelector(`[data-contract-review-panel="${CSS.escape(contractId)}"]`);
  const actionButtons = [...(row?.querySelectorAll("[data-contract-review-action]") || [])];
  if (!panel) return;

  actionButtons.forEach((button) => {
    button.disabled = true;
  });
  panel.hidden = false;
  panel.innerHTML = '<p class="contract-review-inline-result" role="status">Preparing email preview...</p>';

  try {
    const preview = await fetchAutomatedMessagePreview({
      type: "signup_review",
      contractId,
      action,
      notes
    });
    const applicantName = row.querySelector(".heater-record-event")?.textContent?.trim() || "this applicant";
    const finalLabel = action === "approve" ? "Approve & Send" : "Reject & Send";

    panel.innerHTML = `
      <section class="contract-review-preview" aria-label="Email preview for ${escapeAttribute(applicantName)}">
        <header>
          <div>
            <span class="contract-review-preview-kicker">Email preview</span>
            <strong>${escapeHtml(preview.deliveryLabel || (preview.willSend ? "Email will be sent" : "No email will be sent"))}</strong>
          </div>
        </header>
        <dl>
          <div><dt>To</dt><dd>${escapeHtml(preview.to || "No email address")}</dd></div>
        </dl>
        <label class="contract-review-preview-field">
          <span>Subject</span>
          <input data-contract-preview-subject type="text" maxlength="200" value="${escapeAttribute(preview.subject || "")}" />
        </label>
        <label class="contract-review-preview-field">
          <span>Message</span>
          <textarea data-contract-preview-message rows="7" maxlength="5000">${escapeHtml(preview.message || preview.text || "")}</textarea>
        </label>
        <p class="rental-action-error" data-contract-preview-error hidden></p>
        <div class="contract-review-preview-actions">
          <button class="contract-review-button" data-contract-preview-cancel type="button">Cancel</button>
          <button class="contract-review-button is-approve" data-contract-preview-confirm type="button">
            ${preview.willSend ? finalLabel : (action === "approve" ? "Approve Account" : "Reject Account")}
          </button>
        </div>
      </section>
    `;

    panel.querySelector("[data-contract-preview-cancel]")?.addEventListener("click", () => {
      panel.innerHTML = "";
      actionButtons.forEach((button) => {
        button.disabled = false;
      });
    });
    panel.querySelector("[data-contract-preview-confirm]")?.addEventListener("click", () => {
      const emailSubject = panel.querySelector("[data-contract-preview-subject]")?.value.trim() || "";
      const emailMessage = panel.querySelector("[data-contract-preview-message]")?.value.trim() || "";
      const previewError = panel.querySelector("[data-contract-preview-error]");
      if (preview.willSend && (!emailSubject || !emailMessage)) {
        if (previewError) {
          previewError.textContent = "Add both an email subject and message before sending.";
          previewError.hidden = false;
        }
        return;
      }
      submitContractReview(contractId, action, notes, row, { emailSubject, emailMessage });
    });
    panel.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) {
    actionButtons.forEach((button) => {
      button.disabled = false;
    });
    panel.innerHTML = `<p class="contract-review-inline-result is-error" role="alert">${escapeHtml(error.message || "Could not load the email preview. No changes were saved.")}</p>`;
  }
}

async function submitContractReview(contractId, action, notes = "", reviewRow = null, email = {}) {
  const result = document.getElementById("contractReviewResult");
  const row = reviewRow || document.querySelector(`[data-contract-review-id="${CSS.escape(contractId)}"]`);
  const panel = row?.querySelector(`[data-contract-review-panel="${CSS.escape(contractId)}"]`);
  const actionButtons = [...(row?.querySelectorAll("[data-contract-review-action]") || [])];
  const setReviewMessage = (message, isError = false) => {
    if (panel) {
      panel.hidden = false;
      panel.innerHTML = `<p class="contract-review-inline-result${isError ? " is-error" : ""}" role="${isError ? "alert" : "status"}">${escapeHtml(message)}</p>`;
    }
    if (result) result.textContent = message;
  };

  if (action === "reject" && !notes) {
    setReviewMessage("Rejection notes are required.", true);
    return;
  }

  actionButtons.forEach((button) => {
    button.disabled = true;
  });
  setReviewMessage(`${action === "approve" ? "Approving" : "Rejecting"} this account...`);

  try {
    const token = currentAuthSession?.access_token || "";
    if (!token) throw new Error("Log in again before reviewing accounts.");

    const response = await appApiFetch("/api/signup-reviews", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contractId,
        action,
        notes,
        emailSubject: String(email.emailSubject || "").trim(),
        emailMessage: String(email.emailMessage || "").trim()
      })
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.success === false) {
      throw new Error(body.error || "Could not update account review.");
    }

    setReviewMessage(action === "approve" ? "Account approved." : "Account rejected.");
    await refreshContractReviewBadge();
    window.setTimeout(() => renderContractReviewsPage(), 250);
  } catch (error) {
    actionButtons.forEach((button) => {
      button.disabled = false;
    });
    setReviewMessage(error.message || "Could not update account review.", true);
  }
}

async function renderSponsorSubmissionsPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;

  deferContentUntilReady(root);

  try {
    sponsorSubmissions = await fetchSponsorSubmissions();
    sponsorSubmissionsPendingCount = sponsorSubmissions.filter((submission) => submission.status === "submitted").length;
    updateSponsorSubmissionsBadge();
    renderSponsorSubmissionList();
  } catch (error) {
    revealReadyContent(root);
    root.innerHTML = `
      <section class="empty-state">
        <p>${escapeHtml(error.message || "Could not load sponsor submissions.")}</p>
      </section>
    `;
  }
}

async function fetchSponsorSubmissions() {
  const token = currentAuthSession?.access_token || "";
  if (!token) throw new Error("Log in again before loading sponsor submissions.");

  const response = await appApiFetch("/api/sponsor-submissions", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not load sponsor submissions.");
  }
  return Array.isArray(body.submissions) ? body.submissions : [];
}

function renderExistingSponsorBanners() {
  return '<div id="sponsorDirectory"></div>';
}

function renderSponsorSubmissionList() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;
  revealReadyContent(root);

  const statusFilter = String(appState.sponsorSubmissionsFilter || "active");
  const filtered = sponsorSubmissions.filter((submission) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "active") return !["complete", "canceled"].includes(submission.status);
    return submission.status === statusFilter;
  });
  const openCount = sponsorSubmissions.filter((submission) => !["complete", "canceled"].includes(submission.status)).length;
  const submittedCount = sponsorSubmissions.filter((submission) => submission.status === "submitted").length;
  const totalCents = filtered.reduce((sum, submission) => sum + Number(submission.amountCents || 0), 0);

  root.innerHTML = `
    <section class="live-record-page sponsor-review-page">
      <div class="sponsor-workspace-tabs" role="group" aria-label="Sponsor workspace">
        <button type="button" data-sponsor-workspace="banners" aria-pressed="${appState.sponsorWorkspaceView !== "requests"}">Banners &amp; owners</button>
        <button type="button" data-sponsor-workspace="requests" aria-pressed="${appState.sponsorWorkspaceView === "requests"}">Requests &amp; review <span>${openCount}</span></button>
      </div>
      <div data-sponsor-workspace-panel="banners" ${appState.sponsorWorkspaceView === "requests" ? "hidden" : ""}>
        ${renderExistingSponsorBanners()}
      </div>
      <div data-sponsor-workspace-panel="requests" ${appState.sponsorWorkspaceView !== "requests" ? "hidden" : ""}>
      <p id="sponsorSubmissionResult" class="auth-message" aria-live="polite"></p>
      <div class="sponsor-directory-head"><h3>Banner requests <span>${sponsorSubmissions.length}</span></h3></div>
      <div class="sponsor-directory-controls sponsor-request-controls">
        <label>Request status<select data-sponsor-request-filter>
          ${["active", "submitted", "in_review", "invoiced", "paid", "complete", "canceled", "all"].map((filter) => `<option value="${escapeAttribute(filter)}" ${statusFilter === filter ? "selected" : ""}>${escapeHtml(sponsorStatusLabel(filter))}</option>`).join("")}
        </select></label>
      </div>
      <p class="sponsor-directory-count">${filtered.length} shown · ${submittedCount} submitted · ${openCount} in progress · ${formatCurrency(totalCents)}</p>
      ${filtered.length ? `
        <div>
          <ul class="sponsor-submission-list">
            ${filtered.map(renderSponsorSubmissionCard).join("")}
          </ul>
        </div>
      ` : `
        <section class="empty-state">
          <p>No sponsor submissions for this filter.</p>
        </section>
      `}
      </div>
    </section>
  `;

  bindSponsorSubmissionActions();
}

function renderSponsorSubmissionCard(submission) {
  const files = Array.isArray(submission.logoFiles) ? submission.logoFiles : [];
  const invoiceEligible = submission.sponsorshipType === "new" && submission.amountCents === 12500 && submission.priceAcknowledged && !["paid", "complete", "canceled"].includes(submission.status);
  const id = escapeAttribute(submission.id);
  return `
    <li class="sponsor-workspace" data-sponsor-submission-id="${id}">
      <header class="sponsor-workspace-heading">
        <div><p class="sponsor-kicker">${submission.sponsorshipType === "renewal" ? "Renewal" : "New banner"} · ${escapeHtml(formatShortDateTime(submission.createdAt))}</p>
        <h3>${escapeHtml(submission.businessName || "Unnamed sponsor")}</h3></div>
        <span class="sponsor-status-badge is-${escapeAttribute(sponsorStatusClass(submission.status))}">${escapeHtml(sponsorStatusLabel(submission.status))}</span>
      </header>
      <div class="sponsor-workspace-body">
        <div class="sponsor-creative">
          <section class="sponsor-artwork-section" aria-label="Submitted artwork">
            <div class="sponsor-section-heading"><h4>Artwork & attachments</h4><span>${files.length} ${files.length === 1 ? "file" : "files"}</span></div>
            ${files.length ? `<div class="sponsor-artwork-list">${files.map((file) => {
              const isImage = /^image\/(png|jpeg|webp|svg\+xml)$/i.test(file.contentType || "") || /\.(png|jpe?g|webp|svg)$/i.test(file.name || "");
              const label = escapeHtml(file.name || "Uploaded file");
              const visual = isImage && file.signedUrl
                ? `<div class="sponsor-image-stage"><img src="${escapeAttribute(file.signedUrl)}" alt="${escapeAttribute(file.name || "Sponsor artwork")}" loading="lazy" decoding="async" data-sponsor-image><span class="sponsor-image-error" hidden>Preview unavailable. Open the original file below.</span></div>`
                : `<div class="sponsor-file-placeholder"><strong>${/pdf/i.test(file.contentType || file.name || "") ? "PDF" : "FILE"}</strong><span>Open the original to view this attachment</span></div>`;
              return `<figure class="sponsor-artwork">${visual}<figcaption><span>${label}</span>${file.signedUrl ? `<a href="${escapeAttribute(file.signedUrl)}" target="_blank" rel="noopener">Open original ↗</a>` : `<span>Link unavailable — refresh the page</span>`}</figcaption></figure>`;
            }).join("")}</div>` : `<div class="sponsor-no-artwork"><strong>No artwork attached</strong><p>Use the banner text below, or contact the sponsor for a logo or image.</p></div>`}
          </section>
          <section class="sponsor-design-brief" aria-label="Banner design brief">
            <div class="sponsor-section-heading"><h4>Design brief</h4><button type="button" class="sponsor-text-button" data-sponsor-brief="${id}">Copy brief</button></div>
            <div class="sponsor-brief-field"><h5>Text for the banner</h5><p class="${submission.bannerText ? "sponsor-banner-copy" : "sponsor-empty-copy"}">${escapeHtml(submission.bannerText || "No banner text provided.")}</p></div>
            <div class="sponsor-brief-field"><h5>Design requests</h5><p class="${submission.designRequests ? "" : "sponsor-empty-copy"}">${escapeHtml(submission.designRequests || "No additional design requests.")}</p></div>
          </section>
        </div>
        <aside class="sponsor-management" aria-label="Sponsor contact and management">
          <section><h4>Contact</h4><strong>${escapeHtml(submission.contactName || "No contact name")}</strong>
            ${submission.emailAddress ? `<a class="sponsor-contact-link" href="${escapeAttribute(emailHref(submission.emailAddress, "RORC Banner Sponsorship"))}">${escapeHtml(submission.emailAddress)}</a>` : "<p>No email provided</p>"}
            ${submission.phoneNumber ? `<a class="sponsor-contact-link" href="${escapeAttribute(phoneHref(submission.phoneNumber, "tel"))}">${escapeHtml(submission.phoneNumber)}</a>` : ""}
            <button class="sponsor-text-button" data-sponsor-copy="${id}" type="button">Copy contact</button>
          </section>
          <section><h4>Progress</h4><label class="sponsor-status-control"><span>Submission status</span><select data-sponsor-status="${id}">${["submitted", "in_review", "invoiced", "paid", "complete", "canceled"].map((status) => `<option value="${status}" ${submission.status === status ? "selected" : ""}>${escapeHtml(sponsorStatusLabel(status))}</option>`).join("")}</select></label></section>
          <section><h4>Payment</h4><div class="sponsor-payment-total"><strong>${escapeHtml(formatCurrency(submission.amountCents || 0))}</strong><span>Originally selected: ${submission.paymentMethod === "stripe_invoice" ? "Stripe invoice" : "Mail a check"}</span></div>
            <p class="sponsor-payment-note">${submission.sponsorshipType === "new" ? "First year · One-time order" : "Banner renewal"}<br>No automatic renewal</p>
            <p class="sponsor-payment-note">${submission.priceAcknowledged ? "Pricing acknowledged" : "Pricing not acknowledged"}</p>
            ${submission.stripeInvoiceSentAt ? `<p class="sponsor-sent-note">Invoice sent ${escapeHtml(formatShortDateTime(submission.stripeInvoiceSentAt))}</p>` : ""}
            <div class="sponsor-billing-actions">
              ${invoiceEligible && !submission.stripeInvoiceSentAt && submission.stripeInvoiceStatus !== "paid" ? `<button class="rental-btn" data-sponsor-send-invoice="${id}" type="button">Review & send invoice</button>` : ""}
              ${submission.stripeInvoiceUrl ? `<a class="rental-btn rental-btn-ghost" href="${escapeAttribute(submission.stripeInvoiceUrl)}" target="_blank" rel="noopener">Open invoice ↗</a>` : ""}
              ${invoiceEligible ? `<button class="sponsor-text-button" data-sponsor-invoice="${id}" type="button">${submission.stripeInvoiceId ? "Refresh payment status" : "Create without sending"}</button>` : ""}
            </div>
          </section>
          <section><h4>Billing address</h4><form data-sponsor-address="${id}" class="sponsor-directory-form">${window.RORC_SPONSORS.addressFields(submission.billingAddress, "", false)}<button type="submit">Save billing address</button><p role="status"></p></form></section>
          <details class="sponsor-more-actions"><summary>More actions</summary><button class="sponsor-text-button sponsor-delete-button" data-sponsor-delete="${id}" type="button">Delete submission</button></details>
        </aside>
      </div>
    </li>`;
}

function buildSponsorInvoiceConfirmationDetailHtml(submission) {
  return `
    <div class="stripe-invoice-preview">
      <div class="stripe-invoice-preview-head"><span>Stripe Invoice Preview</span><strong>$125.00</strong></div>
      <div class="stripe-invoice-preview-meta">
        <span><small>Billed to</small><strong>${escapeHtml(submission.businessName)}</strong><em>${escapeHtml(submission.emailAddress)}</em></span>
        <span><small>Payment terms</small><strong>${submission.stripeInvoiceId ? "Existing invoice due date applies" : "Due in 30 days"}</strong></span>
      </div>
      <ul class="stripe-invoice-confirm-lines">
        <li><span><strong>Sponsor banner — first year</strong><small>One-time order · No automatic renewal</small></span><b>$125.00</b></li>
      </ul>
      <div class="stripe-invoice-preview-total"><span>Total</span><strong>$125.00</strong></div>
    </div>`;
}

async function createSponsorBannerInvoice(id, button, mode = "create") {
  const submission = sponsorSubmissions.find((item) => item.id === id);
  if (!submission || button.disabled) return;
  button.disabled = true;
  const result = document.getElementById("sponsorSubmissionResult");
  try {
    if (mode === "send") {
      const confirmed = await openLinkedDeleteDialog({
        title: "Send Stripe Invoice?",
        message: "Review the banner invoice below. Stripe will email it to the sponsor shown. The request stays invoiced until payment is received.",
        detailHtml: buildSponsorInvoiceConfirmationDetailHtml(submission),
        confirmLabel: "Send Invoice",
        cancelLabel: "Cancel"
      });
      if (!confirmed) return;
    }
    result.textContent = mode === "send" ? "Sending Stripe invoice..." : "Preparing invoice...";
    const body = await postSponsorSubmissionAction({ id, action: "invoice", mode });
    const message = mode === "send"
      ? (body.invoice?.alreadySent ? "This invoice was already sent. Open Invoice to view it." : `Invoice sent to ${submission.emailAddress}.`)
      : "One-time invoice ready. Open Invoice to view it, or Send Invoice to email it from here.";
    try {
      sponsorSubmissions = await fetchSponsorSubmissions();
      sponsorSubmissionsPendingCount = sponsorSubmissions.filter((item) => item.status === "submitted").length;
      updateSponsorSubmissionsBadge();
      renderSponsorSubmissionList();
      document.getElementById("sponsorSubmissionResult").textContent = message;
    } catch {
      result.textContent = `${message} Refresh this page to update the list.`;
    }
  } catch (error) {
    result.textContent = error.message || "Could not prepare or send invoice. Try again to reuse the same invoice.";
  } finally {
    button.disabled = false;
  }
}

function bindSponsorSubmissionActions() {
  document.querySelectorAll("[data-sponsor-workspace]").forEach((button) => {
    button.addEventListener("click", () => {
      appState.sponsorWorkspaceView = button.dataset.sponsorWorkspace;
      document.querySelectorAll("[data-sponsor-workspace]").forEach((tab) => {
        tab.setAttribute("aria-pressed", String(tab.dataset.sponsorWorkspace === appState.sponsorWorkspaceView));
      });
      document.querySelectorAll("[data-sponsor-workspace-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.sponsorWorkspacePanel !== appState.sponsorWorkspaceView;
      });
    });
  });
  document.querySelectorAll('[data-sponsor-address]').forEach(form => {
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button'), result = form.querySelector('[role="status"]');
      button.disabled = true;
      try {
        const body = await postSponsorSubmissionAction({id:form.dataset.sponsorAddress,action:'billing_address',billingAddress:Object.fromEntries(new FormData(form))});
        sponsorSubmissions = sponsorSubmissions.map(item => item.id === body.submission.id ? body.submission : item);
        result.textContent = 'Billing address saved.';
      } catch(error) { result.textContent = error.message; }
      finally { button.disabled = false; }
    });
  });
  window.RORC_SPONSORS?.mount(document.getElementById("sponsorDirectory"), currentAuthSession?.access_token, appApiFetch);

  document.querySelectorAll("[data-sponsor-image]").forEach((image) => {
    const showFallback = () => {
      image.hidden = true;
      image.nextElementSibling.hidden = false;
    };
    image.addEventListener("error", showFallback, { once: true });
    if (image.complete && !image.naturalWidth) showFallback();
  });
  document.querySelectorAll("[data-sponsor-brief]").forEach((button) => {
    button.addEventListener("click", async () => {
      const result = document.getElementById("sponsorSubmissionResult");
      const submission = sponsorSubmissions.find((item) => item.id === button.dataset.sponsorBrief);
      if (!submission) return;
      try {
        await navigator.clipboard.writeText([
          submission.businessName,
          "Banner text:", submission.bannerText || "Not provided",
          "Design requests:", submission.designRequests || "None provided",
          "Attachments:", ...(submission.logoFiles || []).map((file) => file.name)
        ].join("\n"));
        button.textContent = "Brief copied";
        result.textContent = "Banner design brief copied.";
      } catch {
        result.textContent = "Could not copy the brief. Select and copy the text below.";
      }
    });
  });
  document.querySelectorAll("[data-sponsor-send-invoice]").forEach((button) => {
    button.addEventListener("click", () => createSponsorBannerInvoice(button.dataset.sponsorSendInvoice, button, "send"));
  });
  document.querySelectorAll("[data-sponsor-invoice]").forEach((button) => {
    button.addEventListener("click", () => createSponsorBannerInvoice(button.dataset.sponsorInvoice, button));
  });
  document.querySelector("[data-sponsor-request-filter]")?.addEventListener("change", (event) => {
    appState.sponsorSubmissionsFilter = event.target.value || "active";
    renderSponsorSubmissionList();
  });

  document.querySelectorAll("[data-sponsor-status]").forEach((select) => {
    select.addEventListener("change", () => {
      updateSponsorSubmissionStatus(select.dataset.sponsorStatus || "", select.value, select);
    });
  });

  document.querySelectorAll("[data-sponsor-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const result = document.getElementById("sponsorSubmissionResult");
      try {
        const submission = sponsorSubmissions.find((item) => item.id === button.dataset.sponsorCopy);
        const text = [
          submission?.businessName,
          submission?.contactName,
          submission?.emailAddress,
          submission?.phoneNumber
        ].filter(Boolean).join("\n");
        if (!text) throw new Error("No contact info to copy.");
        if (!navigator.clipboard?.writeText) throw new Error("Clipboard is not available.");
        await navigator.clipboard.writeText(text);
        if (result) result.textContent = "Sponsor contact copied.";
      } catch (error) {
        if (result) result.textContent = error.message || "Could not copy contact.";
      }
    });
  });

  document.querySelectorAll("[data-sponsor-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      deleteSponsorSubmission(button.dataset.sponsorDelete || "", button);
    });
  });
}

async function updateSponsorSubmissionStatus(id, status, control) {
  const result = document.getElementById("sponsorSubmissionResult");
  if (!id || !status) return;
  if (result) result.textContent = "Updating sponsor status...";
  control.disabled = true;

  try {
    await postSponsorSubmissionAction({ id, action: "status", status });
    sponsorSubmissions = sponsorSubmissions.map((submission) => (
      submission.id === id ? { ...submission, status } : submission
    ));
    sponsorSubmissionsPendingCount = sponsorSubmissions.filter((submission) => submission.status === "submitted").length;
    updateSponsorSubmissionsBadge();
    if (result) result.textContent = "Sponsor status updated.";
    renderSponsorSubmissionList();
  } catch (error) {
    if (result) result.textContent = error.message || "Could not update sponsor status.";
    control.disabled = false;
  }
}

async function deleteSponsorSubmission(id, button) {
  const result = document.getElementById("sponsorSubmissionResult");
  if (!id) return;

  const submission = sponsorSubmissions.find((item) => item.id === id);
  const label = submission?.businessName || "this sponsor submission";
  if (!window.confirm(`Delete ${label}? This will also remove uploaded sponsor files.`)) return;

  if (result) result.textContent = "Deleting sponsor submission...";
  button.disabled = true;

  try {
    await postSponsorSubmissionAction({ id, action: "delete" });
    sponsorSubmissions = sponsorSubmissions.filter((item) => item.id !== id);
    sponsorSubmissionsPendingCount = sponsorSubmissions.filter((item) => item.status === "submitted").length;
    updateSponsorSubmissionsBadge();
    if (result) result.textContent = "Sponsor submission deleted.";
    renderSponsorSubmissionList();
  } catch (error) {
    if (result) result.textContent = error.message || "Could not delete sponsor submission.";
    button.disabled = false;
  }
}

async function postSponsorSubmissionAction(payload) {
  const token = currentAuthSession?.access_token || "";
  if (!token) throw new Error("Log in again before updating sponsor submissions.");

  const response = await appApiFetch("/api/sponsor-submissions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not update sponsor submission.");
  }
  return body;
}

function sponsorStatusLabel(status) {
  const labels = {
    active: "Active",
    all: "All",
    submitted: "Submitted",
    in_review: "In Review",
    invoiced: "Invoiced",
    paid: "Paid",
    complete: "Complete",
    canceled: "Canceled"
  };
  return labels[String(status || "").toLowerCase()] || "Submitted";
}

function sponsorStatusClass(status) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "complete" || normalized === "paid") return "paid";
  if (normalized === "canceled") return "overdue";
  if (normalized === "in_review") return "pending";
  return "currently-on";
}

async function renderNotificationsPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;

  const state = resourceState("messageHistory");
  if (!state.hasValue) root.innerHTML = `<section class="empty-state"><p>Loading message history…</p></section>`;
  try {
    await ensureResource("messageHistory");
  } catch (error) {
    if (!state.hasValue) {
      root.innerHTML = `<section class="empty-state"><p>${escapeHtml(error.message || "Could not load message history.")}</p></section>`;
      return;
    }
  }
  if (appState.currentRoute !== "notificationsEmail") return;

  const historyFilter = String(appState.notificationsHistoryFilter || "all");
  const allRecords = [...notificationDispatchRecords]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 100);
  const records = allRecords.filter((record) => {
    if (historyFilter === "all") return true;
    const channels = record.rawChannels || {};
    if (historyFilter === "in_app") return Boolean(channels.inApp || channels.browser);
    if (historyFilter === "text") return Boolean(channels.text);
    if (historyFilter === "email") return Boolean(channels.email);
    return true;
  });
  root.innerHTML = `
    <section class="announcements-page">
      <header class="announcements-header">
        <div>
          <p class="eyebrow">Member Communications</p>
          <h2>Announcements</h2>
          <p>Send one clear update across text, email, and the RORC app.</p>
        </div>
        <button class="announcements-new-button" type="button" data-announcement-new>
          <span aria-hidden="true">+</span>
          New announcement
        </button>
      </header>

      <div class="announcements-toolbar">
        <div>
          <p class="eyebrow">History</p>
          <h3>${historyFilter === "all" ? "All announcements" : `${historyFilter === "in_app" ? "In-App" : historyFilter[0].toUpperCase() + historyFilter.slice(1)} announcements`}</h3>
        </div>
        <div class="notification-history-tabs" role="tablist" aria-label="Message history channels">
          <button class="notification-history-tab master-logs-tab ${historyFilter === "all" ? "is-active" : ""}" data-notification-history-filter="all" type="button">All</button>
          <button class="notification-history-tab master-logs-tab ${historyFilter === "in_app" ? "is-active" : ""}" data-notification-history-filter="in_app" type="button">In-App</button>
          <button class="notification-history-tab master-logs-tab ${historyFilter === "text" ? "is-active" : ""}" data-notification-history-filter="text" type="button">Text</button>
          <button class="notification-history-tab master-logs-tab ${historyFilter === "email" ? "is-active" : ""}" data-notification-history-filter="email" type="button">Email</button>
        </div>
      </div>
      ${records.length ? `
      <div class="announcements-history">
        <div class="announcements-history-head" aria-hidden="true">
          <span>Announcement</span><span>Audience &amp; channels</span><span>Status</span><span>Date</span>
        </div>
        <ol class="announcements-history-list">
          ${records.map((record) => `
            <li data-notification-item="${escapeAttribute(record.id)}">
              <div class="announcement-history-message">
                <strong>${escapeHtml(record.title)}</strong>
                <p>${escapeHtml(record.message || "")}</p>
              </div>
              <div class="announcement-history-audience">
                <strong>${escapeHtml(record.recipientsLabel)}</strong>
                <span>${escapeHtml(record.channelsLabel)}</span>
              </div>
              <div class="announcement-history-status ${record.scheduledStatus === "failed" || record.warnings?.length ? "is-warning" : ""}">
                <span aria-hidden="true"></span>
                ${escapeHtml(record.statusLabel)}
              </div>
              <time datetime="${escapeAttribute(record.createdAt)}">${escapeHtml(formatShortDateTime(record.createdAt))}</time>
              ${renderScheduledMessageActions(record)}
            </li>
          `).join("")}
        </ol>
      </div>
      ` : `
      <section class="announcements-empty">
        <h3>No announcements here yet</h3>
        <p>Create an announcement or choose a different channel filter.</p>
        <button type="button" data-announcement-new>Create announcement</button>
      </section>
      `}
    </section>
  `;

  document.querySelectorAll("[data-announcement-new]").forEach((button) => button.addEventListener("click", () => {
    render("messageCompose");
  }));
  bindNotificationHistoryFilters();

  bindScheduledMessageActions();
  bindNotificationOpenActions();
}

function renderScheduledMessageActions(record) {
  const scheduledMessageId = String(record.scheduledMessageId || "").trim();
  if (!scheduledMessageId) return "";

  const actions = [];
  if (record.canCancelScheduled) {
    actions.push(`
      <button
        class="rental-btn rental-btn-ghost notification-message-action"
        data-notification-scheduled-action="cancel"
        data-notification-scheduled-id="${escapeAttribute(scheduledMessageId)}"
        type="button"
      >Cancel Scheduled</button>
    `);
  }
  if (record.canDeleteScheduled) {
    actions.push(`
      <button
        class="rental-btn rental-btn-decline notification-message-action"
        data-notification-scheduled-action="delete"
        data-notification-scheduled-id="${escapeAttribute(scheduledMessageId)}"
        type="button"
      >Delete</button>
    `);
  }

  return actions.length
    ? `<div class="rental-card-btn-row notification-history-actions">${actions.join("")}</div>`
    : "";
}

function receptionistMetricLabel(value) {
  return String(value || "unknown").replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function receptionistCountRows(values, emptyLabel) {
  const rows = Object.entries(values || {}).sort((a, b) => b[1] - a[1]);
  if (!rows.length) return `<p class="receptionist-empty">${escapeHtml(emptyLabel)}</p>`;
  return `<div class="receptionist-breakdown">${rows.map(([label, count]) => `
    <div><span>${escapeHtml(receptionistMetricLabel(label))}</span><strong>${Number(count || 0).toLocaleString()}</strong></div>
  `).join("")}</div>`;
}

async function fetchReceptionistAnalytics(range = "30d") {
  const token = currentAuthSession?.access_token || "";
  const response = await appApiFetch(`/api/receptionist-analytics?range=${encodeURIComponent(range)}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw createHttpError(body.error || "Could not load receptionist analytics.", response.status);
  return body;
}

async function fetchReceptionistReviews() {
  const token = currentAuthSession?.access_token || "";
  const response = await appApiFetch("/api/receptionist-reviews", {
    headers: { Authorization: `Bearer ${token}` }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw createHttpError(body.error || "Could not load receptionist reviews.", response.status);
  return body;
}

const receptionistIntentOptions = [
  ["", "No intent assertion"],
  ["simple_question", "Simple question"],
  ["detailed_explanation", "Detailed explanation"],
  ["send_information", "Send information"],
  ["start_form", "Start form"],
  ["check_account", "Check account"],
  ["request_person", "Request person"]
];

function renderReceptionistReviewCard(review) {
  const reasonLabels = (review.reasons || []).map(receptionistMetricLabel).join(" · ");
  return `
    <form class="receptionist-review-card" data-receptionist-review-id="${escapeAttribute(review.id)}">
      <header>
        <div>
          <strong>${escapeHtml(receptionistMetricLabel(review.intent || "Review"))}</strong>
          <small>${escapeHtml(reasonLabels || "Flagged turn")} · ${escapeHtml(formatDateTime(review.createdAt))}</small>
        </div>
        <span class="receptionist-confidence">${review.confidence === null ? "No score" : `Confidence ${Number(review.confidence).toFixed(2)}`}</span>
      </header>
      <div class="receptionist-review-exchange">
        <p><span>Caller</span>${escapeHtml(review.callerUtterance)}</p>
        <p><span>Receptionist</span>${escapeHtml(review.assistantResponse)}</p>
      </div>
      <details class="receptionist-review-details">
        <summary>Correct this turn</summary>
        <div class="receptionist-review-form-grid">
          <label>Issue
            <select data-review-category required>
              <option value="">Choose an issue</option>
              <option value="wrong_information">Wrong information</option>
              <option value="wrong_action">Wrong action or routing</option>
              <option value="confusing">Confusing answer</option>
              <option value="unresolved">Unresolved request</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>What should the receptionist have done?
            <textarea data-review-expected rows="4" maxlength="2400" required></textarea>
          </label>
          <label class="receptionist-eval-toggle">
            <input data-review-save-eval type="checkbox" />
            Add a sanitized regression test
          </label>
          <div class="receptionist-eval-fields" data-review-eval-fields hidden>
            <p>Remove names, phone numbers, account details, and other personal information before saving.</p>
            <label>Reusable caller wording
              <textarea data-review-eval-utterance rows="2" maxlength="800">${escapeHtml(review.callerUtterance)}</textarea>
            </label>
            <label>Expected routing
              <select data-review-expected-intent>
                ${receptionistIntentOptions.map(([value, label]) => `<option value="${value}" ${value === review.intent ? "selected" : ""}>${label}</option>`).join("")}
              </select>
            </label>
            <label>Required answer phrases <small>One per line</small>
              <textarea data-review-required-phrases rows="3" maxlength="2000"></textarea>
            </label>
            <label>Forbidden answer phrases <small>One per line</small>
              <textarea data-review-forbidden-phrases rows="3" maxlength="2000"></textarea>
            </label>
          </div>
          <p class="receptionist-review-result" data-review-result aria-live="polite"></p>
          <div class="receptionist-review-actions">
            <button type="button" data-review-correct>Mark answer correct</button>
            <button type="submit">Save correction</button>
          </div>
        </div>
      </details>
    </form>
  `;
}

async function saveReceptionistReview(form, markCorrect = false) {
  const id = String(form?.dataset?.receptionistReviewId || "");
  const result = form?.querySelector("[data-review-result]");
  const submitButtons = [...(form?.querySelectorAll("button") || [])];
  const saveAsEval = !markCorrect && Boolean(form.querySelector("[data-review-save-eval]")?.checked);
  const payload = markCorrect ? {
    id,
    status: "dismissed",
    issueCategory: "correct",
    expectedBehavior: ""
  } : {
    id,
    status: "corrected",
    issueCategory: String(form.querySelector("[data-review-category]")?.value || ""),
    expectedBehavior: String(form.querySelector("[data-review-expected]")?.value || "").trim(),
    saveAsEval,
    evalUtterance: String(form.querySelector("[data-review-eval-utterance]")?.value || "").trim(),
    expectedIntent: String(form.querySelector("[data-review-expected-intent]")?.value || ""),
    requiredPhrases: String(form.querySelector("[data-review-required-phrases]")?.value || ""),
    forbiddenPhrases: String(form.querySelector("[data-review-forbidden-phrases]")?.value || "")
  };
  if (result) result.textContent = markCorrect ? "Marking correct…" : "Saving correction…";
  submitButtons.forEach((button) => { button.disabled = true; });
  try {
    const token = currentAuthSession?.access_token || "";
    const response = await appApiFetch("/api/receptionist-reviews", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw createHttpError(body.error || "Could not save this review.", response.status);
    await renderReceptionistAnalyticsPage();
  } catch (error) {
    if (result) result.textContent = error.message || "Could not save this review.";
    submitButtons.forEach((button) => { button.disabled = false; });
  }
}

function bindReceptionistReviewControls() {
  document.querySelectorAll("[data-receptionist-review-id]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      saveReceptionistReview(form, false);
    });
    form.querySelector("[data-review-correct]")?.addEventListener("click", () => saveReceptionistReview(form, true));
    form.querySelector("[data-review-save-eval]")?.addEventListener("change", (event) => {
      const fields = form.querySelector("[data-review-eval-fields]");
      if (fields) fields.hidden = !event.target.checked;
    });
  });
}

async function renderReceptionistAnalyticsPage() {
  if (!view) return;
  view.innerHTML = `<section class="empty-state"><p>Loading receptionist analytics…</p></section>`;
  try {
    const [data, reviewData] = await Promise.all([
      fetchReceptionistAnalytics(receptionistAnalyticsRange),
      fetchReceptionistReviews()
    ]);
    const summary = data.summary || {};
    const activity = data.activity || {};
    const latency = data.latency || {};
    const issues = Array.isArray(data.recentIssues) ? data.recentIssues : [];
    const reviews = Array.isArray(reviewData.reviews) ? reviewData.reviews : [];
    const pendingReviews = reviews.filter((review) => review.status === "pending");
    const evalCases = Array.isArray(reviewData.evalCases) ? reviewData.evalCases : [];
    view.innerHTML = `
      <section class="receptionist-analytics-shell">
        <header class="receptionist-analytics-header">
          <div>
            <p class="page-kicker">AI Receptionist</p>
            <h2>Call reliability</h2>
            <p>Private caller wording is visible only here for seven days. PIN entries and guided-form answers are never recorded.</p>
          </div>
          <label>Range
            <select id="receptionistAnalyticsRange">
              ${["7d", "30d", "90d"].map((range) => `<option value="${range}" ${range === data.range ? "selected" : ""}>${range.replace("d", " days")}</option>`).join("")}
            </select>
          </label>
        </header>
        <div class="receptionist-metric-grid">
          <article><span>Calls</span><strong>${Number(summary.calls || 0).toLocaleString()}</strong></article>
          <article><span>Completed</span><strong>${Number(summary.completionRate || 0).toFixed(1)}%</strong></article>
          <article><span>Recognized callers</span><strong>${Number(summary.recognizedCallers || 0).toLocaleString()}</strong></article>
          <article><span>Verified accounts</span><strong>${Number(summary.verifiedAccounts || 0).toLocaleString()}</strong></article>
          <article><span>Texts sent</span><strong>${Number(activity.textsSent || 0).toLocaleString()}</strong></article>
          <article><span>SMS failures</span><strong>${Number(activity.smsFailures || 0).toLocaleString()}</strong></article>
          <article><span>Forms started</span><strong>${Number(activity.formsStarted || 0).toLocaleString()}</strong></article>
          <article><span>Transfers</span><strong>${Number(activity.transfers || 0).toLocaleString()}</strong></article>
        </div>
        <div class="receptionist-detail-grid">
          <article><h3>Intent routing</h3>${receptionistCountRows(data.intents, "No routed requests in this range.")}</article>
          <article><h3>Call outcomes</h3>${receptionistCountRows(data.outcomes, "No completed outcomes in this range.")}</article>
          <article>
            <h3>Performance</h3>
            <div class="receptionist-breakdown">
              <div><span>Router average</span><strong>${Number(latency.routeAverageMs || 0).toLocaleString()} ms</strong></div>
              <div><span>Router p95</span><strong>${Number(latency.routeP95Ms || 0).toLocaleString()} ms</strong></div>
              <div><span>Answer average</span><strong>${Number(latency.answerAverageMs || 0).toLocaleString()} ms</strong></div>
              <div><span>Answer p95</span><strong>${Number(latency.answerP95Ms || 0).toLocaleString()} ms</strong></div>
            </div>
          </article>
          <article>
            <h3>Routing health</h3>
            <div class="receptionist-breakdown">
              <div><span>Fallbacks</span><strong>${Number(activity.routerFallbacks || 0).toLocaleString()}</strong></div>
              <div><span>Low confidence</span><strong>${Number(activity.lowConfidence || 0).toLocaleString()}</strong></div>
              <div><span>Form links/drafts</span><strong>${Number(activity.formsSent || 0).toLocaleString()}</strong></div>
              <div><span>Account checks</span><strong>${Number(activity.accountChecks || 0).toLocaleString()}</strong></div>
            </div>
          </article>
        </div>
        <article class="receptionist-review-queue">
          <header>
            <div>
              <h3>Improvement review queue</h3>
              <p>Correct flagged turns here. Only sanitized, explicitly approved examples become persistent regression tests.</p>
            </div>
            <div class="receptionist-review-counts">
              <span><strong>${pendingReviews.length}</strong> pending</span>
              <span><strong>${evalCases.filter((item) => item.enabled).length}</strong> test cases</span>
            </div>
          </header>
          ${pendingReviews.length
            ? `<div class="receptionist-review-list">${pendingReviews.map(renderReceptionistReviewCard).join("")}</div>`
            : `<p class="receptionist-empty">No flagged turns need review.</p>`}
        </article>
        <article class="receptionist-issues-card">
          <h3>Recent routing issues</h3>
          ${issues.length ? `<div class="receptionist-issues-list">${issues.map((issue) => `
            <details>
              <summary><span>${escapeHtml(receptionistMetricLabel(issue.intent || issue.errorCode || "Review"))}</span><time>${escapeHtml(formatDateTime(issue.at))}</time></summary>
              <p>${escapeHtml(issue.wording)}</p>
              <small>Confidence: ${issue.confidence === null ? "Unavailable" : Number(issue.confidence).toFixed(2)} · ${escapeHtml(issue.source || "model")}${issue.errorCode ? ` · ${escapeHtml(issue.errorCode)}` : ""}</small>
            </details>
          `).join("")}</div>` : `<p class="receptionist-empty">No low-confidence or fallback wording is available in this range.</p>`}
        </article>
      </section>
    `;
    document.getElementById("receptionistAnalyticsRange")?.addEventListener("change", (event) => {
      receptionistAnalyticsRange = event.target.value;
      renderReceptionistAnalyticsPage();
    });
    bindReceptionistReviewControls();
  } catch (error) {
    renderRouteLoadError(routes.receptionistAnalytics, error);
  }
}

function normalizeCommunicationsPhone(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 10) digits = `1${digits}`;
  return /^[1-9][0-9]{7,14}$/.test(digits) ? `+${digits}` : "";
}

function formatCommunicationsPhone(value) {
  const phone = normalizeCommunicationsPhone(value);
  const match = phone.match(/^\+1(\d{3})(\d{3})(\d{4})$/);
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : (phone || String(value || ""));
}

function communicationsContacts() {
  const byPhone = new Map();
  [...globalMemberDirectory, ...accountMembers].forEach((member) => {
    const phone = normalizeCommunicationsPhone(member?.phoneNumber || member?.phone_number);
    if (!phone || byPhone.has(phone)) return;
    byPhone.set(phone, {
      phone,
      name: member?.memberName || member?.member_name || "RORC member",
      accountType: canonicalAccountType(member?.accountType || member?.account_type)
    });
  });
  return [...byPhone.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function communicationContactForPhone(phone) {
  const normalized = normalizeCommunicationsPhone(phone);
  return normalized
    ? communicationsContacts().find((contact) => contact.phone === normalized) || null
    : null;
}

function communicationRecipientValue(phone = communicationsState.draftPhone) {
  return communicationContactForPhone(phone)?.name || formatCommunicationsPhone(phone);
}

function communicationThreadName(thread) {
  return thread?.contact?.name || communicationContactForPhone(thread?.phone)?.name || formatCommunicationsPhone(thread?.phone) || "New conversation";
}

function bindAskRorc() {
  const form = document.querySelector(".ask-rorc-form");
  const log = document.querySelector(".ask-rorc-log");
  const questionInput = form.querySelector("textarea");
  const send = form.querySelector("button");
  const status = form.querySelector('[role="status"]');
  const history = [];
  const memberId = appState.authMemberId;
  const userId = currentAuthSession?.user?.id;
  const sameAccount = () => memberId === appState.authMemberId && userId === currentAuthSession?.user?.id;

  function showMessage(role, content) {
    const message = document.createElement("p");
    const label = document.createElement("strong");
    label.textContent = role === "user" ? "You: " : "Ask RORC: ";
    message.append(label, document.createTextNode(content));
    log.append(message);
    log.scrollTop = log.scrollHeight;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!sameAccount()) {
      render("askRorc");
      return;
    }
    const question = questionInput.value.trim();
    if (!question || send.disabled) return;

    send.disabled = true;
    questionInput.readOnly = true;
    status.textContent = "Getting an answer…";
    try {
      const response = await accountScopedFetch("/api/ask-rorc", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${currentAuthSession?.access_token || ""}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ question, history: history.slice(-8) })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.reply) {
        throw new Error(result.error || "Could not get an answer. Try again.");
      }
      if (!form.isConnected || !sameAccount()) return;
      history.push({ role: "user", content: question }, { role: "assistant", content: result.reply });
      showMessage("user", question);
      showMessage("assistant", result.reply);
      questionInput.value = "";
      status.textContent = "";
    } catch (error) {
      status.textContent = error.message;
    } finally {
      questionInput.readOnly = false;
      send.disabled = false;
    }
  });
}

function communicationsAuthHeaders(json = false) {
  const headers = { Authorization: `Bearer ${currentAuthSession?.access_token || ""}` };
  if (json) headers["Content-Type"] = "application/json";
  return headers;
}

async function communicationsRequest(path = "", options = {}) {
  const response = await appApiFetch(`/api/communications${path}`, {
    ...options,
    headers: { ...communicationsAuthHeaders(Boolean(options.body)), ...(options.headers || {}) }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw createHttpError(body.error || "Could not load calls and messages.", response.status);
  }
  return body;
}

async function loadSmsPreferences({ force = false } = {}) {
  const cacheIsFresh = communicationsState.preferencesLoadedAt
    && Date.now() - communicationsState.preferencesLoadedAt < 60000;
  if (!force && cacheIsFresh) return communicationsState.preferences;
  if (communicationsState.preferencesLoading) return communicationsState.preferences;

  communicationsState.preferencesLoading = true;
  try {
    const response = await appApiFetch("/api/sms-preferences", {
      headers: communicationsAuthHeaders()
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.success === false) {
      throw createHttpError(body.error || "Could not load text preferences.", response.status);
    }
    communicationsState.preferences = Array.isArray(body.preferences) ? body.preferences : [];
    communicationsState.preferenceSummary = {
      total: Number(body.summary?.total || 0),
      optedOut: Number(body.summary?.optedOut || 0),
      optedIn: Number(body.summary?.optedIn || 0)
    };
    communicationsState.bookingAi = body.bookingAi || { enabled: false };
    communicationsState.preferencesLoadedAt = Date.now();
    return communicationsState.preferences;
  } finally {
    communicationsState.preferencesLoading = false;
  }
}

function optedOutSmsPhoneSet() {
  return new Set(
    communicationsState.preferences
      .filter((preference) => preference.status === "opt_out")
      .map((preference) => normalizeCommunicationsPhone(preference.phone))
      .filter(Boolean)
  );
}

function smsPreferenceSourceLabel(source) {
  const labels = {
    inbound_sms: "Text reply",
    voice_request: "Phone request",
    staff: "Staff update",
    import: "Imported"
  };
  return labels[String(source || "").toLowerCase()] || "Text preference";
}

function filteredSmsPreferences() {
  const filter = communicationsState.preferenceFilter;
  const search = communicationsState.preferenceSearch.trim().toLowerCase();
  return communicationsState.preferences.filter((preference) => {
    if (filter !== "all" && preference.status !== filter) return false;
    if (!search) return true;
    const memberText = (preference.members || [])
      .map((member) => `${member.name || ""} ${member.accountType || ""}`)
      .join(" ");
    return `${memberText} ${preference.phone || ""} ${formatCommunicationsPhone(preference.phone)} ${smsPreferenceSourceLabel(preference.source)}`
      .toLowerCase()
      .includes(search);
  });
}

function renderSmsPreferencesList() {
  const container = document.getElementById("smsPreferencesList");
  if (!container) return;
  const preferences = filteredSmsPreferences();
  if (communicationsState.preferencesLoading && !communicationsState.preferences.length) {
    container.innerHTML = `<p class="sms-preferences-empty">Loading text preferences…</p>`;
    return;
  }
  if (!preferences.length) {
    container.innerHTML = `<p class="sms-preferences-empty">No text preferences match this view.</p>`;
    return;
  }
  container.innerHTML = `
    <div class="sms-preferences-table" role="table" aria-label="Member text preferences">
      <div class="sms-preferences-table-head" role="row">
        <span role="columnheader">Person</span>
        <span role="columnheader">Phone</span>
        <span role="columnheader">Status</span>
        <span role="columnheader">Changed</span>
      </div>
      ${preferences.map((preference) => {
        const members = Array.isArray(preference.members) ? preference.members : [];
        const memberNames = members.length ? members.map((member) => member.name || "Member").join(", ") : "Unknown number";
        const accountTypes = [...new Set(members.map((member) => member.accountType).filter(Boolean))].join(", ");
        const changedAt = preference.status === "opt_out"
          ? (preference.optedOutAt || preference.updatedAt)
          : (preference.consentedAt || preference.updatedAt);
        const optedOut = preference.status === "opt_out";
        return `
          <div class="sms-preferences-row" role="row">
            <span class="sms-preference-person" role="cell"><strong>${escapeHtml(memberNames)}</strong><small>${escapeHtml(accountTypes || "Not matched to a member")}</small></span>
            <a role="cell" href="tel:${escapeAttribute(preference.phone)}">${escapeHtml(formatCommunicationsPhone(preference.phone))}</a>
            <span role="cell"><mark class="sms-preference-status ${optedOut ? "is-opted-out" : "is-opted-in"}">${optedOut ? "Opted out" : "Opted in"}</mark></span>
            <span class="sms-preference-changed" role="cell"><strong>${changedAt ? escapeHtml(formatShortDateTime(changedAt)) : "Unknown"}</strong><small>${escapeHtml(smsPreferenceSourceLabel(preference.source))}</small></span>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderSmsPreferencesPanel() {
  const summary = communicationsState.preferenceSummary;
  return `
    <section class="sms-preferences-panel" aria-labelledby="smsPreferencesTitle">
      <header class="sms-preferences-header">
        <div>
          <p class="page-kicker">Text delivery controls</p>
          <h3 id="smsPreferencesTitle">Text Preferences</h3>
          <p>People who text STOP are excluded from every staff text and announcement automatically.</p>
        </div>
        <button id="smsPreferencesRefresh" class="communications-secondary-action" type="button">Refresh</button>
      </header>
      <aside class="sms-preferences-note" aria-labelledby="smsBookingAiTitle">
        <strong id="smsBookingAiTitle">AI text assistant</strong>
        <span>Answer RORC questions, share live facility and event information, help prepare membership, rental and sponsorship forms, and prepare booking changes by text. Booking changes require sign-in and approval; renter changes still require manager review. Staff messages and STOP/HELP remain available when this is off.</span>
        <label style="display:flex;align-items:center;gap:12px;min-height:44px;padding:12px 0;cursor:pointer">
          <input id="smsBookingAiToggle" style="width:22px;height:22px;accent-color:#f33732" type="checkbox" role="switch" aria-label="AI text assistant" ${communicationsState.bookingAi?.enabled ? "checked" : ""} ${!communicationsState.bookingAi || communicationsState.bookingAiSaving ? "disabled" : ""} />
          <span>${communicationsState.bookingAi ? (communicationsState.bookingAi.enabled ? "On" : "Off") : "Loading setting…"}</span>
        </label>
        <span id="smsBookingAiStatus" role="status" aria-live="polite"></span>
      </aside>
      <div class="sms-preferences-toolbar">
        <div class="sms-preference-filters" role="group" aria-label="Filter text preferences">
          <button class="${communicationsState.preferenceFilter === "opt_out" ? "is-active" : ""}" data-sms-preference-filter="opt_out" type="button">Opted out <span>${summary.optedOut}</span></button>
          <button class="${communicationsState.preferenceFilter === "opt_in" ? "is-active" : ""}" data-sms-preference-filter="opt_in" type="button">Opted in <span>${summary.optedIn}</span></button>
          <button class="${communicationsState.preferenceFilter === "all" ? "is-active" : ""}" data-sms-preference-filter="all" type="button">All <span>${summary.total}</span></button>
        </div>
        <label class="sms-preferences-search">
          <span class="sr-only">Search text preferences</span>
          <input id="smsPreferencesSearch" type="search" value="${escapeAttribute(communicationsState.preferenceSearch)}" placeholder="Search name or phone" autocomplete="off" />
        </label>
      </div>
      <div id="smsPreferencesList" aria-live="polite"></div>
      <aside class="sms-preferences-note">
        <strong>Opt-outs are recipient controlled.</strong>
        <span>To receive texts again, the person must reply START to the RORC number. Email and in-app announcements are not affected.</span>
      </aside>
    </section>
  `;
}

async function saveSmsBookingAiSetting(event) {
  const toggle = event.target;
  const previous = communicationsState.bookingAi?.enabled === true;
  const enabled = toggle.checked;
  const status = document.getElementById("smsBookingAiStatus");
  communicationsState.bookingAiSaving = true;
  toggle.disabled = true;
  if (status) status.textContent = "Saving…";
  try {
    const response = await appApiFetch("/api/sms-preferences", { method: "PATCH", headers: { ...communicationsAuthHeaders(), "Content-Type": "application/json" }, body: JSON.stringify({ action: "set_booking_ai", enabled }) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body.success) throw new Error(body.error || "Could not save AI text assistant.");
    communicationsState.bookingAi = body.bookingAi;
    toggle.checked = body.bookingAi.enabled;
    toggle.nextElementSibling.textContent = body.bookingAi.enabled ? "On" : "Off";
    if (status) status.textContent = body.bookingAi.enabled ? "AI text assistant is on." : "AI text assistant is off. Unapproved AI drafts are paused.";
  } catch (error) {
    toggle.checked = previous;
    if (status) status.textContent = error.message || "Could not save this setting.";
  } finally {
    communicationsState.bookingAiSaving = false;
    toggle.disabled = !communicationsState.bookingAi;
  }
}

function bindSmsPreferencesPanel() {
  document.getElementById("smsBookingAiToggle")?.addEventListener("change", saveSmsBookingAiSetting);
  document.querySelectorAll("[data-sms-preference-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      communicationsState.preferenceFilter = button.dataset.smsPreferenceFilter || "opt_out";
      renderCommunicationsPage();
    });
  });
  document.getElementById("smsPreferencesSearch")?.addEventListener("input", (event) => {
    communicationsState.preferenceSearch = event.target.value;
    renderSmsPreferencesList();
  });
  document.getElementById("smsPreferencesRefresh")?.addEventListener("click", async () => {
    const status = document.getElementById("communicationsPageStatus");
    if (status) status.textContent = "Refreshing text preferences…";
    try {
      await loadSmsPreferences({ force: true });
      if (status) status.textContent = "Text preferences are up to date.";
      if (communicationsState.activeTab === "preferences") renderCommunicationsPage();
    } catch (error) {
      if (status) {
        status.textContent = error.message || "Could not refresh text preferences.";
        status.classList.add("is-error");
      }
    }
  });
  renderSmsPreferencesList();
}

function updateCommunicationsBadge() {
  const badge = document.getElementById("drawerCommunicationsBadge");
  if (!badge) return;
  const unread = communicationsState.threads.reduce((sum, thread) => sum + Number(thread.unreadCount || 0), 0);
  badge.hidden = unread < 1;
  badge.textContent = unread > 99 ? "99+" : String(unread || "");
}

function filteredCommunicationsContacts(query = "") {
  const search = String(query || "").trim().toLowerCase();
  if (!search) return communicationsContacts();
  const digits = search.replace(/\D/g, "");
  return communicationsContacts().filter((contact) => {
    const phone = formatCommunicationsPhone(contact.phone);
    return contact.name.toLowerCase().includes(search) || phone.toLowerCase().includes(search)
      || contact.accountType.toLowerCase().includes(search)
      || (digits && contact.phone.replace(/\D/g, "").includes(digits));
  });
}

function renderCommunicationsContactPicker() {
  const picker = document.getElementById("communicationsRecipientPicker");
  const input = document.getElementById("communicationsNewPhone");
  const toggle = document.getElementById("communicationsRecipientToggle");
  const list = document.getElementById("communicationsContactList");
  if (!picker || !input || !toggle || !list) return;
  const contacts = filteredCommunicationsContacts(input.value);
  const open = communicationsState.contactPickerOpen;
  communicationsState.contactPickerIndex = Math.min(communicationsState.contactPickerIndex, Math.max(-1, contacts.length - 1));
  list.hidden = !open;
  input.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-expanded", String(open));
  toggle.classList.toggle("is-open", open);
  if (!open) { input.removeAttribute("aria-activedescendant"); return; }
  if (!contacts.length) {
    list.innerHTML = `<p class="communications-contact-empty">No matching RORC contacts. You can still enter a phone number.</p>`;
    input.removeAttribute("aria-activedescendant");
    return;
  }
  list.innerHTML = contacts.map((contact, index) => `
    <button class="communications-contact-option ${index === communicationsState.contactPickerIndex ? "is-highlighted" : ""}" id="communicationsContactOption${index}" data-communications-contact="${escapeAttribute(contact.phone)}" type="button" role="option" aria-selected="${index === communicationsState.contactPickerIndex}">
      <span class="communications-contact-avatar" aria-hidden="true">${escapeHtml(contact.name.charAt(0).toUpperCase() || "#")}</span>
      <span class="communications-contact-copy">
        <strong>${escapeHtml(contact.name)}</strong>
        <small>${escapeHtml(formatCommunicationsPhone(contact.phone))}</small>
        <span class="communications-contact-status">
          <span class="status-dot ${accountTypeTone(contact.accountType)}" aria-hidden="true"></span>
          <span>${escapeHtml(contact.accountType)}</span>
        </span>
      </span>
    </button>
  `).join("");
  const highlighted = list.querySelector(".is-highlighted");
  if (highlighted) { input.setAttribute("aria-activedescendant", highlighted.id); highlighted.scrollIntoView({ block: "nearest" }); }
  else input.removeAttribute("aria-activedescendant");
  list.querySelectorAll("[data-communications-contact]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => event.preventDefault());
    button.addEventListener("click", () => selectCommunicationsContact(button.dataset.communicationsContact));
  });
}

function setCommunicationsContactPickerOpen(open) {
  communicationsState.contactPickerOpen = Boolean(open);
  if (!open) communicationsState.contactPickerIndex = -1;
  renderCommunicationsContactPicker();
}

function selectCommunicationsContact(phone) {
  const normalized = normalizeCommunicationsPhone(phone);
  const input = document.getElementById("communicationsNewPhone");
  if (!normalized || !input) return;
  communicationsState.draftPhone = normalized;
  input.value = communicationRecipientValue(normalized);
  input.focus();
  setCommunicationsContactPickerOpen(false);
}

function bindCommunicationsContactPicker() {
  const picker = document.getElementById("communicationsRecipientPicker");
  const input = document.getElementById("communicationsNewPhone");
  const toggle = document.getElementById("communicationsRecipientToggle");
  if (!picker || !input || !toggle) return;
  input.addEventListener("focus", () => setCommunicationsContactPickerOpen(true));
  input.addEventListener("input", () => {
    communicationsState.draftPhone = input.value;
    communicationsState.contactPickerOpen = true;
    communicationsState.contactPickerIndex = -1;
    renderCommunicationsContactPicker();
  });
  input.addEventListener("keydown", (event) => {
    const contacts = filteredCommunicationsContacts(input.value);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      communicationsState.contactPickerOpen = true;
      const direction = event.key === "ArrowDown" ? 1 : -1;
      communicationsState.contactPickerIndex = contacts.length ? (communicationsState.contactPickerIndex + direction + contacts.length) % contacts.length : -1;
      renderCommunicationsContactPicker();
      return;
    }
    if (event.key === "Escape") { event.preventDefault(); setCommunicationsContactPickerOpen(false); return; }
    if (event.key === "Enter") {
      event.preventDefault();
      const selected = contacts[communicationsState.contactPickerIndex];
      if (communicationsState.contactPickerOpen && selected) selectCommunicationsContact(selected.phone);
      else beginCommunicationConversation();
    }
  });
  toggle.addEventListener("click", () => {
    const shouldOpen = !communicationsState.contactPickerOpen;
    if (shouldOpen) input.focus();
    setCommunicationsContactPickerOpen(shouldOpen);
  });
  picker.addEventListener("focusout", () => window.setTimeout(() => {
    if (!picker.contains(document.activeElement)) setCommunicationsContactPickerOpen(false);
  }, 0));
  renderCommunicationsContactPicker();
}
function communicationStatusLabel(message) {
  if (message.direction !== "outbound") return "";
  if (message.status === "delivered") return "Delivered";
  if (["undelivered", "failed"].includes(message.status)) return "Not delivered";
  if (message.status === "sent") return "Sent";
  return "Sending";
}

function renderCommunicationsThreadList() {
  const container = document.getElementById("communicationsThreadList");
  if (!container) return;
  if (communicationsState.loading && !communicationsState.threads.length) {
    container.innerHTML = `<p class="communications-empty-copy">Loading conversations…</p>`;
    return;
  }
  if (!communicationsState.threads.length) {
    container.innerHTML = `<p class="communications-empty-copy">No text conversations yet. Start one with a phone number above.</p>`;
    return;
  }
  container.innerHTML = communicationsState.threads.map((thread) => `
    <button class="communications-thread ${thread.id === communicationsState.selectedThreadId ? "is-active" : ""}" data-communications-thread="${escapeAttribute(thread.id)}" type="button">
      <span class="communications-thread-avatar">${escapeHtml(communicationThreadName(thread).charAt(0).toUpperCase() || "#")}</span>
      <span class="communications-thread-copy">
        <strong>${escapeHtml(communicationThreadName(thread))}</strong>
        <small>${thread.direction === "outbound" ? "You: " : ""}${escapeHtml(thread.preview || "Message")}</small>
      </span>
      <span class="communications-thread-meta">
        <time>${escapeHtml(formatShortDateTime(thread.lastMessageAt))}</time>
        ${thread.unreadCount ? `<b>${Math.min(99, Number(thread.unreadCount))}</b>` : ""}
      </span>
    </button>
  `).join("");
  container.querySelectorAll("[data-communications-thread]").forEach((button) => {
    button.addEventListener("click", () => selectCommunicationThread(button.dataset.communicationsThread));
  });
}

function selectedCommunicationThread() {
  return communicationsState.threads.find((thread) => thread.id === communicationsState.selectedThreadId) || null;
}

function renderConversationAiControls(thread) {
  if (!thread) return "";
  const never = thread.aiMode === "never";
  const paused = thread.aiPausedUntil && new Date(thread.aiPausedUntil).getTime() > Date.now();
  const state = never ? "AI excluded" : paused ? `Staff is replying · AI resumes ${formatShortTime(thread.aiPausedUntil)}` : "AI may reply";
  const busy = communicationsState.aiSavingThreadId === thread.id;
  const disabled = busy ? "disabled" : "";
  return `<div class="communications-ai-controls">
    <span class="communications-ai-state" role="status">${escapeHtml(state)}</span>
    <label>Participation<select id="conversationAiMode" ${disabled}><option value="automatic" ${never ? "" : "selected"}>AI may reply</option><option value="never" ${never ? "selected" : ""}>Staff only</option></select></label>
    <label>Resume after<select id="conversationAiResume" ${never || busy ? "disabled" : ""}>${[15,20,30,60,120,240,480,1440,10080].map(minutes => `<option value="${minutes}" ${minutes === thread.aiResumeAfterMinutes ? "selected" : ""}>${minutes < 60 ? `${minutes} min` : minutes < 1440 ? `${minutes / 60} hours` : minutes === 1440 ? "24 hours" : "7 days"}</option>`).join("")}</select></label>
    ${paused && !never ? `<button id="conversationAiResumeNow" class="communications-secondary-action" type="button" ${disabled}>Resume now</button>` : ""}
    <small id="conversationAiStatus" role="status" aria-live="polite"></small>
  </div>`;
}

async function saveConversationAiSettings(resumeNow = false) {
  const thread = selectedCommunicationThread();
  if (!thread || communicationsState.aiSavingThreadId) return;
  const mode = document.getElementById("conversationAiMode")?.value;
  const resumeAfterMinutes = Number(document.getElementById("conversationAiResume")?.value);
  communicationsState.aiSavingThreadId = thread.id;
  const status = document.getElementById("conversationAiStatus");
  const controls = document.querySelectorAll(".communications-ai-controls select, .communications-ai-controls button");
  controls.forEach(control => { control.disabled = true; });
  if (status) status.textContent = "Saving…";
  try {
    const result = await communicationsRequest("", { method: "PATCH", body: JSON.stringify({ action: "set_ai", threadId: thread.id, mode, resumeAfterMinutes, resumeNow }) });
    Object.assign(thread, result.ai);
    const currentThread = communicationsState.threads.find(item => item.id === thread.id);
    if (currentThread) Object.assign(currentThread, result.ai);
    if (communicationsState.selectedThreadId === thread.id) {
      communicationsState.aiSavingThreadId = "";
      renderCommunicationConversation();
      const savedStatus = document.getElementById("conversationAiStatus");
      if (savedStatus) savedStatus.textContent = resumeNow ? "AI resumed. It can reply to the next text when the global AI switch is on." : "Conversation settings saved.";
    }
  } catch (error) {
    if (communicationsState.selectedThreadId === thread.id) {
      const modeSelect = document.getElementById("conversationAiMode");
      const resumeSelect = document.getElementById("conversationAiResume");
      if (modeSelect) modeSelect.value = thread.aiMode;
      if (resumeSelect) resumeSelect.value = String(thread.aiResumeAfterMinutes);
      if (status) status.textContent = error.message || "Could not save conversation settings.";
    }
  } finally {
    communicationsState.aiSavingThreadId = "";
    controls.forEach(control => { control.disabled = false; });
    const resumeSelect = document.getElementById("conversationAiResume");
    if (resumeSelect) resumeSelect.disabled = selectedCommunicationThread()?.aiMode === "never";
  }
}

function renderCommunicationConversation() {
  const container = document.getElementById("communicationsConversation");
  if (!container) return;
  const thread = selectedCommunicationThread();
  const phone = thread?.phone || communicationsState.draftPhone;
  if (!phone) {
    container.innerHTML = `
      <div class="communications-conversation-empty">
        <span aria-hidden="true">💬</span>
        <h3>Select a conversation</h3>
        <p>Choose an existing conversation or enter a phone number to start a new text.</p>
      </div>
    `;
    return;
  }
  const name = thread ? communicationThreadName(thread) : communicationContactForPhone(phone)?.name || formatCommunicationsPhone(phone);
  container.innerHTML = `
    <header class="communications-conversation-header">
      <div>
        <h3>${escapeHtml(name)}</h3>
        <p>${escapeHtml(formatCommunicationsPhone(phone))}</p>
      </div>
      <button class="communications-call-contact" id="communicationsCallContact" type="button" aria-label="Call ${escapeAttribute(name)}">
        <span aria-hidden="true">☎</span> Call
      </button>
    </header>
    ${renderConversationAiControls(thread)}
    <div class="communications-message-list" id="communicationsMessageList" aria-live="polite">
      ${communicationsState.messages.length ? communicationsState.messages.map((message) => `
        <article class="communications-message is-${escapeAttribute(message.direction)}">
          <div>
            ${message.body ? `<p>${escapeHtml(message.body).replaceAll("\n", "<br />")}</p>` : ""}
            ${message.mediaCount ? `<small class="communications-attachment-note">${message.mediaCount} attachment${message.mediaCount === 1 ? "" : "s"} received</small>` : ""}
          </div>
          <footer>
            <time>${escapeHtml(formatShortTime(message.messageAt))}</time>
            ${communicationStatusLabel(message) ? `<span class="${["undelivered", "failed"].includes(message.status) ? "is-error" : ""}">${escapeHtml(communicationStatusLabel(message))}</span>` : ""}
          </footer>
        </article>
      `).join("") : `<p class="communications-empty-copy">No messages in this conversation yet.</p>`}
    </div>
    <form class="communications-composer" id="communicationsComposer">
      <label class="sr-only" for="communicationsMessageBody">Message</label>
      <textarea id="communicationsMessageBody" rows="2" maxlength="1600" placeholder="Write a text message…">${escapeHtml(communicationsState.draftBody)}</textarea>
      <button id="communicationsSendButton" type="submit">Send</button>
      <small id="communicationsComposerStatus" aria-live="polite">Texts are sent separately from member notifications and automations.</small>
    </form>
  `;
  const messageList = document.getElementById("communicationsMessageList");
  if (messageList) messageList.scrollTop = messageList.scrollHeight;
  const messageBody = document.getElementById("communicationsMessageBody");
  messageBody?.addEventListener("input", () => {
    communicationsState.draftBody = messageBody.value;
  });
  document.getElementById("conversationAiMode")?.addEventListener("change", () => saveConversationAiSettings());
  document.getElementById("conversationAiResume")?.addEventListener("change", () => saveConversationAiSettings());
  document.getElementById("conversationAiResumeNow")?.addEventListener("click", () => saveConversationAiSettings(true));
  document.getElementById("communicationsComposer")?.addEventListener("submit", sendCommunicationMessage);
  document.getElementById("communicationsCallContact")?.addEventListener("click", () => {
    communicationsState.callPhone = phone;
    communicationsState.activeTab = "call";
    renderCommunicationsPage();
  });
}

async function selectCommunicationThread(threadId) {
  const thread = communicationsState.threads.find((item) => item.id === threadId);
  if (!thread) return;
  communicationsState.selectedThreadId = thread.id;
  communicationsState.draftPhone = thread.phone;
  const recipientInput = document.getElementById("communicationsNewPhone");
  if (recipientInput) recipientInput.value = communicationRecipientValue(thread.phone);
  communicationsState.messages = [];
  renderCommunicationsThreadList();
  renderCommunicationConversation();
  await loadCommunicationMessages(thread.id, true);
}

async function loadCommunicationMessages(threadId, markRead = false) {
  if (!threadId) return;
  const body = await communicationsRequest(`?threadId=${encodeURIComponent(threadId)}`);
  if (communicationsState.selectedThreadId !== threadId) return;
  communicationsState.messages = Array.isArray(body.messages) ? body.messages : [];
  if (communicationsState.aiSavingThreadId !== threadId) renderCommunicationConversation();
  if (markRead) {
    const thread = selectedCommunicationThread();
    if (thread?.unreadCount) {
      thread.unreadCount = 0;
      updateCommunicationsBadge();
      renderCommunicationsThreadList();
      communicationsRequest("", {
        method: "PATCH",
        body: JSON.stringify({ action: "mark_read", threadId })
      }).catch(() => {});
    }
  }
}

async function refreshCommunicationThreads({ initial = false } = {}) {
  try {
    communicationsState.loading = true;
    if (initial) renderCommunicationsThreadList();
    const body = await communicationsRequest();
    communicationsState.threads = Array.isArray(body.threads) ? body.threads : [];
    const pendingThreadPhone = normalizeCommunicationsPhone(communicationsState.pendingThreadPhone);
    if (pendingThreadPhone) {
      const matchingThread = communicationsState.threads.find((thread) => (
        normalizeCommunicationsPhone(thread.phone) === pendingThreadPhone
      ));
      communicationsState.pendingThreadPhone = "";
      communicationsState.draftPhone = pendingThreadPhone;
      communicationsState.selectedThreadId = matchingThread?.id || "";
      communicationsState.messages = [];
    }
    if (communicationsState.selectedThreadId && !communicationsState.threads.some((thread) => thread.id === communicationsState.selectedThreadId)) {
      communicationsState.selectedThreadId = "";
      communicationsState.messages = [];
    }
    updateCommunicationsBadge();
    renderCommunicationsThreadList();
    if (communicationsState.selectedThreadId) {
      await loadCommunicationMessages(communicationsState.selectedThreadId, true);
    }
  } catch (error) {
    if (appState.currentRoute === "communications") {
      const status = document.getElementById("communicationsPageStatus");
      if (status) {
        status.textContent = error.message || "Could not load conversations.";
        status.classList.add("is-error");
      }
    }
  } finally {
    communicationsState.loading = false;
  }
}

function beginCommunicationConversation() {
  const input = document.getElementById("communicationsNewPhone");
  const inputValue = String(input?.value || "").trim();
  const selectedContact = communicationContactForPhone(communicationsState.draftPhone);
  const phone = normalizeCommunicationsPhone(inputValue)
    || (selectedContact?.name === inputValue ? selectedContact.phone : "");
  const status = document.getElementById("communicationsPageStatus");
  if (!phone) {
    if (status) {
      status.textContent = "Enter a valid phone number.";
      status.classList.add("is-error");
    }
    input?.focus();
    return;
  }
  const existing = communicationsState.threads.find((thread) => thread.phone === phone);
  if (existing) {
    selectCommunicationThread(existing.id);
    return;
  }
  communicationsState.selectedThreadId = "";
  communicationsState.draftPhone = phone;
  communicationsState.messages = [];
  communicationsState.draftBody = "";
  renderCommunicationsThreadList();
  renderCommunicationConversation();
  document.getElementById("communicationsMessageBody")?.focus();
}

async function sendCommunicationMessage(event) {
  event.preventDefault();
  const thread = selectedCommunicationThread();
  const phone = thread?.phone || communicationsState.draftPhone;
  const input = document.getElementById("communicationsMessageBody");
  const button = document.getElementById("communicationsSendButton");
  const status = document.getElementById("communicationsComposerStatus");
  const message = String(input?.value || communicationsState.draftBody || "").trim();
  if (!phone || !message || !button) return;
  button.disabled = true;
  button.textContent = "Sending…";
  if (status) {
    status.textContent = "Sending from (541) 652-6065…";
    status.classList.remove("is-error");
  }
  try {
    const result = await communicationsRequest("", {
      method: "POST",
      body: JSON.stringify({ action: "send_sms", to: phone, body: message })
    });
    communicationsState.draftBody = "";
    if (input) input.value = "";
    const threadId = result.message?.thread_id || result.message?.threadId || communicationsState.selectedThreadId;
    await refreshCommunicationThreads();
    if (threadId) await selectCommunicationThread(threadId);
  } catch (error) {
    if (status) {
      status.textContent = error.message || "Could not send this text.";
      status.classList.add("is-error");
    }
  } finally {
    button.disabled = false;
    button.textContent = "Send";
  }
}

function startCommunicationsPolling() {
  stopCommunicationsPolling();
  communicationsPollTimer = window.setInterval(() => {
    if (appState.currentRoute === "communications" && communicationsState.activeTab === "messages") {
      refreshCommunicationThreads();
    }
  }, 8000);
}

function stopCommunicationsPolling() {
  if (communicationsPollTimer) window.clearInterval(communicationsPollTimer);
  communicationsPollTimer = null;
}

function callDurationLabel() {
  if (!communicationsState.callStartedAt) return "";
  const totalSeconds = Math.max(0, Math.floor((Date.now() - communicationsState.callStartedAt.getTime()) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

function updateCommunicationsCallUi() {
  const status = document.getElementById("communicationsCallStatus");
  const duration = document.getElementById("communicationsCallDuration");
  const callButton = document.getElementById("communicationsCallButton");
  const endButton = document.getElementById("communicationsEndCallButton");
  const muteButton = document.getElementById("communicationsMuteButton");
  if (status) status.textContent = communicationsState.callStatus;
  if (duration) duration.textContent = callDurationLabel();
  if (callButton) {
    callButton.disabled = communicationsState.callBusy || Boolean(communicationsActiveCall);
    callButton.textContent = communicationsState.callBusy ? "Preparing…" : "Call";
  }
  if (endButton) endButton.hidden = !communicationsActiveCall;
  if (muteButton) {
    muteButton.hidden = !communicationsActiveCall;
    muteButton.textContent = communicationsState.callMuted ? "Unmute" : "Mute";
    muteButton.classList.toggle("is-active", communicationsState.callMuted);
  }
}

function clearCommunicationsCallTimer() {
  if (communicationsCallTimer) window.clearInterval(communicationsCallTimer);
  communicationsCallTimer = null;
}

function completeCommunicationCall(status = "Call ended") {
  communicationsActiveCall = null;
  communicationsState.callBusy = false;
  communicationsState.callMuted = false;
  communicationsState.callStatus = status;
  communicationsState.callStartedAt = null;
  clearCommunicationsCallTimer();
  updateCommunicationsCallUi();
}

async function fetchCommunicationsVoiceToken() {
  const response = await appApiFetch("/api/communications-voice-token", {
    headers: communicationsAuthHeaders()
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.token) {
    throw createHttpError(body.error || "Could not prepare the call.", response.status);
  }
  return body.token;
}

function loadTwilioVoiceSdk() {
  if (window.Twilio?.Device) return Promise.resolve(window.Twilio);
  if (twilioVoiceSdkPromise) return twilioVoiceSdkPromise;

  twilioVoiceSdkPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-rorc-twilio-voice]');
    const script = existing || document.createElement("script");
    const fail = () => {
      twilioVoiceSdkPromise = null;
      script.remove();
      reject(new Error("The calling component could not be loaded."));
    };
    const ready = () => {
      if (!window.Twilio?.Device) {
        fail();
        return;
      }
      resolve(window.Twilio);
    };

    script.addEventListener("load", ready, { once: true });
    script.addEventListener("error", fail, { once: true });
    if (!existing) {
      script.src = "/RORC%20App/vendor/twilio-voice.min.js?v=2.18.3";
      script.defer = true;
      script.dataset.rorcTwilioVoice = "true";
      document.head.appendChild(script);
    }
  });

  return twilioVoiceSdkPromise;
}

async function startOutboundCommunicationCall() {
  const input = document.getElementById("communicationsCallPhone");
  const phone = normalizeCommunicationsPhone(input?.value || communicationsState.callPhone);
  if (!phone) {
    communicationsState.callStatus = "Enter a valid phone number.";
    updateCommunicationsCallUi();
    input?.focus();
    return;
  }
  communicationsState.callPhone = phone;
  communicationsState.callBusy = true;
  communicationsState.callStatus = "Loading secure calling…";
  updateCommunicationsCallUi();
  try {
    await loadTwilioVoiceSdk();
    communicationsState.callStatus = "Requesting microphone access…";
    updateCommunicationsCallUi();
    const token = await fetchCommunicationsVoiceToken();
    if (communicationsVoiceDevice) {
      communicationsVoiceDevice.destroy();
    }
    communicationsVoiceDevice = new window.Twilio.Device(token, {
      closeProtection: true,
      logLevel: 1
    });
    communicationsVoiceDevice.on("error", (error) => {
      if (!communicationsActiveCall) {
        communicationsState.callStatus = error?.message || "The calling service reported an error.";
        communicationsState.callBusy = false;
        updateCommunicationsCallUi();
      }
    });
    const call = await communicationsVoiceDevice.connect({ params: { To: phone } });
    communicationsActiveCall = call;
    communicationsState.callBusy = false;
    communicationsState.callStatus = `Calling ${formatCommunicationsPhone(phone)}…`;
    call.on("accept", () => {
      communicationsState.callStatus = `Connected to ${formatCommunicationsPhone(phone)}`;
      communicationsState.callStartedAt = new Date();
      clearCommunicationsCallTimer();
      communicationsCallTimer = window.setInterval(updateCommunicationsCallUi, 1000);
      updateCommunicationsCallUi();
    });
    call.on("disconnect", () => completeCommunicationCall("Call ended"));
    call.on("cancel", () => completeCommunicationCall("Call canceled"));
    call.on("reject", () => completeCommunicationCall("Call was declined"));
    call.on("error", (error) => completeCommunicationCall(error?.message || "Call failed"));
    updateCommunicationsCallUi();
  } catch (error) {
    communicationsState.callBusy = false;
    communicationsState.callStatus = error.message || "Could not start the call.";
    updateCommunicationsCallUi();
  }
}

function endOutboundCommunicationCall() {
  if (!communicationsActiveCall) return;
  communicationsState.callStatus = "Ending call…";
  updateCommunicationsCallUi();
  communicationsActiveCall.disconnect();
}

function toggleOutboundCommunicationMute() {
  if (!communicationsActiveCall) return;
  communicationsState.callMuted = !communicationsState.callMuted;
  communicationsActiveCall.mute(communicationsState.callMuted);
  updateCommunicationsCallUi();
}

function renderCommunicationsCallPanel() {
  return `
    <section class="communications-call-panel">
      <div class="communications-call-card">
        <span class="communications-phone-icon" aria-hidden="true">☎</span>
        <p class="page-kicker">Outbound calling</p>
        <h2>Call from RORC</h2>
        <p class="communications-call-number">Caller ID: (541) 652-6065</p>
        <label for="communicationsCallPhone">Phone number</label>
        <input id="communicationsCallPhone" type="tel" inputmode="tel" list="communicationsContacts" value="${escapeAttribute(formatCommunicationsPhone(communicationsState.callPhone))}" placeholder="(541) 555-0123" autocomplete="off" />
        <p class="communications-call-status" id="communicationsCallStatus" aria-live="polite">${escapeHtml(communicationsState.callStatus)}</p>
        <strong class="communications-call-duration" id="communicationsCallDuration">${escapeHtml(callDurationLabel())}</strong>
        <div class="communications-call-actions">
          <button id="communicationsCallButton" class="communications-primary-action" type="button">Call</button>
          <button id="communicationsMuteButton" class="communications-secondary-action" type="button" ${communicationsActiveCall ? "" : "hidden"}>Mute</button>
          <button id="communicationsEndCallButton" class="communications-end-action" type="button" ${communicationsActiveCall ? "" : "hidden"}>End call</button>
        </div>
      </div>
      <aside class="communications-safety-card">
        <strong>Incoming calls stay unchanged</strong>
        <p>The AI receptionist will continue answering every incoming call. This dialer is outbound-only and uses a separate Twilio Voice application.</p>
      </aside>
    </section>
  `;
}

async function renderCommunicationsPage() {
  if (!view) return;
  const activeTab = ["messages", "call", "preferences"].includes(communicationsState.activeTab)
    ? communicationsState.activeTab
    : "messages";
  const messagesActive = activeTab === "messages";
  const callActive = activeTab === "call";
  const preferencesActive = activeTab === "preferences";
  communicationsState.activeTab = activeTab;
  view.innerHTML = `
    <section class="communications-shell">
      <header class="communications-header">
        <div>
          <p class="page-kicker">Staff communications</p>
          <h2>Calls &amp; Messages</h2>
          <p>One-to-one texts and outgoing calls from the RORC number, separate from notifications and automations.</p>
        </div>
        <div class="communications-tabs" role="tablist" aria-label="Communications tools">
          <button class="${messagesActive ? "is-active" : ""}" data-communications-tab="messages" type="button" role="tab" aria-selected="${messagesActive}">Messages</button>
          <button class="${callActive ? "is-active" : ""}" data-communications-tab="call" type="button" role="tab" aria-selected="${callActive}">Call</button>
          <button class="${preferencesActive ? "is-active" : ""}" data-communications-tab="preferences" type="button" role="tab" aria-selected="${preferencesActive}">Text Preferences${communicationsState.preferenceSummary.optedOut ? ` <span class="communications-tab-count">${communicationsState.preferenceSummary.optedOut}</span>` : ""}</button>
        </div>
      </header>
      <p class="communications-page-status" id="communicationsPageStatus" aria-live="polite"></p>
      ${messagesActive ? `
        <div class="communications-new-row">
          <label for="communicationsNewPhone">Start a conversation</label>
          <div>
            <div class="communications-recipient-picker" id="communicationsRecipientPicker">
              <div class="communications-recipient-control">
                <input id="communicationsNewPhone" type="search" inputmode="search" value="${escapeAttribute(communicationRecipientValue())}" placeholder="Search member or enter phone number" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="communicationsContactList" aria-expanded="false" />
                <button class="communications-recipient-toggle" id="communicationsRecipientToggle" type="button" aria-label="Show RORC contacts" aria-controls="communicationsContactList" aria-expanded="false"><span aria-hidden="true">⌄</span></button>
              </div>
              <div class="communications-contact-list" id="communicationsContactList" role="listbox" aria-label="RORC contacts" hidden></div>
            </div>
            <button id="communicationsNewButton" type="button">Open</button>
          </div>
        </div>
        <div class="communications-grid">
          <aside class="communications-thread-list" id="communicationsThreadList" aria-label="Text conversations"></aside>
          <section class="communications-conversation" id="communicationsConversation" aria-label="Selected conversation"></section>
        </div>
      ` : preferencesActive ? renderSmsPreferencesPanel() : renderCommunicationsCallPanel()}
    </section>
  `;
  document.querySelectorAll("[data-communications-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      communicationsState.activeTab = button.dataset.communicationsTab || "messages";
      renderCommunicationsPage();
    });
  });
  if (messagesActive) {
    document.getElementById("communicationsNewButton")?.addEventListener("click", beginCommunicationConversation);
    bindCommunicationsContactPicker();
    renderCommunicationsThreadList();
    renderCommunicationConversation();
    startCommunicationsPolling();
    await refreshCommunicationThreads({ initial: true });
  } else if (callActive) {
    stopCommunicationsPolling();
    communicationsState.callStatus = window.Twilio?.Device ? "Ready to call" : "Loading secure calling…";
    updateCommunicationsCallUi();
    loadTwilioVoiceSdk()
      .then(() => {
        if (appState.currentRoute !== "communications" || communicationsState.activeTab !== "call") return;
        communicationsState.callStatus = "Ready to call";
        updateCommunicationsCallUi();
      })
      .catch((error) => {
        communicationsState.callStatus = `${error.message || "Calling is unavailable."} Select Call to retry.`;
        updateCommunicationsCallUi();
      });
    document.getElementById("communicationsCallPhone")?.addEventListener("input", (event) => {
      communicationsState.callPhone = event.target.value;
    });
    document.getElementById("communicationsCallPhone")?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") startOutboundCommunicationCall();
    });
    document.getElementById("communicationsCallButton")?.addEventListener("click", startOutboundCommunicationCall);
    document.getElementById("communicationsEndCallButton")?.addEventListener("click", endOutboundCommunicationCall);
    document.getElementById("communicationsMuteButton")?.addEventListener("click", toggleOutboundCommunicationMute);
    updateCommunicationsCallUi();
  } else {
    stopCommunicationsPolling();
    bindSmsPreferencesPanel();
    try {
      const previousLoadedAt = communicationsState.preferencesLoadedAt;
      await loadSmsPreferences();
      if (previousLoadedAt !== communicationsState.preferencesLoadedAt
        && appState.currentRoute === "communications"
        && communicationsState.activeTab === "preferences") {
        renderCommunicationsPage();
      }
    } catch (error) {
      const status = document.getElementById("communicationsPageStatus");
      if (status) {
        status.textContent = error.message || "Could not load text preferences.";
        status.classList.add("is-error");
      }
    }
  }
}

async function fetchAdminNotes({ includeArchived = false } = {}) {
  const token = currentAuthSession?.access_token || "";
  if (!token || !isAccountManager(appUserSession)) return [];

  const query = includeArchived ? "?includeArchived=1" : "";
  const response = await appApiFetch(`/api/admin-notes${query}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw createHttpError(body.error || "Could not load admin notes.", response.status);
  }

  return Array.isArray(body.notes) ? body.notes : [];
}

async function createAdminNote(noteText) {
  const token = currentAuthSession?.access_token || "";
  if (!token) {
    throw new Error("Missing session token.");
  }

  const response = await appApiFetch("/api/admin-notes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ noteText })
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw createHttpError(body.error || "Could not create admin note.", response.status);
  }

  return body.note || null;
}

async function updateAdminNote(id, patch) {
  const token = currentAuthSession?.access_token || "";
  if (!token) {
    throw new Error("Missing session token.");
  }

  const response = await appApiFetch("/api/admin-notes", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ id, ...patch })
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw createHttpError(body.error || "Could not update admin note.", response.status);
  }

  return body.note || null;
}

async function renderAdminNotesPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;

  deferContentUntilReady(root);

  try {
    adminNotes = await fetchAdminNotes();
    drawAdminNotesPage();
  } catch (error) {
    revealReadyContent(root);
    root.innerHTML = `
      <section class="empty-state">
        <p>${escapeHtml(error.message || "Could not load admin notes.")}</p>
      </section>
    `;
  }
}

function drawAdminNotesPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;
  revealReadyContent(root);

  const openNotes = adminNotes.filter((note) => !note.archivedAt);
  const completedCount = openNotes.filter((note) => note.isDone).length;

  root.innerHTML = `
    <section class="live-record-page">
      <header class="account-page-heading">
        <div>
          <p class="eyebrow">Admin Workflow</p>
          <h2>Admin Notes</h2>
          <p>Check off work as you finish it. Archive hides finished rows.</p>
        </div>
        <div class="account-summary-strip">
          <span><strong>${openNotes.length}</strong> active</span>
          <span><strong>${completedCount}</strong> complete</span>
        </div>
      </header>

      <div class="detail-card">
        <form id="adminNoteForm" class="feedback-form">
          <label for="adminNoteInput">New note</label>
          <textarea id="adminNoteInput" placeholder="Example: Send Friday member text update."></textarea>
          <div class="feedback-actions">
            <button id="adminNoteSubmit" type="submit">Add Note</button>
            <p id="adminNotesResult" class="feedback-result" aria-live="polite"></p>
          </div>
        </form>
      </div>

      ${openNotes.length ? `
        <div class="detail-card">
          <ol class="record-list heater-record-list">
            ${openNotes.map((note) => `
              <li data-admin-note-id="${escapeAttribute(note.id)}">
                <div class="contract-review-actions">
                  <label class="automation-toggle" style="margin:0;">
                    <input data-admin-note-toggle="${escapeAttribute(note.id)}" type="checkbox" ${note.isDone ? "checked" : ""} />
                    <span><strong>${escapeHtml(note.noteText)}</strong></span>
                  </label>
                  <button class="text-action" data-admin-note-archive="${escapeAttribute(note.id)}" type="button" ${note.isDone ? "" : "disabled"}>Archive</button>
                </div>
                <span class="heater-record-meta">
                  ${note.createdAt ? `Created ${escapeHtml(formatShortDateTime(note.createdAt))}` : ""}
                  ${note.completedAt ? ` · Completed ${escapeHtml(formatShortDateTime(note.completedAt))}` : ""}
                </span>
              </li>
            `).join("")}
          </ol>
        </div>
      ` : `
        <section class="empty-state">
          <p>No admin notes right now.</p>
        </section>
      `}
    </section>
  `;

  bindAdminNotesActions();
}

function bindAdminNotesActions() {
  const form = document.getElementById("adminNoteForm");
  const input = document.getElementById("adminNoteInput");
  const result = document.getElementById("adminNotesResult");
  const submitButton = document.getElementById("adminNoteSubmit");

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = String(input?.value || "").trim();
    if (!text) {
      if (result) result.textContent = "Enter a note first.";
      return;
    }

    try {
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Adding...";
      }
      if (result) result.textContent = "Creating note...";
      await createAdminNote(text);
      adminNotes = await fetchAdminNotes();
      drawAdminNotesPage();
    } catch (error) {
      if (result) result.textContent = error.message || "Could not create note.";
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Add Note";
      }
    }
  });

  document.querySelectorAll("[data-admin-note-toggle]").forEach((checkbox) => {
    checkbox.addEventListener("change", async () => {
      const id = checkbox.getAttribute("data-admin-note-toggle") || "";
      if (!id) return;

      try {
        if (result) result.textContent = "Saving note...";
        await updateAdminNote(id, { isDone: checkbox.checked });
        adminNotes = await fetchAdminNotes();
        drawAdminNotesPage();
      } catch (error) {
        if (result) result.textContent = error.message || "Could not update note.";
      }
    });
  });

  document.querySelectorAll("[data-admin-note-archive]").forEach((button) => {
    button.addEventListener("click", async () => {
      const id = button.getAttribute("data-admin-note-archive") || "";
      if (!id) return;

      try {
        if (result) result.textContent = "Archiving note...";
        await updateAdminNote(id, { archived: true });
        adminNotes = await fetchAdminNotes();
        drawAdminNotesPage();
      } catch (error) {
        if (result) result.textContent = error.message || "Could not archive note.";
      }
    });
  });
}

async function renderUserNotificationsPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;

  const state = resourceState("notifications");
  if (!state.hasValue) {
    root.innerHTML = `<section class="user-notifications-page"><div class="user-notifications-empty" role="status"><h2>Loading your notifications</h2><p>Checking for the latest messages and facility updates…</p></div></section>`;
  }
  try {
    await ensureResource("notifications");
  } catch (error) {
    if (!state.hasValue) {
      if (appState.currentRoute !== "notifications") return;
      root.innerHTML = `<section class="user-notifications-page"><div class="user-notifications-empty" role="alert"><h2>Notifications couldn’t load</h2><p>${escapeHtml(error.message || "Please try again.")}</p><button class="app-admin-btn app-admin-btn-secondary" data-notifications-retry type="button">Try again</button></div></section>`;
      root.querySelector("[data-notifications-retry]")?.addEventListener("click", renderUserNotificationsPage);
      return;
    }
  }
  if (appState.currentRoute !== "notifications") return;

  const records = [...memberNotifications]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 100);
  const unreadIds = records
    .filter((record) => record.recipientMemberId === appState.authMemberId && !record.readAt)
    .map((record) => record.id);
  const filter = appState.userNotificationsFilter === "unread" ? "unread" : "all";
  const visibleRecords = filter === "unread"
    ? records.filter((record) => !record.readAt)
    : records;

  root.innerHTML = `
    <section class="user-notifications-page" aria-label="Your notifications">
      <header class="user-notifications-toolbar">
        <div class="user-notifications-intro">
          <h2>${unreadIds.length ? `${unreadIds.length} unread ${unreadIds.length === 1 ? "notification" : "notifications"}` : "You’re all caught up"}</h2>
          <p>Messages, account notices, and facility updates in one place.</p>
        </div>
        ${unreadIds.length ? `<button class="app-admin-btn app-admin-btn-secondary" data-notifications-mark-all-read type="button">Mark all read</button>` : ""}
      </header>
      <div class="user-notifications-controls">
        <div class="user-notifications-filters" role="group" aria-label="Filter notifications">
          <button class="user-notifications-filter ${filter === "all" ? "is-active" : ""}" data-user-notifications-filter="all" aria-pressed="${filter === "all"}" type="button">All <span>${records.length}</span></button>
          <button class="user-notifications-filter ${filter === "unread" ? "is-active" : ""}" data-user-notifications-filter="unread" aria-pressed="${filter === "unread"}" type="button">Unread <span>${records.filter((record) => !record.readAt).length}</span></button>
        </div>
        <p class="user-notifications-sort">Newest first</p>
      </div>
      ${visibleRecords.length ? `
      <ul class="user-notifications-list">
        ${visibleRecords.map((record) => `
          <li class="user-notification ${record.readAt ? "is-read" : "is-unread"}" data-notification-item="${escapeAttribute(record.id)}">
            <div class="user-notification-content">
              <div class="user-notification-meta">
                <span class="user-notification-status">${record.readAt ? "Read" : "Unread"}</span>
                <span>${escapeHtml(formatNotificationMeta(record))}</span>
              </div>
              <h3><button class="user-notification-open" data-notification-open type="button">${escapeHtml(record.title || "Notification")}</button></h3>
              <p class="user-notification-message">${escapeHtml(record.message || "")}</p>
            </div>
            ${record.recipientMemberId === appState.authMemberId ? `<button class="app-admin-btn app-admin-btn-secondary user-notification-toggle" data-notification-toggle="${escapeAttribute(record.id)}" type="button">${record.readAt ? "Mark unread" : "Mark read"}</button>` : ""}
          </li>
        `).join("")}
      </ul>
      ` : `<div class="user-notifications-empty" role="status"><h3>${filter === "unread" ? "No unread notifications" : "No notifications yet"}</h3><p>${filter === "unread" ? "You’ve read all your messages. Switch to All to revisit earlier updates." : "New messages and facility updates will appear here."}</p></div>`}
    </section>
  `;

  root.querySelectorAll("[data-user-notifications-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      appState.userNotificationsFilter = button.dataset.userNotificationsFilter;
      renderUserNotificationsPage();
    });
  });
  bindUserNotificationActions();
  bindMarkAllNotificationsRead();
  bindNotificationOpenActions();
}

function formatNotificationMeta(record) {
  return [
    record.channelsLabel,
    record.recipientsLabel,
    formatShortDateTime(record.createdAt)
  ].filter((value) => String(value || "").trim()).join(" · ");
}

function formatNotificationHistoryMeta(record) {
  return [
    record.channelsLabel,
    record.recipientsLabel,
    formatShortDateTime(record.createdAt)
  ].filter((value) => String(value || "").trim()).join(" · ");
}

async function renderMasterLogsRoute() {
  if (appState.currentRoute === "masterLogs" && appState.masterLogsTab === "billing") appState.masterLogsTab = "timesheet";
  renderMasterLogsPage();
  const resourceName = masterLogsResourceName();
  try {
    await ensureResource(resourceName);
    if (["masterLogs", "billingRecords"].includes(appState.currentRoute) && resourceName === masterLogsResourceName()) {
      renderMasterLogsPage();
    }
  } catch (error) {
    appState.dataStatus = "partial";
    appState.dataError = error.message || "Could not load this report.";
    renderMasterLogsPage();
  }
}

function renderMasterLogsPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;

  const activeTab = appState.currentRoute === "billingRecords" ? "billing" : appState.masterLogsTab || "timesheet";
  const isThermostatTab = activeTab === "thermostat";
  const isBillingTab = activeTab === "billing";
  const isDoorAccessTab = activeTab === "doorAccess";
  const billingFilter = String(appState.masterLogsBillingFilter || "all");
  const billingView = String(appState.masterLogsBillingView || "accounts");
  const billingMonth = normalizedBillingMonth(appState.masterLogsBillingMonth || previousFacilityMonthKey());
  appState.masterLogsBillingMonth = billingMonth;
  const timesheetRecords = [...timesheetEntries]
    .sort((a, b) => new Date(b.signedInAt) - new Date(a.signedInAt))
    .slice(0, 500);
  const heaterRecords = [...heaterUseEntries]
    .sort((a, b) => new Date(b.startAt || b.usedOn) - new Date(a.startAt || a.usedOn))
    .slice(0, 500);
  const billingRecords = [...billingLineItems]
    .filter((item) => billingItemMatchesFilter(item, billingFilter))
    .filter((item) => billingItemFacilityMonth(item) === billingMonth)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 500);
  const billingAccountSummaries = monthlyBillingAccountSummaries(billingMonth, billingFilter);
  const billingOpenTotal = billingAccountSummaries.reduce((total, summary) => total + summary.openTotalCents, 0);
  const billingMonthTotal = billingAccountSummaries.reduce((total, summary) => total + summary.totalCents, 0);
  const doorAccessRecords = [...doorAccessEntries]
    .sort((a, b) => new Date(b.accessRequestedAt || b.createdAt) - new Date(a.accessRequestedAt || a.createdAt))
    .slice(0, 500);

  root.innerHTML = `
    <section class="master-logs-shell">
      <header class="account-page-heading">
        <div>
          <p class="eyebrow">${isBillingTab ? "Admin Billing" : "Admin Logs"}</p>
          <h2>${isBillingTab ? "Payments & Invoices" : "Reports & Logs"}</h2>
          ${isBillingTab ? "<p>Review invoices, refresh payment status, and record offline payments.</p><button class=\"app-admin-btn\" data-open-monthly-billing type=\"button\">Monthly billing</button>" : ""}
          ${dataSourceNotice()}
        </div>
      </header>

      ${isBillingTab ? "" : `<div class="master-logs-tabs" role="tablist" aria-label="Master logs views">
        <button class="master-logs-tab ${activeTab === "timesheet" ? "is-active" : ""}" data-master-logs-tab="timesheet" type="button" role="tab" aria-selected="${activeTab === "timesheet"}">
          Timesheet
        </button>
        <button class="master-logs-tab ${activeTab === "thermostat" ? "is-active" : ""}" data-master-logs-tab="thermostat" type="button" role="tab" aria-selected="${activeTab === "thermostat"}">
          Thermostat
        </button>
        <button class="master-logs-tab ${activeTab === "doorAccess" ? "is-active" : ""}" data-master-logs-tab="doorAccess" type="button" role="tab" aria-selected="${activeTab === "doorAccess"}">
          Door Access
        </button>
      </div>`}
      ${isBillingTab ? `
      <div class="detail-card">
        <div class="monthly-billing-toolbar">
          <label class="monthly-billing-month">
            <span>Billing Month</span>
            <input id="masterBillingMonth" type="month" value="${escapeAttribute(billingMonth)}" />
          </label>
          <div class="monthly-billing-totals">
            <span>Open ${formatCurrency(billingOpenTotal)}</span>
            <strong>Total ${formatCurrency(billingMonthTotal)}</strong>
          </div>
        </div>
        <p class="data-source-note billing-workflow-note">
          Stripe is the payment authority whenever an invoice exists. “Record Offline Payment” closes an existing Stripe invoice or creates a paid Stripe record when needed.
        </p>
        <div class="master-logs-filter-row" role="tablist" aria-label="Billing view">
          <button class="master-logs-filter-chip ${billingView === "accounts" ? "is-active" : ""}" data-master-billing-view="accounts" type="button">Accounts</button>
          <button class="master-logs-filter-chip ${billingView === "items" ? "is-active" : ""}" data-master-billing-view="items" type="button">Line Items</button>
        </div>
        <div class="master-logs-filter-row" role="tablist" aria-label="Billing log filters">
          <button class="master-logs-filter-chip ${billingFilter === "all" ? "is-active" : ""}" data-master-billing-filter="all" type="button">All</button>
          <button class="master-logs-filter-chip ${billingFilter === "guest" ? "is-active" : ""}" data-master-billing-filter="guest" type="button">Guest Sign-In</button>
          <button class="master-logs-filter-chip ${billingFilter === "thermostat" ? "is-active" : ""}" data-master-billing-filter="thermostat" type="button">Thermostat</button>
          <button class="master-logs-filter-chip ${billingFilter === "rental" ? "is-active" : ""}" data-master-billing-filter="rental" type="button">Rental</button>
          <button class="master-logs-filter-chip ${billingFilter === "manual" ? "is-active" : ""}" data-master-billing-filter="manual" type="button">Manual</button>
        </div>
      </div>
      ` : ""}

      ${activeTab === "timesheet" ? (timesheetRecords.length ? `
      <div class="detail-card">
          <ol class="record-list master-log-list">
            ${timesheetRecords.map((entry) => {
              const member = entry.memberOrGuest === "Member"
                ? findMember(entry.memberId)
                : findMember(entry.memberEnteredWithId);
              const personLabel = entry.memberOrGuest === "Guest"
                ? `${entry.guestName || "Guest"} (with ${member?.memberName || "Unknown Member"})`
                : (member?.memberName || "Unknown Member");
              return `
                <li data-master-log-type="timesheet" data-master-log-id="${escapeAttribute(entry.id)}">
                  <div>
                    <strong>${escapeHtml(personLabel)}</strong>
                    <span>${escapeHtml(entry.memberOrGuest)} · In ${formatShortDateTime(entry.signedInAt)}${entry.signedOutAt ? ` · Out ${formatShortDateTime(entry.signedOutAt)}` : " · Currently signed in"}</span>
                  </div>
                  <b>${escapeHtml(entry.dayPassOrOpenGym || "Member")}</b>
                </li>
              `;
            }).join("")}
          </ol>
      </div>
      ` : `
      <section class="empty-state">
        <p>No timesheet logs yet.</p>
      </section>
      `) : activeTab === "thermostat" ? (heaterRecords.length ? `
      <div class="detail-card">
          <ol class="record-list master-log-list">
            ${heaterRecords.map((entry) => {
              const member = findMember(entry.responsibleMemberId);
              const stateLabel = heaterRecordStatus(entry).label;
              const payerLabel = entry.groupPay ? "Group Pay" : "Single Pay";
              return `
                <li data-master-log-type="heater" data-master-log-id="${escapeAttribute(entry.id)}">
                  <div>
                    <strong>${escapeHtml(thermostatSystemLabel(entry.systemType))} · ${escapeHtml(member?.memberName || "Unknown Member")}</strong>
                    <span>${formatShortDate(entry.usedOn)} · Start ${formatShortDateTime(entry.startAt)}${entry.endAt ? ` · End ${formatShortDateTime(entry.endAt)}` : " · End pending"} · ${escapeHtml(payerLabel)}</span>
                  </div>
                  <b>${escapeHtml(stateLabel)}</b>
                </li>
              `;
            }).join("")}
          </ol>
      </div>
      ` : `
      <section class="empty-state">
        <p>No thermostat logs yet.</p>
      </section>
      `) : isDoorAccessTab ? (doorAccessRecords.length ? `
      <div class="detail-card">
          <ol class="record-list master-log-list">
            ${doorAccessRecords.map((entry) => {
              const member = findMember(entry.requestedByMemberId);
              return `
                <li data-master-log-type="doorAccess" data-master-log-id="${escapeAttribute(entry.id)}">
                  <div>
                    <strong>Door Access · ${escapeHtml(member?.memberName || "Unknown Member")}</strong>
                    <span>${formatShortDateTime(entry.accessRequestedAt)} · ${escapeHtml(entry.requestSource || "app")}</span>
                  </div>
                  <b>${escapeHtml(entry.requestStatus || "sent")}</b>
                </li>
              `;
            }).join("")}
          </ol>
      </div>
      ` : `
      <section class="empty-state">
        <p>No door access logs yet.</p>
      </section>
      `) : billingView === "accounts" ? renderMonthlyBillingAccounts(billingAccountSummaries, billingMonth, billingFilter) : (billingRecords.length ? `
      <div class="detail-card">
          <ol class="record-list master-log-list">
            ${billingRecords.map((item) => {
              const member = findMember(item.accountMemberId);
              return `
                <li data-master-log-type="billing" data-master-log-id="${escapeAttribute(item.id)}">
                  <div>
                    <strong>${escapeHtml(item.reason || "Billing item")} · ${escapeHtml(member?.memberName || "Unknown Member")}</strong>
                    <span>${formatShortDateTime(item.createdAt)}${isBillingItemPaid(item) && item.postedToStripeAt ? ` · Paid ${formatShortDateTime(item.postedToStripeAt)}` : ""}</span>
                  </div>
                  <b>${escapeHtml(billingStatusLabel(item))} · ${formatCurrency(item.amountCents || 0)}</b>
                </li>
              `;
            }).join("")}
          </ol>
      </div>
      ` : `
      <section class="empty-state">
        <p>No billing logs for this filter.</p>
      </section>
      `)}
    </section>
  `;

  bindMasterLogsActions();
}

function bindMasterLogsActions() {
  document.querySelector("[data-open-monthly-billing]")?.addEventListener("click", () => navigateTo("billing"));
  document.querySelectorAll("[data-master-logs-tab]").forEach((button) => {
    button.addEventListener("click", async () => {
      const tab = String(button.dataset.masterLogsTab || "").trim();
      if (!tab || tab === appState.masterLogsTab) return;
      appState.masterLogsTab = tab;
      renderMasterLogsPage();
      try {
        await ensureResource(masterLogsResourceName());
        if (appState.currentRoute === "masterLogs" && appState.masterLogsTab === tab) renderMasterLogsPage();
      } catch (error) {
        appState.dataStatus = "partial";
        appState.dataError = error.message || "Could not load this report.";
        renderMasterLogsPage();
      }
    });
  });

  document.querySelectorAll("[data-master-log-id]").forEach((row) => {
    row.addEventListener("click", () => {
      const recordType = String(row.dataset.masterLogType || "").trim();
      const recordId = String(row.dataset.masterLogId || "").trim();
      if (!recordType || !recordId) return;
      openRecordDetail(recordType, recordId);
    });
  });

  document.querySelectorAll("[data-master-billing-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = String(button.dataset.masterBillingFilter || "all");
      if (filter === appState.masterLogsBillingFilter) return;
      appState.masterLogsBillingFilter = filter;
      renderMasterLogsPage();
    });
  });

  document.querySelectorAll("[data-master-billing-view]").forEach((button) => {
    button.addEventListener("click", () => {
      const view = String(button.dataset.masterBillingView || "accounts");
      if (view === appState.masterLogsBillingView) return;
      appState.masterLogsBillingView = view;
      renderMasterLogsPage();
    });
  });

  document.getElementById("masterBillingMonth")?.addEventListener("change", (event) => {
    const nextMonth = normalizedBillingMonth(event.currentTarget.value);
    if (!nextMonth || nextMonth === appState.masterLogsBillingMonth) return;
    appState.masterLogsBillingMonth = nextMonth;
    renderMasterLogsPage();
  });

  document.querySelectorAll("[data-billing-send-stripe-invoice]").forEach((button) => {
    button.addEventListener("click", () => createMonthlyStripeInvoice(button, "send"));
  });

  document.querySelectorAll("[data-billing-create-paid-stripe-invoice]").forEach((button) => {
    button.addEventListener("click", () => createMonthlyStripeInvoice(button, "paid"));
  });

  document.querySelectorAll("[data-billing-sync-stripe]").forEach((button) => {
    button.addEventListener("click", () => syncMonthlyStripeInvoices(button));
  });
}

function normalizedBillingMonth(value) {
  const raw = String(value || "").trim();
  return /^\d{4}-\d{2}$/.test(raw) ? raw : currentFacilityMonthKey();
}

function currentFacilityMonthKey() {
  const parts = facilityDateParts(new Date());
  return parts ? `${parts.year}-${parts.month}` : new Date().toISOString().slice(0, 7);
}

function previousFacilityMonthKey() {
  const [year, month] = currentFacilityMonthKey().split("-").map(Number);
  return new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
}

function billingItemFacilityMonth(item) {
  const heater = heaterUseEntries.find(entry => entry.id === item?.heaterUseEntryId);
  const rental = rentalAllRequests.find(entry => entry.id === item?.rentalRequestId);
  const attendance = timesheetEntries.find(entry => entry.id === item?.timesheetEntryId);
  const serviceDate = heater?.usedOn || rental?.eventDate;
  if (/^\d{4}-\d{2}-\d{2}$/.test(serviceDate || "")) return serviceDate.slice(0, 7);
  const dateKey = facilityDateKey(attendance?.signedInAt || item?.createdAt);
  return dateKey ? dateKey.slice(0, 7) : "";
}

function isManualBillingItem(item) {
  return !item?.timesheetEntryId && !item?.heaterUseEntryId && !item?.rentalRequestId;
}

function billingItemMatchesFilter(item, filter) {
  if (filter === "guest") return Boolean(item.timesheetEntryId);
  if (filter === "thermostat") return Boolean(item.heaterUseEntryId);
  if (filter === "rental") return Boolean(item.rentalRequestId);
  if (filter === "manual") return isManualBillingItem(item);
  return true;
}

function billingItemSourceLabel(item) {
  if (item?.timesheetEntryId) return "Guest Sign-In";
  if (item?.heaterUseEntryId) return "Thermostat";
  if (item?.rentalRequestId) return "Rental";
  return "Manual";
}

function billingItemRuntimeMinutes(item) {
  if (!item?.heaterUseEntryId) return 0;
  const heaterRecord = heaterUseEntries.find((entry) => entry.id === item.heaterUseEntryId);
  return durationMinutes(heaterRecord?.startAt, heaterRecord?.endAt) || 0;
}

function formatBillingRuntime(minutes) {
  const totalMinutes = Math.max(0, Number(minutes || 0));
  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;
  const decimalHours = (totalMinutes / 60).toFixed(2);
  const clockText = hours > 0
    ? `${hours}h${remainingMinutes ? ` ${remainingMinutes}m` : ""}`
    : `${remainingMinutes}m`;
  return `${clockText} (${decimalHours} hrs)`;
}

function billingItemMetaLabel(item, member) {
  const parts = [
    member?.memberName || "Unknown Member",
    billingItemSourceLabel(item)
  ];
  if (item?.rentalRequestId) {
    const rental = rentalAllRequests.find((request) => request.id === item.rentalRequestId);
    if (rental?.bookingNumber) parts.push(`Booking ${rental.bookingNumber}`);
    else if (rental?.eventName) parts.push(rental.eventName);
  }
  const runtimeMinutes = billingItemRuntimeMinutes(item);
  if (runtimeMinutes > 0) parts.push(`Runtime ${formatBillingRuntime(runtimeMinutes)}`);
  parts.push(formatShortDateTime(item.createdAt), billingStatusLabel(item));
  const paymentMethod = normalizeBillingPaymentMethod(item?.paymentMethod);
  if (paymentMethod && !(paymentMethod === "stripe_invoice" && item?.stripeInvoiceId)) {
    parts.push(paymentMethodLabel(paymentMethod));
  }
  return parts.join(" · ");
}

function normalizeBillingPaymentMethod(value) {
  const normalized = String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  return ["cash", "check", "stripe_invoice", "other"].includes(normalized) ? normalized : "";
}

function paymentMethodLabel(value) {
  const labels = {
    cash: "Cash",
    check: "Check",
    stripe_invoice: "Stripe invoice",
    other: "Other"
  };
  return labels[normalizeBillingPaymentMethod(value)] || "Not selected";
}

function paymentMethodOptions(selectedValue = "", includeBlank = true) {
  const selected = normalizeBillingPaymentMethod(selectedValue);
  const options = [
    includeBlank ? ["", "Select payment type"] : null,
    ["cash", "Cash"],
    ["check", "Check"],
    ["stripe_invoice", "Stripe invoice"],
    ["other", "Other"]
  ].filter(Boolean);
  return options.map(([value, label]) => (
    `<option value="${escapeAttribute(value)}" ${selected === value ? "selected" : ""}>${escapeHtml(label)}</option>`
  )).join("");
}

function stripeInvoiceStatusText(item) {
  if (!item?.stripeInvoiceId) return "";
  const label = stripeInvoiceStatusLabel(item);
  if (item?.stripeInvoiceUrl) return `${label} · ${item.stripeInvoiceId}`;
  return `${label} · ${item.stripeInvoiceId}`;
}

function normalizeStripeInvoiceStatus(value) {
  return String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function stripeInvoiceStatusLabel(item) {
  if (!item?.stripeInvoiceId) return "No Stripe invoice";
  const status = normalizeStripeInvoiceStatus(item.stripeInvoiceStatus);
  if (status === "paid") return "Stripe invoice paid";
  if (status === "void" || status === "voided") return "Stripe invoice voided";
  if (status === "draft") return "Stripe invoice draft";
  if (status === "uncollectible") return "Stripe invoice uncollectible";
  if (status === "open") return item.postedToStripeAt
    ? "Action needed · Stripe invoice still open"
    : "Stripe invoice open";
  return item.postedToStripeAt
    ? "Action needed · Stripe status unknown"
    : "Stripe invoice status unknown";
}

function hasActiveStripeInvoice(item) {
  if (!item?.stripeInvoiceId) return false;
  const status = normalizeStripeInvoiceStatus(item.stripeInvoiceStatus);
  return !["void", "voided"].includes(status);
}

function hasOutstandingStripeInvoice(item) {
  if (!item?.stripeInvoiceId) return false;
  const status = normalizeStripeInvoiceStatus(item.stripeInvoiceStatus);
  return !["paid", "void", "voided"].includes(status);
}

function isBillingItemPaid(item) {
  if (!item) return false;
  if (item.stripeInvoiceId) {
    return normalizeStripeInvoiceStatus(item.stripeInvoiceStatus) === "paid";
  }
  return Boolean(item.postedToStripeAt);
}

function isBillingItemOfflinePayable(item) {
  if (!item) return false;
  if (hasOutstandingStripeInvoice(item)) return true;
  if (item.stripeInvoiceId && ["void", "voided"].includes(normalizeStripeInvoiceStatus(item.stripeInvoiceStatus))) {
    return true;
  }
  return !item.stripeInvoiceId && !isBillingItemPaid(item);
}

function isBillingItemInvoiceable(item) {
  return Boolean(item) && !item.postedToStripeAt && !hasActiveStripeInvoice(item);
}

function invoiceableBillingItems(items = []) {
  return (items || []).filter(isBillingItemInvoiceable);
}

function billingItemInvoiceLinkHtml(item) {
  if (!item?.stripeInvoiceId) return "";
  const label = stripeInvoiceStatusText(item);
  return item.stripeInvoiceUrl
    ? `<a href="${escapeAttribute(item.stripeInvoiceUrl)}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`
    : escapeHtml(label);
}

function uniqueStripeInvoiceItems(items = []) {
  const seen = new Set();
  return (items || []).filter((item) => {
    const id = item?.stripeInvoiceId || "";
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function stripeInvoiceLinksHtml(items = []) {
  return uniqueStripeInvoiceItems(items)
    .map((item) => billingItemInvoiceLinkHtml(item))
    .filter(Boolean)
    .join(" · ");
}

async function createStripeInvoiceForBillingItems({
  itemIds,
  mode = "send",
  triggerButton = null,
  setMessage = null,
  successMessage = "Stripe invoice created."
} = {}) {
  const ids = [...new Set((itemIds || []).map((id) => String(id || "").trim()).filter(Boolean))];
  if (!ids.length) {
    if (setMessage) setMessage("No open billing items selected.", "error");
    return false;
  }
  const selectedItems = billingLineItems.filter((item) => ids.includes(item.id));
  const alreadyInvoiced = selectedItems.filter((item) => hasOutstandingStripeInvoice(item));
  if (mode === "send" && alreadyInvoiced.length) {
    const invoiceIds = [...new Set(alreadyInvoiced.map((item) => item.stripeInvoiceId).filter(Boolean))];
    const message = invoiceIds.length
      ? `These billing items already have an active Stripe invoice: ${invoiceIds.join(", ")}. Open the existing invoice instead.`
      : "These billing items already have an active Stripe invoice. Open the existing invoice instead.";
    if (setMessage) setMessage(message, "error");
    else showAppNotice(message);
    return false;
  }

  const detailHtml = buildStripeInvoiceConfirmationDetailHtml(ids);
  let paymentDetails = null;
  if (mode === "paid") {
    paymentDetails = await openOfflinePaymentDialog({
      detailHtml,
      defaultMethod: selectedItems.find((item) => item.paymentMethod)?.paymentMethod || "check"
    });
    if (!paymentDetails) return false;
  } else {
    const confirmed = await openLinkedDeleteDialog({
      title: "Send Stripe Invoice?",
      message: "Review the invoice lines below before sending the Stripe invoice. The app will keep these billing items open until Stripe reports payment.",
      detailHtml,
      confirmLabel: "Send Invoice",
      cancelLabel: "Cancel"
    });
    if (!confirmed) return false;
  }

  const token = currentAuthSession?.access_token || "";
  if (!token) {
    if (setMessage) setMessage("Please sign in again before creating an invoice.", "error");
    return false;
  }

  if (triggerButton) triggerButton.disabled = true;
  if (setMessage) setMessage(mode === "paid" ? "Creating paid Stripe invoice..." : "Creating and sending Stripe invoice...");

  try {
    const response = await appApiFetch("/api/create-stripe-invoice", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        billingLineItemIds: ids,
        mode,
        ...(paymentDetails || {})
      })
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.success === false) {
      throw new Error(body.error || "Could not create Stripe invoice.");
    }

    await refreshTargetedResources(["billing", "identity"], { rerender: false });
    refreshAfterRecordMutation();
    const url = body.invoice?.url || body.invoices?.[0]?.url || "";
    if (setMessage) {
      setMessage(url ? `${successMessage} ${url}` : successMessage, "success");
    } else {
      showAppNotice(successMessage);
    }
    return true;
  } catch (error) {
    if (setMessage) setMessage(error.message || "Could not create Stripe invoice.", "error");
    else showAppNotice(error.message || "Could not create Stripe invoice.");
    if (triggerButton) triggerButton.disabled = false;
    return false;
  }
}

async function syncStripeInvoiceStatusesForBillingItems({
  itemIds,
  triggerButton = null,
  setMessage = null
} = {}) {
  const ids = [...new Set((itemIds || []).map((id) => String(id || "").trim()).filter(Boolean))];
  if (!ids.length) return false;
  const token = currentAuthSession?.access_token || "";
  if (!token) {
    if (setMessage) setMessage("Please sign in again before refreshing Stripe status.", "error");
    else showAppNotice("Please sign in again before refreshing Stripe status.");
    return false;
  }

  if (triggerButton) triggerButton.disabled = true;
  if (setMessage) setMessage("Refreshing Stripe status...");

  try {
    const response = await appApiFetch("/api/create-stripe-invoice", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ billingLineItemIds: ids, mode: "sync" })
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.success === false) {
      throw new Error(body.error || "Could not refresh Stripe status.");
    }
    await refreshTargetedResources(["billing", "identity"], { rerender: false });
    refreshAfterRecordMutation();
    if (setMessage) setMessage("Stripe invoice status refreshed.", "success");
    else showAppNotice("Stripe invoice status refreshed.");
    return true;
  } catch (error) {
    if (setMessage) setMessage(error.message || "Could not refresh Stripe status.", "error");
    else showAppNotice(error.message || "Could not refresh Stripe status.");
    if (triggerButton) triggerButton.disabled = false;
    return false;
  }
}

function buildStripeInvoiceConfirmationDetailHtml(ids) {
  const selectedItems = billingLineItems.filter((item) => ids.includes(item.id));
  const owner = selectedItems.length ? findMember(selectedItems[0].accountMemberId) : null;
  const invoiceDate = formatShortDate(new Date());
  const dueDate = formatShortDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
  const rows = selectedItems.flatMap((item) => {
    if (item.rentalRequestId) {
      const rental = rentalAllRequests.find((request) => request.id === item.rentalRequestId);
      if (rental) {
        return rentalBillBreakdownRows(rental, Number(item.amountCents || 0), 0, 0).map((row) => ({
          label: row.label,
          note: row.note,
          cents: Number(row.cents || 0)
        }));
      }
    }

    if (item.heaterUseEntryId) {
      const heaterRecord = heaterUseEntries.find((entry) => entry.id === item.heaterUseEntryId);
      const runtimeMinutes = billingItemRuntimeMinutes(item);
      const system = heaterRecord?.systemType === "ac" ? "AC" : "Heat";
      return [{
        label: `${system} runtime`,
        note: runtimeMinutes ? formatBillingRuntime(runtimeMinutes) : item.reason,
        cents: Number(item.amountCents || 0)
      }];
    }

    return [{
      label: item.reason || billingItemSourceLabel(item),
      note: billingItemSourceLabel(item),
      cents: Number(item.amountCents || 0)
    }];
  });

  const totalCents = rows.reduce((sum, row) => sum + Number(row.cents || 0), 0);
  return `
    <div class="stripe-invoice-preview">
      <div class="stripe-invoice-preview-head">
        <span>Stripe Invoice Preview</span>
        <strong>${formatCurrency(totalCents)}</strong>
      </div>
      <div class="stripe-invoice-preview-meta">
        <span>
          <small>Billed to</small>
          <strong>${escapeHtml(owner?.memberName || "Billing account")}</strong>
          ${owner?.emailAddress ? `<em>${escapeHtml(owner.emailAddress)}</em>` : ""}
        </span>
        <span>
          <small>Invoice date</small>
          <strong>${escapeHtml(invoiceDate)}</strong>
        </span>
        <span>
          <small>Due date</small>
          <strong>${escapeHtml(dueDate)}</strong>
        </span>
      </div>
      ${rows.length ? `
        <ul class="stripe-invoice-confirm-lines">
          ${rows.map((row) => `
            <li>
              <span>
                <strong>${escapeHtml(row.label)}</strong>
                ${row.note ? `<small>${escapeHtml(row.note)}</small>` : ""}
              </span>
              <b>${formatCurrency(row.cents || 0)}</b>
            </li>
          `).join("")}
        </ul>
      ` : `
        <div class="stripe-invoice-preview-empty">No invoice lines found.</div>
      `}
      <div class="stripe-invoice-preview-total">
        <span>Total due</span>
        <strong>${formatCurrency(totalCents)}</strong>
      </div>
    </div>
  `;
}

function openOfflinePaymentDialog({ detailHtml = "", defaultMethod = "check" } = {}) {
  return new Promise((resolve) => {
    const methods = [
      { value: "check", label: "Check", detail: "Paper or bank-issued check" },
      { value: "cash", label: "Cash", detail: "Cash received in person" },
      { value: "other", label: "Other", detail: "ACH, transfer, or another source" }
    ];
    const normalizedDefault = normalizeBillingPaymentMethod(defaultMethod);
    const selectedMethod = methods.some((method) => method.value === normalizedDefault)
      ? normalizedDefault
      : "check";
    const overlay = document.createElement("div");
    overlay.className = "member-delete-confirm-overlay offline-payment-overlay";
    overlay.style.position = "fixed";
    overlay.style.zIndex = "1200";
    overlay.innerHTML = `
      <form class="member-delete-confirm-dialog member-delete-confirm-dialog-wide offline-payment-dialog" role="dialog" aria-modal="true" aria-labelledby="offlinePaymentTitle">
        <header class="offline-payment-header">
          <span class="offline-payment-icon" aria-hidden="true">$</span>
          <span>
            <small>Billing Center</small>
            <h3 id="offlinePaymentTitle">Record Offline Payment</h3>
          </span>
        </header>
        <p>Choose how payment was received. RORC will close an existing Stripe invoice or create a paid Stripe record when one does not exist.</p>
        <fieldset class="offline-payment-methods">
          <legend>Payment method</legend>
          <div class="offline-payment-method-grid">
            ${methods.map((method) => `
              <label class="offline-payment-method">
                <input type="radio" name="offlinePaymentMethod" value="${escapeAttribute(method.value)}" ${method.value === selectedMethod ? "checked" : ""} />
                <span>
                  <strong>${escapeHtml(method.label)}</strong>
                  <small>${escapeHtml(method.detail)}</small>
                </span>
              </label>
            `).join("")}
          </div>
        </fieldset>
        <label class="offline-payment-note">
          <span>Reference or note <small>Optional</small></span>
          <input name="offlinePaymentNote" type="text" maxlength="500" autocomplete="off" />
          <small data-offline-payment-hint></small>
        </label>
        <div class="member-delete-confirm-detail">${detailHtml}</div>
        <footer>
          <button class="member-delete-confirm-cancel" type="button">Cancel</button>
          <button class="member-delete-confirm-accept offline-payment-confirm" type="submit">Record Payment</button>
        </footer>
      </form>
    `;

    const form = overlay.querySelector("form");
    const noteInput = overlay.querySelector("[name='offlinePaymentNote']");
    const noteHint = overlay.querySelector("[data-offline-payment-hint]");
    const updateNoteCopy = () => {
      const method = overlay.querySelector("[name='offlinePaymentMethod']:checked")?.value || "check";
      const copy = {
        check: ["Check number, payer, or memo", "Example: Check 1042"],
        cash: ["Receipt or deposit reference", "Example: Cash receipt 0812"],
        other: ["Payment source or transfer reference", "Example: Bank transfer 7821"]
      }[method];
      if (noteInput) noteInput.placeholder = copy[0];
      if (noteHint) noteHint.textContent = copy[1];
    };
    const close = (result) => {
      overlay.remove();
      document.removeEventListener("keydown", onKeydown);
      resolve(result);
    };
    const onKeydown = (event) => {
      if (event.key === "Escape") close(null);
    };

    overlay.querySelectorAll("[name='offlinePaymentMethod']").forEach((input) => {
      input.addEventListener("change", updateNoteCopy);
    });
    overlay.querySelector(".member-delete-confirm-cancel")?.addEventListener("click", () => close(null));
    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const paymentMethod = normalizeBillingPaymentMethod(
        overlay.querySelector("[name='offlinePaymentMethod']:checked")?.value
      );
      if (!["cash", "check", "other"].includes(paymentMethod)) return;
      close({
        paymentMethod,
        paymentNote: String(noteInput?.value || "").trim()
      });
    });
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close(null);
    });
    document.addEventListener("keydown", onKeydown);
    document.body.appendChild(overlay);
    updateNoteCopy();
    overlay.querySelector("[name='offlinePaymentMethod']:checked")?.focus();
  });
}

function monthlyBillingAccountSummaries(monthKey, filter = "all") {
  const summaries = new Map();

  billingLineItems
    .filter((item) => billingItemFacilityMonth(item) === monthKey)
    .filter((item) => billingItemMatchesFilter(item, filter))
    .forEach((item) => {
      const member = findMember(item.accountMemberId);
      if (!member?.accountId) return;
      const accountId = member.accountId;
      const account = accountForMember(member);
      const accountMembersForAccount = accountMembers.filter((accountMember) => accountMember.accountId === accountId);
      const billingOwner = accountMembersForAccount.find((accountMember) => accountMember.isBillingOwner)
        || accountMembersForAccount[0]
        || member;

      if (!summaries.has(accountId)) {
        summaries.set(accountId, {
          accountId,
          account,
          billingOwner,
          members: accountMembersForAccount,
          items: [],
          totalCents: 0,
          openTotalCents: 0,
          paidTotalCents: 0,
          thermostatRuntimeMinutes: 0
        });
      }

      const summary = summaries.get(accountId);
      const runtimeMinutes = billingItemRuntimeMinutes(item);
      summary.items.push(item);
      summary.totalCents += Number(item.amountCents || 0);
      summary.thermostatRuntimeMinutes += runtimeMinutes;
      if (isBillingItemPaid(item)) summary.paidTotalCents += Number(item.amountCents || 0);
      else summary.openTotalCents += Number(item.amountCents || 0);
    });

  return [...summaries.values()]
    .map((summary) => ({
      ...summary,
      items: summary.items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      openItems: summary.items.filter((item) => !isBillingItemPaid(item)),
      invoiceableItems: invoiceableBillingItems(summary.items),
      activeInvoiceItems: summary.items.filter(hasOutstandingStripeInvoice),
      offlinePayableItems: summary.items.filter(isBillingItemOfflinePayable),
      stripeInvoiceItems: summary.items.filter((item) => Boolean(item.stripeInvoiceId)),
      localOnlyPaidItems: summary.items.filter((item) => item.postedToStripeAt && !item.stripeInvoiceId)
    }))
    .sort((a, b) => (
      b.openTotalCents - a.openTotalCents
      || String(a.account?.accountNumber || "").localeCompare(String(b.account?.accountNumber || ""), undefined, { numeric: true })
      || String(a.billingOwner?.memberName || "").localeCompare(String(b.billingOwner?.memberName || ""))
    ));
}

function renderMonthlyBillingAccounts(summaries, monthKey, filter) {
  if (!summaries.length) {
    return `
      <section class="empty-state">
        <p>No billing charges for ${escapeHtml(monthKey)}${filter === "all" ? "" : " with this filter"}.</p>
      </section>
    `;
  }

  return `
    <div class="monthly-billing-list">
      ${summaries.map((summary) => renderMonthlyBillingAccountCard(summary, monthKey)).join("")}
    </div>
  `;
}

function renderMonthlyBillingAccountCard(summary, monthKey) {
  const accountNumber = summary.account?.accountNumber || "No account number";
  const ownerName = summary.billingOwner?.memberName || "Unknown billing owner";
  const status = summary.openTotalCents > 0 ? "Open" : "Paid";
  const memberNames = summary.members.map((member) => member.memberName).filter(Boolean).join(", ");
  const invoiceableCount = summary.invoiceableItems?.length || 0;
  const offlinePayableCount = summary.offlinePayableItems?.length || 0;
  const stripeInvoiceCount = uniqueStripeInvoiceItems(summary.stripeInvoiceItems || []).length;
  const activeInvoiceItems = uniqueStripeInvoiceItems(summary.activeInvoiceItems || []);
  const activeInvoiceCount = activeInvoiceItems.length;
  const activeInvoiceLinks = stripeInvoiceLinksHtml(activeInvoiceItems);
  const needsReconciliation = (summary.activeInvoiceItems || []).some((item) => Boolean(item.postedToStripeAt));
  const localOnlyPaidCount = summary.localOnlyPaidItems?.length || 0;

  return `
    <details class="monthly-billing-card" ${summary.openTotalCents > 0 ? "open" : ""}>
      <summary>
        <span>
          <strong>${escapeHtml(accountNumber)} · ${escapeHtml(ownerName)}</strong>
          <small>${escapeHtml(memberNames || "No members listed")}</small>
        </span>
        <span class="monthly-billing-amounts">
          <b>${formatCurrency(summary.openTotalCents)}</b>
          <small>${needsReconciliation ? "Action needed" : escapeHtml(status)} · ${summary.items.length} item${summary.items.length === 1 ? "" : "s"}</small>
          ${activeInvoiceCount ? `<small>${activeInvoiceCount} outstanding Stripe invoice${activeInvoiceCount === 1 ? "" : "s"}</small>` : ""}
        </span>
      </summary>
      <div class="monthly-billing-breakdown">
        <div class="monthly-billing-breakdown-head">
          <span>Total ${formatCurrency(summary.totalCents)}</span>
          <span>Paid ${formatCurrency(summary.paidTotalCents)}</span>
          <span>Open ${formatCurrency(summary.openTotalCents)}</span>
          ${summary.thermostatRuntimeMinutes > 0 ? `<span>Runtime ${formatBillingRuntime(summary.thermostatRuntimeMinutes)}</span>` : ""}
          ${activeInvoiceLinks ? `<span>Stripe invoice ${activeInvoiceLinks}</span>` : ""}
          ${localOnlyPaidCount ? `<span>${localOnlyPaidCount} older payment${localOnlyPaidCount === 1 ? "" : "s"} recorded in RORC only</span>` : ""}
        </div>
        ${needsReconciliation ? `
          <p class="billing-reconciliation-alert">
            RORC was marked paid while Stripe is still outstanding. Record the offline payment below to close the existing Stripe invoice.
          </p>
        ` : ""}
        <ul class="record-list monthly-billing-items">
          ${summary.items.map((item) => {
            const member = findMember(item.accountMemberId);
            return `
              <li data-master-log-type="billing" data-master-log-id="${escapeAttribute(item.id)}" role="button" tabindex="0">
                <div>
                  <strong>${escapeHtml(item.reason || "Billing item")}</strong>
                  <span>${escapeHtml(billingItemMetaLabel(item, member))}</span>
                </div>
                <b>${formatCurrency(item.amountCents || 0)}</b>
              </li>
            `;
          }).join("")}
        </ul>
        <footer class="monthly-billing-actions">
          <button
            class="app-admin-btn"
            data-billing-sync-stripe
            data-billing-account-id="${escapeAttribute(summary.accountId)}"
            data-billing-month="${escapeAttribute(monthKey)}"
            type="button"
            ${stripeInvoiceCount ? "" : "disabled"}
          >Refresh Stripe Status</button>
          <button
            class="app-admin-btn"
            data-billing-send-stripe-invoice
            data-billing-account-id="${escapeAttribute(summary.accountId)}"
            data-billing-month="${escapeAttribute(monthKey)}"
            type="button"
            ${invoiceableCount ? "" : "disabled"}
          >Send Stripe Invoice</button>
          <button
            class="app-admin-btn app-admin-btn-primary"
            data-billing-create-paid-stripe-invoice
            data-billing-account-id="${escapeAttribute(summary.accountId)}"
            data-billing-month="${escapeAttribute(monthKey)}"
            type="button"
            ${offlinePayableCount ? "" : "disabled"}
          >Record Offline Payment</button>
        </footer>
      </div>
    </details>
  `;
}

function renderBillingPricesPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;
  const groups = [...new Set(BILLING_PRICE_CATALOG.map((item) => item.group))];
  root.className = "billing-prices-page";
  root.innerHTML = `
    <section class="billing-prices-shell">
      <header class="billing-prices-header">
        <span class="eyebrow">Admin Billing</span>
        <h2>Pricing</h2>
        <p>Current app charges and the Stripe products used when invoices are created.</p>
      </header>
      <p class="data-source-note">
        This page is read-only for now. Rental prices are app/API constants; heat and AC rates are also enforced by the Supabase heater billing trigger.
      </p>
      ${groups.map((group) => `
        <section class="billing-price-group">
          <h3>${escapeHtml(group)}</h3>
          <div class="billing-price-table" role="table" aria-label="${escapeAttribute(group)} billing prices">
            <div class="billing-price-row billing-price-row-head" role="row">
              <span role="columnheader">Charge</span>
              <span role="columnheader">Amount</span>
              <span role="columnheader">Stripe Product</span>
              <span role="columnheader">Used For</span>
            </div>
            ${BILLING_PRICE_CATALOG.filter((item) => item.group === group).map((item) => `
              <div class="billing-price-row" role="row">
                <span role="cell">
                  <strong>${escapeHtml(item.name)}</strong>
                  <small>${escapeHtml(item.appKey)}</small>
                </span>
                <span role="cell">${escapeHtml(billingCatalogAmountLabel(item))}</span>
                <span role="cell">${escapeHtml(item.stripeProduct)}</span>
                <span role="cell">${escapeHtml(item.usedFor)}</span>
              </div>
            `).join("")}
          </div>
        </section>
      `).join("")}
    </section>
  `;
}

function billingCatalogAmountLabel(item) {
  if (item.unit === "percent") return `${Math.round(Number(item.percent || 0) * 100)}%`;
  const amount = formatCurrency(Number(item.amountCents || 0));
  if (item.unit === "per hour") return `${amount}/hr`;
  return amount;
}

async function syncHeaterPaidStateForBillingItems(client, affectedItems = [], billingRows = billingLineItems) {
  const heaterIds = [...new Set(
    affectedItems
      .map((item) => item?.heaterUseEntryId)
      .filter(Boolean)
  )];
  if (!client || !heaterIds.length) return;

  const paidIds = [];
  const unpaidIds = [];

  heaterIds.forEach((heaterId) => {
    const linkedRows = billingRows.filter((item) => item.heaterUseEntryId === heaterId);
    const isPaid = linkedRows.length > 0 && linkedRows.every(isBillingItemPaid);
    if (isPaid) paidIds.push(heaterId);
    else unpaidIds.push(heaterId);
  });

  if (paidIds.length) {
    const { error } = await client.from("heater_use_entries").update({ paid: true }).in("id", paidIds);
    if (error) throw error;
  }

  if (unpaidIds.length) {
    const { error } = await client.from("heater_use_entries").update({ paid: false }).in("id", unpaidIds);
    if (error) throw error;
  }

  heaterUseEntries = heaterUseEntries.map((entry) => (
    paidIds.includes(entry.id)
      ? { ...entry, paid: true }
      : unpaidIds.includes(entry.id)
        ? { ...entry, paid: false }
        : entry
  ));
}

async function syncRentalPaymentStateForBillingItems(client, affectedItems = [], billingRows = billingLineItems) {
  const rentalIds = [...new Set(
    affectedItems
      .map((item) => item?.rentalRequestId)
      .filter(Boolean)
  )];
  if (!client || !rentalIds.length) return;

  const paidIds = [];
  const unpaidIds = [];
  const unbilledIds = [];

  rentalIds.forEach((rentalId) => {
    const linkedRows = billingRows.filter((item) => item.rentalRequestId === rentalId);
    if (!linkedRows.length) {
      unbilledIds.push(rentalId);
      return;
    }
    const isPaid = linkedRows.every(isBillingItemPaid);
    if (isPaid) paidIds.push(rentalId);
    else unpaidIds.push(rentalId);
  });

  if (paidIds.length) {
    const { error } = await client.from("rental_requests").update({ payment_status: "paid" }).in("id", paidIds);
    if (error) throw error;
  }

  if (unpaidIds.length) {
    const { error } = await client.from("rental_requests").update({ payment_status: "unpaid" }).in("id", unpaidIds);
    if (error) throw error;
  }

  if (unbilledIds.length) {
    const { error } = await client.from("rental_requests").update({ payment_status: "unbilled" }).in("id", unbilledIds);
    if (error) throw error;
  }

  rentalAllRequests = rentalAllRequests.map((rental) => (
    paidIds.includes(rental.id)
      ? { ...rental, paymentStatus: "paid" }
      : unpaidIds.includes(rental.id)
        ? { ...rental, paymentStatus: "unpaid" }
        : unbilledIds.includes(rental.id)
          ? { ...rental, paymentStatus: "unbilled" }
          : rental
  ));
}

async function createMonthlyStripeInvoice(triggerButton, mode = "send") {
  const accountId = triggerButton?.dataset.billingAccountId || "";
  const monthKey = triggerButton?.dataset.billingMonth || "";
  const summary = monthlyBillingAccountSummaries(normalizedBillingMonth(monthKey), appState.masterLogsBillingFilter)
    .find((item) => item.accountId === accountId);
  const selectedItems = mode === "paid"
    ? (summary?.offlinePayableItems || [])
    : (summary?.invoiceableItems || []);
  const openIds = selectedItems.map((item) => item.id);
  await createStripeInvoiceForBillingItems({
    itemIds: openIds,
    mode,
    triggerButton,
    successMessage: mode === "paid" ? "Offline payment recorded in RORC and Stripe." : "Stripe invoice sent."
  });
}

async function syncMonthlyStripeInvoices(triggerButton) {
  const accountId = triggerButton?.dataset.billingAccountId || "";
  const monthKey = triggerButton?.dataset.billingMonth || "";
  const summary = monthlyBillingAccountSummaries(normalizedBillingMonth(monthKey), appState.masterLogsBillingFilter)
    .find((item) => item.accountId === accountId);
  const itemIds = (summary?.stripeInvoiceItems || []).map((item) => item.id);
  if (!itemIds.length) return;
  await syncStripeInvoiceStatusesForBillingItems({ itemIds, triggerButton });
}

function toDatetimeLocalValue(isoString) {
  if (!isoString) return "";
  const value = new Date(isoString);
  if (Number.isNaN(value.getTime())) return "";
  const local = new Date(value.getTime() - (value.getTimezoneOffset() * 60000));
  return local.toISOString().slice(0, 16);
}

function toFacilityDatetimeLocalValue(isoString) {
  if (!isoString) return "";
  const value = new Date(isoString);
  if (Number.isNaN(value.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: FACILITY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(value).reduce((acc, part) => {
    if (part.type !== "literal") acc[part.type] = part.value;
    return acc;
  }, {});

  const hour = parts.hour === "24" ? "00" : parts.hour;
  return `${parts.year}-${parts.month}-${parts.day}T${hour}:${parts.minute}`;
}

function fromDatetimeLocalValue(localValue) {
  if (!localValue) return null;
  const value = new Date(localValue);
  if (Number.isNaN(value.getTime())) return null;
  return value.toISOString();
}

function fromFacilityDatetimeLocalValue(localValue) {
  const raw = String(localValue || "").trim();
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (!match) return null;
  return facilityWallTimeToIso(match[1], match[2]) || null;
}

function refreshAfterRecordMutation() {
  if (["masterLogs", "billingRecords"].includes(appState.currentRoute)) {
    renderMasterLogsPage();
    return;
  }

  if (appState.currentRoute === "accountDetails") {
    render("accountDetails");
    return;
  }

  render(appState.currentRoute);
}

function openRecordDetail(recordType, recordId) {
  if (recordType === "billing") {
    openBillingLogEditor(recordId);
    return;
  }

  if (recordType === "doorAccess") {
    openDoorAccessLogViewer(recordId);
    return;
  }

  openMasterLogEditor(recordType, recordId);
}

function openDoorAccessLogViewer(recordId) {
  const record = doorAccessEntries.find((entry) => entry.id === recordId);
  if (!record) {
    showDetailActionMessage("Record not found.");
    return;
  }

  const member = findMember(record.requestedByMemberId);
  const overlay = document.createElement("div");
  overlay.className = "master-log-modal-overlay";
  overlay.innerHTML = `
    <section class="master-log-modal" role="dialog" aria-modal="true" aria-label="Door access log record">
      <h3>Door Access Log Record</h3>
      <p class="master-log-subtitle">${escapeHtml(member?.memberName || "Unknown Member")} · ${escapeHtml(record.id)}</p>
      <div class="master-log-form">
        <label>
          <span>Requested At</span>
          <input type="text" value="${escapeAttribute(formatShortDateTime(record.accessRequestedAt))}" disabled />
        </label>
        <label>
          <span>Status</span>
          <input type="text" value="${escapeAttribute(record.requestStatus || "sent")}" disabled />
        </label>
        <label>
          <span>Source</span>
          <input type="text" value="${escapeAttribute(record.requestSource || "app")}" disabled />
        </label>
        <label>
          <span>Note</span>
          <textarea rows="4" disabled>${escapeHtml(record.note || "")}</textarea>
        </label>
      </div>
      <footer>
        <button class="master-log-cancel" type="button">Close</button>
      </footer>
    </section>
  `;

  const close = () => {
    overlay.remove();
    document.removeEventListener("keydown", onKeydown);
  };
  const onKeydown = (event) => {
    if (event.key === "Escape") close();
  };

  overlay.querySelector(".master-log-cancel")?.addEventListener("click", close);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  document.addEventListener("keydown", onKeydown);
  document.body.appendChild(overlay);
}

function openMasterLogEditor(recordType, recordId, options = {}) {
  const adminControls = Object.prototype.hasOwnProperty.call(options, "adminControls")
    ? Boolean(options.adminControls)
    : canUseRecordAdminTools();
  const readonlyAttribute = adminControls ? "" : "disabled";
  const isTimesheet = recordType === "timesheet";
  const record = isTimesheet
    ? timesheetEntries.find((entry) => entry.id === recordId)
    : heaterUseEntries.find((entry) => entry.id === recordId);

  if (!record) {
    showDetailActionMessage("Record not found.");
    return;
  }

  const member = findMember(isTimesheet ? (record.memberId || record.memberEnteredWithId) : record.responsibleMemberId);
  const title = isTimesheet ? "Timesheet Log Record" : "Thermostat Log Record";
  const linkedBillingItems = billingLineItems.filter((item) => (
    isTimesheet ? item.timesheetEntryId === recordId : item.heaterUseEntryId === recordId
  ));
  const linkedBillingTotal = linkedBillingItems.reduce((sum, item) => sum + (item.amountCents || 0), 0);

  const overlay = document.createElement("div");
  overlay.className = "master-log-modal-overlay";
  overlay.innerHTML = `
    <section class="master-log-modal" role="dialog" aria-modal="true" aria-label="${escapeAttribute(title)}">
      <h3>${escapeHtml(title)}</h3>
      <p class="master-log-subtitle">${escapeHtml(member?.memberName || "Unknown Member")} · ${escapeHtml(record.id)}</p>
      <div class="master-log-form">
        ${isTimesheet ? `
          <label>
            <span>Type</span>
            <select id="masterLogTimesheetType" ${readonlyAttribute}>
              <option value="Member" ${record.memberOrGuest === "Member" ? "selected" : ""}>Member</option>
              <option value="Guest" ${record.memberOrGuest === "Guest" ? "selected" : ""}>Guest</option>
            </select>
          </label>
          <label>
            <span>Guest Name</span>
            <input id="masterLogGuestName" type="text" value="${escapeAttribute(record.guestName || "")}" ${readonlyAttribute} />
          </label>
          <label>
            <span>Pass Type</span>
            <input id="masterLogPassType" type="text" value="${escapeAttribute(record.dayPassOrOpenGym || "")}" ${readonlyAttribute} />
          </label>
          <label>
            <span>Signed In At</span>
            <input id="masterLogSignedInAt" type="datetime-local" value="${escapeAttribute(toDatetimeLocalValue(record.signedInAt))}" ${readonlyAttribute} />
          </label>
          <label>
            <span>Signed Out At</span>
            <input id="masterLogSignedOutAt" type="datetime-local" value="${escapeAttribute(toDatetimeLocalValue(record.signedOutAt))}" ${readonlyAttribute} />
          </label>
        ` : `
          <label>
            <span>System</span>
            <select id="masterLogThermostatSystem" ${readonlyAttribute}>
              <option value="heat" ${normalizeThermostatSystemType(record.systemType) === "heat" ? "selected" : ""}>Heat</option>
              <option value="ac" ${normalizeThermostatSystemType(record.systemType) === "ac" ? "selected" : ""}>AC</option>
            </select>
          </label>
          <label>
            <span>${escapeHtml(thermostatSystemLabel(record.systemType))} State</span>
            <select id="masterLogHeaterState" ${readonlyAttribute}>
              <option value="On" ${(record.turnHeaterOn || "On") === "On" ? "selected" : ""}>On</option>
              <option value="Off" ${(record.turnHeaterOn || "On") === "Off" ? "selected" : ""}>Off</option>
            </select>
          </label>
          <label>
            <span>Target Temperature</span>
            <input id="masterLogTargetTemp" type="number" min="${normalizeThermostatSystemType(record.systemType) === "ac" ? "64" : "45"}" max="80" value="${escapeAttribute(record.targetTemperatureF || "")}" ${readonlyAttribute} />
          </label>
          <label>
            <span>Start At</span>
            <input id="masterLogHeaterStartAt" type="datetime-local" value="${escapeAttribute(toDatetimeLocalValue(record.startAt))}" ${readonlyAttribute} />
          </label>
          <label>
            <span>End At</span>
            <input id="masterLogHeaterEndAt" type="datetime-local" value="${escapeAttribute(toDatetimeLocalValue(record.endAt))}" ${readonlyAttribute} />
          </label>
          <label>
            <span>Note</span>
            <textarea id="masterLogHeaterNote" rows="4" ${readonlyAttribute}>${escapeHtml(record.note || "")}</textarea>
          </label>
        `}
      </div>
      ${!isTimesheet ? `<p class="master-log-subtitle">${escapeHtml(describeRuntimeVerification(record))}</p>` : ""}
      <p class="master-log-subtitle">Billing items: ${linkedBillingItems.length} · ${formatCurrency(linkedBillingTotal)}</p>
      <p id="masterLogEditorResult" class="member-edit-result"></p>
      <footer>
        ${adminControls ? `
        ${!isTimesheet ? `<button class="master-log-verify-runtime" type="button">Verify Runtime</button>` : ""}
        <button class="master-log-remove-billing" type="button" ${linkedBillingItems.length ? "" : "disabled"}>Remove Billing</button>
        <button class="master-log-delete" type="button">Delete</button>
        ` : ""}
        <button class="master-log-cancel" type="button">${adminControls ? "Cancel" : "Close"}</button>
        ${adminControls ? `
        <button class="master-log-save" type="button">Save</button>
        ` : ""}
      </footer>
    </section>
  `;

  const close = () => {
    overlay.remove();
    document.removeEventListener("keydown", onKeydown);
  };

  const onKeydown = (event) => {
    if (event.key === "Escape") close();
  };

  const setResult = (message, tone = "default") => {
    const result = overlay.querySelector("#masterLogEditorResult");
    if (!result) return;
    result.textContent = message;
    result.dataset.tone = tone;
  };

  const saveButton = overlay.querySelector(".master-log-save");
  const deleteButton = overlay.querySelector(".master-log-delete");
  const removeBillingButton = overlay.querySelector(".master-log-remove-billing");
  const verifyRuntimeButton = overlay.querySelector(".master-log-verify-runtime");

  verifyRuntimeButton?.addEventListener("click", async () => {
    const savedStart = toDatetimeLocalValue(record.startAt);
    const savedEnd = toDatetimeLocalValue(record.endAt);
    const editedStart = String(overlay.querySelector("#masterLogHeaterStartAt")?.value || "");
    const editedEnd = String(overlay.querySelector("#masterLogHeaterEndAt")?.value || "");
    if (!record.endAt) {
      setResult("This session is still running. Verify it after it ends.", "error");
      return;
    }
    if (editedStart !== savedStart || editedEnd !== savedEnd) {
      setResult("Save the changed Start At / End At first, then verify the runtime.", "error");
      return;
    }

    verifyRuntimeButton.disabled = true;
    saveButton.disabled = true;
    deleteButton.disabled = true;
    if (removeBillingButton) removeBillingButton.disabled = true;
    setResult("Measuring from stored Ecobee readings...");

    try {
      // The server records measured minutes beside the session; start/end are not changed.
      const runtime = await verifyThermostatRuntimeForRecord({ heaterUseEntryId: recordId });
      await refreshHeaterResources({ rerender: false });
      refreshAfterRecordMutation();
      if (runtime?.queued) {
        setResult(runtime.message, "default");
        return;
      }
      const billingLocked = linkedBillingItems.some((item) => (
        item.paymentRecordedAt
        || item.postedToStripeAt
        || item.stripeInvoiceId
      ));
      const measured = formatMeasuredRuntime(runtime.verifiedRuntimeMinutes);
      const gaps = runtime.missingRows
        ? ` Ecobee is missing ${runtime.missingRows} of ${runtime.expectedRows} five-minute readings, so the true time may be higher.`
        : "";
      setResult(
        billingLocked
          ? `Ecobee measured ${measured} of ${runtime.systemType === "ac" ? "cooling" : "heating"}.${gaps} Billing was not changed because it is already paid or invoiced.`
          : `Ecobee measured ${measured} of ${runtime.systemType === "ac" ? "cooling" : "heating"}.${gaps} Open billing now uses the measured time.`,
        runtime.missingRows ? "default" : "success"
      );
    } catch (error) {
      setResult(error.message || "Could not verify runtime.", "error");
    } finally {
      verifyRuntimeButton.disabled = false;
      saveButton.disabled = false;
      deleteButton.disabled = false;
      if (removeBillingButton) removeBillingButton.disabled = linkedBillingItems.length === 0;
    }
  });

  saveButton?.addEventListener("click", async () => {
    const client = await createSupabaseClient();
    if (!client) {
      setResult("App data is not available.", "error");
      return;
    }

    saveButton.disabled = true;
    deleteButton.disabled = true;
    setResult("Saving...");

    try {
      if (isTimesheet) {
        const signedInAt = fromDatetimeLocalValue(String(overlay.querySelector("#masterLogSignedInAt")?.value || ""));
        const signedOutAt = fromDatetimeLocalValue(String(overlay.querySelector("#masterLogSignedOutAt")?.value || ""));
        const payload = {
          member_or_guest: String(overlay.querySelector("#masterLogTimesheetType")?.value || "Member"),
          guest_name: String(overlay.querySelector("#masterLogGuestName")?.value || "").trim() || null,
          day_pass_or_open_gym: String(overlay.querySelector("#masterLogPassType")?.value || "").trim() || null,
          signed_in_at: signedInAt || record.signedInAt,
          signed_out_at: signedOutAt
        };

        const { error } = await client.from("timesheet_entries").update(payload).eq("id", recordId);
        if (error) throw error;
      } else {
        const startAt = fromDatetimeLocalValue(String(overlay.querySelector("#masterLogHeaterStartAt")?.value || ""));
        const endAt = fromDatetimeLocalValue(String(overlay.querySelector("#masterLogHeaterEndAt")?.value || ""));
        const payload = {
          system_type: String(overlay.querySelector("#masterLogThermostatSystem")?.value || record.systemType || "heat"),
          turn_heater_on: String(overlay.querySelector("#masterLogHeaterState")?.value || "On"),
          target_temperature_f: Number(overlay.querySelector("#masterLogTargetTemp")?.value || 0) || null,
          start_at: startAt || record.startAt,
          end_at: endAt,
          note: String(overlay.querySelector("#masterLogHeaterNote")?.value || "").trim() || null
        };

        const { error } = await client.from("heater_use_entries").update(payload).eq("id", recordId);
        if (error) throw error;
      }

      await refreshTargetedResources(
        isTimesheet ? ["attendanceHistory", "billing"] : ["heater", "billing"],
        { scope: isTimesheet ? "attendance" : "heater", rerender: false }
      );
      refreshAfterRecordMutation();
      close();
    } catch (error) {
      setResult(error.message || "Could not save record.", "error");
      saveButton.disabled = false;
      deleteButton.disabled = false;
    }
  });

  deleteButton?.addEventListener("click", async () => {
    const confirmed = window.confirm("Delete this record?");
    if (!confirmed) return;

    const client = await createSupabaseClient();
    if (!client) {
      setResult("App data is not available.", "error");
      return;
    }

    saveButton.disabled = true;
    deleteButton.disabled = true;
    setResult("Deleting...");

    try {
      if (isTimesheet) {
        const { error } = await client.from("timesheet_entries").delete().eq("id", recordId);
        if (error) throw error;
      } else {
        const { error } = await client.from("heater_use_entries").delete().eq("id", recordId);
        if (error) throw error;
      }

      await refreshTargetedResources(
        isTimesheet ? ["attendanceHistory", "billing"] : ["heater", "billing"],
        { scope: isTimesheet ? "attendance" : "heater", rerender: false }
      );
      refreshAfterRecordMutation();
      close();
    } catch (error) {
      setResult(error.message || "Could not delete record.", "error");
      saveButton.disabled = false;
      deleteButton.disabled = false;
    }
  });

  removeBillingButton?.addEventListener("click", async () => {
    if (!linkedBillingItems.length) return;

    const confirmed = window.confirm(`Remove ${linkedBillingItems.length} billing item(s) from this log record?`);
    if (!confirmed) return;

    const client = await createSupabaseClient();
    if (!client) {
      setResult("App data is not available.", "error");
      return;
    }

    saveButton.disabled = true;
    deleteButton.disabled = true;
    removeBillingButton.disabled = true;
    setResult("Removing billing...");

    try {
      let query = client.from("billing_line_items").delete();
      query = isTimesheet
        ? query.eq("timesheet_entry_id", recordId)
        : query.eq("heater_use_entry_id", recordId);
      const { error } = await query;
      if (error) throw error;

      await refreshTargetedResources(["billing"], { rerender: false });
      refreshAfterRecordMutation();
      close();
    } catch (error) {
      setResult(error.message || "Could not remove billing.", "error");
      saveButton.disabled = false;
      deleteButton.disabled = false;
      removeBillingButton.disabled = false;
    }
  });

  overlay.querySelector(".master-log-cancel")?.addEventListener("click", close);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  document.addEventListener("keydown", onKeydown);
  document.body.appendChild(overlay);
}

function openBillingLogEditor(recordId, options = {}) {
  const adminControls = Object.prototype.hasOwnProperty.call(options, "adminControls")
    ? Boolean(options.adminControls)
    : canUseRecordAdminTools();
  const readonlyAttribute = adminControls ? "" : "disabled";
  const item = billingLineItems.find((billingItem) => billingItem.id === recordId);

  if (!item) {
    showDetailActionMessage("Billing item not found.");
    return;
  }

  const member = findMember(item.accountMemberId);
  const account = accountForMember(member);
  const timesheetRecord = item.timesheetEntryId
    ? timesheetEntries.find((entry) => entry.id === item.timesheetEntryId)
    : null;
  const heaterRecord = item.heaterUseEntryId
    ? heaterUseEntries.find((entry) => entry.id === item.heaterUseEntryId)
    : null;
  const rentalRecord = item.rentalRequestId
    ? rentalAllRequests.find((request) => request.id === item.rentalRequestId)
    : null;
  const sourceLabel = timesheetRecord
    ? `Guest sign-in · ${timesheetRecord.guestName || timesheetRecord.memberOrGuest || "Timesheet"}`
    : heaterRecord
      ? `Thermostat use · ${thermostatSystemLabel(heaterRecord.systemType)}`
      : rentalRecord
        ? `Rental · ${rentalRecord.bookingNumber || rentalRecord.eventName || rentalRecord.eventType || "Event"}`
        : item.rentalRequestId
          ? "Rental"
          : "Manual billing item";
  const amountValue = ((item.amountCents || 0) / 100).toFixed(2);
  const paymentControls = adminControls
    && appState.currentRoute === "billingRecords";
  const financialFieldsLocked = !paymentControls || Boolean(item.stripeInvoiceId) || isBillingItemPaid(item);
  const financialReadonlyAttribute = financialFieldsLocked ? "disabled" : "";
  const canDeleteItem = paymentControls && !item.stripeInvoiceId && !item.postedToStripeAt;
  const canReopenLocalItem = paymentControls && item.postedToStripeAt && !item.stripeInvoiceId;
  const overlay = document.createElement("div");
  overlay.className = "master-log-modal-overlay";
  overlay.innerHTML = `
    <section class="master-log-modal" role="dialog" aria-modal="true" aria-label="Billing log record">
      <h3>Billing Log Record</h3>
      <p class="master-log-subtitle">${escapeHtml(member?.memberName || "Unknown Member")} · ${escapeHtml(account?.accountNumber || "No account")} · ${escapeHtml(item.id)}</p>
      <div class="master-log-form">
        <label>
          <span>Reason</span>
          <input id="billingLogReason" type="text" value="${escapeAttribute(item.reason || "Billing item")}" ${financialReadonlyAttribute} />
        </label>
        <label>
          <span>Amount</span>
          <input id="billingLogAmount" type="number" min="0" step="0.01" value="${escapeAttribute(amountValue)}" ${financialReadonlyAttribute} />
        </label>
        <label>
          <span>Status</span>
          <input type="text" value="${escapeAttribute(billingStatusLabel(item))}" disabled />
        </label>
        <label>
          <span>Payment Type</span>
          <select id="billingLogPaymentMethod" disabled>
            ${paymentMethodOptions(item.paymentMethod, true)}
          </select>
        </label>
        <label>
          <span>Created At</span>
          <input type="text" value="${escapeAttribute(formatShortDateTime(item.createdAt))}" disabled />
        </label>
        <label>
          <span>Paid At</span>
          <input id="billingLogPostedAt" type="datetime-local" value="${escapeAttribute(toDatetimeLocalValue(item.postedToStripeAt))}" disabled />
        </label>
        <label>
          <span>Stripe Invoice ID</span>
          <input id="billingLogStripeInvoiceId" type="text" value="${escapeAttribute(item.stripeInvoiceId || "")}" placeholder="in_..." disabled />
        </label>
        <label>
          <span>Stripe Invoice URL</span>
          <input id="billingLogStripeInvoiceUrl" type="url" value="${escapeAttribute(item.stripeInvoiceUrl || "")}" placeholder="https://invoice.stripe.com/..." disabled />
        </label>
        <label>
          <span>Stripe Invoice Status</span>
          <input type="text" value="${escapeAttribute(stripeInvoiceStatusLabel(item))}" disabled />
        </label>
        <label>
          <span>Source</span>
          <input type="text" value="${escapeAttribute(sourceLabel)}" disabled />
        </label>
        <label>
          <span>Payment Note</span>
          <textarea id="billingLogPaymentNote" rows="3" ${readonlyAttribute}>${escapeHtml(item.paymentNote || "")}</textarea>
        </label>
      </div>
      ${item.stripeInvoiceId ? '<p class="data-source-note">Stripe controls payment status for this item. Payment reconciliation is handled in the Billing Center.</p>' : ""}
      <p id="billingLogEditorResult" class="member-edit-result"></p>
      <footer>
        ${canDeleteItem ? '<button class="master-log-delete" type="button">Delete</button>' : ""}
        <button class="master-log-cancel" type="button">${adminControls ? "Cancel" : "Close"}</button>
        ${paymentControls && isBillingItemInvoiceable(item) ? '<button class="master-log-send-stripe-invoice" type="button">Send Stripe Invoice</button>' : ""}
        ${paymentControls && item.stripeInvoiceId ? '<button class="master-log-sync-stripe-invoice" type="button">Refresh Stripe Status</button>' : ""}
        ${paymentControls && isBillingItemOfflinePayable(item) ? '<button class="master-log-paid-stripe-invoice" type="button">Record Offline Payment</button>' : ""}
        ${item.stripeInvoiceUrl ? `<a class="master-log-cancel" href="${escapeAttribute(item.stripeInvoiceUrl)}" target="_blank" rel="noopener">Open Stripe Invoice</a>` : ""}
        ${canReopenLocalItem ? '<button class="master-log-reopen" type="button">Reopen Local Record</button>' : ""}
        ${adminControls && !paymentControls ? '<button class="master-log-open-billing-center" type="button">Open Billing Center</button>' : ""}
        ${adminControls ? '<button class="master-log-save" type="button">Save</button>' : ""}
      </footer>
    </section>
  `;

  const close = () => {
    overlay.remove();
    document.removeEventListener("keydown", onKeydown);
  };

  const onKeydown = (event) => {
    if (event.key === "Escape") close();
  };

  const setResult = (message, tone = "default") => {
    const result = overlay.querySelector("#billingLogEditorResult");
    if (!result) return;
    result.textContent = message;
    result.dataset.tone = tone;
  };

  const saveButton = overlay.querySelector(".master-log-save");
  const deleteButton = overlay.querySelector(".master-log-delete");
  const reopenButton = overlay.querySelector(".master-log-reopen");
  const sendStripeInvoiceButton = overlay.querySelector(".master-log-send-stripe-invoice");
  const paidStripeInvoiceButton = overlay.querySelector(".master-log-paid-stripe-invoice");
  const syncStripeInvoiceButton = overlay.querySelector(".master-log-sync-stripe-invoice");
  const openBillingCenterButton = overlay.querySelector(".master-log-open-billing-center");

  openBillingCenterButton?.addEventListener("click", () => {
    appState.masterLogsTab = "billing";
    appState.masterLogsBillingView = "accounts";
    appState.masterLogsBillingFilter = billingItemSourceLabel(item).toLowerCase().includes("rental")
      ? "rental"
      : item.heaterUseEntryId
        ? "thermostat"
        : item.timesheetEntryId
          ? "guest"
          : "manual";
    appState.masterLogsBillingMonth = billingItemFacilityMonth(item) || currentFacilityMonthKey();
    close();
    navigateTo("billingRecords");
  });

  saveButton?.addEventListener("click", async () => {
    const reason = String(overlay.querySelector("#billingLogReason")?.value || "").trim();
    const amount = Number(String(overlay.querySelector("#billingLogAmount")?.value || "").replace(/[$,]/g, ""));
    const paymentNote = String(overlay.querySelector("#billingLogPaymentNote")?.value || "").trim();

    if (!reason) {
      setResult("Reason is required.", "error");
      return;
    }

    if (!Number.isFinite(amount) || amount < 0) {
      setResult("Amount must be zero or more.", "error");
      return;
    }

    const client = await createSupabaseClient();
    if (!client) {
      setResult("App data is not available.", "error");
      return;
    }

    saveButton.disabled = true;
    if (deleteButton) deleteButton.disabled = true;
    setResult("Saving...");

    try {
      const { error } = await client
        .from("billing_line_items")
        .update({
          reason,
          amount_cents: Math.round(amount * 100),
          payment_note: paymentNote || null
        })
        .eq("id", recordId);

      if (error) throw error;

      billingLineItems = billingLineItems.map((billingItem) => (
        billingItem.id === recordId
          ? {
              ...billingItem,
              reason,
              amountCents: Math.round(amount * 100),
              paymentNote
            }
          : billingItem
      ));
      await refreshTargetedResources(["billing"], { rerender: false });
      refreshAfterRecordMutation();
      close();
    } catch (error) {
      setResult(error.message || "Could not save billing item.", "error");
      saveButton.disabled = false;
      if (deleteButton) deleteButton.disabled = false;
    }
  });

  sendStripeInvoiceButton?.addEventListener("click", async () => {
    saveButton.disabled = true;
    if (deleteButton) deleteButton.disabled = true;
    const success = await createStripeInvoiceForBillingItems({
      itemIds: [recordId],
      mode: "send",
      triggerButton: sendStripeInvoiceButton,
      successMessage: "Stripe invoice sent.",
      setMessage: setResult
    });
    if (success) close();
    else {
      saveButton.disabled = false;
      if (deleteButton) deleteButton.disabled = false;
    }
  });

  paidStripeInvoiceButton?.addEventListener("click", async () => {
    saveButton.disabled = true;
    if (deleteButton) deleteButton.disabled = true;
    const success = await createStripeInvoiceForBillingItems({
      itemIds: [recordId],
      mode: "paid",
      triggerButton: paidStripeInvoiceButton,
      successMessage: "Offline payment recorded in RORC and Stripe.",
      setMessage: setResult
    });
    if (success) close();
    else {
      saveButton.disabled = false;
      if (deleteButton) deleteButton.disabled = false;
    }
  });

  syncStripeInvoiceButton?.addEventListener("click", async () => {
    saveButton.disabled = true;
    if (deleteButton) deleteButton.disabled = true;
    const success = await syncStripeInvoiceStatusesForBillingItems({
      itemIds: [recordId],
      triggerButton: syncStripeInvoiceButton,
      setMessage: setResult
    });
    if (success) close();
    else {
      saveButton.disabled = false;
      if (deleteButton) deleteButton.disabled = false;
    }
  });

  reopenButton?.addEventListener("click", async () => {
    const confirmed = window.confirm("Reopen this billing item?");
    if (!confirmed) return;
    const affectedItems = billingLineItems.filter((billingItem) => billingItem.id === recordId);

    const client = await createSupabaseClient();
    if (!client) {
      setResult("App data is not available.", "error");
      return;
    }

    reopenButton.disabled = true;
    saveButton.disabled = true;
    if (deleteButton) deleteButton.disabled = true;
    setResult("Reopening...");

    try {
      const { error } = await client
        .from("billing_line_items")
        .update({
          posted_to_stripe_at: null,
          payment_recorded_at: null,
          payment_recorded_by_member_id: null,
          payment_note: null
        })
        .eq("id", recordId);

      if (error) throw error;

      billingLineItems = billingLineItems.map((billingItem) => (
        billingItem.id === recordId
          ? {
              ...billingItem,
              postedToStripeAt: null,
              paymentRecordedAt: null,
              paymentRecordedByMemberId: "",
              paymentNote: ""
            }
          : billingItem
      ));
      await syncHeaterPaidStateForBillingItems(client, affectedItems, billingLineItems);
      await syncRentalPaymentStateForBillingItems(client, affectedItems, billingLineItems);
      refreshAfterRecordMutation();
      close();
    } catch (error) {
      setResult(error.message || "Could not reopen billing item.", "error");
      reopenButton.disabled = false;
      saveButton.disabled = false;
      if (deleteButton) deleteButton.disabled = false;
    }
  });

  deleteButton?.addEventListener("click", async () => {
    const confirmed = window.confirm("Delete this billing item?");
    if (!confirmed) return;

    const client = await createSupabaseClient();
    if (!client) {
      setResult("App data is not available.", "error");
      return;
    }

    saveButton.disabled = true;
    deleteButton.disabled = true;
    setResult("Deleting...");

    try {
      const affectedItems = billingLineItems.filter((billingItem) => billingItem.id === recordId);
      const { error } = await client.from("billing_line_items").delete().eq("id", recordId);
      if (error) throw error;

      billingLineItems = billingLineItems.filter((billingItem) => billingItem.id !== recordId);
      await syncRentalPaymentStateForBillingItems(client, affectedItems, billingLineItems);
      await refreshTargetedResources(["billing"], { rerender: false });
      refreshAfterRecordMutation();
      close();
    } catch (error) {
      setResult(error.message || "Could not delete billing item.", "error");
      saveButton.disabled = false;
      deleteButton.disabled = false;
    }
  });

  overlay.querySelector(".master-log-cancel")?.addEventListener("click", close);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  document.addEventListener("keydown", onKeydown);
  document.body.appendChild(overlay);
}

function bindScheduledMessageActions() {
  document.querySelectorAll("[data-notification-scheduled-action]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();

      const id = String(button.dataset.notificationScheduledId || "").trim();
      const action = String(button.dataset.notificationScheduledAction || "").trim();
      if (!id) return;

      if (action === "cancel") {
        void cancelScheduledMemberMessage(id);
      } else if (action === "delete") {
        void deleteScheduledMemberMessage(id);
      }
    });
  });
}

async function cancelScheduledMemberMessage(id) {
  const confirmed = await openLinkedDeleteDialog({
    title: "Cancel scheduled message?",
    message: "This keeps the history record but prevents the message from being sent.",
    confirmLabel: "Cancel Message",
    cancelLabel: "Keep Scheduled"
  });
  if (!confirmed) return;

  setScheduledMessageButtonsBusy(id, true, "Canceling...");
  try {
    await mutateScheduledMemberMessage(id, "cancel");
    await refreshMessageHistory();
    render("notificationsEmail");
    showAppNotice("Scheduled message canceled.");
  } catch (error) {
    setScheduledMessageButtonsBusy(id, false);
    showAppNotice(error.message || "Could not cancel scheduled message.", "Message Error");
  }
}

async function deleteScheduledMemberMessage(id) {
  const confirmed = await openLinkedDeleteDialog({
    title: "Delete scheduled message?",
    message: "This permanently deletes the scheduled message and removes it from message history. It cannot be undone.",
    confirmLabel: "Delete Message",
    cancelLabel: "Keep Message"
  });
  if (!confirmed) return;

  setScheduledMessageButtonsBusy(id, true, "Deleting...");
  try {
    await mutateScheduledMemberMessage(id, "delete");
    await refreshMessageHistory();
    render("notificationsEmail");
    showAppNotice("Scheduled message deleted.");
  } catch (error) {
    setScheduledMessageButtonsBusy(id, false);
    showAppNotice(error.message || "Could not delete scheduled message.", "Message Error");
  }
}

async function mutateScheduledMemberMessage(id, action) {
  const token = currentAuthSession?.access_token || "";
  if (!token) throw new Error("Please sign in again before updating the scheduled message.");

  const method = action === "delete" ? "DELETE" : "PATCH";
  const response = await appApiFetch(`/api/message-history?id=${encodeURIComponent(id)}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: method === "DELETE" ? undefined : JSON.stringify({ id, action })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not update scheduled message.");
  }
  return body;
}

function setScheduledMessageButtonsBusy(id, busy, label = "") {
  document.querySelectorAll(`[data-notification-scheduled-id="${CSS.escape(id)}"]`).forEach((button) => {
    if (!button.dataset.defaultText) button.dataset.defaultText = button.textContent;
    button.disabled = busy;
    button.textContent = busy ? (label || "Saving...") : button.dataset.defaultText;
  });
}

function bindNotificationOpenActions() {
  document.querySelectorAll("[data-notification-item]").forEach((row) => {
    row.addEventListener("click", (event) => {
      if (event.target?.closest?.("button, a, input, select, textarea") && !event.target.closest("[data-notification-open]")) return;
      const notificationId = String(row.dataset.notificationItem || "").trim();
      if (!notificationId) return;
      const notification = notificationDispatchRecords.find((row) => row.id === notificationId)
        || memberNotifications.find((row) => row.id === notificationId);
      if (!notification) return;

      const title = notification.title || "Message";
      const details = [
        formatShortDateTime(notification.createdAt),
        notification.channelsLabel || "",
        notification.recipientsLabel || "",
        notification.statusLabel || "",
        notification.warningsLabel || "",
        "",
        notification.message || "(No message)"
      ].join("\n");

      showAppNotice(details, title);
    });
  });
}

function setNotificationToggleBusy(notificationId, busy) {
  const button = document.querySelector(`[data-notification-toggle="${CSS.escape(notificationId)}"]`);
  if (!button) return;
  if (!button.dataset.defaultText) button.dataset.defaultText = button.textContent;
  button.disabled = busy;
  button.textContent = busy ? "Saving..." : (button.dataset.defaultText || button.textContent);
}

async function markNotificationsReadState(ids = [], read = true) {
  const token = currentAuthSession?.access_token || "";
  if (!token) return;

  const response = await accountScopedFetch("/api/member-notifications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ ids, read })
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw createHttpError(body.error || "Could not update notifications.", response.status);
  }
}

function bindUserNotificationActions() {
  document.querySelectorAll("[data-notification-toggle]").forEach((button) => {
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      const notificationId = String(button.dataset.notificationToggle || "").trim();
      if (!notificationId) return;

      const notification = memberNotifications.find((row) => row.id === notificationId);
      if (!notification) return;
      if (notification.recipientMemberId !== appState.authMemberId) return;

      const nextReadState = !notification.readAt;
      setNotificationToggleBusy(notificationId, true);

      try {
        await markNotificationsReadState([notificationId], nextReadState);
        await refreshMemberNotifications({ announceNew: false });
        render("notifications");
      } catch (error) {
        showDetailActionMessage(error.message || "Could not update notification.");
      } finally {
        setNotificationToggleBusy(notificationId, false);
      }
    });
  });
}

function bindMarkAllNotificationsRead() {
  const button = document.querySelector("[data-notifications-mark-all-read]");
  if (!button) return;

  button.addEventListener("click", async () => {
    const unreadIds = memberNotifications
      .filter((record) => record.recipientMemberId === appState.authMemberId && !record.readAt)
      .map((record) => record.id);
    if (!unreadIds.length) return;

    button.disabled = true;
    const originalText = button.textContent;
    button.textContent = "Saving...";

    try {
      await markNotificationsReadState(unreadIds, true);
      await refreshMemberNotifications({ announceNew: false });
      render("notifications");
    } catch (error) {
      showDetailActionMessage(error.message || "Could not mark all notifications as read.");
      button.disabled = false;
      button.textContent = originalText;
    }
  });
}

function bindNotificationHistoryFilters() {
  document.querySelectorAll("[data-notification-history-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = String(button.dataset.notificationHistoryFilter || "all");
      if (next === appState.notificationsHistoryFilter) return;
      appState.notificationsHistoryFilter = next;
      render("notificationsEmail");
    });
  });
}

function renderMessageComposerPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;

  const localNow = toFacilityDatetimeLocalValue(new Date().toISOString());
  const initialEmailMember = findMember(pendingAdminEmailMemberId);
  const initialEmailMemberId = initialEmailMember?.emailAddress ? initialEmailMember.id : "";
  pendingAdminEmailMemberId = "";

  root.innerHTML = `
    <form id="messageComposerForm" class="announcement-composer" autocomplete="off">
      <div class="announcement-composer-grid">
        <aside class="announcement-delivery">
          <section>
            <div class="announcement-section-heading">
              <div><h3>Choose your audience</h3><p>Select one or more active members.</p></div>
            </div>
            <input id="messageMembers" class="member-picker-value" type="hidden" value="${escapeAttribute(initialEmailMemberId)}" required />
            <button
              id="messageMembersPicker"
              class="member-picker-button multi-member-picker-button"
              data-member-multi-picker="messageMembers"
              data-member-picker-source="memberSignIn"
              data-member-picker-placeholder="Select members"
              data-member-picker-title="To Members"
              type="button"
            >
              <span class="member-picker-selected">
                <span class="member-picker-placeholder">Select members</span>
              </span>
              <span class="member-picker-plus" aria-hidden="true">+</span>
            </button>
            <p id="messageRecipientSummary" class="announcement-inline-summary">No members selected.</p>
          </section>

          <section>
            <div class="announcement-section-heading">
              <div><h3>Delivery channels</h3><p>Send through any combination.</p></div>
            </div>
            <div class="announcement-channel-list" data-multi-select="true">
              <button id="messageChannelText" class="announcement-channel" type="button" aria-pressed="false">
                <span class="announcement-channel-icon" aria-hidden="true">T</span>
                <span><strong>Text message</strong><small>Direct to saved mobile numbers</small></span>
                <span class="announcement-channel-check" aria-hidden="true">&#10003;</span>
              </button>
              <button id="messageChannelEmail" class="announcement-channel" type="button" aria-pressed="false">
                <span class="announcement-channel-icon" aria-hidden="true">E</span>
                <span><strong>Email</strong><small>Full layout with subject and footer</small></span>
                <span class="announcement-channel-check" aria-hidden="true">&#10003;</span>
              </button>
              <button id="messageChannelInApp" class="announcement-channel" type="button" aria-pressed="false">
                <span class="announcement-channel-icon" aria-hidden="true">A</span>
                <span><strong>In-App</strong><small>Stored in member notifications</small></span>
                <span class="announcement-channel-check" aria-hidden="true">&#10003;</span>
              </button>
            </div>
          </section>

          <section>
            <div class="announcement-section-heading">
              <div><h3>Delivery time</h3><p>Times use the Pacific time zone.</p></div>
            </div>
            <label class="announcement-field">
              <span>Send now or schedule</span>
              <input id="messageSendAt" type="datetime-local" value="${escapeAttribute(localNow)}" />
            </label>
            <button id="messageSendNow" class="announcement-send-now" type="button">Reset to send now</button>
          </section>
        </aside>

        <main class="announcement-editor">
          <div class="announcement-section-heading">
            <div><h3>Write your message</h3><p>Formatting appears as it will in email. Blank lines are preserved.</p></div>
          </div>
          <label class="announcement-field">
            <span>Subject <mark>*</mark></span>
            <input id="messageTitle" type="text" maxlength="180" placeholder="A short, useful headline" required />
          </label>
          <div class="announcement-field announcement-body-field">
            <label id="messageBodyLabel" for="messageBody">Message <mark>*</mark></label>
            <span class="announcement-format-toolbar" role="toolbar" aria-label="Message formatting">
              <button type="button" data-announcement-format="bold" aria-label="Bold selected text" aria-pressed="false" title="Bold"><strong>B</strong></button>
              <button type="button" data-announcement-format="italic" aria-label="Italicize selected text" aria-pressed="false" title="Italic"><em>I</em></button>
              <button type="button" data-announcement-format="bullets" aria-label="Create bulleted list" aria-pressed="false" title="Bulleted list">&#8226; List</button>
              <button type="button" data-announcement-format="numbers" aria-label="Create numbered list" aria-pressed="false" title="Numbered list">1. List</button>
            </span>
            <div
              id="messageBody"
              class="announcement-rich-editor"
              contenteditable="true"
              role="textbox"
              aria-labelledby="messageBodyLabel"
              aria-multiline="true"
              data-placeholder="Hello everyone,\n\nWrite your update here. Formatting from pasted text is preserved.\n\nThank you,\nRuth Obenchain Recreation Center"
            ></div>
          </div>
          <div class="announcement-editor-meta">
            <span id="messageBodyStats">0 characters</span>
            <span>Formatting appears in email. Text messages use clean plain text.</span>
          </div>
        </main>
      </div>

      <footer class="announcement-composer-actions">
        <p id="messageComposerResult" class="auth-message" aria-live="polite"></p>
        <div>
          <button class="announcement-cancel" data-route-target="notificationsEmail" type="button">Cancel</button>
          <button id="messageComposerSave" class="announcement-review-button" type="submit">Review announcement <span aria-hidden="true">&#8594;</span></button>
        </div>
      </footer>
    </form>
  `;

  bindMessageComposerActions({ includeEmailInitially: Boolean(initialEmailMemberId) });
}

function selectedMessageMemberIds() {
  const input = document.getElementById("messageMembers");
  return selectedMemberIdsFromInput(input);
}

function announcementSmsAudience(selectedMembers) {
  const optedOutPhones = optedOutSmsPhoneSet();
  const selectedPhones = new Set();
  const eligiblePhones = new Set();
  let optedOutMembers = 0;
  selectedMembers.forEach((member) => {
    const phone = normalizeCommunicationsPhone(member.phoneNumber || member.phone_number);
    if (!phone) return;
    selectedPhones.add(phone);
    if (optedOutPhones.has(phone)) optedOutMembers += 1;
    else eligiblePhones.add(phone);
  });
  return { selectedPhones, eligiblePhones, optedOutMembers };
}

function setMessageRecipientSummary({ includeText = false } = {}) {
  const summary = document.getElementById("messageRecipientSummary");
  if (!summary) return;

  const selectedMembers = selectedMessageMemberIds()
    .map((id) => findMember(id))
    .filter(Boolean);

  if (!selectedMembers.length) {
    summary.textContent = "No members selected.";
    return;
  }

  const smsAudience = announcementSmsAudience(selectedMembers);
  const emails = new Set(
    selectedMembers
      .map((member) => String(member.emailAddress || "").trim().toLowerCase())
      .filter(Boolean)
  );

  summary.textContent = includeText
    ? `${selectedMembers.length} members selected · ${smsAudience.eligiblePhones.size} text recipients · ${smsAudience.optedOutMembers} opted out · ${emails.size} emails`
    : `${selectedMembers.length} members selected · ${smsAudience.selectedPhones.size} phone numbers · ${emails.size} emails`;
  summary.classList.toggle("has-opted-out", includeText && smsAudience.optedOutMembers > 0);
}

async function sendMemberMessage(payload) {
  const token = currentAuthSession?.access_token || "";
  const response = await appApiFetch("/api/send-member-message", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not send message.");
  }
  return body;
}

function formatAnnouncementInlineHtml(value) {
  return escapeHtml(value)
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
}

function announcementMessageHtml(value) {
  const lines = String(value || "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let paragraph = [];
  let listType = "";
  let listItems = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push(`<p style="margin:0 0 16px;color:#d1d5db;line-height:1.65;font-size:16px;text-align:left;">${paragraph.map(formatAnnouncementInlineHtml).join("<br />")}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (!listItems.length) return;
    const tag = listType === "ol" ? "ol" : "ul";
    blocks.push(`<${tag} style="margin:0 0 16px;padding-left:24px;color:#d1d5db;line-height:1.65;font-size:16px;text-align:left;">${listItems.map((item) => `<li style="margin:0 0 7px;padding-left:3px;">${formatAnnouncementInlineHtml(item)}</li>`).join("")}</${tag}>`);
    listType = "";
    listItems = [];
  };

  lines.forEach((line) => {
    if (!line.trim()) {
      flushParagraph();
      flushList();
      return;
    }
    const unordered = line.match(/^\s*[-*]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const nextType = ordered ? "ol" : "ul";
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      listItems.push((unordered || ordered)[1]);
      return;
    }
    flushList();
    paragraph.push(line);
  });
  flushParagraph();
  flushList();
  return blocks.join("");
}

function announcementPlainText(value) {
  return String(value || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => {
      const unordered = line.match(/^\s*[-*]\s+(.+)$/);
      const strip = (text) => String(text || "").replace(/\*\*([^*\n]+)\*\*/g, "$1").replace(/\*([^*\n]+)\*/g, "$1");
      if (unordered) return `• ${strip(unordered[1])}`;
      const ordered = line.match(/^(\s*\d+[.)]\s+)(.+)$/);
      if (ordered) return `${ordered[1]}${strip(ordered[2])}`;
      return strip(line);
    })
    .join("\n")
    .trim();
}

function announcementEditorHtmlFromMarkdown(value) {
  const lines = String(value || "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let paragraph = [];
  let listType = "";
  let listItems = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push(`<p>${paragraph.map(formatAnnouncementInlineHtml).join("<br>")}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (!listItems.length) return;
    const tag = listType === "ol" ? "ol" : "ul";
    blocks.push(`<${tag}>${listItems.map((item) => `<li>${formatAnnouncementInlineHtml(item)}</li>`).join("")}</${tag}>`);
    listType = "";
    listItems = [];
  };

  lines.forEach((line) => {
    if (!line.trim()) {
      flushParagraph();
      flushList();
      return;
    }
    const unordered = line.match(/^\s*[-*]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const nextType = ordered ? "ol" : "ul";
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      listItems.push((unordered || ordered)[1]);
      return;
    }
    flushList();
    paragraph.push(line);
  });
  flushParagraph();
  flushList();
  return blocks.join("");
}

function sanitizeAnnouncementEditorHtml(value) {
  const source = document.createElement("template");
  const clean = document.createElement("div");
  source.innerHTML = String(value || "");

  const appendChildren = (from, to) => {
    Array.from(from.childNodes).forEach((child) => appendNode(child, to));
  };
  const appendNode = (node, parent) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parent.appendChild(document.createTextNode(node.textContent || ""));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const tag = node.tagName.toLowerCase();
    if (["script", "style", "template", "iframe", "object"].includes(tag)) return;
    const directTags = { b: "strong", strong: "strong", i: "em", em: "em", p: "p", div: "p", br: "br", ul: "ul", ol: "ol", li: "li" };
    let outputTag = directTags[tag] || "";
    if (/^h[1-6]$/.test(tag)) outputTag = "p";

    if (outputTag) {
      const output = document.createElement(outputTag);
      if (outputTag !== "br") appendChildren(node, output);
      if (/^h[1-6]$/.test(tag)) {
        const strong = document.createElement("strong");
        while (output.firstChild) strong.appendChild(output.firstChild);
        output.appendChild(strong);
      }
      parent.appendChild(output);
      return;
    }

    if (tag === "span") {
      const style = String(node.getAttribute("style") || "").toLowerCase();
      const isBold = /font-weight\s*:\s*(?:bold|[6-9]00)/.test(style);
      const isItalic = /font-style\s*:\s*italic/.test(style);
      if (isBold || isItalic) {
        const outer = document.createElement(isBold ? "strong" : "em");
        const inner = isBold && isItalic ? document.createElement("em") : outer;
        if (inner !== outer) outer.appendChild(inner);
        appendChildren(node, inner);
        parent.appendChild(outer);
        return;
      }
    }
    appendChildren(node, parent);
  };

  appendChildren(source.content, clean);
  return clean.innerHTML;
}

function announcementEditorToMarkdown(editor) {
  if (!editor) return "";

  const tokens = [];
  const pushBreak = (count = 1) => {
    if (!tokens.length) return;
    const previous = tokens[tokens.length - 1];
    if (previous.type === "break") previous.count = Math.max(previous.count, count);
    else tokens.push({ type: "break", count });
  };
  const pushText = (value, styles = {}) => {
    String(value || "").replace(/\r\n?/g, "\n").split(/(\n+)/).forEach((part) => {
      if (!part) return;
      if (/^\n+$/.test(part)) {
        pushBreak(part.length);
        return;
      }
      const next = {
        type: "text",
        value: part,
        bold: Boolean(styles.bold),
        italic: Boolean(styles.italic)
      };
      const previous = tokens[tokens.length - 1];
      if (previous?.type === "text" && previous.bold === next.bold && previous.italic === next.italic) {
        previous.value += next.value;
      } else {
        tokens.push(next);
      }
    });
  };
  const walkChildren = (node, styles, context) => {
    Array.from(node.childNodes || []).forEach((child) => walk(child, styles, context));
  };
  const walk = (node, styles = {}, context = {}) => {
    if (node.nodeType === Node.TEXT_NODE) {
      pushText(node.textContent || "", styles);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const tag = String(node.tagName || "").toLowerCase();
    if (tag === "strong" || tag === "b") {
      walkChildren(node, { ...styles, bold: true }, context);
      return;
    }
    if (tag === "em" || tag === "i") {
      walkChildren(node, { ...styles, italic: true }, context);
      return;
    }
    if (tag === "br") {
      pushBreak(1);
      return;
    }
    if (tag === "ul" || tag === "ol") {
      if (tokens.length && tokens[tokens.length - 1].type !== "break") pushBreak(context.inListItem ? 1 : 2);
      const items = Array.from(node.children || []).filter((child) => String(child.tagName || "").toLowerCase() === "li");
      items.forEach((item, index) => {
        if (index) pushBreak(1);
        pushText(`${tag === "ol" ? `${index + 1}.` : "-"} `);
        walkChildren(item, styles, { ...context, inListItem: true });
        pushBreak(1);
      });
      pushBreak(context.inListItem ? 1 : 2);
      return;
    }
    if (tag === "li") {
      walkChildren(node, styles, { ...context, inListItem: true });
      return;
    }
    if (tag === "p" || tag === "div") {
      const breakCount = context.inListItem ? 1 : 2;
      if (tokens.length && tokens[tokens.length - 1].type !== "break") pushBreak(breakCount);
      walkChildren(node, styles, context);
      pushBreak(breakCount);
      return;
    }
    walkChildren(node, styles, context);
  };
  const formatText = (token) => {
    const match = token.value.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const leading = match?.[1] || "";
    const content = match?.[2] || "";
    const trailing = match?.[3] || "";
    if (!content || (!token.bold && !token.italic)) return token.value;
    const marker = token.bold && token.italic ? "***" : token.bold ? "**" : "*";
    return `${leading}${marker}${content}${marker}${trailing}`;
  };

  Array.from(editor.childNodes || []).forEach((node) => walk(node));
  return tokens
    .map((token) => token.type === "break" ? "\n".repeat(token.count) : formatText(token))
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

const ANNOUNCEMENT_FORMAT_COMMANDS = {
  bold: "bold",
  italic: "italic",
  bullets: "insertUnorderedList",
  numbers: "insertOrderedList"
};

function applyAnnouncementTextFormat(editor, action) {
  if (!editor) return;
  const command = ANNOUNCEMENT_FORMAT_COMMANDS[action];
  if (!command) return;
  editor.focus();
  document.execCommand(command, false, null);
  editor.dispatchEvent(new Event("input", { bubbles: true }));
}

function updateAnnouncementFormatToolbar(editor, buttons) {
  const selection = window.getSelection();
  const selectionIsInEditor = Boolean(selection?.rangeCount && editor?.contains(selection.anchorNode));
  buttons.forEach((button) => {
    const command = ANNOUNCEMENT_FORMAT_COMMANDS[button.dataset.announcementFormat];
    let isActive = false;
    if (selectionIsInEditor && command) {
      try {
        isActive = document.queryCommandState(command);
      } catch (_error) {
        isActive = false;
      }
    }
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function insertAnnouncementEditorHtml(editor, html) {
  if (!editor || !html) return;
  editor.focus();
  if (!document.execCommand("insertHTML", false, html)) {
    editor.insertAdjacentHTML("beforeend", html);
  }
  editor.dispatchEvent(new Event("input", { bubbles: true }));
}

function announcementEmailPreviewHtml(title, message) {
  const safeTitle = escapeHtml(title || "Announcement");
  return `
    <!doctype html>
    <html lang="en">
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
      <body style="margin:0;background:#111;color:#f5f5f5;">
        <div style="font-family:Arial,sans-serif;background:#111;color:#f5f5f5;padding:28px;line-height:1.55;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#1b1b1b;border:1px solid #333;border-radius:14px;overflow:hidden;">
            <tr><td style="padding:28px 28px 16px;border-bottom:1px solid #333;text-align:center;"><h2 style="margin:0;color:#fff;font-size:32px;line-height:1.15;">${safeTitle}</h2></td></tr>
            <tr><td style="padding:24px 28px;">${announcementMessageHtml(message)}</td></tr>
            <tr><td style="padding:24px 28px;border-top:1px solid #333;color:#888;font-size:13px;line-height:1.6;text-align:center;">
              <p style="margin:0 0 8px;">&copy; 2026 Ruth Obenchain Recreation Center</p>
              <p style="margin:0 0 8px;"><a href="https://ruthobenchainrc.com/support/" style="color:#bbb;text-decoration:none;">Support</a> &nbsp;|&nbsp; <a href="https://ruthobenchainrc.com/privacy-policy/" style="color:#bbb;text-decoration:none;">Privacy Policy</a> &nbsp;|&nbsp; <a href="https://ruthobenchainrc.com/terms-of-service/" style="color:#bbb;text-decoration:none;">Terms of Service</a></p>
              <p style="margin:0;">Operated by Bly Community Action Team<br>Designed &amp; Built by N3XRA</p>
            </td></tr>
          </table>
        </div>
      </body>
    </html>
  `;
}

function showAnnouncementReviewDialog({ title, message, memberIds, channels, sendAt }) {
  const existing = document.querySelector(".announcement-review-overlay");
  if (existing) existing.remove();

  const selectedMembers = memberIds.map((id) => findMember(id)).filter(Boolean);
  const smsAudience = announcementSmsAudience(selectedMembers);
  const phoneCount = channels.text ? smsAudience.eligiblePhones.size : smsAudience.selectedPhones.size;
  const emailCount = new Set(selectedMembers.map((member) => String(member.emailAddress || "").trim().toLowerCase()).filter(Boolean)).size;
  const sendAtIso = fromFacilityDatetimeLocalValue(sendAt) || sendAt;
  const parsedSendAt = Date.parse(sendAtIso);
  const isScheduled = Number.isFinite(parsedSendAt) && parsedSendAt > Date.now() + 60000;
  const deliveryLabel = isScheduled ? formatFacilityShortDateTime(sendAtIso) : "Send immediately";
  const previews = [
    channels.text ? { key: "text", label: "Text" } : null,
    channels.email ? { key: "email", label: "Email" } : null,
    channels.inApp ? { key: "inApp", label: "In-App" } : null
  ].filter(Boolean);
  const firstPreview = previews[0]?.key || "text";
  const plainMessage = announcementPlainText(message);

  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "communication-preview-overlay announcement-review-overlay";
    overlay.innerHTML = `
      <section class="announcement-review-dialog" role="dialog" aria-modal="true" aria-labelledby="announcementReviewTitle">
        <header class="announcement-review-header">
          <div>
            <p class="eyebrow">Final Review</p>
            <h2 id="announcementReviewTitle">Approve this announcement</h2>
            <p>Check the audience, timing, and each selected delivery format.</p>
          </div>
          <button class="announcement-review-close" type="button" aria-label="Close review">&#10005;</button>
        </header>

        <div class="announcement-review-summary">
          <div><span>Audience</span><strong>${selectedMembers.length} ${selectedMembers.length === 1 ? "member" : "members"}</strong><small>${phoneCount} text recipients · ${emailCount} emails</small></div>
          <div><span>Channels</span><strong>${previews.map((preview) => preview.label).join(" + ")}</strong><small>${previews.length} selected</small></div>
          <div><span>Delivery</span><strong>${escapeHtml(deliveryLabel)}</strong><small>Pacific time</small></div>
        </div>

        ${channels.text && smsAudience.optedOutMembers ? `
          <aside class="announcement-review-optout" role="status">
            <strong>${smsAudience.optedOutMembers} opted-out ${smsAudience.optedOutMembers === 1 ? "member" : "members"} will be skipped for text delivery.</strong>
            <span>Selected email and in-app delivery will still reach them. They must reply START to receive future texts.</span>
          </aside>
        ` : ""}

        <div class="announcement-review-content">
          <nav class="announcement-preview-tabs" role="tablist" aria-label="Announcement previews">
            ${previews.map((preview) => `<button class="${preview.key === firstPreview ? "is-active" : ""}" data-announcement-preview-tab="${preview.key}" type="button" role="tab" aria-selected="${preview.key === firstPreview}">${preview.label}</button>`).join("")}
          </nav>
          ${channels.text ? `
            <section class="announcement-preview-panel ${firstPreview === "text" ? "is-active" : ""}" data-announcement-preview-panel="text">
              <div class="announcement-phone-preview">
                <div class="announcement-phone-bar"><span>RORC</span><small>(541) 652-6065</small></div>
                <div class="announcement-text-bubble">${escapeHtml(plainMessage)}</div>
                <small>${plainMessage.length.toLocaleString()} characters · ${Math.max(1, Math.ceil(plainMessage.length / 160))} estimated text ${Math.max(1, Math.ceil(plainMessage.length / 160)) === 1 ? "part" : "parts"}</small>
              </div>
            </section>
          ` : ""}
          ${channels.email ? `
            <section class="announcement-preview-panel ${firstPreview === "email" ? "is-active" : ""}" data-announcement-preview-panel="email">
              <div class="announcement-email-subject"><span>Subject</span><strong>${escapeHtml(title)}</strong></div>
              <iframe class="announcement-email-frame" title="Email announcement preview" sandbox=""></iframe>
            </section>
          ` : ""}
          ${channels.inApp ? `
            <section class="announcement-preview-panel ${firstPreview === "inApp" ? "is-active" : ""}" data-announcement-preview-panel="inApp">
              <article class="announcement-app-preview">
                <span class="announcement-app-mark" aria-hidden="true">R</span>
                <div><small>RORC Announcement · Just now</small><h3>${escapeHtml(title)}</h3><p>${escapeHtml(plainMessage)}</p></div>
              </article>
            </section>
          ` : ""}
        </div>

        <label class="announcement-review-approval">
          <input type="checkbox" />
          <span><strong>I reviewed this announcement.</strong><small>The selected audience and delivery details are correct.</small></span>
        </label>

        <footer class="announcement-review-actions">
          <button class="announcement-review-back" type="button">Back to editing</button>
          <button class="announcement-review-confirm" type="button" disabled>${isScheduled ? "Approve & schedule" : "Approve & send"}</button>
        </footer>
      </section>
    `;

    const previousOverflow = document.body.style.overflow;
    const close = (confirmed) => {
      document.body.style.overflow = previousOverflow;
      overlay.remove();
      document.removeEventListener("keydown", onKeydown);
      resolve(Boolean(confirmed));
    };
    const onKeydown = (event) => {
      if (event.key === "Escape") close(false);
    };

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close(false);
    });
    overlay.querySelector(".announcement-review-close")?.addEventListener("click", () => close(false));
    overlay.querySelector(".announcement-review-back")?.addEventListener("click", () => close(false));
    overlay.querySelectorAll("[data-announcement-preview-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        const key = button.dataset.announcementPreviewTab;
        overlay.querySelectorAll("[data-announcement-preview-tab]").forEach((tab) => {
          const selected = tab === button;
          tab.classList.toggle("is-active", selected);
          tab.setAttribute("aria-selected", String(selected));
        });
        overlay.querySelectorAll("[data-announcement-preview-panel]").forEach((panel) => {
          panel.classList.toggle("is-active", panel.dataset.announcementPreviewPanel === key);
        });
      });
    });
    const approval = overlay.querySelector(".announcement-review-approval input");
    const confirmButton = overlay.querySelector(".announcement-review-confirm");
    approval?.addEventListener("change", () => {
      if (confirmButton) confirmButton.disabled = !approval.checked;
    });
    confirmButton?.addEventListener("click", () => close(true));
    document.addEventListener("keydown", onKeydown);
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";
    const emailFrame = overlay.querySelector(".announcement-email-frame");
    if (emailFrame) emailFrame.srcdoc = announcementEmailPreviewHtml(title, message);
    overlay.querySelector(".announcement-review-close")?.focus();
  });
}

async function triggerHeaterOnSequence(memberIds, options = {}) {
  const token = currentAuthSession?.access_token || "";
  if (!token || !Array.isArray(memberIds)) return;

  const uniqueMemberIds = [...new Set(memberIds)];
  if (uniqueMemberIds.length === 0 && !options.silent) return;

  const response = await accountScopedFetch("/api/heater-on-sequence", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      memberIds: uniqueMemberIds,
      systemType: options.systemType || "heat",
      targetTemperatureF: options.targetTemperatureF || null,
      silent: Boolean(options.silent),
      action: options.action || "start",
      heaterUseEntryId: options.heaterUseEntryId || null
    })
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Heater-on sequence failed.");
  }
  return body;
}

async function fetchThermostatStatus({ force = false } = {}) {
  const token = currentAuthSession?.access_token || "";
  const cacheAge = Date.now() - thermostatStatusFetchedAt;

  if (!force && thermostatStatus && cacheAge < THERMOSTAT_STATUS_CACHE_MS) {
    return thermostatStatus;
  }

  if (!token) return thermostatStatus;

  const statusUrl = force ? "/api/thermostat-status?refresh=1" : "/api/thermostat-status";
  const response = await appApiFetch(statusUrl, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not load thermostat status.");
  }

  thermostatStatus = body;
  for (const [system, requestedAt] of unconfirmedThermostatShutdowns) {
    const nextRunAt = Date.parse(activeHeaterEntry(system)?.startAt || "");
    if (nextRunAt > requestedAt || isThermostatShutdownComplete(system, body.thermostats?.[system], requestedAt)) {
      unconfirmedThermostatShutdowns.delete(system);
    }
  }
  thermostatStatusFetchedAt = Date.now();
  return thermostatStatus;
}

async function triggerHeaterOffSequence(memberIds = [], options = {}) {
  const token = currentAuthSession?.access_token || "";
  if (!token) return;

  const response = await accountScopedFetch("/api/heater-off-sequence", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      memberIds: [...new Set((memberIds || []).filter(Boolean))],
      systemType: options.systemType || "heat",
      heaterUseEntryId: options.heaterUseEntryId || null,
      timerTriggered: Boolean(options.timerTriggered),
      timerMinutes: Number(options.timerMinutes || 0) || null,
      silent: Boolean(options.silent)
    })
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Heater-off sequence failed.");
  }
  return body;
}

async function cancelThermostatStart(heaterUseEntryId, systemType) {
  return triggerHeaterOnSequence([], {
    action: "cancel",
    heaterUseEntryId,
    systemType,
    silent: true
  });
}

function formatMeasuredRuntime(minutes) {
  const total = Math.max(0, Math.round(Number(minutes || 0)));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return hours ? `${hours}h ${rest}m` : `${rest}m`;
}

function describeRuntimeVerification(record) {
  const status = record?.runtimeVerificationStatus;
  const measured = record?.measuredRuntimeMinutes;
  const missing = Number(record?.runtimeVerificationDetail?.missingRows || 0);
  if (!record?.endAt) return "Ecobee runtime: measured after the session ends.";
  if (status === "legacy") return "Ecobee runtime: not measured (billed on session time before measured billing).";
  if (status === "failed") return "Ecobee runtime: Ecobee has no readings for this session. Accept it in Monthly invoices (bills session time) or edit the times.";
  if (!status || status === "pending") return "Ecobee runtime: waiting for Ecobee readings past the session end (synced every 15 minutes). Billing is held until then.";
  const label = status === "manual" ? "reviewed" : status === "estimated" || status === "partial" ? "missing readings estimated" : "verified";
  return `Ecobee runtime: ${formatMeasuredRuntime(measured)} measured (${label}${missing ? `, ${missing} readings missing` : ""}).`;
}

async function verifyThermostatRuntimeForRecord({ heaterUseEntryId }) {
  const token = currentAuthSession?.access_token || "";
  if (!token) {
    throw new Error("You must be signed in to verify runtime.");
  }

  const response = await appApiFetch("/api/verify-heater-runtime", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ heaterUseEntryId })
  });
  const rawText = await response.text();
  const body = parseJsonSafely(rawText);
  if (!response.ok || body.success === false) {
    const detail = body.error || rawText || "Could not verify thermostat runtime.";
    throw new Error(detail);
  }

  return body.queued ? { queued: true, message: body.message } : (body.runtime || null);
}

function parseJsonSafely(value) {
  try {
    return JSON.parse(value || "{}");
  } catch {
    return {};
  }
}

async function verifyHeaterPin(memberId, pin) {
  const token = currentAuthSession?.access_token || "";
  if (!token) {
    throw new Error("You must be signed in to verify heater PIN.");
  }

  const response = await accountScopedFetch("/api/verify-heater-pin", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ memberId, pin })
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Heater PIN verification failed.");
  }
}

function bindMessageComposerActions({ includeEmailInitially = false } = {}) {
  const form = document.getElementById("messageComposerForm");
  const saveButton = document.getElementById("messageComposerSave");
  const result = document.getElementById("messageComposerResult");
  const textToggle = document.getElementById("messageChannelText");
  const emailToggle = document.getElementById("messageChannelEmail");
  const inAppToggle = document.getElementById("messageChannelInApp");
  const bodyInput = document.getElementById("messageBody");
  const bodyStats = document.getElementById("messageBodyStats");
  const sendAtInput = document.getElementById("messageSendAt");
  const sendNowButton = document.getElementById("messageSendNow");
  const formatButtons = Array.from(document.querySelectorAll("[data-announcement-format]"));

  if (!form || !saveButton || !result || !textToggle || !emailToggle || !inAppToggle) return;

  let includeText = false;
  let includeEmail = Boolean(includeEmailInitially);
  let includeInApp = false;

  const renderChannelToggles = () => {
    textToggle.classList.toggle("is-selected", includeText);
    emailToggle.classList.toggle("is-selected", includeEmail);
    inAppToggle.classList.toggle("is-selected", includeInApp);
    textToggle.setAttribute("aria-pressed", String(includeText));
    emailToggle.setAttribute("aria-pressed", String(includeEmail));
    inAppToggle.setAttribute("aria-pressed", String(includeInApp));
    updateBodyStats();
    setMessageRecipientSummary({ includeText });
  };

  const updateBodyStats = () => {
    if (!bodyStats) return;
    const characterCount = announcementPlainText(announcementEditorToMarkdown(bodyInput)).length;
    const textParts = Math.max(1, Math.ceil(characterCount / 160));
    bodyStats.textContent = includeText && characterCount
      ? `${characterCount.toLocaleString()} characters · about ${textParts} text ${textParts === 1 ? "part" : "parts"}`
      : `${characterCount.toLocaleString()} characters`;
  };

  const setResult = (message, tone = "default") => {
    result.textContent = message;
    result.classList.toggle("is-error", tone === "error");
    result.classList.toggle("is-success", tone === "success");
  };

  textToggle.addEventListener("click", () => {
    includeText = !includeText;
    renderChannelToggles();
  });

  emailToggle.addEventListener("click", () => {
    includeEmail = !includeEmail;
    renderChannelToggles();
  });
  inAppToggle.addEventListener("click", () => {
    includeInApp = !includeInApp;
    renderChannelToggles();
  });

  document.getElementById("messageMembers")?.addEventListener("change", () => setMessageRecipientSummary({ includeText }));
  bodyInput?.addEventListener("input", () => {
    bodyInput.removeAttribute("aria-invalid");
    updateBodyStats();
    updateAnnouncementFormatToolbar(bodyInput, formatButtons);
  });
  bodyInput?.addEventListener("keyup", () => updateAnnouncementFormatToolbar(bodyInput, formatButtons));
  bodyInput?.addEventListener("mouseup", () => updateAnnouncementFormatToolbar(bodyInput, formatButtons));
  bodyInput?.addEventListener("focus", () => updateAnnouncementFormatToolbar(bodyInput, formatButtons));
  bodyInput?.addEventListener("paste", (event) => {
    event.preventDefault();
    const richText = event.clipboardData?.getData("text/html") || "";
    const plainText = event.clipboardData?.getData("text/plain") || "";
    const hasRichFormatting = /<(?:b|strong|i|em|ul|ol|li|h[1-6])\b|font-(?:weight|style)\s*:/i.test(richText);
    const pastedHtml = hasRichFormatting
      ? sanitizeAnnouncementEditorHtml(richText)
      : announcementEditorHtmlFromMarkdown(plainText);
    insertAnnouncementEditorHtml(bodyInput, pastedHtml);
  });
  sendNowButton?.addEventListener("click", () => {
    if (sendAtInput) sendAtInput.value = toFacilityDatetimeLocalValue(new Date().toISOString());
  });
  formatButtons.forEach((button) => {
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", () => {
      applyAnnouncementTextFormat(bodyInput, button.dataset.announcementFormat);
      updateAnnouncementFormatToolbar(bodyInput, formatButtons);
    });
  });
  const handleFormattingSelectionChange = () => {
    if (!document.contains(bodyInput)) {
      document.removeEventListener("selectionchange", handleFormattingSelectionChange);
      return;
    }
    updateAnnouncementFormatToolbar(bodyInput, formatButtons);
  };
  document.addEventListener("selectionchange", handleFormattingSelectionChange);
  setMessageRecipientSummary({ includeText });
  loadSmsPreferences()
    .then(() => setMessageRecipientSummary({ includeText }))
    .catch((error) => console.warn("Could not load text preferences for the announcement preview.", error));
  renderChannelToggles();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = String(document.getElementById("messageTitle")?.value || "").trim();
    const message = announcementEditorToMarkdown(bodyInput);
    const memberIds = selectedMessageMemberIds();
    const sendAt = String(document.getElementById("messageSendAt")?.value || "").trim();

    if (!title) {
      setResult("Title is required.", "error");
      return;
    }

    if (!message) {
      setResult("Message is required.", "error");
      bodyInput?.setAttribute("aria-invalid", "true");
      bodyInput?.focus();
      return;
    }

    if (!memberIds.length) {
      setResult("Select at least one member.", "error");
      return;
    }

    if (!includeText && !includeEmail && !includeInApp) {
      setResult("Select at least one delivery channel.", "error");
      return;
    }

    setResult("Opening final review...");
    const channels = { text: includeText, email: includeEmail, inApp: includeInApp };
    const confirmed = await showAnnouncementReviewDialog({ title, message, memberIds, channels, sendAt });
    if (!confirmed) {
      setResult("");
      return;
    }

    const normalizedSendAt = fromFacilityDatetimeLocalValue(sendAt) || sendAt;
    const isScheduled = Number.isFinite(Date.parse(normalizedSendAt)) && Date.parse(normalizedSendAt) > Date.now() + 60000;
    saveButton.disabled = true;
    saveButton.textContent = isScheduled ? "Scheduling..." : "Sending...";
    setResult(isScheduled ? "Scheduling announcement..." : "Sending announcement...");

    try {
      const response = await sendMemberMessage({
        title,
        message,
        memberIds,
        channels,
        sendAt: normalizedSendAt
      });

      const skippedText = Number(response.skippedOptOutCount || 0);
      setResult(response.scheduled
        ? `Scheduled for ${formatFacilityShortDateTime(response.scheduledFor)}.${skippedText ? ` ${skippedText} current text opt-out${skippedText === 1 ? "" : "s"} will be skipped.` : ""}`
        : `Sent. Texts: ${response.sentTextCount || 0}, Emails: ${response.sentEmailCount || 0}, In-App: ${response.sentInAppCount || 0}.${skippedText ? ` Skipped ${skippedText} text opt-out${skippedText === 1 ? "" : "s"}.` : ""}`,
        "success");
      addNotificationDispatchRecord({
        title,
        message: announcementPlainText(message),
        includeText,
        includeEmail,
        includeInApp,
        selectedCount: memberIds.length,
        sentTextCount: response.sentTextCount || 0,
        sentEmailCount: response.sentEmailCount || 0,
        sentInAppCount: response.sentInAppCount || 0,
        warnings: response.warnings || [],
        historyRecord: response.historyRecord || null
      });
      const historySaveFailed = (response.warnings || []).some((warning) => (
        String(warning || "").includes("Message history failed")
        || String(warning || "").includes("In-app notifications failed")
      ));
      if (!historySaveFailed) {
        try {
          await refreshMessageHistory();
        } catch (historyError) {
          console.warn("Could not refresh message history.", historyError);
        }
      }
      window.setTimeout(() => render("notificationsEmail"), 220);
    } catch (error) {
      setResult(error.message || "Could not send message.", "error");
    } finally {
      saveButton.disabled = false;
      saveButton.innerHTML = `Review announcement <span aria-hidden="true">&#8594;</span>`;
    }
  });
}

function addNotificationDispatchRecord({
  title,
  message,
  includeText,
  includeEmail,
  includeInApp,
  selectedCount,
  sentTextCount,
  sentEmailCount,
  sentInAppCount,
  warnings,
  historyRecord
}) {
  if (historyRecord) {
    const record = normalizeMessageHistoryRecord(historyRecord);
    notificationDispatchRecords = [
      record,
      ...notificationDispatchRecords.filter((item) => item.id !== record.id)
    ];
    return;
  }

  const channels = [];
  if (includeText) channels.push("Text");
  if (includeEmail) channels.push("Email");
  if (includeInApp) channels.push("In-App");
  const rawChannels = {
    text: includeText,
    email: includeEmail,
    inApp: includeInApp
  };
  const warningList = Array.isArray(warnings) ? warnings : [];

  const record = {
    id: `msg-${Date.now()}`,
    title: String(title || "").trim() || "Message",
    message: String(message || ""),
    channelsLabel: channels.join(" + ") || "Unspecified",
    recipientsLabel: `${selectedCount || 0} members`,
    statusLabel: `Text ${sentTextCount || 0} · Email ${sentEmailCount || 0} · In-App ${sentInAppCount || 0}`,
    warningsLabel: warningList.length ? `Warnings: ${warningList.join("; ")}` : "",
    createdAt: new Date().toISOString(),
    rawChannels,
    warnings: warningList
  };
  notificationDispatchRecords.unshift(record);
}

function automationResult(message, tone = "default") {
  const el = document.getElementById("automationSettingsResult");
  if (!el) return;
  el.textContent = message;
  el.dataset.tone = tone;
}

function applyAutomationSettingsToForm(settings) {
  const setValue = (id, value) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = value || "";
  };
  const setChecked = (id, checked) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.checked = Boolean(checked);
  };

  setChecked("gymLightsOnEnabled", settings.gym_lights_on?.enabled);
  setChecked("gymLightsOnStep1Enabled", settings.gym_lights_on?.step1_enabled !== false);
  setChecked("gymLightsOnStep2Enabled", settings.gym_lights_on?.step2_enabled !== false);
  setChecked("gymLightsOnHalfLightsEnabled", settings.gym_lights_on?.half_lights_enabled !== false);
  setValue("gymLightsOnHalfLightsStartTime", settings.gym_lights_on?.half_lights_start_time || "07:00");
  setValue("gymLightsOnHalfLightsEndTime", settings.gym_lights_on?.half_lights_end_time || "18:00");
  setChecked("gymLightsOnSmsEnabled", settings.gym_lights_on?.sms_enabled !== false);
  setMultiMemberPickerValue(
    "gymLightsOnSmsRecipients",
    automationSmsRecipientMemberIds(settings.gym_lights_on?.sms_to)
  );
  setChecked("gymLightsOnAcFanEnabled", settings.gym_lights_on?.ac_fan_enabled !== false);

  setChecked("gymLightsOffEnabled", settings.gym_lights_off?.enabled);
  setChecked("gymLightsOffStep1Enabled", settings.gym_lights_off?.step1_enabled !== false);
  setChecked("gymLightsOffStep2Enabled", settings.gym_lights_off?.step2_enabled !== false);
  setChecked("gymLightsOffSmsEnabled", settings.gym_lights_off?.sms_enabled !== false);
  setMultiMemberPickerValue(
    "gymLightsOffSmsRecipients",
    automationSmsRecipientMemberIds(settings.gym_lights_off?.sms_to)
  );
  setChecked("gymLightsOffAcFanEnabled", settings.gym_lights_off?.ac_fan_enabled !== false);

  setChecked("heaterOnEnabled", settings.heater_on?.enabled);
  setChecked("heaterOffEnabled", settings.heater_off?.enabled);
  setChecked("thermostatHeatEnabled", settings.thermostat_system_access?.heat_enabled !== false);
  setChecked("thermostatAcEnabled", settings.thermostat_system_access?.ac_enabled !== false);

  applyAccountTypePoliciesToForm(settings.account_type_permissions || accountTypePolicies || {});
}

function automationSmsRecipientMemberIds(destinations) {
  const configuredPhones = new Set(
    String(destinations || "")
      .split(",")
      .map((value) => normalizeCommunicationsPhone(value))
      .filter(Boolean)
  );

  return memberPickerOptions("adminSmsRecipients")
    .filter((member) => configuredPhones.has(normalizeCommunicationsPhone(member.phoneNumber || member.phone_number)))
    .map((member) => member.id);
}

function automationSmsDestinations(inputId) {
  const input = document.getElementById(inputId);
  const destinations = selectedMemberIdsFromInput(input)
    .map((memberId) => findMember(memberId))
    .map((member) => normalizeCommunicationsPhone(member?.phoneNumber || member?.phone_number))
    .filter(Boolean);

  return [...new Set(destinations)].join(", ");
}

function policyFieldKey(accountType) {
  return canonicalAccountType(accountType).toLowerCase().replace(/[^a-z0-9]+/g, "_");
}

function formatPolicyTimeForInput(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  return raw.slice(0, 5);
}

function applyAccountTypePoliciesToForm(policies) {
  const defaults = defaultAccountTypePolicies();
  const orderedTypes = ["Account Manager", "Kiosk Account", "Special Access Account", "Active Membership", "Work Exchange Membership Program", "Weight Room Only", "Open Gym Only", "Rental Account", "RESTRICTED ACCOUNT"];

  orderedTypes.forEach((type) => {
    const policy = policies[type] || defaults[type];
    const key = policyFieldKey(type);
    const canSignIn = document.getElementById(`policy_${key}_can_sign_in`);
    const bypass = document.getElementById(`policy_${key}_bypass`);
    const start = document.getElementById(`policy_${key}_start`);
    const end = document.getElementById(`policy_${key}_end`);
    if (canSignIn) canSignIn.checked = Boolean(policy?.canSignIn);
    if (bypass) bypass.checked = Boolean(policy?.bypassTimeWindows);
    const allowedDays = new Set(policy?.allowedDays || []);
    for (let day = 0; day <= 6; day += 1) {
      const dayInput = document.getElementById(`policy_${key}_day_${day}`);
      if (dayInput) dayInput.checked = allowedDays.has(day);
    }
    if (start) start.value = formatPolicyTimeForInput(policy?.allowedStartTime);
    if (end) end.value = formatPolicyTimeForInput(policy?.allowedEndTime);
  });
}

function collectAutomationSettingsFromForm() {
  const getValue = (id) => String(document.getElementById(id)?.value || "").trim();
  const isChecked = (id) => Boolean(document.getElementById(id)?.checked);

  return {
    gym_lights_on: {
      enabled: isChecked("gymLightsOnEnabled"),
      step1_enabled: isChecked("gymLightsOnStep1Enabled"),
      step2_enabled: isChecked("gymLightsOnStep2Enabled"),
      half_lights_enabled: isChecked("gymLightsOnHalfLightsEnabled"),
      half_lights_start_time: getValue("gymLightsOnHalfLightsStartTime"),
      half_lights_end_time: getValue("gymLightsOnHalfLightsEndTime"),
      sms_enabled: isChecked("gymLightsOnSmsEnabled"),
      sms_to: automationSmsDestinations("gymLightsOnSmsRecipients"),
      ac_fan_enabled: isChecked("gymLightsOnAcFanEnabled")
    },
    gym_lights_off: {
      enabled: isChecked("gymLightsOffEnabled"),
      step1_enabled: isChecked("gymLightsOffStep1Enabled"),
      step2_enabled: isChecked("gymLightsOffStep2Enabled"),
      sms_enabled: isChecked("gymLightsOffSmsEnabled"),
      sms_to: automationSmsDestinations("gymLightsOffSmsRecipients"),
      ac_fan_enabled: isChecked("gymLightsOffAcFanEnabled")
    },
    heater_on: {
      enabled: isChecked("heaterOnEnabled")
    },
    heater_off: {
      enabled: isChecked("heaterOffEnabled")
    },
    thermostat_system_access: {
      heat_enabled: isChecked("thermostatHeatEnabled"),
      ac_enabled: isChecked("thermostatAcEnabled")
    },
    account_type_permissions: collectAccountTypePoliciesFromForm()
  };
}

function collectAccountTypePoliciesFromForm() {
  const orderedTypes = ["Account Manager", "Kiosk Account", "Special Access Account", "Active Membership", "Work Exchange Membership Program", "Weight Room Only", "Open Gym Only", "Rental Account", "RESTRICTED ACCOUNT"];
  const policies = {};

  orderedTypes.forEach((type) => {
    const key = policyFieldKey(type);
    const canSignIn = Boolean(document.getElementById(`policy_${key}_can_sign_in`)?.checked);
    const bypass = Boolean(document.getElementById(`policy_${key}_bypass`)?.checked);
    const days = [];
    for (let day = 0; day <= 6; day += 1) {
      if (document.getElementById(`policy_${key}_day_${day}`)?.checked) {
        days.push(day);
      }
    }
    const start = String(document.getElementById(`policy_${key}_start`)?.value || "").trim();
    const end = String(document.getElementById(`policy_${key}_end`)?.value || "").trim();
    policies[type] = {
      accountType: type,
      canSignIn,
      bypassTimeWindows: bypass,
      allowedDays: [...new Set(days)],
      allowedStartTime: start ? `${start}:00` : null,
      allowedEndTime: end ? `${end}:00` : null
    };
  });

  return policies;
}

function setAutomationSectionEnabled({ masterId, sectionId, fieldIds }) {
  const master = document.getElementById(masterId);
  const section = document.getElementById(sectionId);
  const enabled = Boolean(master?.checked);
  if (section) {
    section.classList.toggle("automation-card-disabled", !enabled);
  }
  fieldIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.disabled = !enabled;
  });
}

function refreshAutomationSectionStates() {
  setAutomationSectionEnabled({
    masterId: "gymLightsOnEnabled",
    sectionId: "gymLightsOnCard",
    fieldIds: [
      "gymLightsOnStep1Enabled",
      "gymLightsOnStep2Enabled",
      "gymLightsOnHalfLightsEnabled",
      "gymLightsOnHalfLightsStartTime",
      "gymLightsOnHalfLightsEndTime",
      "gymLightsOnSmsEnabled",
      "gymLightsOnSmsRecipientsPicker",
      "gymLightsOnAcFanEnabled"
    ]
  });
  setAutomationSectionEnabled({
    masterId: "gymLightsOffEnabled",
    sectionId: "gymLightsOffCard",
    fieldIds: [
      "gymLightsOffStep1Enabled",
      "gymLightsOffStep2Enabled",
      "gymLightsOffSmsEnabled",
      "gymLightsOffSmsRecipientsPicker",
      "gymLightsOffAcFanEnabled"
    ]
  });
}

async function bindAutomationSettingsActions({ silentInitialLoad = false } = {}) {
  const form = document.getElementById("automationSettingsForm");
  const saveButton = document.getElementById("automationSettingsSave");
  if (!form || !saveButton) return;

  try {
    if (!silentInitialLoad) automationResult("Loading settings...");
    const settings = await loadAutomationSettings();
    thermostatSystemAccess = normalizeThermostatSystemAccess(settings.thermostat_system_access || {});
    applyAutomationSettingsToForm(settings);
    refreshAutomationSectionStates();
    if (!silentInitialLoad) automationResult("Loaded.", "success");
  } catch (error) {
    automationResult(error.message || "Could not load settings.", "error");
  }
  refreshAutomationSectionStates();

  document.getElementById("gymLightsOnEnabled")?.addEventListener("change", refreshAutomationSectionStates);
  document.getElementById("gymLightsOffEnabled")?.addEventListener("change", refreshAutomationSectionStates);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    saveButton.disabled = true;
    saveButton.textContent = "Saving...";
    automationResult("Saving...");

    try {
      const settings = collectAutomationSettingsFromForm();
      await saveAutomationSettings(settings);
      thermostatSystemAccess = normalizeThermostatSystemAccess(settings.thermostat_system_access || {});
      automationResult("Saved.", "success");
    } catch (error) {
      automationResult(error.message || "Could not save settings.", "error");
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Save Settings";
    }
  });
}

function bindSharePageActions() {
  document.querySelectorAll("[data-share-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.shareAction;

      if (action === "native") {
        shareRorcApp();
        return;
      }

      if (action === "copy") {
        copyAppLink();
        return;
      }

      if (action === "email") {
        emailAppLink();
        return;
      }

      if (action === "install") {
        requestAppInstall();
      }
    });
  });

  document.getElementById("shareInviteForm")?.addEventListener("submit", inviteAccountUser);
}

function bindAboutPageActions() {
  document.querySelectorAll("[data-about-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.aboutAction;

      if (action === "website") {
        window.open("/", "_blank", "noopener");
        return;
      }

      if (action === "fullAbout") {
        window.open("/about-rorc/", "_blank", "noopener");
        return;
      }

      if (action === "support") {
        window.open("/support/", "_blank", "noopener");
      }
    });
  });
}

function setAuthMessage(message, tone = "default") {
  if (!appAuthMessage) return;

  appAuthMessage.textContent = message;
  appAuthMessage.classList.toggle("is-error", tone === "error");
  appAuthMessage.classList.toggle("is-success", tone === "success");
}

function setAuthButtonBusy(button, busy, busyText) {
  if (!button) return;

  if (!button.dataset.defaultText) {
    button.dataset.defaultText = button.textContent;
  }

  button.disabled = busy;
  button.textContent = busy ? busyText : button.dataset.defaultText;
}

function showAuthGate(message = "Log in to open the RORC app.", tone = "default") {
  contractReviewPendingCount = 0;
  updateContractReviewBadge();

  if (authGate) {
    authGate.hidden = false;
  }

  if (appShell) {
    appShell.hidden = true;
  }

  closeDrawer();
  setAuthMessage(message, tone);
}

function showAppShell() {
  if (authGate) {
    authGate.hidden = true;
  }

  if (appShell) {
    appShell.hidden = false;
  }
}

function showInvalidSessionRefreshReturnMessage() {
  let shouldShow = false;
  try {
    shouldShow = sessionStorage.getItem(APP_INVALID_SESSION_REFRESH_KEY) === "1";
    sessionStorage.removeItem(APP_INVALID_SESSION_REFRESH_KEY);
  } catch {}
  if (!shouldShow) return;

  window.setTimeout(() => {
    if (!currentAuthSession) return;
    showAppNotice("Session refreshed.", "Session Restored");
  }, 600);
}

function setRouteViewPending(isPending) {
  if (view) {
    if (isPending) {
      view.setAttribute("aria-busy", "true");
    } else {
      view.removeAttribute("aria-busy");
    }
  }

  if (appShell) {
    appShell.classList.toggle("is-route-pending", Boolean(isPending));
  }
}

function deferContentUntilReady(element) {
  if (!element) return;
  element.innerHTML = "";
  element.hidden = true;
  element.setAttribute("aria-busy", "true");
}

function revealReadyContent(element) {
  if (!element) return;
  element.hidden = false;
  element.removeAttribute("aria-busy");
}

function renderRouteLoadError(route, error) {
  if (maybeRefreshForInvalidSession(error)) return;
  if (!view) return;
  view.innerHTML = `
    <section class="empty-state">
      <p>${escapeHtml(error?.message || `Could not load ${route?.title || "this page"}.`)}</p>
      <button class="text-action" data-route-load-retry type="button">Retry</button>
    </section>
  `;
  view.querySelector("[data-route-load-retry]")?.addEventListener("click", () => render(appState.currentRoute));
}

function showRouteLoading(routeName) {
  routeRenderSequence += 1;
  const route = routes[routeName] || routes.currentlySignedIn;
  const activeRouteName = routeName === "accountDetails" ? appState.detailReturnRoute : routeName;
  const backRoute = Boolean(route.formRoute || route.detailRoute);

  if (screenTitle) {
    screenTitle.textContent = route.title || "";
  }
  if (appShell) {
    appShell.classList.toggle("is-form-route", Boolean(route.formRoute));
    appShell.classList.toggle("is-detail-route", Boolean(route.detailRoute));
  }
  if (navControl) {
    navControl.classList.toggle("is-back", backRoute);
    navControl.setAttribute("aria-label", backRoute ? "Go back" : "Open menu");
  }
  if (view) {
    view.innerHTML = `
      <section class="empty-state">
        <p>Loading ${escapeHtml((route.title || "page").toLowerCase())}…</p>
      </section>
    `;
  }
  setRouteViewPending(true);

  navItems.forEach((item) => {
    item.classList.toggle("is-active", item.dataset.route === activeRouteName);
  });
  drawerItems.forEach((item) => {
    item.classList.toggle("is-active", item.dataset.route === activeRouteName);
  });
}

function hasSupabaseConfig() {
  return Boolean(
    (supabaseSettings.supabaseUrl || supabaseSettings.url)
    && (supabaseSettings.supabaseAnonKey || supabaseSettings.anonKey)
  );
}

async function createSupabaseClient() {
  if (supabaseClient) {
    return supabaseClient;
  }

  if (window.RORC_SUPABASE?.getClient) {
    supabaseClient = await window.RORC_SUPABASE.getClient();
    return supabaseClient;
  }

  if (!hasSupabaseConfig() || !window.supabase?.createClient) {
    return null;
  }

  supabaseClient = window.supabase.createClient(
    supabaseSettings.supabaseUrl || supabaseSettings.url,
    supabaseSettings.supabaseAnonKey || supabaseSettings.anonKey,
    {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true
      },
      realtime: {
        worker: true,
        heartbeatCallback(status) {
          if (status === "disconnected" && supabaseClient) {
            supabaseClient.realtime.connect();
          }
        }
      }
    }
  );

  return supabaseClient;
}

function findProfileForSession(session, profiles) {
  if (!session?.user || !Array.isArray(profiles)) {
    return null;
  }

  const metadata = session.user.user_metadata || {};
  const appMetadata = session.user.app_metadata || {};
  const accountMemberId = String(metadata.rorc_account_member_id || appMetadata.rorc_account_member_id || "");
  const email = String(session.user.email || "").trim().toLowerCase();

  return profiles.find((profile) => String(profile.account_member_id || "") === accountMemberId)
    || profiles.find((profile) => String(profile.email_address || "").trim().toLowerCase() === email)
    || (profiles.length === 1 ? profiles[0] : null);
}

function clearLiveData() {
  accounts = [];
  accountMembers = [];
  globalMemberDirectory = [];
  timesheetEntries = [];
  heaterUseEntries = [];
  billingLineItems = [];
  doorAccessEntries = [];
  notificationDispatchRecords = [];
  memberNotifications = [];
  notifiedIds = new Set();
  accountTypePolicies = defaultAccountTypePolicies();
  thermostatSystemAccess = defaultThermostatSystemAccess();
  gymLightsMode = "full";
  gymLightsModeFetchedAt = 0;
  gymLightsModeLoading = false;
  supportsMinorMemberFields = false;
  hasOwnedCalendarEvents = false;
  communicationsState.threads = [];
  communicationsState.messages = [];
  communicationsState.selectedThreadId = "";
  communicationsState.pendingThreadPhone = "";
  communicationsState.draftPhone = "";
  communicationsState.draftBody = "";
  communicationsState.preferences = [];
  communicationsState.preferenceSummary = { total: 0, optedOut: 0, optedIn: 0 };
  communicationsState.preferenceSearch = "";
  communicationsState.preferencesLoadedAt = 0;
  communicationsState.bookingAi = null;
  communicationsState.bookingAiSaving = false;
  pendingAdminEmailMemberId = "";
  updateCommunicationsBadge();
}

function initialForSession(session) {
  const profile = findMember(session?.memberId);
  const source = profile?.memberName || appState.currentUserEmail || "?";
  return source.trim().charAt(0).toUpperCase() || "?";
}

function otherUsersOnCurrentAccount() {
  if (!appUserSession.accountId || !appUserSession.memberId) {
    return [];
  }

  return accountMembers
    .filter((member) => member.accountId === appUserSession.accountId && member.id !== appUserSession.memberId)
    .sort(sortMembers);
}

function hasOtherUsersOnCurrentAccount() {
  return otherUsersOnCurrentAccount().length > 0;
}

function drawerLayoutKey() {
  if (isAccountManager(appUserSession)) return "manager";
  if (isKioskAccount(appUserSession)) return "kiosk";
  if (isRentalAccount(appUserSession)) return "rental";
  if (isRestrictedAccount(appUserSession)) return "restricted";
  return "member";
}

function renderDrawerSections(layoutKey = drawerLayoutKey()) {
  if (!drawerNav) return;

  const sections = drawerLayouts[layoutKey] || drawerLayouts.member;
  const fragment = document.createDocumentFragment();
  const includedItems = new Set();

  sections.forEach((definition) => {
    const items = definition.routes
      .map((routeName) => drawerItems.find((item) => item.dataset.route === routeName))
      .filter(Boolean);
    if (!items.length) return;

    const section = document.createElement("section");
    section.className = "drawer-section";
    section.dataset.drawerSection = definition.title;

    const title = document.createElement("h2");
    title.className = "drawer-section-title";
    title.textContent = definition.title;

    const list = document.createElement("div");
    list.className = "drawer-section-items";
    items.forEach((item) => {
      includedItems.add(item);
      list.append(item);
    });

    section.hidden = items.every((item) => item.hidden);
    section.append(title, list);
    fragment.append(section);
  });

  drawerItems.forEach((item) => {
    if (!includedItems.has(item)) item.hidden = true;
  });
  drawerNav.replaceChildren(fragment);
}

function updateNavigationVisibility() {
  const showOtherUsers = hasOtherUsersOnCurrentAccount();
  const showDoorAccess = canUseDoorAccess(appUserSession);
  const kioskMode = isKioskAccount(appUserSession);
  const rentalMode = isRentalAccount(appUserSession);
  const restrictedMode = isRestrictedAccount(appUserSession);
  const layoutKey = drawerLayoutKey();
  const allowedDrawerRoutes = new Set((drawerLayouts[layoutKey] || drawerLayouts.member).flatMap((section) => section.routes));
  const bottomNav = document.querySelector(".bottom-nav");
  if (bottomNav) {
    bottomNav.hidden = rentalMode || restrictedMode;
  }

  navItems.forEach((item) => {
    item.hidden = rentalMode || restrictedMode || (item.dataset.route === "access" && !showDoorAccess);
  });

  drawerItems.forEach((item) => {
    const routeName = item.dataset.route;
    let visible = allowedDrawerRoutes.has(routeName);
    if (routeName === "otherUsers") visible = visible && !kioskMode && showOtherUsers;
    if (routeName === "calendar") visible = visible && canViewCalendarRoute(appUserSession);
    if (routeName === "myEvents") visible = visible && canViewMyEventsRoute(appUserSession);
    item.hidden = !visible;
  });

  const feedbackLabel = drawerItems.find((item) => item.dataset.route === "feedback")?.querySelector("span");
  if (feedbackLabel) feedbackLabel.textContent = restrictedMode ? "Contact RORC" : "Feedback";
  renderDrawerSections(layoutKey);
}

function relatedFormDraftKey() {
  return `rorc-account-form:${currentAuthSession?.user?.id || ""}`;
}

function addFormAccountSelector(host, kind, disabled = false) {
  if (!host || host.querySelector("[data-related-account]") || linkedAccountChoices.length < 2) return;
  const label = document.createElement("label");
  label.className = kind === "calendar" ? "cal-field-label" : "related-account-field";
  const caption = document.createElement("span");
  caption.textContent = "Use account";
  const selector = document.createElement("select");
  selector.className = "rorc-input";
  selector.dataset.relatedAccount = kind;
  selector.setAttribute("aria-label", "Use account");
  selector.disabled = disabled;
  selector.replaceChildren(...linkedAccountChoices.map(account => {
    const option = document.createElement("option");
    option.value = account.account_member_id;
    option.textContent = `${account.member_name} — Account ${account.account_number}`;
    option.selected = option.value === appState.authMemberId;
    return option;
  }));
  label.append(caption, selector);
  host.prepend(label);
  const saveButton = kind === "calendar" ? host.querySelector("#calModalSave") : host.closest("form")?.querySelector(".save-action");
  if (saveButton && !disabled) {
    selector.accountSaveObserver = new MutationObserver(() => { selector.disabled = saveButton.disabled; });
    selector.accountSaveObserver.observe(saveButton, {attributes:true, attributeFilter:["disabled"]});
  }
  selector.onchange = () => {
    try {
      const draft = window.RORCAccountFormDraft.capture(host, kind, {userId:currentAuthSession.user.id, memberId:selector.value, route:appState.currentRoute});
      sessionStorage.setItem(relatedFormDraftKey(), JSON.stringify(draft));
      window.RORC_SUPABASE.chooseAccount(selector.value);
      selector.disabled = true;
      if (saveButton) saveButton.disabled = true;
      const destination = new URL(window.location.href);
      destination.searchParams.set("route", appState.currentRoute);
      window.location.assign(destination.href);
    } catch (error) {
      selector.value = appState.authMemberId;
      showDetailActionMessage("Could not switch accounts. Your form is unchanged.");
    }
  };
}

function restoreRelatedFormDraft() {
  let draft;
  try {
    draft = window.RORCAccountFormDraft.validate(JSON.parse(sessionStorage.getItem(relatedFormDraftKey()) || "null"), {userId:currentAuthSession?.user?.id, memberId:appState.authMemberId, route:appState.currentRoute});
    sessionStorage.removeItem(relatedFormDraftKey());
  } catch (_) { return; }
  if (!draft) return;
  let host;
  if (draft.kind === "calendar") {
    const root = document.getElementById("feedbackContent");
    if (!root?.querySelector("#calEventModal") || (!isAccountManager(appUserSession) && !canRequestCalendarEventChanges(appUserSession))) return;
    openCalendarModal(root, null, "");
    host = root.querySelector("#calEventModal");
  } else {
    host = document.querySelector(draft.kind === "heater" ? ".heater-use-screen" : draft.kind === "memberSignIn" ? ".member-sign-in-screen" : ".guest-sign-in-screen");
  }
  if (!host) return;
  window.RORCAccountFormDraft.restore(host, draft);
  if (draft.kind === "heater") {
    setMemberPickerValue("heaterResponsibleMember", appState.authMemberId);
    setMultiMemberPickerValue("heaterResponsibleMembers", []);
    const pin = document.getElementById("heaterPin");
    if (pin) pin.value = "";
    updateHeaterTimerFields();
  }
  if (draft.kind === "memberSignIn") setMultiMemberPickerValue("memberNameSelect", [appState.authMemberId]);
  if (draft.kind === "guestSignIn") setMemberPickerValue("guestMemberSelect", appState.authMemberId);
  if (draft.kind === "calendar") {
    const root = document.getElementById("feedbackContent");
    syncCalendarRentalDetailsVisibility(root, false);
    syncRecurringVisibility(root);
    updateCalendarRecurringPreview(root);
  }
}

function updateDrawerIdentity() {
  const section = document.getElementById("drawerAccountSwitcher");
  const selector = document.getElementById("drawerActiveAccount");
  if (section && selector) {
    section.hidden = linkedAccountChoices.length < 2;
    selector.replaceChildren(...linkedAccountChoices.map(account => {
      const option = document.createElement("option");
      option.value = account.account_member_id;
      option.textContent = `${account.member_name} — Account ${account.account_number}`;
      option.selected = option.value === appState.authMemberId;
      return option;
    }));
    selector.onchange = () => {
      selector.disabled = true;
      window.RORC_SUPABASE.chooseAccount(selector.value);
      window.location.reload();
    };
  }
  if (drawerAvatar) {
    drawerAvatar.textContent = initialForSession(appUserSession);
  }

  if (drawerUserEmail) {
    drawerUserEmail.textContent = appState.currentUserEmail || appUserSession.memberName || "Signed in";
  }

  updateNavigationVisibility();
  updateNotificationBadge();
  updateContractReviewBadge();
  updateSponsorSubmissionsBadge();
}

function updateNotificationBadge() {
  const badge = document.getElementById("drawerNotificationsBadge");
  if (!badge) return;

  const hasUnread = notificationUnreadCount > 0;
  badge.hidden = !hasUnread;
  badge.textContent = hasUnread ? `New ${notificationUnreadCount}` : "New";
}

function updateContractReviewBadge() {
  const badge = document.getElementById("drawerContractReviewsBadge");
  if (!badge) return;

  const hasPending = isAccountManager(appUserSession) && contractReviewPendingCount > 0;
  badge.hidden = !hasPending;
  badge.textContent = hasPending ? `Review ${contractReviewPendingCount}` : "Review";
}

function updateSponsorSubmissionsBadge() {
  const badge = document.getElementById("drawerSponsorSubmissionsBadge");
  if (!badge) return;

  const hasPending = isAccountManager(appUserSession) && sponsorSubmissionsPendingCount > 0;
  badge.hidden = !hasPending;
  badge.textContent = hasPending ? String(sponsorSubmissionsPendingCount) : "";
}

async function refreshContractReviewBadge() {
  if (!isAccountManager(appUserSession)) {
    contractReviewPendingCount = 0;
    updateContractReviewBadge();
    return;
  }

  const token = currentAuthSession?.access_token || "";
  if (!token) return;

  const response = await appApiFetch("/api/signup-reviews", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not load account review count.");
  }

  contractReviewPendingCount = (body.reviews || [])
    .filter((review) => review.adminReviewStatus === "pending")
    .length;
  updateContractReviewBadge();
}

async function refreshSponsorSubmissionsBadge() {
  if (!isAccountManager(appUserSession)) {
    sponsorSubmissionsPendingCount = 0;
    updateSponsorSubmissionsBadge();
    return;
  }

  const token = currentAuthSession?.access_token || "";
  if (!token) return;

  const response = await appApiFetch("/api/sponsor-submissions?summary=1", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not load sponsor submission count.");
  }

  sponsorSubmissionsPendingCount = Number(body.pendingCount || 0);
  updateSponsorSubmissionsBadge();
}

function updateRentalReviewsBadge() {
  const badge = document.getElementById("drawerRentalReviewsBadge");
  if (!badge) return;
  const hasPending = isAccountManager(appUserSession) && rentalReviewsPendingCount > 0;
  badge.hidden = !hasPending;
  badge.textContent = hasPending ? String(rentalReviewsPendingCount) : "";
}

async function refreshRentalReviewsBadge() {
  if (!isAccountManager(appUserSession)) {
    rentalReviewsPendingCount = 0;
    updateRentalReviewsBadge();
    return;
  }

  const token = currentAuthSession?.access_token || "";
  if (!token) return;

  const response = await appApiFetch("/api/rental-reviews", {
    headers: { Authorization: `Bearer ${token}` }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not load rental review count.");
  }

  rentalReviewsPendingCount = (body.requests || [])
    .filter((r) => r.rentalStatus === "submitted" || r.rentalStatus === "pending_review")
    .length;
  updateRentalReviewsBadge();
}

// ─────────────────────────────────────────────
// Rental Reviews — premium admin UI
// ─────────────────────────────────────────────

let rentalAllRequests  = [];
let rentalActiveFilter = "action"; // action | confirmed | special_access | declined | archive | all
let highlightRentalId  = null;     // deeplink from calendar
let rentalAutomationNotice = "";

const RENTAL_STATUS_LABEL = {
  submitted:      "Submitted",
  pending_review: "In Review",
  confirmed:      "Confirmed",
  rejected:       "Declined",
  canceled:       "Canceled"
};

const RENTAL_STATUS_COLOR = {
  submitted:      "#f59e0b",
  pending_review: "#f97316",
  confirmed:      "#22c55e",
  rejected:       "#ef4444",
  canceled:       "#737373"
};

const RENTAL_DISPLAY_STATUS = {
  complete_paid: { label: "Complete · Paid", color: "#8fd19e" },
  complete_unpaid: { label: "Complete · Unpaid", color: "#ffca6a" },
  complete_unbilled: { label: "Complete · Unbilled", color: "#f59e0b" },
  paid_upcoming: { label: "Paid", color: "#8fd19e" },
  unpaid_upcoming: { label: "Confirmed · Unpaid", color: "#ffca6a" },
  unbilled_upcoming: { label: "Confirmed · Unbilled", color: "#22c55e" },
  waived: { label: "Waived", color: "#8a97a8" }
};

const RENTAL_PRICE_CENTS = {
  allDay: 10000,
  hourlyRate: 1000,
  nonPrivateHourlyRate: 500,
  cleaningMaintenance: 2000,
  tables: 2000,
  chairs: 2000,
  tarp: 2000,
  heater: 0,
  ac: 0,
  earlySetup: 5000,
  earlyDayRental: 10000,
  lateCleanup: 5000,
  lateDayRental: 10000
};

const SPECIAL_ACCESS_RENTAL_DISCOUNT_RATE = 0.2;
const THERMOSTAT_PRICE_CENTS_PER_HOUR = {
  heat: 1300,
  ac: 200,
  acBulk: 150
};
const AC_BULK_RATE_THRESHOLD_HOURS = 8;
const BILLING_PRICE_CATALOG = [
  {
    group: "Rentals",
    name: "Gym Rental Flat Rate",
    appKey: "allDay",
    amountCents: RENTAL_PRICE_CENTS.allDay,
    unit: "flat",
    stripeProduct: "Gym Rental Flat Rate",
    usedFor: "All-day private rentals, extra day early/late, rental adjustments"
  },
  {
    group: "Rentals",
    name: "Private hourly rental",
    appKey: "hourlyRate",
    amountCents: RENTAL_PRICE_CENTS.hourlyRate,
    unit: "per hour",
    stripeProduct: "Gym Rental Flat Rate",
    usedFor: "Private rentals under all-day length"
  },
  {
    group: "Rentals",
    name: "Non-private hourly rental",
    appKey: "nonPrivateHourlyRate",
    amountCents: RENTAL_PRICE_CENTS.nonPrivateHourlyRate,
    unit: "per hour",
    stripeProduct: "Gym Rental Flat Rate",
    usedFor: "Public/non-private calendar rentals"
  },
  {
    group: "Rental Options",
    name: "Standard maintenance fee",
    appKey: "cleaningMaintenance",
    amountCents: RENTAL_PRICE_CENTS.cleaningMaintenance,
    unit: "flat",
    stripeProduct: "Standard Maintenance Fee",
    usedFor: "Standard rental maintenance option"
  },
  {
    group: "Rental Options",
    name: "Tables",
    appKey: "tables",
    amountCents: RENTAL_PRICE_CENTS.tables,
    unit: "flat",
    stripeProduct: "Tables Rental",
    usedFor: "Rental table option"
  },
  {
    group: "Rental Options",
    name: "Chairs",
    appKey: "chairs",
    amountCents: RENTAL_PRICE_CENTS.chairs,
    unit: "flat",
    stripeProduct: "Chairs Rental",
    usedFor: "Rental chair option"
  },
  {
    group: "Rental Options",
    name: "Tarp",
    appKey: "tarp",
    amountCents: RENTAL_PRICE_CENTS.tarp,
    unit: "flat",
    stripeProduct: "Tarp Fee",
    usedFor: "Rental tarp option"
  },
  {
    group: "Rental Options",
    name: "Early setup",
    appKey: "earlySetup",
    amountCents: RENTAL_PRICE_CENTS.earlySetup,
    unit: "flat",
    stripeProduct: "Early Setup Fee",
    usedFor: "Early access setup option"
  },
  {
    group: "Rental Options",
    name: "Late cleanup",
    appKey: "lateCleanup",
    amountCents: RENTAL_PRICE_CENTS.lateCleanup,
    unit: "flat",
    stripeProduct: "Late Cleanup Fee",
    usedFor: "Late access cleanup option"
  },
  {
    group: "Thermostat",
    name: "Heater runtime",
    appKey: "heat",
    amountCents: THERMOSTAT_PRICE_CENTS_PER_HOUR.heat,
    unit: "per hour",
    stripeProduct: "Heater Use",
    usedFor: "Heat records billed from runtime"
  },
  {
    group: "Thermostat",
    name: "AC runtime standard",
    appKey: "ac",
    amountCents: THERMOSTAT_PRICE_CENTS_PER_HOUR.ac,
    unit: "per hour",
    stripeProduct: "Air Conditioning Operating Cost",
    usedFor: `AC records up to ${AC_BULK_RATE_THRESHOLD_HOURS} runtime hours`
  },
  {
    group: "Thermostat",
    name: "AC runtime bulk",
    appKey: "acBulk",
    amountCents: THERMOSTAT_PRICE_CENTS_PER_HOUR.acBulk,
    unit: "per hour",
    stripeProduct: "Air Conditioning Operating Cost",
    usedFor: `AC records over ${AC_BULK_RATE_THRESHOLD_HOURS} runtime hours`
  },
  {
    group: "Discounts",
    name: "Special Access discount",
    appKey: "specialAccessDiscount",
    amountCents: null,
    percent: SPECIAL_ACCESS_RENTAL_DISCOUNT_RATE,
    unit: "percent",
    stripeProduct: "Invoice adjustment",
    usedFor: "Optional 20% rental discount"
  }
];

function normalizeRentalHours(value, fallback = 1) {
  const hours = Number(value);
  if (!Number.isFinite(hours) || hours <= 0) return fallback;
  return Math.min(9, Math.max(0.01, Math.round(hours * 100) / 100));
}

function normalizeRentalBillableHours(value, fallback = 1) {
  const hours = Number(value);
  if (!Number.isFinite(hours) || hours <= 0) return fallback;
  return Math.min(24, Math.max(0.01, Math.round(hours * 100) / 100));
}

function rentalHoursFromMinutes(minutes) {
  return normalizeRentalHours(Number(minutes) / 60, 0);
}

function rentalHoursValue(hours) {
  const normalized = normalizeRentalHours(hours);
  return String(Number(normalized.toFixed(2)));
}

function rentalHoursLabel(hours) {
  const normalized = normalizeRentalHours(hours);
  const label = rentalHoursValue(normalized);
  return `${label} hr${normalized === 1 ? "" : "s"}`;
}

function rentalBillableHoursLabel(hours) {
  const normalized = normalizeRentalBillableHours(hours);
  const label = String(Number(normalized.toFixed(2)));
  return `${label} hr${normalized === 1 ? "" : "s"}`;
}

function rentalHoursBetween(startValue, endValue, fallback = 1) {
  const start = minutesFromTimeValue(normalizeTimeFieldValue(startValue));
  const end = minutesFromTimeValue(normalizeTimeFieldValue(endValue));
  if (start === null || end === null || end <= start) return fallback;
  return normalizeRentalBillableHours((end - start) / 60, fallback);
}

function rentalBaseCents(values) {
  const isPrivateEvent = values?.isPrivateEvent !== false;
  if (!isPrivateEvent) {
    const accessHours = rentalHoursBetween(values?.rentalAccessStart, values?.rentalAccessEnd, values?.rentalHours || 1);
    return Math.round(normalizeRentalBillableHours(accessHours) * RENTAL_PRICE_CENTS.nonPrivateHourlyRate);
  }

  const rentalType = values?.rentalType === "hourly" ? "hourly" : "all_day";
  const hours = normalizeRentalHours(rentalHoursBetween(values?.rentalAccessStart, values?.rentalAccessEnd, values?.rentalHours || 1));
  return rentalType === "hourly"
    ? Math.round(hours * RENTAL_PRICE_CENTS.hourlyRate)
    : RENTAL_PRICE_CENTS.allDay;
}

function openLinkedDeleteDialog({
  title = "Delete item?",
  message = "This action cannot be undone.",
  detailHtml = "",
  confirmLabel = "Delete",
  cancelLabel = "Cancel"
} = {}) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "member-delete-confirm-overlay";
    overlay.style.position = "fixed";
    overlay.style.zIndex = "1200";
    const hasDetail = String(detailHtml || "").trim();
    overlay.innerHTML = `
      <section class="member-delete-confirm-dialog${hasDetail ? " member-delete-confirm-dialog-wide" : ""}" role="dialog" aria-modal="true" aria-label="Confirmation">
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message)}</p>
        ${hasDetail ? `<div class="member-delete-confirm-detail">${detailHtml}</div>` : ""}
        <footer>
          <button class="member-delete-confirm-cancel" type="button">${escapeHtml(cancelLabel)}</button>
          <button class="member-delete-confirm-accept" type="button">${escapeHtml(confirmLabel)}</button>
        </footer>
      </section>
    `;

    const close = (confirmed) => {
      overlay.remove();
      document.removeEventListener("keydown", onKeydown);
      resolve(confirmed);
    };
    const onKeydown = (event) => {
      if (event.key === "Escape") close(false);
    };

    overlay.querySelector(".member-delete-confirm-cancel")?.addEventListener("click", () => close(false));
    overlay.querySelector(".member-delete-confirm-accept")?.addEventListener("click", () => close(true));
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close(false);
    });
    document.addEventListener("keydown", onKeydown);
    document.body.appendChild(overlay);
  });
}

async function fetchLinkedCalendarEventIdForRental(rentalRequestId) {
  const token = currentAuthSession?.access_token || "";
  if (!token || !rentalRequestId) return "";
  const res = await appApiFetch("/api/events", {
    headers: { Authorization: `Bearer ${token}` }
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.success) return "";
  const linked = (body.events || []).find((ev) => ev.rentalRequestId === rentalRequestId && ev.status !== "cancelled");
  return linked?.id || "";
}

function calculateRentalTotalCents(values) {
  let total = rentalBaseCents(values);

  if (values?.addonCleaningMaintenance) total += RENTAL_PRICE_CENTS.cleaningMaintenance;
  if (values?.addonTables) total += RENTAL_PRICE_CENTS.tables;
  if (values?.addonChairs) total += RENTAL_PRICE_CENTS.chairs;
  if (values?.addonTarp) total += RENTAL_PRICE_CENTS.tarp;
  if (values?.addonHeater) total += RENTAL_PRICE_CENTS.heater;
  if (values?.addonAc) total += RENTAL_PRICE_CENTS.ac;
  if (values?.addonEarlySetup) total += RENTAL_PRICE_CENTS.earlySetup;
  if (values?.addonEarlyDayRental) total += RENTAL_PRICE_CENTS.earlyDayRental;
  if (values?.addonLateCleanup) total += RENTAL_PRICE_CENTS.lateCleanup;
  if (values?.addonLateDayRental) total += RENTAL_PRICE_CENTS.lateDayRental;
  if (values?.specialAccessDiscount) {
    total = Math.round(total * (1 - SPECIAL_ACCESS_RENTAL_DISCOUNT_RATE));
  }
  return total;
}

function rentalDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isRentalNeedsAction(rental) {
  return rental?.rentalStatus === "submitted" || rental?.rentalStatus === "pending_review"
    || (rental?.changeRequests || []).some((request) => request.status === "pending");
}

function isRentalDeclined(rental) {
  return rental?.rentalStatus === "rejected" || rental?.rentalStatus === "canceled";
}

function isRentalPast(rental) {
  const eventDate = String(rental?.eventDate || "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(eventDate) && eventDate < rentalDateKey();
}

function rentalDisplayStatus(rental) {
  const status = rental?.rentalStatus || "submitted";
  const paymentStatus = effectiveRentalPaymentStatus(rental);
  const past = isRentalPast(rental);

  if (status === "confirmed") {
    if (paymentStatus === "waived") return RENTAL_DISPLAY_STATUS.waived;
    if (past && paymentStatus === "paid") return RENTAL_DISPLAY_STATUS.complete_paid;
    if (past && paymentStatus === "unpaid") return RENTAL_DISPLAY_STATUS.complete_unpaid;
    if (past) return RENTAL_DISPLAY_STATUS.complete_unbilled;
    if (paymentStatus === "paid") return RENTAL_DISPLAY_STATUS.paid_upcoming;
    if (paymentStatus === "unpaid") return RENTAL_DISPLAY_STATUS.unpaid_upcoming;
    return RENTAL_DISPLAY_STATUS.unbilled_upcoming;
  }

  return {
    label: RENTAL_STATUS_LABEL[status] || status,
    color: RENTAL_STATUS_COLOR[status] || "#8a97a8"
  };
}

function isRentalSpecialAccess(rental) {
  return Boolean(rental?.specialAccessDiscount);
}

function rentalFilterKeyForRequest(rental) {
  if (!rental) return "all";
  if (isRentalNeedsAction(rental)) return "action";
  if (isRentalPast(rental)) return "archive";
  if (rental.rentalStatus === "confirmed" && isRentalSpecialAccess(rental)) return "special_access";
  if (rental.rentalStatus === "confirmed") return "confirmed";
  if (isRentalDeclined(rental)) return "declined";
  return "all";
}

function inferRentalCleaningMaintenance(rental) {
  if (typeof rental?.addonCleaningMaintenance === "boolean") return rental.addonCleaningMaintenance;
  const storedTotal = Number(rental?.estimatedTotalCents || 0);
  if (!storedTotal) return false;
  const pricingValues = {
    rentalType: rental.rentalType,
    rentalHours: rental.rentalHours,
    rentalAccessStart: rental.eventStartTime,
    rentalAccessEnd: rental.eventEndTime,
    isPrivateEvent: rental.isPrivateEvent,
    specialAccessDiscount: rental.specialAccessDiscount,
    addonTables: rental.addonTables,
    addonChairs: rental.addonChairs,
    addonTarp: rental.addonTarp,
    addonHeater: rental.addonHeater,
    addonAc: rental.addonAc,
    addonEarlySetup: rental.addonEarlySetup,
    addonEarlyDayRental: rental.addonEarlyDayRental,
    addonLateCleanup: rental.addonLateCleanup,
    addonLateDayRental: rental.addonLateDayRental
  };
  const totalWithCleaning = calculateRentalTotalCents({
    ...pricingValues,
    addonCleaningMaintenance: true
  });
  return storedTotal >= totalWithCleaning;
}

async function renderRentalReviewsPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;
  root.classList.add("rental-admin-page");

  deferContentUntilReady(root);

  try {
    const token = currentAuthSession?.access_token || "";
    if (!token) throw new Error("Sign in to view rental requests.");

    const res  = await appApiFetch("/api/rental-reviews", { headers: { Authorization: `Bearer ${token}` } });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.success === false) throw new Error(body.error || "Could not load rental requests.");

    rentalAllRequests = body.requests || [];
    rentalReviewsPendingCount = rentalAllRequests.filter(
      (r) => r.rentalStatus === "submitted" || r.rentalStatus === "pending_review"
    ).length;
    updateRentalReviewsBadge();
    renderRentalPipeline(root);
  } catch (err) {
    revealReadyContent(root);
    root.innerHTML = `<p class="feedback-empty">${escapeHtml(err.message)}</p>`;
  }
}

async function fetchRentalRequestsForAdmin() {
  const token = currentAuthSession?.access_token || "";
  if (!token) throw new Error("Sign in to view rental requests.");

  const res = await appApiFetch("/api/rental-reviews", { headers: { Authorization: `Bearer ${token}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) throw new Error(body.error || "Could not load rental requests.");

  rentalAllRequests = body.requests || [];
  rentalReviewsPendingCount = rentalAllRequests.filter(
    (r) => r.rentalStatus === "submitted" || r.rentalStatus === "pending_review"
  ).length;
  updateRentalReviewsBadge();
  return rentalAllRequests;
}

function rentalAccountMembers() {
  return accountMembers
    .filter((member) => canonicalAccountType(member.accountType) === "Rental Account")
    .sort(sortMembers);
}

function rentalAccountLabel(member) {
  const account = accountForMember(member);
  const number = displayAccountNumberForMember(member) || account?.accountNumber || "Rental Account";
  return `${number} - ${member.memberName || "Rental Contact"}`;
}

function rentalRequestDisplayName(rental) {
  const booking = rental?.bookingNumber || rental?.id || "";
  const name = rental?.eventName || rental?.eventType || "Rental";
  const date = rental?.eventDate ? ` (${rental.eventDate})` : "";
  return `${booking ? `${booking} - ` : ""}${name}${date}`;
}

function rentalAccountOpenBalance(memberId) {
  return billingLineItems
    .filter((item) => item.accountMemberId === memberId && !isBillingItemPaid(item))
    .reduce((sum, item) => sum + Number(item.amountCents || 0), 0);
}

function linkedRentalsForRentalAccount(memberId) {
  return rentalAllRequests
    .filter((rental) => rental.claimedMemberId === memberId)
    .sort((a, b) => String(b.eventDate || "").localeCompare(String(a.eventDate || "")));
}

function unattachedBillableRentals() {
  return rentalAllRequests
    .filter((rental) => rental.rentalStatus === "confirmed" && !rental.claimedMemberId)
    .sort((a, b) => String(a.eventDate || "").localeCompare(String(b.eventDate || "")));
}

async function refreshRentalAccountLoginMap() {
  rentalAccountLoginMap = new Map();
  const client = await createSupabaseClient();
  if (!client || !isAccountManager(appUserSession)) return;

  const { data, error } = await client
    .from("account_members")
    .select("id,auth_user_id")
    .eq("account_type", "Rental Account");
  if (error) {
    console.warn("Could not load rental account login state.", error.message || error);
    return;
  }
  (data || []).forEach((row) => {
    rentalAccountLoginMap.set(row.id, Boolean(row.auth_user_id));
  });
}

async function renderRentalAccountsPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;
  root.classList.add("rental-admin-page");
  deferContentUntilReady(root);

  try {
    await Promise.all([
      fetchRentalRequestsForAdmin(),
      refreshRentalAccountLoginMap()
    ]);
    renderRentalAccountsDashboard(root);
  } catch (error) {
    revealReadyContent(root);
    root.innerHTML = `<p class="feedback-empty">${escapeHtml(error.message || "Could not load rental accounts.")}</p>`;
  }
}

function renderRentalAccountsDashboard(root, message = "") {
  revealReadyContent(root);
  const rentalMembers = rentalAccountMembers();
  const unattachedRentals = unattachedBillableRentals();
  const linkedRentalCount = rentalAllRequests.filter((rental) => rental.claimedMemberId).length;
  const totalOpen = rentalMembers.reduce((sum, member) => sum + rentalAccountOpenBalance(member.id), 0);
  const accountOptions = rentalMembers.map((member) => `
    <option value="${escapeAttribute(member.id)}">${escapeHtml(rentalAccountLabel(member))}</option>
  `).join("");

  root.innerHTML = `
    <section class="live-record-page rental-admin-shell">
      ${message ? `<p class="data-source-note rental-automation-notice">${escapeHtml(message)}</p>` : ""}
      <div class="detail-card">
        <div class="master-log-summary">
          <span>Rental Accounts <strong>${rentalMembers.length}</strong></span>
          <span>Attached Rentals <strong>${linkedRentalCount}</strong></span>
          <span>Needs Account <strong>${unattachedRentals.length}</strong></span>
          <span>Open Rental Balance <strong>${formatCurrency(totalOpen)}</strong></span>
        </div>
      </div>

      <section class="detail-card">
        <h3>Rentals Needing Account</h3>
        ${unattachedRentals.length ? `
          <ul class="master-log-list">
            ${unattachedRentals.map((rental) => `
              <li>
                <div>
                  <strong>${escapeHtml(rentalRequestDisplayName(rental))}</strong>
                  <span>${escapeHtml(rental.contactName || "No contact")} · ${escapeHtml(rental.contactEmail || "No email")} · ${formatCurrency(rental.estimatedTotalCents || 0)}</span>
                </div>
                <div class="rental-card-btn-row">
                  <select class="rental-edit-input" data-rental-account-select="${escapeAttribute(rental.id)}" ${rentalMembers.length ? "" : "disabled"}>
                    <option value="">Select rental account</option>
                    ${accountOptions}
                  </select>
                  <button class="rental-btn rental-btn-ghost" data-rental-account-attach="${escapeAttribute(rental.id)}" type="button" ${rentalMembers.length ? "" : "disabled"}>Attach</button>
                  <button class="rental-btn rental-btn-confirm" data-rental-account-create="${escapeAttribute(rental.id)}" type="button">Create Rental Account</button>
                </div>
              </li>
            `).join("")}
          </ul>
        ` : `<p class="feedback-empty">All confirmed rentals are attached or not ready for billing.</p>`}
      </section>

      <section class="detail-card">
        <h3>Rental Accounts</h3>
        ${rentalMembers.length ? `
          <div class="rental-cards">
            ${rentalMembers.map((member) => renderRentalAccountCard(member)).join("")}
          </div>
        ` : `<p class="feedback-empty">No Rental Accounts yet.</p>`}
      </section>
    </section>
  `;

  root.querySelectorAll("[data-rental-account-create]").forEach((button) => {
    button.addEventListener("click", () => createRentalAccountFromRequest(button.dataset.rentalAccountCreate, root, button));
  });

  root.querySelectorAll("[data-rental-account-attach]").forEach((button) => {
    button.addEventListener("click", () => {
      const rentalId = button.dataset.rentalAccountAttach || "";
      const memberId = root.querySelector(`[data-rental-account-select="${CSS.escape(rentalId)}"]`)?.value || "";
      attachRentalToAccountMember(rentalId, memberId, root, button);
    });
  });

  root.querySelectorAll("[data-rental-account-unattach]").forEach((button) => {
    button.addEventListener("click", () => unattachRentalFromAccount(button.dataset.rentalAccountUnattach, root, button));
  });

  root.querySelectorAll("[data-rental-account-bill]").forEach((button) => {
    button.addEventListener("click", () => {
      rentalActiveFilter = "confirmed";
      highlightRentalId = button.dataset.rentalAccountBill || "";
      render("rentalReviews");
    });
  });
}

function renderRentalAccountCard(member) {
  const account = accountForMember(member);
  const rentals = linkedRentalsForRentalAccount(member.id);
  const openBalance = rentalAccountOpenBalance(member.id);
  const loginLinked = rentalAccountLoginMap.get(member.id) === true;
  return `
    <article class="rental-card" data-rental-account-member-id="${escapeAttribute(member.id)}">
      <div class="rental-card-header">
        <div>
          <span class="rental-card-type">Rental Account</span>
          <h3>${escapeHtml(member.memberName || "Rental Contact")}</h3>
          <p>${escapeHtml(displayAccountNumberForMember(member) || "No account number")}</p>
        </div>
        <span class="rental-card-pill" style="--status-color:${loginLinked ? "#22c55e" : "#f97316"}">${loginLinked ? "Login linked" : "No login yet"}</span>
      </div>
      <dl class="rental-card-contact">
        <div class="rental-card-contact-row">
          <dt>Email</dt><dd>${member.emailAddress ? `<a href="mailto:${escapeAttribute(member.emailAddress)}">${escapeHtml(member.emailAddress)}</a>` : "—"}</dd>
        </div>
        <div class="rental-card-contact-row">
          <dt>Phone</dt><dd>${member.phoneNumber ? `<a href="tel:${escapeAttribute(member.phoneNumber)}">${escapeHtml(member.phoneNumber)}</a>` : "—"}</dd>
        </div>
        <div class="rental-card-contact-row">
          <dt>Open Balance</dt><dd>${formatCurrency(openBalance)}</dd>
        </div>
      </dl>
      ${account?.notesOnAccount ? `<p class="rental-card-notes-text">${escapeHtml(account.notesOnAccount)}</p>` : ""}
      <div class="rental-card-divider"></div>
      ${rentals.length ? `
        <ul class="master-log-list">
          ${rentals.map((rental) => `
            <li>
              <div>
                <strong>${escapeHtml(rentalRequestDisplayName(rental))}</strong>
                <span>${escapeHtml(rentalPaymentStatusLabel(effectiveRentalPaymentStatus(rental)))} · ${formatCurrency(rental.estimatedTotalCents || 0)}</span>
              </div>
              <div class="rental-card-btn-row">
                <button class="rental-btn rental-btn-ghost" data-rental-account-bill="${escapeAttribute(rental.id)}" type="button">Open Rental</button>
                <button class="rental-btn rental-btn-decline" data-rental-account-unattach="${escapeAttribute(rental.id)}" type="button">Unattach</button>
              </div>
            </li>
          `).join("")}
        </ul>
      ` : `<p class="feedback-empty">No rentals attached.</p>`}
    </article>
  `;
}

async function createRentalAccountFromRequest(rentalId, root, button) {
  const rental = rentalAllRequests.find((item) => item.id === rentalId);
  if (!rental) return;
  const confirmed = window.confirm(`Create a Rental Account and attach ${rentalRequestDisplayName(rental)}?`);
  if (!confirmed) return;

  const client = await createSupabaseClient();
  if (!client) {
    showAppNotice("App data is not available.");
    return;
  }

  if (button) button.disabled = true;
  try {
    const accountNumber = rentalAccountNumberForRental(rental);
    const { data: accountRows, error: accountError } = await client
      .from("accounts")
      .insert({
        account_number: accountNumber,
        membership_details: "Rental Account",
        notes_on_account: [
          `Rental account created for ${rental.bookingNumber || rental.id}.`,
          rental.contactAddress ? `Mailing address: ${rental.contactAddress}` : ""
        ].filter(Boolean).join("\n")
      })
      .select("*")
      .limit(1);
    if (accountError) throw accountError;
    const account = accountRows?.[0];
    if (!account?.id) throw new Error("Rental account was not created.");

    const { data: memberRows, error: memberError } = await client
      .from("account_members")
      .insert({
        account_id: account.id,
        member_name: rental.contactName || "Rental Contact",
        account_type: "Rental Account",
        phone_number: rental.contactPhone || null,
        email_address: rental.contactEmail || null,
        allow_guest_entry: false,
        allow_heater_use: false,
        can_access_independently: false,
        is_billing_owner: true
      })
      .select("*")
      .limit(1);
    if (memberError) throw memberError;
    const member = memberRows?.[0];
    if (!member?.id) throw new Error("Rental account contact was not created.");

    accounts.push({
      id: account.id,
      accountNumber: account.account_number || accountNumber,
      membershipDetails: account.membership_details || "Rental Account",
      notesOnAccount: account.notes_on_account || "",
      expirationDate: account.expiration_date || null,
      billingIdHeater: account.billing_id_heater || "",
      marksAgainstAccount: account.marks_against_account || "",
      heaterPin: account.heater_pin || "",
      billingStatus: "none",
      stripeCustomerId: "",
      stripeStatus: "None",
      currentPeriodEnd: null,
      lastSync: null
    });
    accountMembers.push({
      id: member.id,
      accountId: member.account_id,
      accountNumber: account.account_number || accountNumber,
      memberName: member.member_name || "Rental Contact",
      accountType: "Rental Account",
      legacyAccountType: "",
      phoneNumber: member.phone_number || "",
      emailAddress: member.email_address || "",
      mailingAddress: "",
      imagePath: "",
      allowGuestEntry: false,
      allowHeaterUse: false,
      isBillingOwner: true,
      dateOfBirth: "",
      guardianMemberId: "",
      canAccessIndependently: false
    });
    rentalAccountLoginMap.set(member.id, false);
    await attachRentalToAccountMember(rentalId, member.id, root, button, "Rental Account created and attached.");
  } catch (error) {
    showAppNotice(error.message || "Could not create rental account.");
    if (button) button.disabled = false;
  }
}

function rentalAccountNumberForRental(rental) {
  const base = String(rental?.bookingNumber || rental?.id || Date.now())
    .replace(/[^a-z0-9-]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  return `RA-${base}`;
}

async function attachRentalToAccountMember(rentalId, memberId, root, button, successMessage = "Rental attached to account.") {
  const member = findMember(memberId);
  if (!member || canonicalAccountType(member.accountType) !== "Rental Account") {
    showAppNotice("Select a Rental Account first.");
    return;
  }
  if (button) button.disabled = true;
  try {
    const body = await sendRentalAccountClaimPatch({
      id: rentalId,
      claimedMemberId: member.id,
      claimedAccountId: member.accountId
    });
    updateRentalFromResponse(body);
    renderRentalAccountsDashboard(root, successMessage);
  } catch (error) {
    showAppNotice(error.message || "Could not attach rental account.");
    if (button) button.disabled = false;
  }
}

async function unattachRentalFromAccount(rentalId, root, button) {
  const rental = rentalAllRequests.find((item) => item.id === rentalId);
  if (!rental) return;
  const confirmed = window.confirm(`Unattach ${rentalRequestDisplayName(rental)} from this Rental Account?`);
  if (!confirmed) return;
  if (button) button.disabled = true;
  try {
    const body = await sendRentalAccountClaimPatch({
      id: rentalId,
      claimedMemberId: "",
      claimedAccountId: ""
    });
    updateRentalFromResponse(body);
    renderRentalAccountsDashboard(root, "Rental unattached.");
  } catch (error) {
    showAppNotice(error.message || "Could not unattach rental.");
    if (button) button.disabled = false;
  }
}

async function sendRentalAccountClaimPatch(payload) {
  const token = currentAuthSession?.access_token || "";
  if (!token) throw new Error("Please sign in again before updating rental accounts.");
  const res = await appApiFetch("/api/rental-reviews", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) throw new Error(body.error || "Could not update rental account.");
  return body;
}

function updateRentalFromResponse(body) {
  if (!body?.request?.id) return;
  const index = rentalAllRequests.findIndex((item) => item.id === body.request.id);
  if (index >= 0) rentalAllRequests[index] = body.request;
}

function renderRentalPipeline(root) {
  revealReadyContent(root);

  const all       = [...rentalAllRequests].sort((a, b) => {
    const aPast = isRentalPast(a);
    const bPast = isRentalPast(b);
    if (aPast !== bPast) return aPast ? 1 : -1;
    const byDate = String(a.eventDate || "9999-12-31").localeCompare(String(b.eventDate || "9999-12-31"));
    return (aPast ? -byDate : byDate)
      || String(a.eventStartTime || "").localeCompare(String(b.eventStartTime || ""));
  });
  const action    = all.filter(isRentalNeedsAction);
  const archive   = all.filter((r) => !isRentalNeedsAction(r) && isRentalPast(r));
  const confirmed = all.filter((r) => r.rentalStatus === "confirmed" && !isRentalPast(r) && !isRentalSpecialAccess(r));
  const specialAccess = all.filter((r) => r.rentalStatus === "confirmed" && !isRentalPast(r) && isRentalSpecialAccess(r));
  const declined  = all.filter((r) => isRentalDeclined(r) && !isRentalPast(r));

  const filtered = rentalActiveFilter === "action"    ? action
                 : rentalActiveFilter === "confirmed" ? confirmed
                 : rentalActiveFilter === "special_access" ? specialAccess
                 : rentalActiveFilter === "declined"  ? declined
                 : rentalActiveFilter === "archive"   ? archive
                 : all;

  const tabs = [
    { key: "action",    label: "Needs Action",   count: action.length },
    { key: "confirmed", label: "Confirmed",      count: confirmed.length },
    { key: "special_access", label: "Special Access", count: specialAccess.length },
    { key: "declined",  label: "Declined",       count: declined.length },
    { key: "archive",   label: "Archive",        count: archive.length },
    { key: "all",       label: "All",            count: all.length }
  ];
  const activeFilterLabel = tabs.find((t) => t.key === rentalActiveFilter)?.label.toLowerCase() || "";

  root.innerHTML = `
    <section class="live-record-page rental-admin-shell">
      ${rentalAutomationNotice ? `<p class="feedback-error rental-automation-notice">${escapeHtml(rentalAutomationNotice)}</p>` : ""}

      <div class="detail-card">
        <div class="rental-filter-tabs master-logs-tabs" role="tablist" aria-label="Rental request filters">
          ${tabs.map((t) => `
            <button class="rental-filter-tab master-logs-tab${rentalActiveFilter === t.key ? " is-active" : ""}"
                    data-filter="${escapeAttribute(t.key)}" role="tab"
                    aria-selected="${rentalActiveFilter === t.key}" type="button">
              ${escapeHtml(t.label)}
              ${t.count ? `<span class="rental-filter-count">${t.count}</span>` : ""}
            </button>`).join("")}
        </div>
      </div>

      ${filtered.length ? `
        <div id="rental-cards-list" class="rental-cards">
          ${filtered.map((r) => buildRentalCard(r)).join("")}
        </div>
      ` : `
        <section id="rental-cards-list" class="empty-state">
          <p>No ${rentalActiveFilter === "all" || !activeFilterLabel ? "" : activeFilterLabel + " "}requests.</p>
        </section>
      `}

      <button class="heater-fab rental-fab is-icon-only" type="button" aria-label="Create new rental">
        <span class="heater-fab-icon" aria-hidden="true">+</span>
      </button>
    </section>
  `;

  // Filter tabs
  root.querySelectorAll(".rental-filter-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      rentalActiveFilter = btn.dataset.filter;
      renderRentalPipeline(root);
    });
  });

  // All inline action buttons
  root.querySelectorAll("[data-rental-action]").forEach((btn) => {
    btn.addEventListener("click", () => handleRentalAction(btn, root));
  });

  root.querySelectorAll("[data-rental-edit]").forEach((btn) => {
    btn.addEventListener("click", () => showRentalEditForm(btn.dataset.rentalEdit, root));
  });

  root.querySelectorAll("[data-rental-notify]").forEach((btn) => {
    btn.addEventListener("click", () => openRentalNotifyDialog(btn.dataset.rentalNotify));
  });

  root.querySelectorAll("[data-rental-bill-open]").forEach((btn) => {
    btn.addEventListener("click", () => showRentalBillForm(btn.dataset.rentalBillOpen, root));
  });

  root.querySelectorAll("[data-rental-open-billing-center]").forEach((btn) => {
    btn.addEventListener("click", () => openBillingCenterForRental(btn.dataset.rentalOpenBillingCenter));
  });

  root.querySelectorAll("[data-rental-bill-close]").forEach((btn) => {
    btn.addEventListener("click", () => renderRentalPipeline(root));
  });

  root.querySelectorAll("[data-rental-bill-submit]").forEach((btn) => {
    btn.addEventListener("click", () => submitRentalBill(btn.dataset.rentalBillSubmit, btn, root));
  });

  root.querySelectorAll("[data-rental-thermostat-action]").forEach((btn) => {
    btn.addEventListener("click", () => submitRentalThermostatAction(btn, root));
  });

  root.querySelectorAll("[data-rental-change-review]").forEach((btn) => {
    btn.addEventListener("click", () => reviewRentalChangeRequest(btn, root));
  });

  // Calendar crosslinks
  root.querySelectorAll("[data-rental-view-calendar]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const date = btn.dataset.rentalViewCalendar;
      calendarJumpToDate(date);
      navigateTo("calendar");
    });
  });

  root.querySelector(".rental-fab")?.addEventListener("click", () => {
    pendingCalendarRentalCreate = true;
    render("calendar");
  });

  // Scroll to highlighted request if coming from calendar
  if (highlightRentalId) {
    const card = root.querySelector(`[data-rental-id="${highlightRentalId}"]`);
    if (card) {
      card.classList.add("rental-card-highlight");
      card.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      const highlightedRental = rentalAllRequests.find((r) => r.id === highlightRentalId);
      const nextFilter = highlightedRental ? rentalFilterKeyForRequest(highlightedRental) : "all";
      if (nextFilter !== rentalActiveFilter) {
        rentalActiveFilter = nextFilter;
        renderRentalPipeline(root);
        return;
      }
    }
    highlightRentalId = null;
  }
}

function buildRentalCard(r) {
  const status      = r.rentalStatus || "submitted";
  const displayStatus = rentalDisplayStatus(r);
  const statusLabel = displayStatus.label;
  const statusColor = displayStatus.color;
  const paymentStatus = effectiveRentalPaymentStatus(r);
  const paymentLabel = rentalPaymentStatusLabel(paymentStatus);
  const paymentTone = paymentStatus === "paid" ? "#8fd19e"
    : paymentStatus === "unpaid" ? "#ffca6a"
      : "#8a97a8";

  const totalDollars = r.estimatedTotalCents
    ? formatCurrency(r.estimatedTotalCents)
    : null;

  const accessHours = rentalHoursBetween(r.eventStartTime, r.eventEndTime, r.rentalHours || 1);
  const rentalTypeLabel = r.isPrivateEvent === false
    ? `Non-private (${rentalBillableHoursLabel(accessHours)} @ $5/hr)`
    : r.rentalType === "hourly"
      ? `${rentalHoursLabel(accessHours)} @ $10/hr`
      : "All Day";

  const eventDate = r.eventDate
    ? new Date(r.eventDate + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric", year: "numeric" })
    : "—";

  const timeRange = (r.eventStartTime && r.eventEndTime)
    ? `${r.eventStartTime} – ${r.eventEndTime}`
    : r.eventStartTime || "";

  const addons = [
    r.isPrivateEvent === false && "Non-private event",
    r.specialAccessDiscount && "Special Access 20% discount",
    r.addonTables        && "Tables",
    r.addonChairs        && "Chairs",
    r.addonTarp          && "Tarp",
    r.addonHeater        && "Heater",
    r.addonAc            && "AC ($2/hr)",
    inferRentalCleaningMaintenance(r) && "Standard Maintenance Fee",
    r.addonEarlySetup    && "Early Setup",
    r.addonEarlyDayRental && "Extra Day (Early)",
    r.addonLateCleanup   && "Late Cleanup",
    r.addonLateDayRental && "Extra Day (Late)"
  ].filter(Boolean);

  const isActionable = status === "submitted" || status === "pending_review";
  const isConfirmed  = status === "confirmed";
  const isRejected = status === "rejected";
  const isCompletePaid = isConfirmed && isRentalPast(r) && paymentStatus === "paid";
  const pendingRenterRequests = (r.changeRequests || []).filter((request) => request.status === "pending");
  const editButton = `<button class="rental-btn rental-btn-ghost" data-rental-edit="${escapeAttribute(r.id)}" type="button">Edit Booking</button>`;
  const notifyButton = `<button class="rental-btn rental-btn-ghost" data-rental-notify="${escapeAttribute(r.id)}" type="button">Notify Members</button>`;
  const billButtonLabel = paymentStatus === "unbilled" ? "Create Bill" : "Review Bill";
  const billingButtons = `
    <button class="rental-btn rental-btn-ghost" data-rental-bill-open="${escapeAttribute(r.id)}" type="button">${escapeHtml(billButtonLabel)}</button>
    ${paymentStatus !== "unbilled" ? `<button class="rental-btn rental-btn-confirm" data-rental-open-billing-center="${escapeAttribute(r.id)}" type="button">Open Billing Center</button>` : ""}
  `;

  const actionsHtml = isActionable ? `
    <div class="rental-card-actions" id="rental-actions-${escapeAttribute(r.id)}">
      <div class="rental-card-btn-row">
        ${editButton}
        ${status === "submitted" ? `
          <button class="rental-btn rental-btn-ghost" data-rental-action="pending_review" data-rental-id="${escapeAttribute(r.id)}">Mark In Review</button>
        ` : ""}
        <button class="rental-btn rental-btn-decline" data-rental-action="decline" data-rental-id="${escapeAttribute(r.id)}">Decline</button>
        <button class="rental-btn rental-btn-confirm" data-rental-action="confirm" data-rental-id="${escapeAttribute(r.id)}">Confirm Booking</button>
        <button class="rental-btn rental-btn-decline" data-rental-action="delete" data-rental-id="${escapeAttribute(r.id)}">Delete Request</button>
      </div>
    </div>
  ` : isCompletePaid ? `
    <div class="rental-card-actions" id="rental-actions-${escapeAttribute(r.id)}">
      <div class="rental-card-btn-row">
        ${billingButtons}
        <button class="rental-btn rental-btn-view-cal" data-rental-view-calendar="${escapeAttribute(r.eventDate || "")}">View on Calendar</button>
      </div>
    </div>
  ` : isConfirmed ? `
    <div class="rental-card-actions" id="rental-actions-${escapeAttribute(r.id)}">
      <div class="rental-card-btn-row">
        ${editButton}
        ${notifyButton}
        ${billingButtons}
        <button class="rental-btn rental-btn-view-cal" data-rental-view-calendar="${escapeAttribute(r.eventDate || "")}">View on Calendar</button>
        <button class="rental-btn rental-btn-cancel" data-rental-action="cancel" data-rental-id="${escapeAttribute(r.id)}">Cancel Booking</button>
        <button class="rental-btn rental-btn-decline" data-rental-action="delete" data-rental-id="${escapeAttribute(r.id)}">Delete Request</button>
      </div>
    </div>
  ` : isRejected ? `
    <div class="rental-card-actions" id="rental-actions-${escapeAttribute(r.id)}">
      <div class="rental-card-btn-row">
        ${editButton}
        <button class="rental-btn rental-btn-ghost" data-rental-action="pending_review" data-rental-id="${escapeAttribute(r.id)}">Reopen Review</button>
        <button class="rental-btn rental-btn-confirm" data-rental-action="confirm" data-rental-id="${escapeAttribute(r.id)}">Confirm Booking</button>
        <button class="rental-btn rental-btn-decline" data-rental-action="delete" data-rental-id="${escapeAttribute(r.id)}">Delete Request</button>
      </div>
    </div>
  ` : `
    <div class="rental-card-actions" id="rental-actions-${escapeAttribute(r.id)}">
      <div class="rental-card-btn-row">
        ${editButton}
        <button class="rental-btn rental-btn-decline" data-rental-action="delete" data-rental-id="${escapeAttribute(r.id)}">Delete Request</button>
      </div>
    </div>
  `;

  return `
    <article class="rental-card" data-rental-id="${escapeAttribute(r.id)}" data-status="${escapeAttribute(status)}">

      <div class="rental-card-head">
        <span class="rental-card-type-badge">${escapeHtml(r.eventType || "Event")}</span>
        <span class="rental-card-status-pill" style="--status-color:${statusColor}">${escapeHtml(statusLabel)}</span>
      </div>

      <h3 class="rental-card-title">${escapeHtml(r.eventName || r.eventType || "Rental Request")}</h3>
      <p class="rental-card-contact-name">${escapeHtml(r.contactName || "")}</p>

      <div class="rental-card-divider"></div>

      <dl class="rental-card-grid">
        <div class="rental-card-field">
          <dt>Date</dt>
          <dd>${escapeHtml(eventDate)}</dd>
        </div>
        ${timeRange ? `
        <div class="rental-card-field">
          <dt>Time</dt>
          <dd>${escapeHtml(timeRange)}</dd>
        </div>` : ""}
        <div class="rental-card-field">
          <dt>Attendance</dt>
          <dd>${r.estimatedAttendance ? `${r.estimatedAttendance} guests` : "—"}</dd>
        </div>
        <div class="rental-card-field">
          <dt>Rental</dt>
          <dd>
            <span class="rental-card-pill">${escapeHtml(rentalTypeLabel)}</span>
          </dd>
        </div>
        <div class="rental-card-field">
          <dt>Est. Total</dt>
          <dd class="rental-card-total">${escapeHtml(totalDollars || "—")}</dd>
        </div>
        <div class="rental-card-field">
          <dt>Payment</dt>
          <dd>
            <span class="rental-card-pill" style="--status-color:${paymentTone}">${escapeHtml(paymentLabel)}</span>
          </dd>
        </div>
      </dl>

      ${addons.length ? `
      <div class="rental-card-addons">
        ${addons.map((a) => `<span class="rental-card-addon-chip">${escapeHtml(a)}</span>`).join("")}
      </div>` : ""}

      <div class="rental-card-divider"></div>

      <dl class="rental-card-contact">
        <div class="rental-card-contact-row">
          <dt>Phone</dt><dd><a href="tel:${escapeAttribute(r.contactPhone || "")}">${escapeHtml(r.contactPhone || "—")}</a></dd>
        </div>
        <div class="rental-card-contact-row">
          <dt>Email</dt><dd><a href="mailto:${escapeAttribute(r.contactEmail || "")}">${escapeHtml(r.contactEmail || "—")}</a></dd>
        </div>
        <div class="rental-card-contact-row">
          <dt>Address</dt><dd>${escapeHtml(r.contactAddress || "—")}</dd>
        </div>
      </dl>

      ${pendingRenterRequests.length ? renderRentalChangeRequestPanel(r, pendingRenterRequests) : ""}

      ${isConfirmed && !isCompletePaid ? renderRentalThermostatReviewPanel(r) : ""}

      ${r.adminNotes && !isCompletePaid ? `
      <div class="rental-card-notes">
        <span class="rental-card-notes-label">Admin Notes</span>
        <p class="rental-card-notes-text">${escapeHtml(r.adminNotes)}</p>
      </div>` : ""}

      <div class="rental-card-footer">
        <span class="rental-card-timestamp">Submitted ${formatShortDateTime(r.createdAt)}</span>
        ${r.reviewedAt ? `<span class="rental-card-timestamp">Reviewed ${formatShortDateTime(r.reviewedAt)}</span>` : ""}
      </div>

      ${actionsHtml}
    </article>
  `;
}

function normalizeRentalPaymentStatus(value) {
  const status = String(value || "").trim().toLowerCase();
  return ["unbilled", "unpaid", "paid", "waived"].includes(status) ? status : "unbilled";
}

function rentalPaymentStatusLabel(status) {
  const labels = {
    unbilled: "Unbilled",
    unpaid: "Unpaid",
    paid: "Paid",
    waived: "Waived"
  };
  return labels[normalizeRentalPaymentStatus(status)] || "Unbilled";
}

function effectiveRentalPaymentStatus(rental) {
  const storedStatus = normalizeRentalPaymentStatus(rental?.paymentStatus);
  if (storedStatus === "waived") return "waived";
  const items = rentalBillingLineItems(rental);
  if (!items.length) return storedStatus;
  return items.every(isBillingItemPaid) ? "paid" : "unpaid";
}

function rentalAttachedThermostatBillingTotal(rental) {
  const attached = Array.isArray(rental?.thermostatReview?.attached)
    ? rental.thermostatReview.attached
    : [];
  return attached.reduce((sum, record) => sum + Number(record.billingTotalCents || 0), 0);
}

function rentalAttachedThermostatRuntimeTotal(rental) {
  const attached = Array.isArray(rental?.thermostatReview?.attached)
    ? rental.thermostatReview.attached
    : [];
  return attached.reduce((sum, record) => sum + (durationMinutes(record.startAt, record.endAt) || 0), 0);
}

function rentalBillingLineItems(rental) {
  if (!rental?.id) return [];
  const review = rental.thermostatReview || {};
  const attachedHeaterIds = new Set(
    (Array.isArray(review.attached) ? review.attached : [])
      .map((record) => record.id)
      .filter(Boolean)
  );
  return billingLineItems.filter((item) => (
    item.rentalRequestId === rental.id
    || (item.heaterUseEntryId && attachedHeaterIds.has(item.heaterUseEntryId))
  ));
}

function rentalPricingValuesFromRequest(rental) {
  return {
    rentalType: rental?.rentalType,
    rentalHours: rental?.rentalHours,
    rentalAccessStart: rental?.eventStartTime,
    rentalAccessEnd: rental?.eventEndTime,
    isPrivateEvent: rental?.isPrivateEvent,
    specialAccessDiscount: rental?.specialAccessDiscount,
    addonCleaningMaintenance: inferRentalCleaningMaintenance(rental),
    addonTables: rental?.addonTables,
    addonChairs: rental?.addonChairs,
    addonTarp: rental?.addonTarp,
    addonHeater: rental?.addonHeater,
    addonAc: rental?.addonAc,
    addonEarlySetup: rental?.addonEarlySetup,
    addonEarlyDayRental: rental?.addonEarlyDayRental,
    addonLateCleanup: rental?.addonLateCleanup,
    addonLateDayRental: rental?.addonLateDayRental
  };
}

function rentalBillBreakdownRows(rental, rentalAmountCents, thermostatTotalCents, thermostatRuntimeMinutes) {
  const values = rentalPricingValuesFromRequest(rental);
  const rows = [];
  const isPrivateEvent = values.isPrivateEvent !== false;
  const accessHours = rentalHoursBetween(values.rentalAccessStart, values.rentalAccessEnd, values.rentalHours || 1);
  const baseCents = rentalBaseCents(values);
  const baseLabel = !isPrivateEvent
    ? `Non-private rental (${rentalBillableHoursLabel(accessHours)} @ $5/hr)`
    : values.rentalType === "hourly"
      ? `Hourly rental (${rentalHoursLabel(accessHours)} @ $10/hr)`
      : "All day rental";
  rows.push({ label: baseLabel, note: "Base rental charge", cents: baseCents });

  const addOnRows = [
    [values.addonCleaningMaintenance, "Standard maintenance fee", RENTAL_PRICE_CENTS.cleaningMaintenance],
    [values.addonTables, "Tables", RENTAL_PRICE_CENTS.tables],
    [values.addonChairs, "Chairs", RENTAL_PRICE_CENTS.chairs],
    [values.addonTarp, "Tarp", RENTAL_PRICE_CENTS.tarp],
    [values.addonHeater, "Heater add-on", RENTAL_PRICE_CENTS.heater, "Thermostat use is billed from attached runtime"],
    [values.addonAc, "AC add-on", RENTAL_PRICE_CENTS.ac, "AC use is billed from attached runtime"],
    [values.addonEarlySetup, "Early setup", RENTAL_PRICE_CENTS.earlySetup],
    [values.addonEarlyDayRental, "Extra day early", RENTAL_PRICE_CENTS.earlyDayRental],
    [values.addonLateCleanup, "Late cleanup", RENTAL_PRICE_CENTS.lateCleanup],
    [values.addonLateDayRental, "Extra day late", RENTAL_PRICE_CENTS.lateDayRental]
  ];

  addOnRows.forEach(([enabled, label, cents, note]) => {
    if (!enabled) return;
    rows.push({ label, note: note || "Selected option", cents });
  });

  const subtotalBeforeDiscount = rows.reduce((sum, row) => sum + Number(row.cents || 0), 0);
  let calculatedRentalCents = subtotalBeforeDiscount;
  if (values.specialAccessDiscount) {
    calculatedRentalCents = Math.round(subtotalBeforeDiscount * (1 - SPECIAL_ACCESS_RENTAL_DISCOUNT_RATE));
    rows.push({
      label: "Special Access discount",
      note: "20% off rental options",
      cents: calculatedRentalCents - subtotalBeforeDiscount
    });
  }

  const currentRentalAmount = Math.max(0, Number(rentalAmountCents || 0));
  const adjustmentCents = currentRentalAmount - calculatedRentalCents;
  if (adjustmentCents !== 0) {
    rows.push({
      label: "Current bill adjustment",
      note: "Difference between selected options and saved bill amount",
      cents: adjustmentCents
    });
  }

  if (Number(thermostatTotalCents || 0) > 0 || Number(thermostatRuntimeMinutes || 0) > 0) {
    rows.push({
      label: "Attached thermostat runtime",
      note: thermostatRuntimeMinutes ? formatBillingRuntime(thermostatRuntimeMinutes) : "Attached thermostat billing",
      cents: Number(thermostatTotalCents || 0)
    });
  }

  return rows;
}

function renderRentalBillBreakdown(rental, rentalAmountCents, thermostatTotalCents, thermostatRuntimeMinutes) {
  const rows = rentalBillBreakdownRows(rental, rentalAmountCents, thermostatTotalCents, thermostatRuntimeMinutes);
  const rentalTotal = Math.max(0, Number(rentalAmountCents || 0));
  const invoiceTotal = rentalTotal + Number(thermostatTotalCents || 0);
  return `
    <div class="rental-bill-breakdown" data-rental-bill-breakdown>
      <div class="rental-bill-breakdown-head">
        <strong>Bill Breakdown</strong>
        <span>Invoice total ${formatCurrency(invoiceTotal)}</span>
      </div>
      <ol>
        ${rows.map((row) => `
          <li>
            <span>
              <strong>${escapeHtml(row.label)}</strong>
              ${row.note ? `<small>${escapeHtml(row.note)}</small>` : ""}
            </span>
            <b>${formatCurrency(row.cents || 0)}</b>
          </li>
        `).join("")}
      </ol>
      <div class="rental-bill-breakdown-total">
        <span>Rental subtotal ${formatCurrency(rentalTotal)}</span>
        <strong>Total due ${formatCurrency(invoiceTotal)}</strong>
      </div>
    </div>
  `;
}

function rentalBillingReason(rental) {
  const booking = rental?.bookingNumber || rental?.id || "";
  const name = rental?.eventName || rental?.eventType || "Rental";
  const date = rental?.eventDate || "";
  return `Rental booking ${booking} - ${name}${date ? ` (${date})` : ""}`;
}

function openBillingCenterForRental(rentalId) {
  const linkedItem = billingLineItems.find((item) => item.rentalRequestId === rentalId);
  appState.masterLogsTab = "billing";
  appState.masterLogsBillingFilter = "all";
  appState.masterLogsBillingView = "accounts";
  appState.masterLogsBillingMonth = linkedItem
    ? (billingItemFacilityMonth(linkedItem) || currentFacilityMonthKey())
    : currentFacilityMonthKey();
  navigateTo("billingRecords");
}

function showRentalBillForm(rentalId, root) {
  const rental = rentalAllRequests.find((item) => item.id === rentalId);
  const actions = document.getElementById(`rental-actions-${rentalId}`);
  if (!rental || !actions) return;

  const linkedItem = billingLineItems.find((item) => item.rentalRequestId === rentalId);
  const amountValue = ((linkedItem?.amountCents ?? rental.estimatedTotalCents ?? 0) / 100).toFixed(2);
  const rentalAmountCents = Math.max(0, Math.round(Number(amountValue || 0) * 100));
  const reasonValue = linkedItem?.reason || rentalBillingReason(rental);
  const thermostatTotalCents = rentalAttachedThermostatBillingTotal(rental);
  const thermostatRuntimeMinutes = rentalAttachedThermostatRuntimeTotal(rental);
  const combinedTotalCents = rentalAmountCents + thermostatTotalCents;
  const rentalItems = rentalBillingLineItems(rental);
  const billingLocked = rentalItems.some((item) => item.stripeInvoiceId || isBillingItemPaid(item));
  const canFinalize = Boolean(rental.claimedMemberId) && !billingLocked;
  const rentalInvoiceLinks = stripeInvoiceLinksHtml(rentalItems.filter((item) => item.stripeInvoiceId));

  actions.innerHTML = `
    <div class="rental-card-notes rental-bill-review">
      <span class="rental-card-notes-label">${escapeHtml(billingLocked ? "Finalized Rental Charges" : canFinalize ? "Prepare Rental Bill" : "Account Required")}</span>
      ${!rental.claimedMemberId ? `<p class="rental-card-notes-text">Attach or claim this rental to an account before creating a bill.</p>` : ""}
      ${billingLocked ? '<p class="rental-card-notes-text">These charges are locked because invoicing or payment has started. Continue in the Billing Center.</p>' : ""}
      ${renderRentalBillBreakdown(rental, rentalAmountCents, thermostatTotalCents, thermostatRuntimeMinutes)}
      <div class="master-log-form">
        <label>
          <span>Reason</span>
          <input id="rentalBillReason-${escapeAttribute(rentalId)}" type="text" value="${escapeAttribute(reasonValue)}" ${canFinalize ? "" : "disabled"} />
        </label>
        <label>
          <span>Amount</span>
          <input id="rentalBillAmount-${escapeAttribute(rentalId)}" type="number" min="0" step="0.01" value="${escapeAttribute(amountValue)}" ${canFinalize ? "" : "disabled"} />
        </label>
        <label>
          <span>Attached Thermostat</span>
          <input type="text" value="${escapeAttribute(`${formatCurrency(thermostatTotalCents)}${thermostatRuntimeMinutes ? ` · ${formatBillingRuntime(thermostatRuntimeMinutes)}` : ""}`)}" disabled />
        </label>
        <label>
          <span>Invoice Total</span>
          <input id="rentalBillInvoiceTotal-${escapeAttribute(rentalId)}" type="text" value="${escapeAttribute(formatCurrency(combinedTotalCents))}" disabled />
        </label>
        <label>
          <span>Status</span>
          <input type="text" value="${escapeAttribute(rentalPaymentStatusLabel(effectiveRentalPaymentStatus(rental)))}" disabled />
        </label>
      </div>
      ${thermostatTotalCents ? `<p class="data-source-note">Attached thermostat runtime is included in the same account billing workflow.</p>` : ""}
      ${rentalInvoiceLinks ? `
        <p class="data-source-note">
          Stripe invoice: ${rentalInvoiceLinks}
        </p>
      ` : ""}
      <p class="data-source-note">This screen only prepares rental charges. Finalize them here, then send the invoice or record payment in the Billing Center.</p>
      <p id="rentalBillResult-${escapeAttribute(rentalId)}" class="member-edit-result"></p>
      <div class="rental-card-btn-row">
        <button class="rental-btn rental-btn-ghost" data-rental-bill-close type="button">Back</button>
        ${linkedItem ? `<button class="rental-btn rental-btn-confirm" data-rental-open-billing-center="${escapeAttribute(rentalId)}" type="button">Open Billing Center</button>` : ""}
        <button class="rental-btn rental-btn-confirm" data-rental-bill-submit="${escapeAttribute(rentalId)}" type="button" ${canFinalize ? "" : "disabled"}>${linkedItem ? "Save Final Bill" : "Finalize Bill"}</button>
      </div>
    </div>
  `;

  actions.querySelector("[data-rental-bill-close]")?.addEventListener("click", () => renderRentalPipeline(root));
  actions.querySelector(`#rentalBillAmount-${CSS.escape(rentalId)}`)?.addEventListener("input", (event) => {
    const nextAmountCents = Math.max(0, Math.round(Number(event.currentTarget?.value || 0) * 100));
    const totalField = actions.querySelector(`#rentalBillInvoiceTotal-${CSS.escape(rentalId)}`);
    if (totalField) totalField.value = formatCurrency(nextAmountCents + thermostatTotalCents);
    const breakdown = actions.querySelector("[data-rental-bill-breakdown]");
    if (breakdown) {
      breakdown.outerHTML = renderRentalBillBreakdown(rental, nextAmountCents, thermostatTotalCents, thermostatRuntimeMinutes);
    }
  });
  actions.querySelector("[data-rental-bill-submit]")?.addEventListener("click", (event) => {
    submitRentalBill(rentalId, event.currentTarget, root);
  });
  actions.querySelector("[data-rental-open-billing-center]")?.addEventListener("click", () => {
    openBillingCenterForRental(rentalId);
  });
}

async function submitRentalBill(rentalId, button, root) {
  const rental = rentalAllRequests.find((item) => item.id === rentalId);
  if (!rental) return;
  const amountInput = document.getElementById(`rentalBillAmount-${rentalId}`);
  const reasonInput = document.getElementById(`rentalBillReason-${rentalId}`);
  const result = document.getElementById(`rentalBillResult-${rentalId}`);
  const amountCents = Math.round(Number(amountInput?.value || 0) * 100);
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    if (result) result.textContent = "Enter an amount greater than zero.";
    return;
  }

  if (button) button.disabled = true;
  if (result) result.textContent = "Finalizing bill...";
  try {
    const body = await sendRentalBillingAction({
      id: rentalId,
      billingAction: "finalize",
      accountMemberId: rental.claimedMemberId,
      amountCents,
      reason: reasonInput?.value || rentalBillingReason(rental)
    });
    await afterRentalBillingAction(body, root);
  } catch (error) {
    if (result) result.textContent = error.message || "Could not finalize bill.";
    if (button) button.disabled = false;
  }
}

async function sendRentalBillingAction(payload) {
  const token = currentAuthSession?.access_token || "";
  if (!token) throw new Error("Please sign in again before updating billing.");
  const res = await appApiFetch("/api/rental-reviews", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) throw new Error(body.error || "Could not update rental bill.");
  return body;
}

async function afterRentalBillingAction(body, root) {
  if (body.request?.id) {
    const index = rentalAllRequests.findIndex((item) => item.id === body.request.id);
    if (index >= 0) rentalAllRequests[index] = body.request;
  }
  await refreshBillingLineItems();
  renderRentalPipeline(root);
}

function renderRentalThermostatReviewPanel(rental) {
  const review = rental?.thermostatReview || {};
  const attached = Array.isArray(review.attached) ? review.attached : [];
  const suggestions = Array.isArray(review.suggestions) ? review.suggestions : [];
  const addonLabels = [];
  if (rental?.addonHeater) addonLabels.push("Heat");
  if (rental?.addonAc) addonLabels.push("AC");
  const hasAddon = addonLabels.length > 0 || Boolean(review.hasThermostatAddon);

  if (!attached.length && !suggestions.length && !hasAddon) return "";

  return `
    <div class="rental-card-notes rental-thermostat-review">
      <span class="rental-card-notes-label">Thermostat Review</span>
      ${attached.length ? `
        <div class="rental-card-notes-text">
          <strong>Attached thermostat use</strong>
          ${attached.map((record) => renderRentalThermostatRecordRow(rental.id, record, "attached")).join("")}
        </div>
      ` : ""}
      ${suggestions.length ? `
        <div class="rental-card-notes-text">
          <strong>Possible thermostat use for this rental</strong>
          ${suggestions.map((record) => renderRentalThermostatRecordRow(rental.id, record, "suggestion")).join("")}
        </div>
      ` : ""}
      ${!attached.length && !suggestions.length && hasAddon ? `
        <p class="rental-card-notes-text">${escapeHtml(`${addonLabels.join(" and ") || "Thermostat"} selected. Matching same-day thermostat records will appear here if created.`)}</p>
      ` : ""}
    </div>
  `;
}

function renderRentalThermostatRecordRow(rentalId, record, mode) {
  const runtimeMinutes = durationMinutes(record.startAt, record.endAt);
  const runtimeLabel = runtimeMinutes !== null
    ? formatBillingRuntime(runtimeMinutes)
    : "Active or incomplete";
  const billText = Number(record.billingTotalCents || 0) > 0
    ? formatCurrency(record.billingTotalCents)
    : "No bill yet";
  const statusLabel = record.paid ? "Paid" : "Open";
  const matchLabel = record.matchesAddon && mode === "suggestion" ? " · Matches rental add-on" : "";
  return `
    <div class="rental-change-request-card rental-thermostat-row">
      <div>
        <strong>${escapeHtml(record.systemLabel || thermostatSystemLabel(record.systemType))} · ${escapeHtml(runtimeLabel)} · ${escapeHtml(billText)}</strong>
        <small>${escapeHtml(statusLabel)}${escapeHtml(matchLabel)}</small>
      </div>
      ${mode === "suggestion" ? `
        <div class="rental-card-btn-row">
          <button class="rental-btn rental-btn-confirm" type="button" data-rental-thermostat-action="attach" data-rental-id="${escapeAttribute(rentalId)}" data-heater-use-entry-id="${escapeAttribute(record.id)}">Attach</button>
          <button class="rental-btn rental-btn-ghost" type="button" data-rental-thermostat-action="ignore" data-rental-id="${escapeAttribute(rentalId)}" data-heater-use-entry-id="${escapeAttribute(record.id)}">Ignore</button>
        </div>
      ` : ""}
    </div>
  `;
}

async function submitRentalThermostatAction(button, root) {
  const rentalId = String(button.dataset.rentalId || "").trim();
  const heaterUseEntryId = String(button.dataset.heaterUseEntryId || "").trim();
  const thermostatAction = String(button.dataset.rentalThermostatAction || "").trim();
  if (!rentalId || !heaterUseEntryId || !["attach", "ignore"].includes(thermostatAction)) return;

  button.disabled = true;
  try {
    const token = currentAuthSession?.access_token || "";
    if (!token) throw new Error("Please sign in again before updating thermostat review.");
    const res = await appApiFetch("/api/rental-reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        id: rentalId,
        thermostatAction,
        heaterUseEntryId
      })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.success === false) throw new Error(body.error || "Could not update thermostat review.");
    if (body.request?.id) {
      const index = rentalAllRequests.findIndex((item) => item.id === body.request.id);
      if (index >= 0) rentalAllRequests[index] = body.request;
    }
    renderRentalPipeline(root);
  } catch (error) {
    showAppNotice(error.message || "Could not update thermostat review.");
    button.disabled = false;
  }
}

function renderRentalChangeRequestPanel(rental, requests) {
  return `
    <div class="rental-card-notes rental-change-request-panel">
      <span class="rental-card-notes-label">Renter Requests</span>
      ${requests.map((request) => `
        <article class="rental-change-request-card">
          <div>
            <strong>${escapeHtml(request.requestType === "cancel" ? "Cancellation request" : "Change request")}</strong>
            ${renderRentalChangeRequestDetails(request)}
            <small>${escapeHtml(formatShortDateTime(request.createdAt))}</small>
          </div>
          <div class="rental-card-btn-row">
            <button class="rental-btn rental-btn-confirm" type="button" data-rental-change-review="approve" data-rental-change-id="${escapeAttribute(request.id)}" data-rental-id="${escapeAttribute(rental.id)}">Approve</button>
            <button class="rental-btn rental-btn-decline" type="button" data-rental-change-review="reject" data-rental-change-id="${escapeAttribute(request.id)}" data-rental-id="${escapeAttribute(rental.id)}">Reject</button>
          </div>
        </article>
      `).join("")}
    </div>
  `;
}

function renderRentalChangeRequestDetails(request) {
  const payload = request?.requestedPayload || {};
  if (request?.requestType === "cancel") {
    return `<p class="rental-card-notes-text">${escapeHtml(payload.message || "Renter requested cancellation.")}</p>`;
  }
  const rows = [];
  const hasField = (key) => Object.prototype.hasOwnProperty.call(payload, key);
  const addRow = (label, value) => {
    if (value === undefined || value === null || String(value).trim() === "") return;
    rows.push(`
      <div class="rental-change-request-row">
        <dt>${escapeHtml(label)}</dt>
        <dd>${escapeHtml(value)}</dd>
      </div>
    `);
  };

  addRow("Contact", payload.contact_name);
  addRow("Phone", payload.contact_phone);
  addRow("Email", payload.contact_email);
  addRow("Address", payload.contact_address);
  addRow("Event Name", payload.event_name);
  addRow("Event Type", payload.event_type);
  addRow("Date", payload.event_date);
  if (payload.event_start_time || payload.event_end_time) {
    addRow("Rental Access", `${payload.event_start_time || "?"} - ${payload.event_end_time || "?"}`);
  }
  if (payload.public_event_start_time || payload.public_event_end_time) {
    addRow("Public Event Time", `${payload.public_event_start_time || "?"} - ${payload.public_event_end_time || "?"}`);
  }
  addRow("Attendance", payload.estimated_attendance);
  if (hasField("food_or_drinks")) addRow("Food or Drinks", payload.food_or_drinks ? "Yes" : "No");
  addRow("Alcohol", payload.alcohol);
  if (hasField("is_private_event")) addRow("Private Event", payload.is_private_event ? "Yes" : "No");
  if (payload.rental_type) {
    const rentalType = payload.rental_type === "hourly" ? "By the Hour" : "All Day";
    addRow("Rental Type", payload.rental_type === "hourly" && payload.rental_hours
      ? `${rentalType} (${payload.rental_hours} hrs)`
      : rentalType);
  }
  const addonFields = [
    ["addon_cleaning_maintenance", "Standard Maintenance Fee"],
    ["addon_tables", "Tables"],
    ["addon_chairs", "Chairs"],
    ["addon_tarp", "Tarp"],
    ["addon_heater", "Heater"],
    ["addon_ac", "AC ($2/hr)"],
    ["addon_early_setup", "Early Setup"],
    ["addon_early_day_rental", "Extra Day (Early)"],
    ["addon_late_cleanup", "Late Cleanup"],
    ["addon_late_day_rental", "Extra Day (Late)"]
  ];
  if (addonFields.some(([key]) => hasField(key))) {
    const selectedAddons = addonFields
      .filter(([key]) => payload[key])
      .map(([, label]) => label);
    addRow("Add-ons", selectedAddons.length ? selectedAddons.join(", ") : "None");
  }
  addRow("Message", payload.adminNotes);

  if (!rows.length) {
    return `<p class="rental-card-notes-text">Renter requested booking changes.</p>`;
  }
  return `<dl class="rental-change-request-details">${rows.join("")}</dl>`;
}

async function reviewRentalChangeRequest(button, root) {
  const changeRequestId = String(button.dataset.rentalChangeId || "").trim();
  const action = String(button.dataset.rentalChangeReview || "").trim();
  if (!changeRequestId || !["approve", "reject"].includes(action)) return;
  const reviewNotes = window.prompt(action === "approve"
    ? "Optional approval notes for this renter request:"
    : "Optional rejection reason for this renter request:"
  ) || "";
  button.disabled = true;
  button.textContent = action === "approve" ? "Approving..." : "Rejecting...";
  try {
    const token = currentAuthSession?.access_token || "";
    if (!token) throw new Error("Please sign in again before reviewing.");
    const res = await appApiFetch("/api/rental-reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ changeRequestId, action, reviewNotes })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.success === false) throw new Error(body.error || "Could not review renter request.");

    rentalAutomationNotice = Array.isArray(body.automationWarnings) && body.automationWarnings.length
      ? `Saved, but automation needs attention: ${body.automationWarnings.join(", ")}. Check Vercel logs for details.`
      : "";
    if (body.request?.id) {
      const index = rentalAllRequests.findIndex((item) => item.id === body.request.id);
      if (index >= 0) rentalAllRequests[index] = body.request;
    }
    renderRentalPipeline(root);
  } catch (error) {
    rentalAutomationNotice = error.message || "Could not review renter request.";
    renderRentalPipeline(root);
  }
}

function openRentalNotifyDialog(rentalId) {
  const rental = rentalAllRequests.find((item) => item.id === rentalId);
  if (!rental) {
    showAppNotice("Rental request not found.");
    return;
  }

  const existing = document.querySelector(".rental-notify-overlay");
  if (existing) existing.remove();

  const defaults = rentalNotifyDefaults(rental);
  const scheduleOptions = rentalNotifyScheduleOptions(rental);
  const overlay = document.createElement("div");
  overlay.className = "communication-preview-overlay rental-notify-overlay";
  overlay.innerHTML = `
    <section class="communication-preview-dialog automation-confirm-dialog rental-notify-dialog" role="dialog" aria-modal="true" aria-label="Notify members of this event">
      <header>
        <div>
          <p class="eyebrow">Rental Notification</p>
          <h3>Notify members of this event</h3>
        </div>
      </header>

      <div class="communication-preview-meta">
        <span><strong>Rental</strong>${escapeHtml(rental.eventName || rental.eventType || "Rental")}</span>
        <span><strong>Date</strong>${escapeHtml(defaults.dateLabel)}</span>
      </div>

      <label class="cal-field-label">Title
        <input id="rentalNotifyTitle" class="rorc-input" type="text" value="${escapeAttribute(defaults.title)}" />
      </label>

      <div class="segmented-field">
        <span>Delivery Channels</span>
        <div class="segmented-control" data-multi-select="true">
          <button id="rentalNotifyText" class="segment" type="button" aria-pressed="false">Text</button>
          <button id="rentalNotifyEmail" class="segment is-selected" type="button" aria-pressed="true">Email</button>
          <button id="rentalNotifyInApp" class="segment is-selected" type="button" aria-pressed="true">In-App</button>
        </div>
      </div>

      <label class="cal-field-label">To Members
        <input id="rentalNotifyMembers" class="member-picker-value" type="hidden" />
        <button
          id="rentalNotifyMembersPicker"
          class="member-picker-button multi-member-picker-button"
          data-member-multi-picker="rentalNotifyMembers"
          data-member-picker-source="memberSignIn"
          data-member-picker-placeholder="Select members"
          data-member-picker-title="Notify Members"
          type="button"
        >
          <span class="member-picker-selected">
            <span class="member-picker-placeholder">Select members</span>
          </span>
          <span class="member-picker-plus" aria-hidden="true">+</span>
        </button>
      </label>
      <div class="rental-card-btn-row">
        <button id="rentalNotifySelectAll" class="rental-btn rental-btn-ghost" type="button">Select All Members</button>
        <button id="rentalNotifyClearMembers" class="rental-btn rental-btn-ghost" type="button">Clear</button>
      </div>
      <p id="rentalNotifyRecipientSummary" class="auth-message">No members selected.</p>

      <fieldset class="cal-recurring-ends">
        <legend>Send Timing (Pacific)</legend>
        ${scheduleOptions.map((option) => `
          <label>
            <input type="radio" name="rentalNotifyTiming" value="${escapeAttribute(option.key)}" data-send-at="${escapeAttribute(option.value || "")}" ${option.checked ? "checked" : ""} ${option.disabled ? "disabled" : ""} />
            ${escapeHtml(option.label)}
          </label>
        `).join("")}
        <input id="rentalNotifyCustomAt" class="rorc-input" type="datetime-local" value="${escapeAttribute(defaults.customLocal)}" disabled />
      </fieldset>

      <label class="cal-field-label">Message
        <textarea id="rentalNotifyMessage" class="rorc-input" rows="7">${escapeHtml(defaults.message)}</textarea>
      </label>

      <button class="admin-message-more rental-notify-preview-toggle" type="button">More Info</button>
      <div class="automation-preview-panel rental-notify-preview-panel" hidden>
        <iframe class="communication-preview-frame" title="Member message preview"></iframe>
        <details class="communication-preview-text">
          <summary>Plain text version</summary>
          <pre id="rentalNotifyPlainPreview"></pre>
        </details>
      </div>

      <label class="automation-confirm-checkbox">
        <input id="rentalNotifyConfirm" type="checkbox" />
        <span>Yes, send or schedule this member notification.</span>
      </label>

      <p id="rentalNotifyResult" class="auth-message" aria-live="polite"></p>

      <footer class="communication-preview-actions">
        <button class="communication-preview-cancel" type="button">Cancel</button>
        <button id="rentalNotifySubmit" class="communication-preview-confirm" type="button" disabled>Send / Schedule</button>
      </footer>
    </section>
  `;

  document.body.appendChild(overlay);

  const close = () => {
    overlay.remove();
    document.removeEventListener("keydown", onKeydown);
  };
  const onKeydown = (event) => {
    if (event.key === "Escape") close();
  };

  let includeText = false;
  let includeEmail = true;
  let includeInApp = true;
  const textToggle = overlay.querySelector("#rentalNotifyText");
  const emailToggle = overlay.querySelector("#rentalNotifyEmail");
  const inAppToggle = overlay.querySelector("#rentalNotifyInApp");
  const confirm = overlay.querySelector("#rentalNotifyConfirm");
  const submit = overlay.querySelector("#rentalNotifySubmit");
  const customAt = overlay.querySelector("#rentalNotifyCustomAt");

  const renderChannels = () => {
    [
      [textToggle, includeText],
      [emailToggle, includeEmail],
      [inAppToggle, includeInApp]
    ].forEach(([button, active]) => {
      button?.classList.toggle("is-selected", active);
      button?.setAttribute("aria-pressed", String(active));
    });
    updateRentalNotifyPreview(overlay);
  };

  textToggle?.addEventListener("click", () => { includeText = !includeText; renderChannels(); });
  emailToggle?.addEventListener("click", () => { includeEmail = !includeEmail; renderChannels(); });
  inAppToggle?.addEventListener("click", () => { includeInApp = !includeInApp; renderChannels(); });

  confirm?.addEventListener("change", () => {
    if (submit) submit.disabled = !confirm.checked;
  });
  overlay.querySelector(".communication-preview-cancel")?.addEventListener("click", close);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  overlay.querySelector(".rental-notify-dialog")?.addEventListener("click", (event) => {
    event.stopPropagation();
  });
  document.addEventListener("keydown", onKeydown);

  const picker = overlay.querySelector("#rentalNotifyMembersPicker");
  picker?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    openMultiMemberPicker(picker);
  });
  overlay.querySelector("#rentalNotifyMembers")?.addEventListener("change", () => setRentalNotifyRecipientSummary(overlay));
  setMultiMemberPickerValue("rentalNotifyMembers", []);

  overlay.querySelector("#rentalNotifySelectAll")?.addEventListener("click", () => {
    setMultiMemberPickerValue("rentalNotifyMembers", rentalNotifyEligibleMemberIds());
    setRentalNotifyRecipientSummary(overlay);
  });
  overlay.querySelector("#rentalNotifyClearMembers")?.addEventListener("click", () => {
    setMultiMemberPickerValue("rentalNotifyMembers", []);
    setRentalNotifyRecipientSummary(overlay);
  });

  overlay.querySelectorAll('input[name="rentalNotifyTiming"]').forEach((input) => {
    input.addEventListener("change", () => {
      if (customAt) customAt.disabled = input.value !== "custom";
    });
  });
  customAt?.addEventListener("input", () => updateRentalNotifyPreview(overlay));
  overlay.querySelector("#rentalNotifyTitle")?.addEventListener("input", () => updateRentalNotifyPreview(overlay));
  overlay.querySelector("#rentalNotifyMessage")?.addEventListener("input", () => updateRentalNotifyPreview(overlay));

  overlay.querySelector(".rental-notify-preview-toggle")?.addEventListener("click", (event) => {
    const panel = overlay.querySelector(".rental-notify-preview-panel");
    if (!panel) return;
    const nextHidden = !panel.hidden;
    panel.hidden = nextHidden;
    event.currentTarget.textContent = nextHidden ? "More Info" : "Hide Info";
    updateRentalNotifyPreview(overlay);
  });

  submit?.addEventListener("click", async () => {
    const title = String(overlay.querySelector("#rentalNotifyTitle")?.value || "").trim();
    const message = String(overlay.querySelector("#rentalNotifyMessage")?.value || "").trim();
    const memberIds = selectedMemberIdsFromInput(overlay.querySelector("#rentalNotifyMembers"));
    const timing = selectedRentalNotifyTiming(overlay);

    if (!title) {
      setRentalNotifyResult(overlay, "Title is required.", "error");
      return;
    }
    if (!message) {
      setRentalNotifyResult(overlay, "Message is required.", "error");
      return;
    }
    if (!memberIds.length) {
      setRentalNotifyResult(overlay, "Select at least one member.", "error");
      return;
    }
    if (!includeText && !includeEmail && !includeInApp) {
      setRentalNotifyResult(overlay, "Select at least one delivery channel.", "error");
      return;
    }

    submit.disabled = true;
    setRentalNotifyResult(overlay, timing.isFuture ? "Scheduling..." : "Sending...");

    try {
      const response = await sendMemberMessage({
        title,
        message,
        memberIds,
        channels: {
          text: includeText,
          email: includeEmail,
          inApp: includeInApp
        },
        sendAt: timing.sendAt,
        scheduleLabel: timing.label,
        source: "rental",
        rentalRequestId: rental.id
      });

      addNotificationDispatchRecord({
        title,
        message,
        includeText,
        includeEmail,
        includeInApp,
        selectedCount: memberIds.length,
        sentTextCount: response.sentTextCount || 0,
        sentEmailCount: response.sentEmailCount || 0,
        sentInAppCount: response.sentInAppCount || 0,
        warnings: response.warnings || [],
        historyRecord: response.historyRecord || null
      });
      try {
        await refreshMessageHistory();
      } catch (historyError) {
        console.warn("Could not refresh message history.", historyError);
      }

      setRentalNotifyResult(overlay, response.scheduled
        ? `Scheduled for ${formatFacilityShortDateTime(response.scheduledFor)}.`
        : `Sent. Texts: ${response.sentTextCount || 0}, Emails: ${response.sentEmailCount || 0}, In-App: ${response.sentInAppCount || 0}.`,
        "success");
      window.setTimeout(close, 900);
    } catch (error) {
      setRentalNotifyResult(overlay, error.message || "Could not send message.", "error");
      submit.disabled = false;
    }
  });

  renderChannels();
  setRentalNotifyRecipientSummary(overlay);
  updateRentalNotifyPreview(overlay);
}

function rentalNotifyEligibleMemberIds() {
  return memberPickerOptions("memberSignIn")
    .filter((member) => !["Kiosk Account", "RESTRICTED ACCOUNT", "Account Past Due NO ACCESS ALLOWED"].includes(canonicalAccountType(member.accountType)))
    .map((member) => member.id)
    .filter(Boolean);
}

function rentalNotifyDefaults(rental) {
  const eventName = rental.eventName || rental.eventType || "RORC event";
  const dateLabel = rental.eventDate
    ? new Date(`${rental.eventDate}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    : "Date TBD";
  const publicTime = rental.publicEventStartTime && rental.publicEventEndTime
    ? `${formatRentalNotifyTime(rental.publicEventStartTime)} - ${formatRentalNotifyTime(rental.publicEventEndTime)}`
    : rental.eventStartTime && rental.eventEndTime
      ? `${formatRentalNotifyTime(rental.eventStartTime)} - ${formatRentalNotifyTime(rental.eventEndTime)}`
      : "";
  const timeSentence = publicTime ? ` from ${publicTime}` : "";
  const message = [
    `RORC notice: ${eventName} is scheduled for ${dateLabel}${timeSentence}.`,
    "The gym may be unavailable during this rental. Please check the calendar before visiting."
  ].join("\n\n");
  const eventDateTime = rentalNotifyEventDateTime(rental);
  const customLocal = eventDateTime ? toFacilityDatetimeLocalValue(eventDateTime.toISOString()) : toFacilityDatetimeLocalValue(new Date().toISOString());

  return {
    title: `RORC Event Notice: ${eventName}`,
    message,
    dateLabel,
    customLocal
  };
}

function formatRentalNotifyTime(value) {
  const normalized = normalizeTimeFieldValue(value);
  if (!normalized) return "";
  const [hourValue, minuteValue = "00"] = normalized.split(":");
  const hour = Number(hourValue);
  if (!Number.isFinite(hour)) return normalized;
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minuteValue.padStart(2, "0")} ${suffix}`;
}

function rentalNotifyEventDateTime(rental) {
  const date = String(rental?.eventDate || "").slice(0, 10);
  if (!date) return null;
  const time = normalizeTimeFieldValue(rental?.publicEventStartTime || rental?.eventStartTime || "09:00") || "09:00";
  const iso = facilityWallTimeToIso(date, time);
  const value = iso ? new Date(iso) : new Date(`${date}T${time}:00`);
  return Number.isNaN(value.getTime()) ? null : value;
}

function rentalNotifyScheduleOptions(rental) {
  const eventDateTime = rentalNotifyEventDateTime(rental);
  const now = new Date();
  const options = [
    { key: "now", label: "Send now", value: new Date().toISOString(), checked: true }
  ];

  if (eventDateTime) {
    [
      ["week", "Schedule 1 week before event", 7],
      ["day", "Schedule 1 day before event", 1]
    ].forEach(([key, label, days]) => {
      const sendAt = new Date(eventDateTime.getTime() - (days * 24 * 60 * 60 * 1000));
      const disabled = sendAt.getTime() <= now.getTime() + 60000;
      options.push({
        key,
        label: disabled ? `${label} (past)` : `${label}: ${formatFacilityShortDateTime(sendAt.toISOString())}`,
        value: sendAt.toISOString(),
        disabled
      });
    });
  }

  options.push({
    key: "custom",
    label: "Custom time",
    value: "",
    disabled: false
  });

  return options;
}

function selectedRentalNotifyTiming(overlay) {
  const selected = overlay.querySelector('input[name="rentalNotifyTiming"]:checked');
  const key = selected?.value || "now";
  if (key === "custom") {
    const localValue = String(overlay.querySelector("#rentalNotifyCustomAt")?.value || "").trim();
    const iso = fromFacilityDatetimeLocalValue(localValue) || new Date().toISOString();
    return {
      sendAt: iso,
      isFuture: new Date(iso).getTime() > Date.now() + 60000,
      label: "Custom time"
    };
  }
  const sendAt = selected?.dataset.sendAt || new Date().toISOString();
  return {
    sendAt,
    isFuture: new Date(sendAt).getTime() > Date.now() + 60000,
    label: selected?.parentElement?.textContent?.trim() || "Send now"
  };
}

function setRentalNotifyRecipientSummary(overlay) {
  const summary = overlay.querySelector("#rentalNotifyRecipientSummary");
  const selectedMembers = selectedMemberIdsFromInput(overlay.querySelector("#rentalNotifyMembers"))
    .map((id) => findMember(id))
    .filter(Boolean);

  if (!summary) return;
  if (!selectedMembers.length) {
    summary.textContent = "No members selected.";
    return;
  }

  const phones = new Set(selectedMembers.map((member) => String(member.phoneNumber || "").trim()).filter(Boolean));
  const emails = new Set(selectedMembers.map((member) => String(member.emailAddress || "").trim().toLowerCase()).filter(Boolean));
  summary.textContent = `${selectedMembers.length} members selected · ${phones.size} phone numbers · ${emails.size} emails`;
}

function setRentalNotifyResult(overlay, message, tone = "default") {
  const result = overlay.querySelector("#rentalNotifyResult");
  if (!result) return;
  result.textContent = message;
  result.classList.toggle("is-error", tone === "error");
  result.classList.toggle("is-success", tone === "success");
}

function updateRentalNotifyPreview(overlay) {
  const title = String(overlay.querySelector("#rentalNotifyTitle")?.value || "").trim() || "RORC Event Notice";
  const message = String(overlay.querySelector("#rentalNotifyMessage")?.value || "").trim();
  const html = `
    <div style="font-family:Arial,sans-serif;background:#111;color:#f5f5f5;padding:28px;line-height:1.55;text-align:center;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#1b1b1b;border:1px solid #333;border-radius:14px;overflow:hidden;text-align:center;">
        <tr><td style="padding:28px 28px 16px;border-bottom:1px solid #333;text-align:center;"><h2 style="margin:0;color:#fff;font-size:32px;line-height:1.15;text-align:center;">${escapeHtml(title)}</h2></td></tr>
        <tr><td style="padding:20px 28px;text-align:center;"><p style="margin:0;color:#d1d5db;line-height:1.65;font-size:16px;text-align:center;">${escapeHtml(message).replaceAll("\n", "<br />")}</p></td></tr>
      </table>
    </div>
  `;
  const frame = overlay.querySelector(".communication-preview-frame");
  if (frame) frame.srcdoc = html;
  const plain = overlay.querySelector("#rentalNotifyPlainPreview");
  if (plain) plain.textContent = `${title}\n\n${message}`;
}

function showRentalEditForm(id, root) {
  const rental = rentalAllRequests.find((item) => item.id === id);
  const actionsEl = root.querySelector(`#rental-actions-${id}`);
  if (!rental || !actionsEl) return;

  actionsEl.innerHTML = buildRentalEditForm(rental);
  setRentalEditHoursState(root, id);
  syncRentalEditPublicEventState(root, id);
  bindRentalEditCalculations(root, id);

  root.querySelector(`#rental-edit-type-${id}`)?.addEventListener("change", () => {
    setRentalEditHoursState(root, id);
  });
  root.querySelector(`#rental-edit-public-toggle-${id}`)?.addEventListener("click", () => {
    const toggle = root.querySelector(`#rental-edit-public-toggle-${id}`);
    if (!toggle) return;
    const activate = toggle.dataset.publicActive !== "true";
    toggle.dataset.publicActive = activate ? "true" : "false";
    if (activate) {
      const publicStart = root.querySelector(`#rental-edit-public-start-${id}`);
      const publicEnd = root.querySelector(`#rental-edit-public-end-${id}`);
      if (publicStart && !publicStart.value) {
        publicStart.value = root.querySelector(`#rental-edit-start-${id}`)?.value || "";
      }
      if (publicEnd && !publicEnd.value) {
        publicEnd.value = root.querySelector(`#rental-edit-end-${id}`)?.value || "";
      }
    }
    syncRentalEditPublicEventState(root, id);
  });
  root.querySelector(`#rental-edit-cancel-${id}`)?.addEventListener("click", () => renderRentalPipeline(root));
  root.querySelector(`#rental-edit-save-${id}`)?.addEventListener("click", () => submitRentalEdit(id, root));
}

function buildRentalEditForm(r) {
  const id = escapeAttribute(r.id);
  const scheduleNote = r.rentalStatus === "confirmed"
    ? "Saving updates this rental and its linked calendar event."
    : "Saving updates this rental record.";
  const hasCleaningMaintenance = inferRentalCleaningMaintenance(r);
  const alcoholValue = r.alcohol === "Yes" ? "Yes" : "No";
  const totalDollars = String(Number((calculateRentalTotalCents({
    rentalType: r.rentalType,
    rentalHours: r.rentalHours,
    rentalAccessStart: r.eventStartTime,
    rentalAccessEnd: r.eventEndTime,
    isPrivateEvent: r.isPrivateEvent,
    specialAccessDiscount: r.specialAccessDiscount,
    addonCleaningMaintenance: hasCleaningMaintenance,
    addonTables: r.addonTables,
    addonChairs: r.addonChairs,
    addonTarp: r.addonTarp,
    addonHeater: r.addonHeater,
    addonAc: r.addonAc,
    addonEarlySetup: r.addonEarlySetup,
    addonEarlyDayRental: r.addonEarlyDayRental,
    addonLateCleanup: r.addonLateCleanup,
    addonLateDayRental: r.addonLateDayRental
  }) / 100).toFixed(2)));
  const hasLinkedCalendarEvent = Boolean(r.linkedCalendarEventId);
  const publicEventActive = hasLinkedCalendarEvent
    ? Boolean(r.calendarIsPublic)
    : Boolean(r.calendarIsPublic || (r.publicEventStartTime && r.publicEventEndTime));

  return `
    <div class="rental-action-form rental-edit-form">
      <div class="rental-edit-grid">
        <label class="rental-edit-field">Event Name
          <input id="rental-edit-event-name-${id}" class="rental-edit-input" type="text" value="${escapeAttribute(r.eventName || "")}" />
        </label>
        <label class="rental-edit-field">Rental Category
          <select id="rental-edit-event-type-${id}" class="rental-edit-input">
            ${renderRentalCategoryOptions(r.eventType)}
          </select>
        </label>
        <label class="rental-edit-field">Date
          <input id="rental-edit-date-${id}" class="rental-edit-input" type="date" value="${escapeAttribute(r.eventDate || "")}" />
        </label>
        <label class="rental-edit-field">Rental Access Start
          <input id="rental-edit-start-${id}" class="rental-edit-input" type="time" value="${escapeAttribute(rentalTimeInputValue(r.eventStartTime || "07:00"))}" />
        </label>
        <label class="rental-edit-field">Rental Access End
          <input id="rental-edit-end-${id}" class="rental-edit-input" type="time" value="${escapeAttribute(rentalTimeInputValue(r.eventEndTime || "21:00"))}" />
        </label>
        <div class="rental-edit-public-panel rental-edit-field-wide">
          <button id="rental-edit-public-toggle-${id}" class="rental-btn rental-btn-public" type="button" data-public-active="${publicEventActive ? "true" : "false"}"></button>
          <span id="rental-edit-public-help-${id}" class="rental-edit-public-help"></span>
        </div>
        <label class="rental-edit-field">Public Event Start
          <input id="rental-edit-public-start-${id}" class="rental-edit-input" type="time" value="${escapeAttribute(rentalTimeInputValue(r.publicEventStartTime || ""))}" />
        </label>
        <label class="rental-edit-field">Public Event End
          <input id="rental-edit-public-end-${id}" class="rental-edit-input" type="time" value="${escapeAttribute(rentalTimeInputValue(r.publicEventEndTime || ""))}" />
        </label>
        <label class="rental-edit-field">Contact Name
          <input id="rental-edit-contact-name-${id}" class="rental-edit-input" type="text" value="${escapeAttribute(r.contactName || "")}" />
        </label>
        <label class="rental-edit-field">Phone
          <input id="rental-edit-phone-${id}" class="rental-edit-input" type="tel" value="${escapeAttribute(r.contactPhone || "")}" />
        </label>
        <label class="rental-edit-field">Email
          <input id="rental-edit-email-${id}" class="rental-edit-input" type="email" value="${escapeAttribute(r.contactEmail || "")}" />
        </label>
        <label class="rental-edit-field rental-edit-field-wide">Mailing Address
          <input id="rental-edit-address-${id}" class="rental-edit-input" type="text" value="${escapeAttribute(r.contactAddress || "")}" />
        </label>
        <label class="rental-edit-field">Attendance
          <input id="rental-edit-attendance-${id}" class="rental-edit-input" type="number" min="1" inputmode="numeric" value="${escapeAttribute(r.estimatedAttendance || 1)}" />
        </label>
        <label class="rental-edit-field">Food or Drinks
          <select id="rental-edit-food-${id}" class="rental-edit-input">
            <option value="false"${r.foodOrDrinks ? "" : " selected"}>No</option>
            <option value="true"${r.foodOrDrinks ? " selected" : ""}>Yes</option>
          </select>
        </label>
        <label class="rental-edit-field">Private Event
          <select id="rental-edit-private-${id}" class="rental-edit-input">
            <option value="true"${r.isPrivateEvent === false ? "" : " selected"}>Yes - private rate</option>
            <option value="false"${r.isPrivateEvent === false ? " selected" : ""}>No - $5/hr non-private rate</option>
          </select>
        </label>
        <label class="rental-edit-field">Rental Type
          <select id="rental-edit-type-${id}" class="rental-edit-input">
            <option value="all_day"${r.rentalType !== "hourly" ? " selected" : ""}>All Day</option>
            <option value="hourly"${r.rentalType === "hourly" ? " selected" : ""}>Hourly</option>
          </select>
        </label>
        <label class="rental-edit-field">Billable Hours (auto)
          <input id="rental-edit-hours-${id}" class="rental-edit-input" type="number" min="0.01" max="9" step="0.01" inputmode="decimal" value="${escapeAttribute(r.rentalHours ? rentalHoursValue(r.rentalHours) : "")}" />
        </label>
        <label class="rental-edit-field">Alcohol
          <select id="rental-edit-alcohol-${id}" class="rental-edit-input">
            ${["No", "Yes"].map((value) => `<option value="${value}"${alcoholValue === value ? " selected" : ""}>${value}</option>`).join("")}
          </select>
        </label>
        <label class="rental-edit-field">Estimated Total
          <input id="rental-edit-total-${id}" class="rental-edit-input" type="number" min="0" step="0.01" inputmode="decimal" value="${escapeAttribute(totalDollars)}" readonly aria-readonly="true" />
        </label>
      </div>

      <div class="rental-edit-checks">
        ${r.specialAccessDiscount ? `
          <label class="rental-edit-check">
            <input id="rental-edit-special-discount-${id}" type="checkbox" checked />
            Special Access discount applied (20%)
          </label>
        ` : ""}
        ${rentalEditCheck(id, "cleaning", "Standard Maintenance Fee", hasCleaningMaintenance)}
        ${rentalEditCheck(id, "tables", "Tables", r.addonTables)}
        ${rentalEditCheck(id, "chairs", "Chairs", r.addonChairs)}
        ${rentalEditCheck(id, "tarp", "Tarp", r.addonTarp)}
        ${rentalEditCheck(id, "heater", "Heater", r.addonHeater)}
        ${rentalEditCheck(id, "ac", "AC ($2/hr)", r.addonAc)}
        ${rentalEditCheck(id, "early-setup", "Early setup", r.addonEarlySetup)}
        ${rentalEditCheck(id, "early-day", "Extra day early", r.addonEarlyDayRental)}
        ${rentalEditCheck(id, "late-cleanup", "Late cleanup", r.addonLateCleanup)}
        ${rentalEditCheck(id, "late-day", "Extra day late", r.addonLateDayRental)}
      </div>

      <label class="rental-edit-field">Admin Notes
        <textarea id="rental-edit-notes-${id}" class="rental-edit-input rental-action-textarea" rows="3">${escapeHtml(r.adminNotes || "")}</textarea>
      </label>

      <p class="rental-edit-help">${escapeHtml(scheduleNote)}</p>
      <p class="rental-action-error" id="rental-edit-err-${id}" hidden></p>

      <div class="rental-action-btns">
        <button class="rental-btn rental-btn-ghost" id="rental-edit-cancel-${id}" type="button">Back</button>
        <button class="rental-btn rental-btn-confirm" id="rental-edit-save-${id}" type="button">Save Booking</button>
      </div>
    </div>
  `;
}

function rentalEditCheck(id, key, label, checked) {
  return `
    <label class="rental-edit-check">
      <input id="rental-edit-${key}-${id}" type="checkbox"${checked ? " checked" : ""} />
      ${escapeHtml(label)}
    </label>
  `;
}

function renderRentalCategoryOptions(selected) {
  return ["Birthday Party", "Private Party", "Meeting", "Memorial Service", "Other"]
    .map((value) => `<option value="${escapeAttribute(value)}"${String(selected || "Other") === value ? " selected" : ""}>${escapeHtml(value)}</option>`)
    .join("");
}

function rentalTimeInputValue(value) {
  const match = String(value || "").match(/^(\d{2}:\d{2})/);
  return match ? match[1] : "";
}

function setRentalEditHoursState(root, id) {
  const typeEl = root.querySelector(`#rental-edit-type-${id}`);
  const hoursEl = root.querySelector(`#rental-edit-hours-${id}`);
  if (!typeEl || !hoursEl) return;
  const isHourly = typeEl.value === "hourly";
  const accessHours = normalizeRentalHours(rentalHoursBetween(
    root.querySelector(`#rental-edit-start-${id}`)?.value || "",
    root.querySelector(`#rental-edit-end-${id}`)?.value || "",
    Number(hoursEl.value || 1) || 1
  ));
  hoursEl.readOnly = true;
  hoursEl.disabled = !isHourly;
  if (isHourly) hoursEl.value = rentalHoursValue(accessHours);
  if (!isHourly) hoursEl.value = "";
  updateRentalEditTotal(root, id);
}

function syncRentalEditPublicEventState(root, id) {
  const toggle = root.querySelector(`#rental-edit-public-toggle-${id}`);
  const publicStart = root.querySelector(`#rental-edit-public-start-${id}`);
  const publicEnd = root.querySelector(`#rental-edit-public-end-${id}`);
  const help = root.querySelector(`#rental-edit-public-help-${id}`);
  if (!toggle || !publicStart || !publicEnd) return;

  const active = toggle.dataset.publicActive === "true";
  toggle.classList.toggle("is-active", active);
  toggle.textContent = active ? "Public Event On" : "+ Add Public Event";
  toggle.setAttribute("aria-pressed", active ? "true" : "false");
  publicStart.disabled = !active;
  publicEnd.disabled = !active;
  if (!active) {
    publicStart.value = "";
    publicEnd.value = "";
  }
  if (help) {
    help.textContent = active
      ? "This rental will show on the website calendar using the public event time below."
      : "Keep private, or add a public event time for the website calendar.";
  }
}

function rentalEditTotalValues(root, id) {
  const field = (name) => root.querySelector(`#rental-edit-${name}-${id}`);
  const earlyDay = Boolean(field("early-day")?.checked);
  const lateDay = Boolean(field("late-day")?.checked);
  return {
    rentalType: field("type")?.value === "hourly" ? "hourly" : "all_day",
    rentalHours: normalizeRentalHours(field("hours")?.value || 1),
    rentalAccessStart: field("start")?.value || "",
    rentalAccessEnd: field("end")?.value || "",
    isPrivateEvent: field("private")?.value !== "false",
    specialAccessDiscount: Boolean(field("special-discount")?.checked),
    addonCleaningMaintenance: Boolean(field("cleaning")?.checked),
    addonTables: Boolean(field("tables")?.checked),
    addonChairs: Boolean(field("chairs")?.checked),
    addonTarp: Boolean(field("tarp")?.checked),
    addonHeater: Boolean(field("heater")?.checked),
    addonAc: Boolean(field("ac")?.checked),
    addonEarlySetup: Boolean(field("early-setup")?.checked) && !earlyDay,
    addonEarlyDayRental: earlyDay,
    addonLateCleanup: Boolean(field("late-cleanup")?.checked) && !lateDay,
    addonLateDayRental: lateDay
  };
}

function calculateRentalEditTotalCents(root, id) {
  return calculateRentalTotalCents(rentalEditTotalValues(root, id));
}

function updateRentalEditTotal(root, id) {
  const totalEl = root.querySelector(`#rental-edit-total-${id}`);
  if (!totalEl) return;
  totalEl.value = String(Number((calculateRentalEditTotalCents(root, id) / 100).toFixed(2)));
}

function syncExclusiveRentalExtensionChecks(changedField, pairs = []) {
  if (!changedField?.checked) return;
  pairs.forEach(([first, second]) => {
    if (changedField === first && second) second.checked = false;
    if (changedField === second && first) first.checked = false;
  });
}

function bindRentalEditCalculations(root, id) {
  const actionsEl = root.querySelector(`#rental-actions-${id}`);
  if (!actionsEl) return;
  actionsEl.querySelectorAll("input, select").forEach((field) => {
    const sync = () => {
      if (
        field.id === `rental-edit-start-${id}`
        || field.id === `rental-edit-end-${id}`
        || field.id === `rental-edit-type-${id}`
      ) {
        setRentalEditHoursState(root, id);
      } else {
        syncExclusiveRentalExtensionChecks(field, [
          [root.querySelector(`#rental-edit-early-setup-${id}`), root.querySelector(`#rental-edit-early-day-${id}`)],
          [root.querySelector(`#rental-edit-late-cleanup-${id}`), root.querySelector(`#rental-edit-late-day-${id}`)]
        ]);
        updateRentalEditTotal(root, id);
      }
    };
    field.addEventListener("input", sync);
    field.addEventListener("change", sync);
  });
  updateRentalEditTotal(root, id);
}

function collectRentalEditPayload(id, root) {
  const field = (name) => root.querySelector(`#rental-edit-${name}-${id}`);
  const rentalType = field("type")?.value === "hourly" ? "hourly" : "all_day";
  const accessStart = field("start")?.value || "07:00";
  const accessEnd = field("end")?.value || "21:00";
  const hours = normalizeRentalHours(rentalHoursBetween(accessStart, accessEnd, field("hours")?.value || 1));
  const calendarIsPublic = root.querySelector(`#rental-edit-public-toggle-${id}`)?.dataset.publicActive === "true";
  const publicStart = normalizeTimeFieldValue(field("public-start")?.value || "");
  const publicEnd = normalizeTimeFieldValue(field("public-end")?.value || "");
  const earlyDay = Boolean(field("early-day")?.checked);
  const lateDay = Boolean(field("late-day")?.checked);

  return {
    event_name: field("event-name")?.value.trim() || "",
    event_type: field("event-type")?.value || "Other",
    event_date: field("date")?.value || "",
    event_start_time: accessStart,
    event_end_time: accessEnd,
    public_event_start_time: calendarIsPublic ? (publicStart || null) : null,
    public_event_end_time: calendarIsPublic ? (publicEnd || null) : null,
    calendar_is_public: calendarIsPublic,
    contact_name: field("contact-name")?.value.trim() || "",
    contact_phone: field("phone")?.value.trim() || "",
    contact_email: field("email")?.value.trim() || "",
    contact_address: field("address")?.value.trim() || "",
    estimated_attendance: Math.max(1, Number(field("attendance")?.value || 1) || 1),
    is_private_event: field("private")?.value !== "false",
    rental_type: rentalType,
    rental_hours: rentalType === "hourly" ? hours : null,
    alcohol: field("alcohol")?.value || "No",
    food_or_drinks: field("food")?.value === "true",
    special_access_discount: Boolean(field("special-discount")?.checked),
    addon_cleaning_maintenance: Boolean(field("cleaning")?.checked),
    addon_tables: Boolean(field("tables")?.checked),
    addon_chairs: Boolean(field("chairs")?.checked),
    addon_tarp: Boolean(field("tarp")?.checked),
    addon_heater: Boolean(field("heater")?.checked),
    addon_ac: Boolean(field("ac")?.checked),
    addon_early_setup: Boolean(field("early-setup")?.checked) && !earlyDay,
    addon_early_day_rental: earlyDay,
    addon_late_cleanup: Boolean(field("late-cleanup")?.checked) && !lateDay,
    addon_late_day_rental: lateDay,
    estimated_total_cents: calculateRentalEditTotalCents(root, id),
    adminNotes: field("notes")?.value.trim() || ""
  };
}

function applyRentalEditToCache(id, payload, updatedRequest) {
  const idx = rentalAllRequests.findIndex((r) => r.id === id);
  if (idx === -1) return;
  const current = rentalAllRequests[idx];
  if (updatedRequest) {
    rentalAllRequests[idx] = {
      ...current,
      ...updatedRequest,
      isPrivateEvent: payload.is_private_event,
      specialAccessDiscount: payload.special_access_discount,
      addonCleaningMaintenance: payload.addon_cleaning_maintenance,
      addonAc: payload.addon_ac
    };
    return;
  }

  rentalAllRequests[idx] = {
    ...current,
    eventName: payload.event_name,
    eventType: payload.event_type,
    eventDate: payload.event_date,
    eventStartTime: payload.event_start_time,
    eventEndTime: payload.event_end_time,
    publicEventStartTime: payload.public_event_start_time,
    publicEventEndTime: payload.public_event_end_time,
    calendarIsPublic: payload.calendar_is_public,
    contactName: payload.contact_name,
    contactPhone: payload.contact_phone,
    contactEmail: payload.contact_email,
    contactAddress: payload.contact_address,
    estimatedAttendance: payload.estimated_attendance,
    rentalType: payload.rental_type,
    rentalHours: payload.rental_hours,
    isPrivateEvent: payload.is_private_event,
    specialAccessDiscount: payload.special_access_discount,
    addonCleaningMaintenance: payload.addon_cleaning_maintenance,
    alcohol: payload.alcohol,
    foodOrDrinks: payload.food_or_drinks,
    addonTables: payload.addon_tables,
    addonChairs: payload.addon_chairs,
    addonTarp: payload.addon_tarp,
    addonHeater: payload.addon_heater,
    addonAc: payload.addon_ac,
    addonEarlySetup: payload.addon_early_setup,
    addonEarlyDayRental: payload.addon_early_day_rental,
    addonLateCleanup: payload.addon_late_cleanup,
    addonLateDayRental: payload.addon_late_day_rental,
    estimatedTotalCents: payload.estimated_total_cents,
    adminNotes: payload.adminNotes,
    reviewedAt: new Date().toISOString()
  };
}

async function submitRentalEdit(id, root) {
  const saveBtn = root.querySelector(`#rental-edit-save-${id}`);
  const errEl = root.querySelector(`#rental-edit-err-${id}`);
  const payload = collectRentalEditPayload(id, root);

  if (!payload.event_name) {
    if (errEl) { errEl.textContent = "Event name is required."; errEl.hidden = false; }
    return;
  }
  if (!payload.event_date) {
    if (errEl) { errEl.textContent = "Date is required."; errEl.hidden = false; }
    return;
  }
  const rentalStartMinutes = minutesFromTimeValue(normalizeTimeFieldValue(payload.event_start_time));
  const rentalEndMinutes = minutesFromTimeValue(normalizeTimeFieldValue(payload.event_end_time));
  if (rentalStartMinutes === null || rentalEndMinutes === null || rentalEndMinutes <= rentalStartMinutes) {
    if (errEl) { errEl.textContent = "Rental access end must be after rental access start."; errEl.hidden = false; }
    return;
  }
  if (payload.calendar_is_public && (!payload.public_event_start_time || !payload.public_event_end_time)) {
    if (errEl) { errEl.textContent = "Public event start/end are required when Public Event is on."; errEl.hidden = false; }
    return;
  }
  if (Boolean(payload.public_event_start_time) !== Boolean(payload.public_event_end_time)) {
    if (errEl) { errEl.textContent = "Public event start/end must both be filled or both be blank."; errEl.hidden = false; }
    return;
  }
  if (payload.public_event_start_time && payload.public_event_end_time) {
    const publicStartMinutes = minutesFromTimeValue(payload.public_event_start_time);
    const publicEndMinutes = minutesFromTimeValue(payload.public_event_end_time);
    if (publicStartMinutes === null || publicEndMinutes === null || publicEndMinutes <= publicStartMinutes) {
      if (errEl) { errEl.textContent = "Public event end must be after public event start."; errEl.hidden = false; }
      return;
    }
  }

  try {
    if (errEl) errEl.hidden = true;
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "Saving..."; }

    const token = currentAuthSession?.access_token || "";
    const res = await appApiFetch("/api/rental-reviews", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.success === false) throw new Error(body.error || "Could not update rental.");

    rentalAutomationNotice = Array.isArray(body.automationWarnings) && body.automationWarnings.length
      ? `Saved, but automation needs attention: ${body.automationWarnings.join(", ")}. Check Vercel logs for details.`
      : "";
    applyRentalEditToCache(id, payload, body.request);
    highlightRentalId = id;
    renderRentalPipeline(root);
  } catch (err) {
    if (errEl) { errEl.textContent = err.message || "Could not update rental."; errEl.hidden = false; }
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = "Try Again"; }
  }
}

function handleRentalAction(btn, root) {
  const action = btn.dataset.rentalAction;
  const id     = btn.dataset.rentalId;
  const actionsEl = root.querySelector(`#rental-actions-${id}`);
  if (!actionsEl) return;

  if (action === "delete") {
    void deleteRentalRequest(id, root);
    return;
  }

  if (action === "pending_review") {
    submitRentalStatusChange(id, "pending_review", null, root);
    return;
  }

  const isDecline = action === "decline";
  const isCancel  = action === "cancel";
  const rental = rentalAllRequests.find((item) => item.id === id);
  const hasEmail = Boolean(String(rental?.contactEmail || "").trim());

  actionsEl.innerHTML = `
      <div class="rental-action-form">
        <div class="rental-action-label">
          <span class="admin-message-label-row">
            <span>Description ${isDecline ? "<span class='rental-action-required'>(required)</span>" : ""}</span>
            ${hasEmail ? "" : "<span class=\"admin-delivery-notice is-muted\">No email address on file</span>"}
          </span>
          <textarea class="rental-action-textarea" id="rental-notes-${escapeAttribute(id)}" rows="3"
            placeholder="${isDecline ? "Explain why this request is being declined..." : isCancel ? "Any notes for the cancellation..." : "Any confirmation details..."}"></textarea>
        </div>
        <div class="rental-action-btns">
          <button class="rental-btn rental-btn-ghost" id="rental-cancel-form-${escapeAttribute(id)}" type="button">Back</button>
          <button class="rental-btn ${isDecline || isCancel ? "rental-btn-decline" : "rental-btn-confirm"}"
                  id="rental-submit-${escapeAttribute(id)}" type="button">
            ${isDecline ? "Decline Booking" : isCancel ? "Cancel Booking" : "Confirm Booking"}
          </button>
        </div>
        <p class="rental-action-error" id="rental-action-err-${escapeAttribute(id)}" hidden></p>
    </div>
  `;

  root.querySelector(`#rental-cancel-form-${id}`).addEventListener("click", () => renderRentalPipeline(root));

  root.querySelector(`#rental-submit-${id}`).addEventListener("click", async () => {
    const notes   = root.querySelector(`#rental-notes-${id}`)?.value.trim() || "";
    const errEl   = root.querySelector(`#rental-action-err-${id}`);
    if (isDecline && !notes) {
      errEl.textContent = "A reason is required when declining.";
      errEl.hidden = false;
      return;
    }

    const statusMap = { confirm: "confirmed", decline: "rejected", cancel: "canceled" };
    await submitRentalStatusChange(id, statusMap[action], notes || null, root);
  });
}

async function deleteRentalRequest(id, root) {
  const rental = rentalAllRequests.find((item) => item.id === id);
  if (!rental) return;

  const deleteRentalConfirmed = await openLinkedDeleteDialog({
    title: "Delete rental request?",
    message: "This will permanently delete the rental request from the rentals page.",
    confirmLabel: "Delete",
    cancelLabel: "Cancel"
  });
  if (!deleteRentalConfirmed) return;

  const linkedEventId = await fetchLinkedCalendarEventIdForRental(id);
  let deleteCalendarToo = false;
  if (linkedEventId) {
    deleteCalendarToo = await openLinkedDeleteDialog({
      title: "Delete linked calendar event too?",
      message: "Do you want to delete this booking from the calendar as well?",
      confirmLabel: "Yes",
      cancelLabel: "No"
    });
  }

  try {
    const token = currentAuthSession?.access_token || "";
    if (!token) throw new Error("Please sign in again before deleting.");

    const res = await appApiFetch("/api/rental-reviews", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id, deleteLinkedEvent: deleteCalendarToo })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.success === false) throw new Error(body.error || "Could not delete rental request.");

    rentalAllRequests = rentalAllRequests.filter((item) => item.id !== id);
    rentalReviewsPendingCount = rentalAllRequests.filter(
      (r) => r.rentalStatus === "submitted" || r.rentalStatus === "pending_review"
    ).length;
    updateRentalReviewsBadge();
    renderRentalPipeline(root);
  } catch (err) {
    rentalAutomationNotice = err.message || "Could not delete rental request.";
    renderRentalPipeline(root);
  }
}

async function submitRentalStatusChange(id, status, notes, root) {
  const submitBtn = root.querySelector(`#rental-submit-${id}`);
  const errEl     = root.querySelector(`#rental-action-err-${id}`);

  try {
    if (["confirmed", "rejected", "canceled"].includes(status)) {
      const actionLabel = status === "confirmed" ? "Confirm Booking"
        : status === "rejected" ? "Decline Booking"
          : "Cancel Booking";
      const automationConfirmed = await confirmAutomatedEmailBeforeSave({
        type: "rental_review",
        id,
        status,
        adminNotes: notes || ""
      }, {
        title: `${actionLabel}?`,
        message: "This admin action has an automated email scheduled for the rental contact.",
        confirmLabel: `${actionLabel} & Send Email`
      });
      if (!automationConfirmed) return;
    }

    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Saving…"; }

    const token = currentAuthSession?.access_token || "";
    const payload = { id, status };
    if (typeof notes === "string") payload.adminNotes = notes;

    const res   = await appApiFetch("/api/rental-reviews", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.success === false) throw new Error(body.error || "Could not update request.");

    rentalAutomationNotice = Array.isArray(body.automationWarnings) && body.automationWarnings.length
      ? `Saved, but automation needs attention: ${body.automationWarnings.join(", ")}. Check Vercel logs for details.`
      : "";

    // Update local cache so filter re-render is instant
    const idx = rentalAllRequests.findIndex((r) => r.id === id);
    if (idx !== -1) {
      rentalAllRequests[idx].rentalStatus = status;
      rentalAllRequests[idx].adminNotes   = notes ?? rentalAllRequests[idx].adminNotes;
      rentalAllRequests[idx].reviewedAt   = new Date().toISOString();
    }

    rentalReviewsPendingCount = rentalAllRequests.filter(
      (r) => r.rentalStatus === "submitted" || r.rentalStatus === "pending_review"
    ).length;
    updateRentalReviewsBadge();
    renderRentalPipeline(root);
  } catch (err) {
    if (errEl) { errEl.textContent = err.message || "Could not update request."; errEl.hidden = false; }
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Try Again"; }
  }
}

// ─────────────────────────────────────────────
// Calendar
// ─────────────────────────────────────────────

function facilityDateParts(dateLike) {
  const date = dateLike instanceof Date ? dateLike : new Date(dateLike);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: FACILITY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(date).reduce((acc, part) => {
    if (part.type !== "literal") acc[part.type] = part.value;
    return acc;
  }, {});
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour === "24" ? "00" : parts.hour,
    minute: parts.minute
  };
}

function facilityDateKey(dateLike) {
  const parts = facilityDateParts(dateLike);
  return parts ? `${parts.year}-${parts.month}-${parts.day}` : "";
}

function calendarTimestampDateKey(value, allDay = false) {
  const raw = String(value || "");
  if (allDay && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(raw)) {
    return raw.slice(0, 10);
  }
  return facilityDateKey(raw);
}

function facilityTimeInputValue(value) {
  const raw = String(value || "");
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(raw)) {
    return raw.slice(11, 16);
  }
  const parts = facilityDateParts(raw);
  return parts ? `${parts.hour}:${parts.minute}` : "";
}

function facilityTimeRange(startAt, endAt) {
  const start = facilityTimeInputValue(startAt);
  const end = facilityTimeInputValue(endAt);
  return start && end ? `${start} – ${end}` : "";
}

function getFacilityTimeZoneOffsetMs(date) {
  const zoneName = new Intl.DateTimeFormat("en-US", {
    timeZone: FACILITY_TIME_ZONE,
    timeZoneName: "shortOffset"
  }).formatToParts(date).find((part) => part.type === "timeZoneName")?.value || "GMT";
  const match = zoneName.match(/^GMT([+-])(\d{1,2})(?::?(\d{2}))?$/);
  if (!match) return 0;
  const sign = match[1] === "-" ? -1 : 1;
  const hours = Number(match[2] || 0);
  const minutes = Number(match[3] || 0);
  return sign * ((hours * 60) + minutes) * 60000;
}

function facilityWallTimeToIso(dateStr, timeStr = "00:00") {
  const [year, month, day] = String(dateStr || "").split("-").map(Number);
  const [hour, minute] = String(timeStr || "00:00").split(":").map(Number);
  if (![year, month, day, hour, minute].every(Number.isFinite)) return "";

  const wallTime = Date.UTC(year, month - 1, day, hour, minute, 0);
  let utcTime = wallTime;
  for (let i = 0; i < 3; i += 1) {
    utcTime = wallTime - getFacilityTimeZoneOffsetMs(new Date(utcTime));
  }
  return new Date(utcTime).toISOString();
}

const EVENT_COLORS = {
  rental:        "#ef3b36",
  maintenance:   "#f59e0b",
  rorc:          "#9ca3af"
};

const EVENT_LABELS = {
  rental:        "Rental",
  maintenance:   "Maintenance",
  rorc:          "RORC"
};

function normalizeEventTypeForUi(type) {
  const raw = String(type || "").trim();
  if (Object.prototype.hasOwnProperty.call(EVENT_LABELS, raw)) return raw;
  if (raw === "open_gym" || raw === "private_event" || raw === "public_event" || raw === "general") {
    return "rorc";
  }
  return "rorc";
}

let calendarEvents = [];
const initialFacilityDate = facilityDateParts(new Date());
let calendarYear = Number(initialFacilityDate?.year || new Date().getFullYear());
let calendarMonth = Number(initialFacilityDate?.month || (new Date().getMonth() + 1)) - 1;
let pendingCalendarRentalCreate = false;
let pendingCalendarMemberCreate = false;
let pendingCalendarMemberEditId = "";
let calendarEventRequests = [];
let calendarRequestNotice = "";
let hasOwnedCalendarEvents = false;
const DEFAULT_FACILITY_HOURS = {
  start: "07:00",
  end: "21:00"
};
let facilityHours = { ...DEFAULT_FACILITY_HOURS };
let facilityHourOverrides = {};
let calendarFacilityBlocks = [];

function normalizeHourValue(raw, fallback) {
  const match = String(raw || "").match(/^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/);
  return match ? `${match[1]}:${match[2]}` : fallback;
}

function normalizeFacilityHours(settings) {
  return {
    start: normalizeHourValue(settings?.start ?? settings?.facility_start, DEFAULT_FACILITY_HOURS.start),
    end: normalizeHourValue(settings?.end ?? settings?.facility_end, DEFAULT_FACILITY_HOURS.end)
  };
}

function normalizeFacilityHourOverrides(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  Object.entries(raw).forEach(([dateKey, value]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !value || typeof value !== "object") return;
    if (value.closed === true) {
      out[dateKey] = { closed: true };
      return;
    }
    const start = normalizeHourValue(value.start ?? value.facility_start, "");
    const end = normalizeHourValue(value.end ?? value.facility_end, "");
    if (start && end) out[dateKey] = { start, end };
  });
  return out;
}

function calendarSettingsPayload() {
  return {
    facility_start: facilityHours.start,
    facility_end: facilityHours.end,
    overrides: facilityHourOverrides
  };
}

function formatHourLabel(timeValue) {
  const [hourStr, minuteStr] = String(timeValue || "").split(":");
  const hour = Number(hourStr);
  const minute = Number(minuteStr);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return String(timeValue || "");
  const period = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 || 12;
  const mm = String(minute).padStart(2, "0");
  return `${h12}:${mm} ${period}`;
}

function minutesFromTimeValue(timeValue) {
  const match = String(timeValue || "").match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return null;
  return (Number(match[1]) * 60) + Number(match[2]);
}

function timeValueFromMinutes(totalMinutes) {
  const safe = Math.max(0, Math.min(1439, Number(totalMinutes) || 0));
  const hour = Math.floor(safe / 60);
  const minute = safe % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function facilityHoursForDate(dateIso) {
  const override = facilityHourOverrides[dateIso];
  if (override?.closed) return { closed: true };
  if (override?.start && override?.end) return normalizeFacilityHours(override);
  return { ...facilityHours };
}

function blockingEventIntervalForDate(ev, dateIso) {
  if (!["rental", "maintenance"].includes(normalizeEventTypeForUi(ev.eventType))) return null;
  if (String(ev.status || "confirmed") !== "confirmed") return null;
  if (ev.eventType === "rental" && ev.isPrivateEvent === false) return null;
  const blockStartAt = ev.eventType === "rental" && ev.rentalAccessStartAt ? ev.rentalAccessStartAt : ev.startAt;
  const blockEndAt = ev.eventType === "rental" && ev.rentalAccessEndAt ? ev.rentalAccessEndAt : ev.endAt;
  if (calendarTimestampDateKey(blockStartAt, ev.allDay) !== dateIso) return null;
  if (ev.allDay) return { start: 0, end: 1440 };
  const start = minutesFromTimeValue(facilityTimeInputValue(blockStartAt));
  const end = minutesFromTimeValue(facilityTimeInputValue(blockEndAt));
  if (start === null || end === null || end <= start) return null;
  return { start, end };
}

function facilityOpenWindowsForDate(dateIso, events = calendarEvents) {
  const base = facilityHoursForDate(dateIso);
  if (base.closed) return [];
  const start = minutesFromTimeValue(base.start);
  const end = minutesFromTimeValue(base.end);
  if (start === null || end === null || end <= start) return [];

  let windows = [{ start, end }];
  const blockingEvents = events === calendarEvents
    ? [...(events || []), ...calendarFacilityBlocks]
    : (events || []);
  blockingEvents
    .map((ev) => blockingEventIntervalForDate(ev, dateIso))
    .filter(Boolean)
    .sort((a, b) => a.start - b.start)
    .forEach((block) => {
      const next = [];
      windows.forEach((window) => {
        const blockStart = Math.max(block.start, window.start);
        const blockEnd = Math.min(block.end, window.end);
        if (blockEnd <= window.start || blockStart >= window.end) {
          next.push(window);
          return;
        }
        if (blockStart > window.start) next.push({ start: window.start, end: blockStart });
        if (blockEnd < window.end) next.push({ start: blockEnd, end: window.end });
      });
      windows = next;
    });

  return windows;
}

function formatFacilityWindow(window) {
  return `${formatHourLabel(timeValueFromMinutes(window.start))} - ${formatHourLabel(timeValueFromMinutes(window.end))}`;
}

function facilityHoursDisplayForDate(dateIso) {
  const windows = facilityOpenWindowsForDate(dateIso);
  return windows.length ? windows.map(formatFacilityWindow).join(", ") : "Closed";
}

function currentMemberCalendarSnapshot() {
  const member = findMember(appUserSession.memberId) || {};
  return {
    memberName: member.memberName || appUserSession.memberName || "",
    accountType: canonicalAccountType(member.accountType || appUserSession.accountType),
    phoneNumber: member.phoneNumber || "",
    emailAddress: member.emailAddress || appState.currentUserEmail || "",
    mailingAddress: member.mailingAddress || ""
  };
}

function calendarOwnerIdFromCreatedBy(createdBy) {
  const match = String(createdBy || "").match(/^(?:member|special_access):([a-zA-Z0-9_-]+)/);
  return match ? match[1] : "";
}

function isOwnedCalendarEvent(event) {
  return calendarOwnerIdFromCreatedBy(event?.createdBy) === appUserSession.memberId;
}

function canEditCalendarEventForSession(event) {
  if (!event || event.pendingRequestId) return false;
  if (isAccountManager(appUserSession)) return true;
  if (event.rentalRequestId) return false;
  return canRequestCalendarEventChanges(appUserSession) && isOwnedCalendarEvent(event);
}

function requestPayloadDateKey(payload) {
  return calendarTimestampDateKey(payload?.start_at || payload?.startAt, Boolean(payload?.all_day ?? payload?.allDay));
}

function pendingEventFromRequest(request) {
  const payload = request?.eventPayload || {};
  const createdBy = `pending_request:${request.id}${payload.detail_only ? ":detail" : ""}`;
  return {
    id: `request:${request.id}`,
    title: payload.title || "Pending event",
    description: payload.description || "",
    eventType: normalizeEventTypeForUi(payload.event_type || payload.eventType || "rorc"),
    startAt: payload.start_at || payload.startAt || "",
    endAt: payload.end_at || payload.endAt || "",
    allDay: Boolean(payload.all_day ?? payload.allDay),
    isPublic: true,
    status: "pending",
    rentalRequestId: "",
    rentalAccessStartAt: "",
    rentalAccessEndAt: "",
    createdBy,
    detailOnly: Boolean(payload.detail_only ?? payload.detailOnly),
    isRecurring: false,
    recurringSeriesId: "",
    pendingRequestId: request.id,
    pendingRequestType: request.requestType,
    pendingStatus: request.status
  };
}

function calendarEventsForCurrentViewer() {
  return calendarEvents;
}

async function fetchCalendarEventRequests({ includeEvents = false, mineOnly = false } = {}) {
  const token = currentAuthSession?.access_token || "";
  if (!token) throw new Error("Please sign in again.");
  const params = new URLSearchParams();
  if (includeEvents) params.set("includeEvents", "true");
  if (mineOnly) params.set("scope", "mine");
  const query = params.toString();
  const url = `/api/calendar-event-requests${query ? `?${query}` : ""}`;
  const response = await appApiFetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not load calendar requests.");
  }
  return body;
}

function updateOwnedCalendarEventAvailability(events = [], requests = []) {
  hasOwnedCalendarEvents = canViewOwnedCalendarEvents(appUserSession)
    && ((Array.isArray(events) && events.length > 0) || (Array.isArray(requests) && requests.length > 0));
  updateNavigationVisibility();
}

async function refreshOwnedCalendarEventAvailability() {
  if (!canViewOwnedCalendarEvents(appUserSession)) {
    updateOwnedCalendarEventAvailability([], []);
    return;
  }

  try {
    const body = await fetchCalendarEventRequests({ includeEvents: true, mineOnly: true });
    updateOwnedCalendarEventAvailability(body.events || [], body.requests || []);
  } catch (error) {
    console.warn("Could not refresh owned calendar events.", error);
    updateOwnedCalendarEventAvailability([], []);
  }
}

function requestTypeLabel(requestType) {
  if (requestType === "create") return "New event";
  if (requestType === "update") return "Edit request";
  if (requestType === "delete") return "Delete request";
  return "Request";
}

function requestStatusLabel(status) {
  if (status === "pending") return "Pending Approval";
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Rejected";
  if (status === "canceled") return "Canceled";
  return status || "Pending";
}

function calendarRequestDateLabel(request) {
  const payload = request?.eventPayload || {};
  const dateKey = requestPayloadDateKey(payload);
  if (!dateKey) return "No date";
  const dateLabel = new Date(`${dateKey}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  if (request.requestType === "delete") return dateLabel;
  const timeLabel = payload.all_day ? "All Day" : facilityTimeRange(payload.start_at, payload.end_at);
  return `${dateLabel}${timeLabel ? ` · ${timeLabel}` : ""}`;
}

function renderCalendarRequestsAdminPanel() {
  if (!isAccountManager(appUserSession)) return "";
  const pending = calendarEventRequests.filter((request) => request.status === "pending");
  if (!pending.length) return "";

  return `
    <section class="calendar-request-panel" aria-label="Pending calendar requests">
      <div class="calendar-request-panel-head">
        <span>Member Event Requests</span>
        <strong>${pending.length}</strong>
      </div>
      <div class="calendar-request-list">
        ${pending.map((request) => {
          const payload = request.eventPayload || {};
          const requester = request.requester || {};
          return `
            <article class="calendar-request-card">
              <div>
                <span class="calendar-request-kicker">${escapeHtml(requestTypeLabel(request.requestType))}</span>
                <h3>${escapeHtml(payload.title || "Calendar event")}</h3>
                <p>${escapeHtml(calendarRequestDateLabel(request))}</p>
                <p>${escapeHtml(requester.memberName || "Member account")}${requester.emailAddress ? ` · ${escapeHtml(requester.emailAddress)}` : ""}${requester.phoneNumber ? ` · ${escapeHtml(requester.phoneNumber)}` : ""}</p>
              </div>
              <div class="calendar-request-actions">
                <button class="app-admin-btn app-admin-btn-secondary" type="button" data-calendar-request-action="reject" data-request-id="${escapeAttribute(request.id)}">Reject</button>
                <button class="app-admin-btn app-admin-btn-primary" type="button" data-calendar-request-action="approve" data-request-id="${escapeAttribute(request.id)}">Approve</button>
              </div>
            </article>`;
        }).join("")}
      </div>
    </section>
  `;
}

function renderCalendarRequestNotice() {
  if (!calendarRequestNotice) return "";
  const notice = calendarRequestNotice;
  calendarRequestNotice = "";
  return `<div class="calendar-request-notice">${escapeHtml(notice)}</div>`;
}

async function reviewCalendarEventRequest(root, requestId, action) {
  if (!isAccountManager(appUserSession) || !requestId || !["approve", "reject"].includes(action)) return;
  const request = calendarEventRequests.find((item) => item.id === requestId);
  const confirmed = await openLinkedDeleteDialog({
    title: `${action === "approve" ? "Approve" : "Reject"} calendar request?`,
    message: action === "approve"
      ? `This will ${request?.requestType === "delete" ? "commit the delete from" : "write the change to"} the public calendar.`
      : "This keeps the public calendar unchanged and marks the request rejected.",
    confirmLabel: action === "approve" ? "Approve" : "Reject",
    cancelLabel: "Cancel"
  });
  if (!confirmed) return;

  try {
    const token = currentAuthSession?.access_token || "";
    const response = await accountScopedFetch("/api/calendar-event-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: requestId, action })
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.success === false) {
      throw new Error(body.error || "Could not review request.");
    }
    calendarRequestNotice = action === "approve" ? "Calendar request approved." : "Calendar request rejected.";
    await refreshCalendarPageAfterMutation();
  } catch (error) {
    root.insertAdjacentHTML("afterbegin", `<div class="feedback-error">${escapeHtml(error.message || "Could not review request.")}</div>`);
  }
}

async function renderMyEventsPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;
  root.classList.add("my-events-page");
  deferContentUntilReady(root);

  if (!canViewMyEventsRoute(appUserSession)) {
    revealReadyContent(root);
    root.innerHTML = `<p class="feedback-empty">My Events appears after your account has an owned or pending event.</p>`;
    return;
  }

  try {
    await ensureResource("myEvents");
    if (appState.currentRoute !== "myEvents") return;
    renderMyEventsView(root, calendarEvents, calendarEventRequests);
  } catch (error) {
    revealReadyContent(root);
    root.innerHTML = `<p class="feedback-empty">${escapeHtml(error.message || "Could not load your events.")}</p>`;
  }
}

function renderMyEventsView(root, events, requests) {
  revealReadyContent(root);
  const canRequestEvents = canRequestCalendarEventChanges(appUserSession);
  const pendingRequests = (requests || []).filter((request) => request.status === "pending");
  const hiddenTargetIds = new Set(
    pendingRequests
      .filter((request) => request.targetEventId && ["update", "delete"].includes(request.requestType))
      .map((request) => request.targetEventId)
  );
  const visibleEvents = (events || [])
    .filter((event) => !hiddenTargetIds.has(event.id))
    .sort((a, b) => String(a.startAt || "").localeCompare(String(b.startAt || "")));

  root.innerHTML = `
    <section class="my-events-hero">
      <div>
        <span class="calendar-request-kicker">Account Events</span>
        <h2>My Events</h2>
        <p>${canRequestEvents
          ? "Add events to the calendar and track approval status here. New events, edits, and deletes stay pending until an admin approves them."
          : "View rental events connected to your account. Rental booking changes are requested from the member dashboard."}</p>
      </div>
      ${canRequestEvents ? `<button class="app-admin-btn app-admin-btn-primary" id="myEventsNewRequest" type="button">+ Add Event</button>` : ""}
    </section>

    <section class="my-events-section">
      <h3>Pending Approval</h3>
      ${pendingRequests.length
        ? `<div class="my-events-list">${pendingRequests.map(renderMyEventsRequestCard).join("")}</div>`
        : `<p class="feedback-empty">No pending event requests.</p>`}
    </section>

    <section class="my-events-section">
      <h3>Approved Events</h3>
      ${visibleEvents.length
        ? `<div class="my-events-list">${visibleEvents.map(renderMyEventsApprovedEventCard).join("")}</div>`
        : `<p class="feedback-empty">No approved events yet.</p>`}
    </section>
  `;

  root.querySelector("#myEventsNewRequest")?.addEventListener("click", () => {
    pendingCalendarMemberCreate = true;
    navigateTo("calendar");
  });

  root.querySelectorAll("[data-my-event-edit]").forEach((button) => {
    button.addEventListener("click", () => {
      pendingCalendarMemberEditId = button.dataset.myEventEdit || "";
      navigateTo("calendar");
    });
  });

  root.querySelectorAll("[data-my-event-delete]").forEach((button) => {
    button.addEventListener("click", () => submitMyEventsDeleteRequest(root, button.dataset.myEventDelete || ""));
  });
}

function renderMyEventsRequestCard(request) {
  const payload = request.eventPayload || {};
  return `
    <article class="my-events-card">
      <div>
        <span class="calendar-request-kicker">${escapeHtml(requestTypeLabel(request.requestType))}</span>
        <h4>${escapeHtml(payload.title || "Calendar event")}</h4>
        <p>${escapeHtml(calendarRequestDateLabel(request))}</p>
        <span class="my-events-status">${escapeHtml(requestStatusLabel(request.status))}</span>
      </div>
    </article>
  `;
}

function renderMyEventsApprovedEventCard(event) {
  const canEdit = canEditCalendarEventForSession(event);
  const manageBookingUrl = event.rentalRequestId
    ? `/member-dashboard/?booking=${encodeURIComponent(event.rentalRequestId)}`
    : "";
  return `
    <article class="my-events-card">
      <div>
        <span class="calendar-request-kicker">Approved</span>
        <h4>${escapeHtml(event.title || "Calendar event")}</h4>
        <p>${escapeHtml(calendarEventDateLabel(event))}</p>
        ${canEdit ? "" : `<span class="my-events-status">Managed by rental/admin</span>`}
      </div>
      ${canEdit ? `
        <div class="my-events-actions">
          <button class="app-admin-btn app-admin-btn-secondary" type="button" data-my-event-edit="${escapeAttribute(event.id)}">Edit</button>
          <button class="app-admin-btn app-admin-btn-danger" type="button" data-my-event-delete="${escapeAttribute(event.id)}">Request Delete</button>
        </div>
      ` : manageBookingUrl ? `
        <div class="my-events-actions">
          <a class="app-admin-btn app-admin-btn-secondary" href="${escapeAttribute(manageBookingUrl)}">Manage Booking</a>
        </div>
      ` : ""}
    </article>
  `;
}

function calendarEventDateLabel(event) {
  const dateKey = calendarTimestampDateKey(event?.startAt, Boolean(event?.allDay));
  if (!dateKey) return "No date";
  const dateLabel = new Date(`${dateKey}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${dateLabel}${event?.allDay ? " · All Day" : ` · ${facilityTimeRange(event?.startAt, event?.endAt)}`}`;
}

async function submitMyEventsDeleteRequest(root, eventId) {
  const event = (eventId && Array.isArray(calendarEvents)) ? calendarEvents.find((item) => item.id === eventId) : null;
  const confirmed = await openLinkedDeleteDialog({
    title: "Request event delete?",
    message: "This will hide the event from your calendar while it waits for admin approval.",
    confirmLabel: "Submit Delete",
    cancelLabel: "Cancel"
  });
  if (!confirmed) return;

  try {
    const token = currentAuthSession?.access_token || "";
    const response = await accountScopedFetch("/api/calendar-event-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ requestType: "delete", targetEventId: eventId || event?.id })
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.success === false) throw new Error(body.error || "Could not submit delete request.");
    calendarRequestNotice = "Event delete submitted for approval.";
    hasOwnedCalendarEvents = true;
    updateNavigationVisibility();
    invalidateResource("myEvents");
    invalidateResource("calendar");
    await ensureResource("myEvents", { force: true });
    await renderMyEventsPage();
  } catch (error) {
    root.insertAdjacentHTML("afterbegin", `<div class="feedback-error">${escapeHtml(error.message || "Could not submit delete request.")}</div>`);
  }
}

async function loadFacilityHoursFromServer() {
  try {
    const settings = await loadAutomationSettings();
    const calendarSettings = settings?.calendar_settings || {};
    return {
      hours: normalizeFacilityHours(calendarSettings),
      overrides: normalizeFacilityHourOverrides(calendarSettings.overrides || {})
    };
  } catch {
    return { hours: { ...DEFAULT_FACILITY_HOURS }, overrides: {} };
  }
}

async function saveFacilityHoursToServer(hours) {
  const normalized = normalizeFacilityHours(hours);
  facilityHours = normalized;
  await saveAutomationSettings({
    calendar_settings: calendarSettingsPayload()
  });
}

async function saveFacilityHourOverrideToServer(dateIso, override) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateIso || ""))) {
    throw new Error("Valid date is required.");
  }
  if (override) {
    facilityHourOverrides = { ...facilityHourOverrides, [dateIso]: override };
  } else {
    const next = { ...facilityHourOverrides };
    delete next[dateIso];
    facilityHourOverrides = next;
  }
  await saveAutomationSettings({
    calendar_settings: calendarSettingsPayload()
  });
}

async function refreshCalendarPageAfterMutation() {
  invalidateResource("calendar");
  invalidateResource("myEvents");
  await ensureResource("calendar", { force: true });
  if (appState.currentRoute === "calendar") await renderCalendarPage();
}

async function renderCalendarPage() {
  const root = document.getElementById("feedbackContent");
  if (!root) return;
  root.classList.add("calendar-admin-page");
  root.classList.toggle("calendar-readonly-page", !isAccountManager(appUserSession));
  root.classList.toggle("calendar-member-owned-page", canRequestCalendarEventChanges(appUserSession));
  deferContentUntilReady(root);

  try {
    await ensureResource("calendar");
    if (appState.currentRoute !== "calendar") return;
    renderCalendarView(root);
    if (pendingCalendarRentalCreate) {
      if (!isAccountManager(appUserSession)) {
        pendingCalendarRentalCreate = false;
        return;
      }
      pendingCalendarRentalCreate = false;
      openNewRentalCalendarModal(root);
    }
    const canOpenPendingMemberEvent = isAccountManager(appUserSession) || canRequestCalendarEventChanges(appUserSession);
    if (pendingCalendarMemberCreate && canOpenPendingMemberEvent) {
      pendingCalendarMemberCreate = false;
      openCalendarModal(root, null, null);
    }
    if (pendingCalendarMemberEditId && canOpenPendingMemberEvent) {
      const editId = pendingCalendarMemberEditId;
      pendingCalendarMemberEditId = "";
      const event = calendarEvents.find((ev) => ev.id === editId);
      if (event && canEditCalendarEventForSession(event)) openCalendarModal(root, event, null);
    }
  } catch (err) {
    revealReadyContent(root);
    root.innerHTML = `<p class="feedback-empty">Could not load calendar: ${escapeHtml(err.message)}</p>`;
  }
}

function getRecurringEventsForMonth(year, month) {
  return [];
}

function renderCalendarView(root) {
  revealReadyContent(root);

  const canManageCalendar = isAccountManager(appUserSession);
  const canRequestCalendar = canRequestCalendarEventChanges(appUserSession);
  const canAddCalendarEvent = canManageCalendar || canRequestCalendar;
  const viewerEvents = calendarEventsForCurrentViewer();
  const now   = new Date();
  const year  = calendarYear;
  const month = calendarMonth;

  const firstDay   = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName   = new Date(year, month, 1).toLocaleString("en-US", { month: "long" });

  // Group events by date string "YYYY-MM-DD" — recurring first so they appear at top
  const byDate = {};
  getRecurringEventsForMonth(year, month).forEach((ev) => {
    const d = ev.startAt.slice(0, 10);
    if (!byDate[d]) byDate[d] = [];
    byDate[d].push(ev);
  });
  viewerEvents.forEach((ev) => {
    const d = calendarTimestampDateKey(ev.startAt, ev.allDay);
    if (!byDate[d]) byDate[d] = [];
    byDate[d].push(ev);
  });

  // Build day cells
  let cells = "";
  for (let blank = 0; blank < firstDay; blank++) {
    cells += `<div class="cal-cell cal-cell-blank"></div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso     = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dayEvs  = (byDate[iso] || []).filter((ev) => !ev.detailOnly);
    const isToday = iso === facilityDateKey(now);
    const dayEventRows = dayEvs.slice(0, 3).map((ev) => {
      const color = EVENT_COLORS[ev.eventType] || "#8a97a8";
      const title = escapeHtml(ev.title || "Event");
      const pendingTitle = ev.pendingRequestId ? `${title} (pending)` : title;
      return `
        <div class="cal-day-mini-event${ev.pendingRequestId ? " cal-day-mini-event-pending" : ""}">
          <span class="cal-dot" style="background:${color}"></span>
          <span class="cal-day-mini-title">${pendingTitle}</span>
        </div>`;
    }).join("");
    const overflowCount = dayEvs.length - 3;
    const overflowRow = overflowCount > 0
      ? `<div class="cal-day-mini-more">+${overflowCount} more</div>`
      : "";

    cells += `
      <div class="cal-cell${isToday ? " cal-today" : ""}" data-cal-date="${iso}">
        <span class="cal-day-num">${d}</span>
        <div class="cal-dots">${dayEventRows}${overflowRow}</div>
      </div>`;
  }

  root.innerHTML = `
    ${renderCalendarRequestNotice()}
    ${renderCalendarRequestsAdminPanel()}
    <div class="cal-toolbar">
      <button class="app-admin-btn app-admin-btn-secondary cal-nav" id="calPrev">&#8249;</button>
      <span class="cal-month-label">${monthName} ${year}</span>
      <button class="app-admin-btn app-admin-btn-secondary cal-nav" id="calNext">&#8250;</button>
      ${canAddCalendarEvent ? `<button class="app-admin-btn app-admin-btn-primary cal-new-btn" id="calNewEvent">+ New Event</button>` : ""}
    </div>

    <div class="cal-grid">
      <div class="cal-header">Sun</div>
      <div class="cal-header">Mon</div>
      <div class="cal-header">Tue</div>
      <div class="cal-header">Wed</div>
      <div class="cal-header">Thu</div>
      <div class="cal-header">Fri</div>
      <div class="cal-header">Sat</div>
      ${cells}
    </div>

    <div id="calDayPanel" class="cal-day-panel" hidden></div>

    <div id="calHoursModal" class="cal-modal" hidden>
      <div class="cal-modal-inner">
        <h3 id="calHoursTitle" class="cal-modal-heading">Facility Hours</h3>
        <div id="calHoursError" class="feedback-error" hidden></div>
        <label class="cal-checkbox-line">
          <input id="calHoursClosed" type="checkbox" />
          Closed this day
        </label>
        <div class="cal-field-row">
          <label class="cal-field-label">Start
            <input id="calHoursStart" class="rorc-input" type="time" />
          </label>
          <label class="cal-field-label">End
            <input id="calHoursEnd" class="rorc-input" type="time" />
          </label>
        </div>
        <div class="cal-modal-actions">
          <button class="app-admin-btn app-admin-btn-secondary" id="calHoursDefault" type="button">Use Default</button>
          <button class="app-admin-btn app-admin-btn-secondary" id="calHoursCancel">Cancel</button>
          <button class="app-admin-btn app-admin-btn-primary" id="calHoursSave">Save Hours</button>
        </div>
      </div>
    </div>

    <div id="calEventModal" class="cal-modal" hidden>
      <div class="cal-modal-inner">
        <h3 id="calModalTitle" class="cal-modal-heading">New Event</h3>
        <div id="calModalError" class="feedback-error" hidden></div>
        <div id="calRequesterInfo" class="cal-requester-info" hidden></div>

        <label class="cal-field-label">Title
          <input id="calEvTitle" class="rorc-input" type="text" maxlength="200" placeholder="Event title" />
        </label>
        <label class="cal-field-label">Type
          <select id="calEvType" class="rorc-input">
            ${Object.entries(EVENT_LABELS).map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}
          </select>
        </label>
        <label class="cal-field-label">Date
          <input id="calEvDate" class="rorc-input" type="date" />
        </label>
        <div class="cal-field-row">
          <label class="cal-field-label">Start Time
            <input id="calEvStart" class="rorc-input" type="time" />
          </label>
          <label class="cal-field-label">End Time
            <input id="calEvEnd" class="rorc-input" type="time" />
          </label>
        </div>
        <label class="cal-field-label cal-field-check">
          <input id="calEvAllDay" type="checkbox" />
          All Day
        </label>
        <label class="cal-field-label cal-field-check">
          <input id="calEvPublic" type="checkbox" />
          Public event (visible on website)
        </label>
        <label class="cal-field-label cal-field-check">
          <input id="calEvDetailOnly" type="checkbox" />
          Show only in day details (hide from month cells)
        </label>
        <label class="cal-field-label">Description (optional)
          <textarea id="calEvDesc" class="rorc-input" rows="3" placeholder="Any notes…"></textarea>
        </label>
        <label id="calSeriesEditScopeField" class="cal-field-label" hidden>Apply booking changes to
          <select id="calSeriesEditScope" class="rorc-input"><option value="this">This occurrence</option><option value="following">This and following occurrences</option><option value="all">Entire series</option></select>
          <small>Series edits change title and access/public times. Dates can change for one occurrence. Finalized bookings require billing review.</small>
        </label>
        <div class="cal-recurring-box">
          <label class="cal-field-label cal-field-check">
            <input id="calEvRecurring" type="checkbox" />
            Is this recurring?
          </label>
          <div id="calRecurringFields" class="cal-recurring-fields" hidden>
            <div class="cal-field-row">
              <label class="cal-field-label">Repeat every
                <input id="calRecurringEvery" class="rorc-input" type="number" min="1" max="24" value="1" />
              </label>
              <label class="cal-field-label">Unit
                <select id="calRecurringUnit" class="rorc-input">
                  <option value="day">day</option>
                  <option value="week" selected>week</option>
                  <option value="month">month</option>
                  <option value="year">year</option>
                </select>
              </label>
            </div>
            <div class="cal-recurring-days" role="group" aria-label="Recurring days">
              <label><input type="checkbox" data-rec-day="0" />Sun</label>
              <label><input type="checkbox" data-rec-day="1" />Mon</label>
              <label><input type="checkbox" data-rec-day="2" />Tue</label>
              <label><input type="checkbox" data-rec-day="3" />Wed</label>
              <label><input type="checkbox" data-rec-day="4" />Thu</label>
              <label><input type="checkbox" data-rec-day="5" />Fri</label>
              <label><input type="checkbox" data-rec-day="6" />Sat</label>
            </div>
            <fieldset class="cal-recurring-ends">
              <legend>Ends</legend>

              <label><input type="radio" name="calRecurringEndsMode" value="on" /> On</label>
              <input id="calRecurringEndDate" class="rorc-input" type="date" disabled />
              <label><input type="radio" name="calRecurringEndsMode" value="after" checked /> After</label>
              <input id="calRecurringCount" class="rorc-input" type="number" min="1" max="240" value="12" disabled />
            </fieldset>
            <label class="cal-field-label">Excluded dates or breaks
              <textarea id="calRecurringExclusions" class="rorc-input" rows="3" placeholder="2026-12-21 to 2027-01-01"></textarea>
            </label>
            <p class="cal-recurring-note">Use full dates (YYYY-MM-DD), one per line, or inclusive ranges separated by “to”. Confirm weekdays and access times before saving.</p>
            <div id="calRecurringPreview" class="cal-recurring-preview" role="status" aria-live="polite"></div>
          </div>
        </div>

        <details id="calRentalDetails" class="cal-rental-details" hidden>
          <summary>Booking details</summary>
          <div class="cal-rental-fields">
            <label class="cal-field-label">Contact Name
              <input id="calRentalContactName" class="rorc-input" type="text" placeholder="Start typing an active member name" autocomplete="off" />
              <div id="calRentalContactSuggestions" class="cal-rental-contact-suggestions" hidden></div>
            </label>
            <div class="cal-field-row">
              <label class="cal-field-label">Phone
                <input id="calRentalContactPhone" class="rorc-input" type="tel" />
              </label>
              <label class="cal-field-label">Email
                <input id="calRentalContactEmail" class="rorc-input" type="email" />
              </label>
            </div>
            <label class="cal-field-label">Mailing Address
              <input id="calRentalContactAddress" class="rorc-input" type="text" />
            </label>
            <div class="cal-field-row">
              <label class="cal-field-label">Rental Category
                <select id="calRentalEventType" class="rorc-input">
                  <option>Birthday Party</option>
                  <option>Private Party</option>
                  <option>Meeting</option>
                  <option>Memorial Service</option>
                  <option>Other</option>
                </select>
              </label>
              <label class="cal-field-label">Attendance
                <input id="calRentalAttendance" class="rorc-input" type="number" min="0" inputmode="numeric" />
              </label>
            </div>
            <div class="cal-field-row">
              <label class="cal-field-label">Food or drinks
                <select id="calRentalFood" class="rorc-input">
                  <option value="false">No</option>
                  <option value="true">Yes</option>
                </select>
              </label>
              <label class="cal-field-label">Alcohol
                <select id="calRentalAlcohol" class="rorc-input">
                  <option>No</option>
                  <option>Yes</option>
                </select>
              </label>
            </div>
            <div class="cal-field-row">
              <label class="cal-field-label">Private Event
                <select id="calRentalPrivateEvent" class="rorc-input">
                  <option value="true" selected>Yes - private rate</option>
                  <option value="false">No - $5/hr non-private rate</option>
                </select>
              </label>
              <label id="calRentalSpecialAccessDiscountWrap" class="cal-field-label cal-field-check" hidden>
                <input id="calRentalSpecialAccessDiscount" type="checkbox" />
                Special Access discount applied (20%)
              </label>
            </div>
            <div class="cal-rental-derived-card" aria-live="polite">
              <div class="cal-rental-derived-head">
                <span class="cal-rental-derived-kicker">Rental schedule</span>
                <strong id="calRentalScheduleSummary">Set the event date and time above.</strong>
              </div>
              <div class="cal-rental-derived-grid">
                <span>
                  <small>Billing type</small>
                  <b id="calRentalTypeSummary">All Day</b>
                </span>
                <span>
                  <small>Billable hours</small>
                  <b id="calRentalHoursSummary">-</b>
                </span>
                <span>
                  <small>Base rental</small>
                  <b id="calRentalBaseSummary">$100.00</b>
                </span>
                <span>
                  <small>Estimated total</small>
                  <b id="calRentalTotal">$100.00</b>
                </span>
              </div>
              <p class="cal-rental-derived-note">Uses the event date and time above, matching the public rental form.</p>
            </div>
            <input id="calRentalType" type="hidden" value="all_day" />
            <input id="calRentalHours" type="hidden" value="" />
            <input id="calRentalPublicStart" type="hidden" value="" />
            <input id="calRentalPublicEnd" type="hidden" value="" />
            <div class="cal-rental-addon-grid">
              <label><input id="calRentalCleaning" type="checkbox" /> Standard Maintenance Fee</label>
              <label><input id="calRentalTables" type="checkbox" /> Tables</label>
              <label><input id="calRentalChairs" type="checkbox" /> Chairs</label>
              <label><input id="calRentalTarp" type="checkbox" /> Tarp</label>
              <label><input id="calRentalHeater" type="checkbox" /> Heater</label>
              <label><input id="calRentalAc" type="checkbox" /> AC ($2/hr)</label>
              <label><input id="calRentalEarlySetup" type="checkbox" /> Early setup</label>
              <label><input id="calRentalEarlyDay" type="checkbox" /> Extra day early</label>
              <label><input id="calRentalLateCleanup" type="checkbox" /> Late cleanup</label>
              <label><input id="calRentalLateDay" type="checkbox" /> Extra day late</label>
            </div>
            <label class="cal-field-label">Admin Notes
              <textarea id="calRentalAdminNotes" class="rorc-input" rows="3"></textarea>
            </label>
          </div>
        </details>

        <div id="calRentalInfo" class="cal-rental-info" hidden></div>

        <div class="cal-modal-actions">
          <button class="app-admin-btn app-admin-btn-secondary" id="calModalCancel">Cancel</button>
          <button class="app-admin-btn app-admin-btn-primary" id="calModalSave">Save Event</button>
          <button class="app-admin-btn app-admin-btn-danger" id="calModalDelete" hidden>Delete</button>
        </div>
      </div>
    </div>

  `;

  bindCalendarEvents(root);
}

function bindCalendarEvents(root) {
  const canManageCalendar = isAccountManager(appUserSession);
  const canRequestCalendar = canRequestCalendarEventChanges(appUserSession);
  const canEditCalendar = canManageCalendar || canRequestCalendar;

  root.querySelector("#calPrev").addEventListener("click", () => {
    calendarMonth--;
    if (calendarMonth < 0) { calendarMonth = 11; calendarYear--; }
    renderCalendarView(root);
  });

  root.querySelector("#calNext").addEventListener("click", () => {
    calendarMonth++;
    if (calendarMonth > 11) { calendarMonth = 0; calendarYear++; }
    renderCalendarView(root);
  });

  root.querySelector("#calNewEvent")?.addEventListener("click", () => {
    openCalendarModal(root, null, null);
  });

  root.querySelectorAll(".cal-cell[data-cal-date]").forEach((cell) => {
    cell.addEventListener("click", () => {
      const date = cell.dataset.calDate;
      showCalDayPanel(root, date);
    });
  });

  root.querySelector("#calModalCancel")?.addEventListener("click", () => {
    root.querySelector("#calEventModal").hidden = true;
  });

  if (canManageCalendar) {
    root.querySelectorAll("[data-calendar-request-action]").forEach((button) => {
      button.addEventListener("click", () => {
        reviewCalendarEventRequest(root, button.dataset.requestId, button.dataset.calendarRequestAction);
      });
    });
  }

  if (!canEditCalendar) return;

  root.querySelector("#calModalSave")?.addEventListener("click", () => saveCalendarEvent(root));
  root.querySelector("#calModalDelete")?.addEventListener("click", () => deleteCalendarEvent(root));
  if (canManageCalendar) {
    root.querySelector("#calHoursCancel")?.addEventListener("click", () => {
      root.querySelector("#calHoursModal").hidden = true;
    });
    root.querySelector("#calHoursSave")?.addEventListener("click", () => {
      saveFacilityHoursFromModal(root);
    });
    root.querySelector("#calHoursDefault")?.addEventListener("click", () => {
      saveFacilityHoursDefaultFromModal(root);
    });
    root.querySelector("#calHoursClosed")?.addEventListener("change", () => {
      syncFacilityHoursModalState(root);
    });
  }
  root.querySelector("#calEvType")?.addEventListener("change", () => {
    syncCalendarRentalDetailsVisibility(root);
    syncRecurringVisibility(root);
    syncCalendarRentalScheduleFromEvent(root);
  });
  ["calEvDate", "calEvStart", "calEvEnd", "calEvAllDay"].forEach((id) => {
    const field = root.querySelector(`#${id}`);
    field?.addEventListener("input", () => syncCalendarRentalScheduleFromEvent(root));
    field?.addEventListener("change", () => syncCalendarRentalScheduleFromEvent(root));
  });
  root.querySelector("#calEvRecurring")?.addEventListener("change", () => syncRecurringVisibility(root));
  root.querySelector("#calRecurringUnit")?.addEventListener("change", () => syncRecurringVisibility(root));
  root.querySelectorAll("input[name='calRecurringEndsMode']").forEach((radio) => {
    radio.addEventListener("change", () => syncRecurringVisibility(root));
  });
  root.querySelector("#calRecurringFields")?.addEventListener("input", () => updateCalendarRecurringPreview(root));
  root.querySelector("#calEvDate")?.addEventListener("input", () => updateCalendarRecurringPreview(root));
  if (canManageCalendar) {
    bindCalendarRentalContactAutocomplete(root);
  }
  [
    "calRentalPrivateEvent",
    "calRentalSpecialAccessDiscount",
    "calRentalCleaning",
    "calRentalTables",
    "calRentalChairs",
    "calRentalTarp",
    "calRentalHeater",
    "calRentalAc",
    "calRentalEarlySetup",
    "calRentalEarlyDay",
    "calRentalLateCleanup",
    "calRentalLateDay"
  ].forEach((id) => {
    const field = root.querySelector(`#${id}`);
    field?.addEventListener("input", () => {
      if (id === "calRentalPrivateEvent") syncCalendarRentalScheduleFromEvent(root);
      else {
        syncExclusiveRentalExtensionChecks(field, [
          [root.querySelector("#calRentalEarlySetup"), root.querySelector("#calRentalEarlyDay")],
          [root.querySelector("#calRentalLateCleanup"), root.querySelector("#calRentalLateDay")]
        ]);
        updateCalendarRentalTotal(root);
      }
    });
    field?.addEventListener("change", () => {
      if (id === "calRentalPrivateEvent") syncCalendarRentalScheduleFromEvent(root);
      else {
        syncExclusiveRentalExtensionChecks(field, [
          [root.querySelector("#calRentalEarlySetup"), root.querySelector("#calRentalEarlyDay")],
          [root.querySelector("#calRentalLateCleanup"), root.querySelector("#calRentalLateDay")]
        ]);
        updateCalendarRentalTotal(root);
      }
    });
  });
}

function calendarJumpToDate(dateIso) {
  if (!dateIso) return;
  const d = new Date(dateIso + "T12:00:00");
  calendarYear  = d.getFullYear();
  calendarMonth = d.getMonth();
}

function showCalDayPanel(root, dateIso) {
  const panel  = root.querySelector("#calDayPanel");
  const viewerEvents = calendarEventsForCurrentViewer();
  const dayEvs = viewerEvents.filter((ev) => calendarTimestampDateKey(ev.startAt, ev.allDay) === dateIso);
  const label  = new Date(dateIso + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const hasHourOverride = Boolean(facilityHourOverrides[dateIso]);
  const canManageCalendar = isAccountManager(appUserSession);
  const canRequestCalendar = canRequestCalendarEventChanges(appUserSession);
  const canAddCalendarEvent = canManageCalendar || canRequestCalendar;

  const evHtml = dayEvs.length
    ? dayEvs.map((ev) => `
        <div class="cal-day-event"${ev.id ? ` data-ev-id="${ev.id}"` : ""}>
          <span class="cal-day-event-dot" style="background:${EVENT_COLORS[ev.eventType] || "#8a97a8"}"></span>
          <div class="cal-day-event-info">
            <strong>${escapeHtml(ev.title)}</strong>
            <span>${ev.allDay ? "All Day" : escapeHtml(facilityTimeRange(ev.startAt, ev.endAt))}</span>
            ${ev.pendingRequestId ? `<span class="cal-recurring-badge">Pending approval</span>` : ""}
            ${ev.isRecurring ? `<span class="cal-recurring-badge">Recurring</span>` : ""}
            ${canManageCalendar && ev.id ? `<span class="cal-day-event-badge">${ev.isPublic ? "Public" : "Private"}</span>` : ""}
            ${canManageCalendar && ev.eventType === "rental" && ev.rentalRequestId ? `<span class="cal-day-event-badge cal-rental-link" data-rental-id="${escapeAttribute(ev.rentalRequestId)}">View Rental Request →</span>` : ""}
          </div>
          ${canEditCalendarEventForSession(ev) ? `<button class="cal-day-edit-btn" data-ev-id="${ev.id}" title="Edit">Edit</button>` : ""}
        </div>`)
      .join("")
    : `<p class="cal-day-empty">No events on this day.</p>`;

  panel.hidden = false;
  panel.innerHTML = `
    <div class="cal-day-header">
      <strong>${escapeHtml(label)}</strong>
      ${canAddCalendarEvent ? `<button class="cal-day-add-btn" data-date="${dateIso}">+ Add Event</button>` : ""}
    </div>
    <div class="cal-hours-strip">
      <span class="cal-hours-label">Facility hours</span>
      <span class="cal-hours-value">${escapeHtml(facilityHoursDisplayForDate(dateIso))}${hasHourOverride ? " (custom)" : ""}</span>
      ${canManageCalendar ? `<button class="cal-hours-edit-btn" type="button">Edit</button>` : ""}
    </div>
    ${evHtml}
  `;

  panel.querySelector(".cal-day-add-btn")?.addEventListener("click", (e) => {
    openCalendarModal(root, null, e.currentTarget.dataset.date);
  });
  panel.querySelector(".cal-hours-edit-btn")?.addEventListener("click", () => {
    openFacilityHoursModal(root, dateIso);
  });

  panel.querySelectorAll(".cal-day-edit-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ev = calendarEvents.find((e) => e.id === btn.dataset.evId);
      if (ev && canEditCalendarEventForSession(ev)) openCalendarModal(root, ev, null);
    });
  });

  panel.querySelectorAll(".cal-rental-link").forEach((link) => {
    link.style.cursor = "pointer";
    link.addEventListener("click", () => {
      highlightRentalId  = link.dataset.rentalId;
      rentalActiveFilter = rentalFilterKeyForRequest(rentalAllRequests.find((r) => r.id === highlightRentalId));
      navigateTo("rentalReviews");
    });
  });
}

function syncFacilityHoursModalState(root) {
  const closed = Boolean(root.querySelector("#calHoursClosed")?.checked);
  const startInput = root.querySelector("#calHoursStart");
  const endInput = root.querySelector("#calHoursEnd");
  if (startInput) startInput.disabled = closed;
  if (endInput) endInput.disabled = closed;
}

function openFacilityHoursModal(root, dateIso = "") {
  if (!isAccountManager(appUserSession)) return;
  const modal = root.querySelector("#calHoursModal");
  const errEl = root.querySelector("#calHoursError");
  if (!modal) return;
  if (errEl) errEl.hidden = true;
  const title = root.querySelector("#calHoursTitle");
  const dateLabel = dateIso
    ? new Date(`${dateIso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "";
  modal.dataset.date = dateIso;
  if (title) title.textContent = dateIso ? `Facility Hours - ${dateLabel}` : "Facility Hours";
  const hours = facilityHoursForDate(dateIso);
  root.querySelector("#calHoursClosed").checked = Boolean(hours.closed);
  root.querySelector("#calHoursStart").value = hours.closed ? facilityHours.start : hours.start;
  root.querySelector("#calHoursEnd").value = hours.closed ? facilityHours.end : hours.end;
  root.querySelector("#calHoursDefault").hidden = !dateIso || !facilityHourOverrides[dateIso];
  syncFacilityHoursModalState(root);
  modal.hidden = false;
}

async function saveFacilityHoursFromModal(root) {
  if (!isAccountManager(appUserSession)) return;
  const modal = root.querySelector("#calHoursModal");
  const errEl = root.querySelector("#calHoursError");
  if (errEl) errEl.hidden = true;
  const start = root.querySelector("#calHoursStart")?.value || DEFAULT_FACILITY_HOURS.start;
  const end = root.querySelector("#calHoursEnd")?.value || DEFAULT_FACILITY_HOURS.end;
  const dateIso = modal?.dataset?.date || "";
  const closed = Boolean(root.querySelector("#calHoursClosed")?.checked);
  try {
    if (!closed && (minutesFromTimeValue(start) === null || minutesFromTimeValue(end) === null || minutesFromTimeValue(end) <= minutesFromTimeValue(start))) {
      throw new Error("End time must be after start time.");
    }
    if (dateIso) {
      await saveFacilityHourOverrideToServer(dateIso, closed ? { closed: true } : { start, end });
    } else {
      await saveFacilityHoursToServer({ start, end });
    }
    modal.hidden = true;
    const selectedDate = dateIso || root.querySelector("#calDayPanel .cal-day-add-btn")?.getAttribute("data-date");
    if (selectedDate) showCalDayPanel(root, selectedDate);
  } catch (error) {
    showCalError(errEl, error.message || "Could not save facility hours.");
  }
}

async function saveFacilityHoursDefaultFromModal(root) {
  if (!isAccountManager(appUserSession)) return;
  const modal = root.querySelector("#calHoursModal");
  const errEl = root.querySelector("#calHoursError");
  const dateIso = modal?.dataset?.date || "";
  if (!dateIso) return;
  if (errEl) errEl.hidden = true;
  try {
    await saveFacilityHourOverrideToServer(dateIso, null);
    modal.hidden = true;
    showCalDayPanel(root, dateIso);
  } catch (error) {
    showCalError(errEl, error.message || "Could not reset facility hours.");
  }
}

function openCalendarModal(root, event, prefillDate) {
  const canManageCalendar = isAccountManager(appUserSession);
  const canRequestCalendar = canRequestCalendarEventChanges(appUserSession);
  if (!canManageCalendar && !canRequestCalendar) return;
  if (!canManageCalendar && event && !canEditCalendarEventForSession(event)) return;
  const modal     = root.querySelector("#calEventModal");
  const titleEl   = root.querySelector("#calModalTitle");
  const deleteBtn = root.querySelector("#calModalDelete");
  const errEl     = root.querySelector("#calModalError");
  const rentalInfo = root.querySelector("#calRentalInfo");
  const requesterInfo = root.querySelector("#calRequesterInfo");

  errEl.hidden = true;
  modal.dataset.recurringOperationId = "";
  modal.dataset.recurringOperationCommand = "";
  modal.dataset.evId = event ? event.id : "";
  modal.dataset.rentalRequestId = event?.rentalRequestId || "";
  modal.dataset.seriesId = event ? parseSeriesToken(event.createdBy) : "";
  root.querySelector("#calSeriesEditScopeField").hidden = !(canManageCalendar && event?.rentalRequestId && modal.dataset.seriesId);
  root.querySelector("#calSeriesEditScope").value = "this";
  modal.dataset.createdBy = event?.createdBy || "admin";
  modal.dataset.rentalLoaded = "";
  modal.dataset.originalStart = event ? facilityTimeInputValue(event.startAt) : "";
  modal.dataset.originalEnd = event ? facilityTimeInputValue(event.endAt) : "";
  modal.dataset.originalAllDay = event ? String(Boolean(event.allDay)) : "false";
  modal.dataset.rentalPublicStart = "";
  modal.dataset.rentalPublicEnd = "";
  modal.dataset.rentalAccessStart = "";
  modal.dataset.rentalAccessEnd = "";
  modal.dataset.calendarOwnerId = event ? calendarOwnerIdFromCreatedBy(event.createdBy) : "";
  modal.dataset.calendarOwnerAccountId = "";
  modal.dataset.calendarOwnerName = "";

  titleEl.textContent = canManageCalendar
    ? (event ? "Edit Event" : "New Event")
    : (event ? "Request Event Edit" : "Request New Event");
  deleteBtn.hidden    = !event || (!canManageCalendar && !canEditCalendarEventForSession(event));
  deleteBtn.textContent = canManageCalendar ? "Delete" : "Request Delete";

  root.querySelector("#calEvTitle").value   = event ? event.title : "";
  root.querySelector("#calEvType").value    = canManageCalendar && event ? normalizeEventTypeForUi(event.eventType) : "rorc";
  root.querySelector("#calEvDate").value    = event ? calendarTimestampDateKey(event.startAt, event.allDay) : (prefillDate || "");
  root.querySelector("#calEvStart").value   = event ? facilityTimeInputValue(event.startAt) : "";
  root.querySelector("#calEvEnd").value     = event ? facilityTimeInputValue(event.endAt) : "";
  root.querySelector("#calEvAllDay").checked  = event ? event.allDay : false;
  root.querySelector("#calEvPublic").checked  = canManageCalendar ? (event ? event.isPublic : false) : true;
  root.querySelector("#calEvDetailOnly").checked = event ? Boolean(event.detailOnly) : false;
  root.querySelector("#calEvDesc").value    = event ? (event.description || "") : "";
  root.querySelector("#calEvRecurring").checked = false;
  root.querySelector("#calRecurringExclusions").value = "";
  root.querySelector("#calRecurringEvery").value = "1";
  root.querySelector("#calRecurringUnit").value = "week";
  root.querySelector("input[name='calRecurringEndsMode'][value='after']").checked = true;
  root.querySelector("#calRecurringEndDate").value = "";
  root.querySelector("#calRecurringEndDate").disabled = true;
  root.querySelector("#calRecurringCount").value = "12";
  root.querySelectorAll("[data-rec-day]").forEach((input) => {
    input.checked = false;
  });
  const seedDate = root.querySelector("#calEvDate").value;
  if (seedDate) {
    const seedDow = new Date(`${seedDate}T12:00:00`).getDay();
    const seedInput = root.querySelector(`[data-rec-day="${seedDow}"]`);
    if (seedInput) seedInput.checked = true;
  }

  const typeField = root.querySelector("#calEvType");
  const publicField = root.querySelector("#calEvPublic");
  if (typeField) typeField.disabled = !canManageCalendar;
  if (publicField) publicField.disabled = !canManageCalendar;

  if (requesterInfo) {
    const snapshot = currentMemberCalendarSnapshot();
    requesterInfo.hidden = canManageCalendar;
    requesterInfo.innerHTML = canManageCalendar ? "" : `
      <span class="cal-requester-kicker">Submitted as</span>
      <strong>${escapeHtml(snapshot.memberName || "Member account")}</strong>
      <span>${escapeHtml(snapshot.accountType)}${snapshot.emailAddress ? ` · ${escapeHtml(snapshot.emailAddress)}` : ""}${snapshot.phoneNumber ? ` · ${escapeHtml(snapshot.phoneNumber)}` : ""}</span>
      <small>Your member details are attached to this request and cannot be edited here.</small>
    `;
  }

  resetCalendarRentalFields(root, event?.title || "");
  syncCalendarRentalDetailsVisibility(root, canManageCalendar && !event && normalizeEventTypeForUi(root.querySelector("#calEvType").value) === "rental");
  syncRecurringVisibility(root);
  if (!canManageCalendar) {
    root.querySelector("#calRentalDetails").hidden = true;
    root.querySelector("#calRentalDetails").open = false;
  }

  rentalInfo.hidden = true;
  rentalInfo.innerHTML = "";

  if (canManageCalendar && event?.rentalRequestId) {
    loadCalRentalInfo(root, event.rentalRequestId);
  }

  const saveBtn = root.querySelector("#calModalSave");
  if (saveBtn) saveBtn.textContent = canManageCalendar ? "Save Event" : "Submit Request";
  modal.hidden = false;
  const previousAccountSelector = modal.querySelector("[data-related-account]");
  previousAccountSelector?.accountSaveObserver?.disconnect();
  previousAccountSelector?.closest("label")?.remove();
  addFormAccountSelector(modal.querySelector(".cal-modal-inner"), "calendar", Boolean(event));
}

function syncRecurringVisibility(root) {
  const modal = root.querySelector("#calEventModal");
  const recurringToggle = root.querySelector("#calEvRecurring");
  const recurringFields = root.querySelector("#calRecurringFields");
  const recurringUnit = root.querySelector("#calRecurringUnit")?.value || "week";
  const daysWrap = root.querySelector(".cal-recurring-days");
  const endsMode = root.querySelector("input[name='calRecurringEndsMode']:checked")?.value || "never";
  const endDateInput = root.querySelector("#calRecurringEndDate");
  const countInput = root.querySelector("#calRecurringCount");
  const isEditing = Boolean(modal?.dataset?.evId);
  const allowed = !isEditing;
  recurringToggle.disabled = !allowed;
  if (!allowed) recurringToggle.checked = false;
  recurringFields.hidden = !(allowed && recurringToggle.checked);
  if (daysWrap) daysWrap.style.display = recurringUnit === "week" && allowed && recurringToggle.checked ? "flex" : "none";
  if (endDateInput) endDateInput.disabled = endsMode !== "on";
  if (countInput) countInput.disabled = endsMode !== "after";
  updateCalendarRecurringPreview(root);
}

function buildRecurringDateList(seedDate, selectedDays, maxOccurrences) {
  const dates = [];
  const startDate = new Date(`${seedDate}T12:00:00`);
  if (Number.isNaN(startDate.getTime())) return dates;
  const targetDays = new Set(selectedDays);
  const cursor = new Date(startDate);
  let guard = 0;
  while (dates.length < maxOccurrences && guard < 420) {
    guard += 1;
    const dow = cursor.getDay();
    if (targetDays.has(dow)) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function normalizeTimeFieldValue(value) {
  const match = String(value || "").match(/([01]\d|2[0-3]):([0-5]\d)/);
  return match ? `${match[1]}:${match[2]}` : "";
}

function addDaysLocal(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonthsLocal(date, months) {
  const next = new Date(date);
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  const endOfMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, endOfMonth));
  return next;
}

function addYearsLocal(date, years) {
  const next = new Date(date);
  const month = next.getMonth();
  const day = next.getDate();
  next.setFullYear(next.getFullYear() + years, month, 1);
  const endOfMonth = new Date(next.getFullYear(), month + 1, 0).getDate();
  next.setDate(Math.min(day, endOfMonth));
  return next;
}

function parseRecurringExclusions(value) { return RORCRecurringDates.parseRecurringExclusions(value); }
function buildRecurringDateSeries(options) { return RORCRecurringDates.buildRecurringDateSeries(options); }

function calendarRecurringOptions(root) {
  return {
    seedDate: root.querySelector("#calEvDate").value,
    selectedDays: [...root.querySelectorAll("[data-rec-day]:checked")].map((input) => Number(input.dataset.recDay)),
    every: Number(root.querySelector("#calRecurringEvery").value),
    unit: root.querySelector("#calRecurringUnit").value,
    endMode: root.querySelector("input[name='calRecurringEndsMode']:checked")?.value,
    endDate: root.querySelector("#calRecurringEndDate").value,
    occurrences: Number(root.querySelector("#calRecurringCount").value),
    exclusions: root.querySelector("#calRecurringExclusions").value
  };
}

function updateCalendarRecurringPreview(root) {
  const preview = root.querySelector("#calRecurringPreview");
  if (!preview) return;
  try {
    const dates = buildRecurringDateSeries(calendarRecurringOptions(root));
    preview.textContent = dates.length ? `${dates.length} occurrences: ${dates.join(", ")}. Each rental keeps its own booking and billing reference.` : "No occurrences remain. Adjust the dates or exclusions.";
  } catch (error) { preview.textContent = error.message; }
}

async function preflightRecurringRentals(root, dates) {
  const response = await fetch("/api/events?booked=true");
  const body = await response.json();
  if (!response.ok || !body.success) throw new Error("Could not check availability. No recurring bookings were saved.");
  const windows = dates.flatMap((date) => {
    const rental = collectCalendarRentalPayload(root, { title: "Preview", date, start: normalizeTimeFieldValue(root.querySelector("#calEvStart").value), end: normalizeTimeFieldValue(root.querySelector("#calEvEnd").value), allDay: root.querySelector("#calEvAllDay").checked });
    const blocks = [{ date, start: rental.event_start_time, end: rental.event_end_time }];
    const adjacent = (delta) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + delta); return d.toISOString().slice(0, 10); };
    if (rental.addon_early_day_rental || rental.addon_early_setup) blocks.push({ date: adjacent(-1), start: rental.addon_early_day_rental ? "07:00" : "18:00", end: "21:00" });
    if (rental.addon_late_day_rental || rental.addon_late_cleanup) blocks.push({ date: adjacent(1), start: "07:00", end: rental.addon_late_day_rental ? "21:00" : "09:00" });
    return blocks;
  });
  const conflicts = windows.filter((window, index) => (body.dates || []).includes(window.date) || [...(body.blocks || []), ...windows.slice(0, index)].some((block) => block.date === window.date && window.start < block.end && block.start < window.end));
  if (conflicts.length) throw new Error(`Conflicting rental access on ${[...new Set(conflicts.map((v) => v.date))].join(", ")}. No recurring bookings were saved.`);
}

async function postRecurringRentalOperation(root, command) {
  const modal = root.querySelector("#calEventModal");
  const fingerprint = JSON.stringify(command);
  if (modal.dataset.recurringOperationCommand !== fingerprint) {
    modal.dataset.recurringOperationCommand = fingerprint;
    modal.dataset.recurringOperationId = crypto.randomUUID();
  }
  const response = await accountScopedFetch("/api/recurring-rentals", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${currentAuthSession?.access_token || ""}` }, body: JSON.stringify({ ...command, operationId: modal.dataset.recurringOperationId }) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) throw new Error(result.error || "Booking operation failed. Retry with the same settings.");
  return result;
}

function uidSeriesToken() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function parseSeriesToken(createdBy) {
  const match = String(createdBy || "").match(/(?:^|:)series:([a-zA-Z0-9_-]+)/);
  return match ? match[1] : "";
}

function createdByForSelectedCalendarOwner(root, fallbackCreatedBy = "admin") {
  const modal = root.querySelector("#calEventModal");
  const ownerId = String(modal?.dataset?.calendarOwnerId || "").trim();
  if (!ownerId) return fallbackCreatedBy;
  return `member:${ownerId}:admin`;
}

function cleanCreatedByCore(createdBy) {
  return String(createdBy || "admin")
    .replace(/(^|[:;|])detail(?:$|[:;|])/g, "")
    .replace(/[:;|]{2,}/g, ":")
    .replace(/^[:;|]|[:;|]$/g, "")
    || "admin";
}

function isSameOrAfterFacilityDate(aIso, bIso) {
  return calendarTimestampDateKey(aIso) >= calendarTimestampDateKey(bIso);
}

async function openRecurringDeleteScopeDialog({ rental = false } = {}) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "member-delete-confirm-overlay";
    overlay.style.position = "fixed";
    overlay.style.zIndex = "1200";
    overlay.innerHTML = `
      <section class="member-delete-confirm-dialog" role="dialog" aria-modal="true" aria-label="${rental ? "Cancel recurring bookings" : "Delete recurring event"}">
        <h3>${rental ? "Cancel recurring bookings" : "Delete recurring event"}</h3>
        ${rental ? "<p>Booking records, payments and invoices are retained for staff review.</p>" : ""}
        <div class="recurring-delete-options">
          <label><input type="radio" name="recurringDeleteScope" value="this" checked /> This event</label>
          <label><input type="radio" name="recurringDeleteScope" value="following" /> This and following events</label>
          <label><input type="radio" name="recurringDeleteScope" value="all" /> All events</label>
        </div>
        <footer>
          <button class="member-delete-confirm-cancel" type="button">Cancel</button>
          <button class="member-delete-confirm-accept" type="button">OK</button>
        </footer>
      </section>
    `;

    const close = (scope) => {
      overlay.remove();
      document.removeEventListener("keydown", onKeydown);
      resolve(scope);
    };
    const onKeydown = (event) => {
      if (event.key === "Escape") close("");
    };

    overlay.querySelector(".member-delete-confirm-cancel")?.addEventListener("click", () => close(""));
    overlay.querySelector(".member-delete-confirm-accept")?.addEventListener("click", () => {
      const selected = overlay.querySelector("input[name='recurringDeleteScope']:checked");
      close(selected?.value || "this");
    });
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close("");
    });
    document.addEventListener("keydown", onKeydown);
    document.body.appendChild(overlay);
  });
}

function openNewRentalCalendarModal(root) {
  openCalendarModal(root, null, null);
  root.querySelector("#calEvType").value = "rental";
  syncCalendarRentalDetailsVisibility(root, true);
  syncCalendarRentalScheduleFromEvent(root);
}

function syncCalendarRentalDetailsVisibility(root, shouldOpen = false) {
  const details = root.querySelector("#calRentalDetails");
  if (!details) return;
  const isRental = normalizeEventTypeForUi(root.querySelector("#calEvType")?.value) === "rental";
  details.hidden = !isRental;
  if (isRental && shouldOpen) details.open = true;
  if (!isRental) details.open = false;
  syncCalendarRentalScheduleFromEvent(root);
}

function calendarRentalDerivedSchedule(root) {
  const modal = root.querySelector("#calEventModal");
  const existingLoadedRental = Boolean(modal?.dataset?.rentalRequestId && modal.dataset.rentalLoaded === "true");
  if (existingLoadedRental) {
    const accessStart = normalizeTimeFieldValue(root.querySelector("#calRentalPublicStart")?.value || modal.dataset.rentalAccessStart || "");
    const accessEnd = normalizeTimeFieldValue(root.querySelector("#calRentalPublicEnd")?.value || modal.dataset.rentalAccessEnd || "");
    const rentalType = root.querySelector("#calRentalType")?.value === "hourly" ? "hourly" : "all_day";
    const durationMinutes = minutesFromTimeValue(accessStart) !== null && minutesFromTimeValue(accessEnd) !== null
      ? minutesFromTimeValue(accessEnd) - minutesFromTimeValue(accessStart)
      : 0;
    const rentalHours = rentalType === "hourly"
      ? rentalHoursValue(rentalHoursFromMinutes(durationMinutes) || root.querySelector("#calRentalHours")?.value || 1)
      : "";
    return {
      ready: Boolean(accessStart && accessEnd),
      rentalType,
      rentalHours,
      accessStart,
      accessEnd,
      summary: accessStart && accessEnd
        ? `Rental access from linked request: ${formatHourLabel(accessStart)} - ${formatHourLabel(accessEnd)}`
        : "Linked rental access is missing."
    };
  }

  const date = root.querySelector("#calEvDate")?.value || "";
  const allDay = Boolean(root.querySelector("#calEvAllDay")?.checked);
  const start = normalizeTimeFieldValue(root.querySelector("#calEvStart")?.value || "");
  const end = normalizeTimeFieldValue(root.querySelector("#calEvEnd")?.value || "");
  const hoursForDate = date ? facilityHoursForDate(date) : facilityHours;
  const facilityStart = !hoursForDate?.closed && hoursForDate?.start ? hoursForDate.start : DEFAULT_FACILITY_HOURS.start;
  const facilityEnd = !hoursForDate?.closed && hoursForDate?.end ? hoursForDate.end : DEFAULT_FACILITY_HOURS.end;
  const facilityStartMinutes = minutesFromTimeValue(facilityStart);
  const facilityEndMinutes = minutesFromTimeValue(facilityEnd);

  if (allDay) {
    return {
      ready: true,
      rentalType: "all_day",
      rentalHours: "",
      accessStart: facilityStart,
      accessEnd: facilityEnd,
      summary: `All day rental access: ${formatHourLabel(facilityStart)} - ${formatHourLabel(facilityEnd)}`
    };
  }

  const startMinutes = minutesFromTimeValue(start);
  const endMinutes = minutesFromTimeValue(end);
  if (!start || !end || startMinutes === null || endMinutes === null) {
    return {
      ready: false,
      rentalType: "all_day",
      rentalHours: "",
      accessStart: "",
      accessEnd: "",
      summary: "Set the event start and end time above."
    };
  }
  if (endMinutes <= startMinutes) {
    return {
      ready: false,
      rentalType: "all_day",
      rentalHours: "",
      accessStart: "",
      accessEnd: "",
      summary: "End time must be after start time."
    };
  }

  const duration = endMinutes - startMinutes;
  const isStandardDay = facilityStartMinutes !== null
    && facilityEndMinutes !== null
    && startMinutes === facilityStartMinutes
    && endMinutes === facilityEndMinutes;
  const rentalType = (isStandardDay || duration > 9 * 60) ? "all_day" : "hourly";
  const rentalHours = rentalType === "hourly"
    ? rentalHoursValue(rentalHoursFromMinutes(duration))
    : "";

  return {
    ready: true,
    rentalType,
    rentalHours,
    accessStart: start,
    accessEnd: end,
    summary: `Rental access: ${formatHourLabel(start)} - ${formatHourLabel(end)}`
  };
}

function syncCalendarRentalScheduleFromEvent(root) {
  const details = root.querySelector("#calRentalDetails");
  if (!details) return;
  const schedule = calendarRentalDerivedSchedule(root);
  const typeInput = root.querySelector("#calRentalType");
  const hoursInput = root.querySelector("#calRentalHours");
  const startInput = root.querySelector("#calRentalPublicStart");
  const endInput = root.querySelector("#calRentalPublicEnd");
  const summaryEl = root.querySelector("#calRentalScheduleSummary");
  const typeSummary = root.querySelector("#calRentalTypeSummary");
  const hoursSummary = root.querySelector("#calRentalHoursSummary");
  const baseSummary = root.querySelector("#calRentalBaseSummary");

  if (typeInput) typeInput.value = schedule.rentalType;
  if (hoursInput) hoursInput.value = schedule.rentalHours;
  if (startInput) startInput.value = schedule.accessStart;
  if (endInput) endInput.value = schedule.accessEnd;
  if (summaryEl) {
    summaryEl.textContent = schedule.summary;
    summaryEl.dataset.ready = schedule.ready ? "true" : "false";
  }
  const totalValues = calendarRentalTotalValues(root);
  if (typeSummary) {
    typeSummary.textContent = totalValues.isPrivateEvent
      ? (schedule.rentalType === "hourly" ? "Hourly" : "All Day")
      : "Non-private";
  }
  if (hoursSummary) {
    hoursSummary.textContent = totalValues.isPrivateEvent
      ? (schedule.rentalType === "hourly" ? rentalHoursLabel(schedule.rentalHours) : "-")
      : rentalBillableHoursLabel(rentalHoursBetween(schedule.accessStart, schedule.accessEnd, 1));
  }
  if (baseSummary) {
    const baseCents = rentalBaseCents(totalValues);
    baseSummary.textContent = schedule.ready ? formatCurrency(baseCents) : "-";
  }
  updateCalendarRentalTotal(root);
}

function calendarRentalTotalValues(root) {
  const rentalType = root.querySelector("#calRentalType")?.value === "hourly" ? "hourly" : "all_day";
  const rentalAccessStart = root.querySelector("#calRentalPublicStart")?.value || "";
  const rentalAccessEnd = root.querySelector("#calRentalPublicEnd")?.value || "";
  const earlyDay = Boolean(root.querySelector("#calRentalEarlyDay")?.checked);
  const lateDay = Boolean(root.querySelector("#calRentalLateDay")?.checked);
  return {
    rentalType,
    rentalHours: rentalType === "hourly"
      ? normalizeRentalHours(rentalHoursBetween(rentalAccessStart, rentalAccessEnd, root.querySelector("#calRentalHours")?.value || 1))
      : null,
    rentalAccessStart,
    rentalAccessEnd,
    isPrivateEvent: root.querySelector("#calRentalPrivateEvent")?.value !== "false",
    specialAccessDiscount: Boolean(root.querySelector("#calRentalSpecialAccessDiscount")?.checked),
    addonCleaningMaintenance: Boolean(root.querySelector("#calRentalCleaning")?.checked),
    addonTables: Boolean(root.querySelector("#calRentalTables")?.checked),
    addonChairs: Boolean(root.querySelector("#calRentalChairs")?.checked),
    addonTarp: Boolean(root.querySelector("#calRentalTarp")?.checked),
    addonHeater: Boolean(root.querySelector("#calRentalHeater")?.checked),
    addonAc: Boolean(root.querySelector("#calRentalAc")?.checked),
    addonEarlySetup: Boolean(root.querySelector("#calRentalEarlySetup")?.checked) && !earlyDay,
    addonEarlyDayRental: earlyDay,
    addonLateCleanup: Boolean(root.querySelector("#calRentalLateCleanup")?.checked) && !lateDay,
    addonLateDayRental: lateDay
  };
}

function calculateCalendarRentalTotalCents(root) {
  return calculateRentalTotalCents(calendarRentalTotalValues(root));
}

function updateCalendarRentalTotal(root) {
  const totalEl = root.querySelector("#calRentalTotal");
  if (!totalEl) return;
  const ready = root.querySelector("#calRentalScheduleSummary")?.dataset.ready;
  const totalText = ready === "false" ? "-" : formatCurrency(calculateCalendarRentalTotalCents(root));
  if ("value" in totalEl) totalEl.value = totalText;
  totalEl.textContent = totalText;
}

function setCalendarSpecialAccessDiscountState(root, enabled) {
  const field = root.querySelector("#calRentalSpecialAccessDiscount");
  const wrap = root.querySelector("#calRentalSpecialAccessDiscountWrap");
  const active = Boolean(enabled);
  if (field) {
    field.checked = active;
    field.disabled = false;
  }
  if (wrap) wrap.hidden = !active;
}

function resetCalendarRentalFields(root, title = "") {
  const defaults = {
    calRentalContactName: title,
    calRentalContactPhone: "",
    calRentalContactEmail: "",
    calRentalContactAddress: "",
    calRentalEventType: "Other",
    calRentalAttendance: "1",
    calRentalType: "all_day",
    calRentalHours: "",
    calRentalFood: "false",
    calRentalAlcohol: "No",
    calRentalPrivateEvent: "true",
    calRentalPublicStart: "",
    calRentalPublicEnd: "",
    calRentalAdminNotes: ""
  };

  Object.entries(defaults).forEach(([id, value]) => {
    const el = root.querySelector(`#${id}`);
    if (el) el.value = value;
  });

  [
    "calRentalSpecialAccessDiscount",
    "calRentalCleaning",
    "calRentalTables",
    "calRentalChairs",
    "calRentalTarp",
    "calRentalHeater",
    "calRentalAc",
    "calRentalEarlySetup",
    "calRentalEarlyDay",
    "calRentalLateCleanup",
    "calRentalLateDay"
  ].forEach((id) => {
    const el = root.querySelector(`#${id}`);
    if (el) el.checked = false;
  });
  setCalendarSpecialAccessDiscountState(root, false);
  syncCalendarRentalScheduleFromEvent(root);
}

function populateCalendarRentalFields(root, rental) {
  const values = {
    calRentalContactName: rental.contactName || "",
    calRentalContactPhone: rental.contactPhone || "",
    calRentalContactEmail: rental.contactEmail || "",
    calRentalContactAddress: rental.contactAddress || "",
    calRentalEventType: rental.eventType || "Other",
    calRentalAttendance: rental.estimatedAttendance ?? "",
    calRentalType: rental.rentalType || "all_day",
    calRentalHours: rental.rentalHours || "",
    calRentalFood: rental.foodOrDrinks ? "true" : "false",
    calRentalAlcohol: rental.alcohol === "Yes" ? "Yes" : "No",
    calRentalPrivateEvent: rental.isPrivateEvent === false ? "false" : "true",
    calRentalPublicStart: normalizeTimeFieldValue(rental.eventStartTime || ""),
    calRentalPublicEnd: normalizeTimeFieldValue(rental.eventEndTime || ""),
    calRentalAdminNotes: rental.adminNotes || ""
  };

  Object.entries(values).forEach(([id, value]) => {
    const el = root.querySelector(`#${id}`);
    if (el) el.value = value;
  });

  const checks = {
    calRentalSpecialAccessDiscount: rental.specialAccessDiscount,
    calRentalCleaning: inferRentalCleaningMaintenance(rental),
    calRentalTables: rental.addonTables,
    calRentalChairs: rental.addonChairs,
    calRentalTarp: rental.addonTarp,
    calRentalHeater: rental.addonHeater,
    calRentalAc: rental.addonAc,
    calRentalEarlySetup: rental.addonEarlySetup,
    calRentalEarlyDay: rental.addonEarlyDayRental,
    calRentalLateCleanup: rental.addonLateCleanup,
    calRentalLateDay: rental.addonLateDayRental
  };

  Object.entries(checks).forEach(([id, checked]) => {
    const el = root.querySelector(`#${id}`);
    if (el) el.checked = Boolean(checked);
  });
  setCalendarSpecialAccessDiscountState(root, rental.specialAccessDiscount);

  syncCalendarRentalScheduleFromEvent(root);
}

function bindCalendarRentalContactAutocomplete(root) {
  const input = root.querySelector("#calRentalContactName");
  const suggestions = root.querySelector("#calRentalContactSuggestions");
  if (!input || !suggestions || input.dataset.autocompleteBound === "true") return;

  const clearSelectedOwnerIfChanged = () => {
    const modal = root.querySelector("#calEventModal");
    if (!modal?.dataset?.calendarOwnerName) return;
    if (input.value.trim() === modal.dataset.calendarOwnerName) return;
    modal.dataset.calendarOwnerId = "";
    modal.dataset.calendarOwnerAccountId = "";
    modal.dataset.calendarOwnerName = "";
    setCalendarSpecialAccessDiscountState(root, false);
    updateCalendarRentalTotal(root);
  };

  const hideSuggestions = () => {
    suggestions.hidden = true;
    suggestions.innerHTML = "";
  };

  const renderSuggestions = () => {
    const query = input.value.trim().toLowerCase();
    if (!query) {
      hideSuggestions();
      return;
    }

    const matches = rentalContactAutocompleteMembers()
      .filter((member) => member.memberName.toLowerCase().includes(query))
      .slice(0, 10);

    if (!matches.length) {
      hideSuggestions();
      return;
    }

    suggestions.innerHTML = matches.map((member) => `
      <button class="cal-rental-contact-suggestion" type="button" data-rental-contact-member="${escapeAttribute(member.id)}">
        ${escapeHtml(member.memberName)}
      </button>
    `).join("");
    suggestions.hidden = false;
  };

  input.dataset.autocompleteBound = "true";
  input.addEventListener("input", () => {
    clearSelectedOwnerIfChanged();
    renderSuggestions();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      hideSuggestions();
      return;
    }
    if (event.key === "Enter" && !suggestions.hidden) {
      const first = suggestions.querySelector("[data-rental-contact-member]");
      if (first) {
        event.preventDefault();
        applyCalendarRentalContactMember(root, first.getAttribute("data-rental-contact-member"));
        hideSuggestions();
      }
    }
  });

  suggestions.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
  suggestions.addEventListener("click", (event) => {
    const button = event.target.closest("[data-rental-contact-member]");
    if (!button) return;
    applyCalendarRentalContactMember(root, button.getAttribute("data-rental-contact-member"));
    hideSuggestions();
  });
  document.addEventListener("click", (event) => {
    if (!input.contains(event.target) && !suggestions.contains(event.target)) {
      hideSuggestions();
    }
  });
}

function rentalContactAutocompleteMembers() {
  const seen = new Set();
  const inactiveTypes = new Set(["Kiosk Account", "RESTRICTED ACCOUNT", "Rental Account"]);
  const source = globalMemberDirectory.length ? globalMemberDirectory : accountMembers;
  return source
    .filter((member) => {
      if (!member?.id || seen.has(member.id)) return false;
      seen.add(member.id);
      if (!String(member.memberName || "").trim()) return false;
      return !inactiveTypes.has(canonicalAccountType(member.accountType));
    })
    .sort(sortMembers);
}

function applyCalendarRentalContactMember(root, memberId) {
  const member = findMember(memberId);
  if (!member) return;
  const modal = root.querySelector("#calEventModal");
  const isSpecialAccessMember = canonicalAccountType(member.accountType) === "Special Access Account";
  const canLinkOwner = canOwnCalendarEvents({ id: member.id, accountType: member.accountType });

  const values = {
    calRentalContactName: member.memberName || "",
    calRentalContactPhone: member.phoneNumber || "",
    calRentalContactEmail: member.emailAddress || "",
    calRentalContactAddress: member.mailingAddress || ""
  };

  Object.entries(values).forEach(([id, value]) => {
    const field = root.querySelector(`#${id}`);
    if (field) field.value = value;
  });
  if (modal) {
    modal.dataset.calendarOwnerId = canLinkOwner ? member.id : "";
    modal.dataset.calendarOwnerAccountId = canLinkOwner ? member.accountId || "" : "";
    modal.dataset.calendarOwnerName = canLinkOwner ? String(member.memberName || "").trim() : "";
  }
  setCalendarSpecialAccessDiscountState(root, isSpecialAccessMember);
  updateCalendarRentalTotal(root);
}

function collectCalendarRentalPayload(root, defaults) {
  const rentalType = root.querySelector("#calRentalType")?.value || "all_day";
  const rentalAccessStart = normalizeTimeFieldValue(root.querySelector("#calRentalPublicStart")?.value || "")
    || (defaults.allDay ? "07:00" : (defaults.start || "07:00"));
  const rentalAccessEnd = normalizeTimeFieldValue(root.querySelector("#calRentalPublicEnd")?.value || "")
    || (defaults.allDay ? "21:00" : (defaults.end || "21:00"));
  const rentalHours = rentalType === "hourly"
    ? normalizeRentalHours(rentalHoursBetween(rentalAccessStart, rentalAccessEnd, root.querySelector("#calRentalHours")?.value || 1))
    : null;
  const publicWindow = rentalPublicWindowPatch(defaults);
  const earlyDay = Boolean(root.querySelector("#calRentalEarlyDay")?.checked);
  const lateDay = Boolean(root.querySelector("#calRentalLateDay")?.checked);
  const payload = {
    title: defaults.title,
    contact_name: root.querySelector("#calRentalContactName")?.value.trim() || defaults.title || "Admin Booking",
    contact_phone: root.querySelector("#calRentalContactPhone")?.value.trim() || "",
    contact_email: root.querySelector("#calRentalContactEmail")?.value.trim() || "",
    contact_address: root.querySelector("#calRentalContactAddress")?.value.trim() || "",
    event_name: defaults.title,
    event_type: root.querySelector("#calRentalEventType")?.value || "Other",
    event_date: defaults.date,
    event_start_time: rentalAccessStart,
    event_end_time: rentalAccessEnd,
    ...publicWindow,
    estimated_attendance: Math.max(1, Number(root.querySelector("#calRentalAttendance")?.value || 1) || 1),
    food_or_drinks: root.querySelector("#calRentalFood")?.value === "true",
    alcohol: root.querySelector("#calRentalAlcohol")?.value || "No",
    is_private_event: root.querySelector("#calRentalPrivateEvent")?.value !== "false",
    special_access_discount: Boolean(root.querySelector("#calRentalSpecialAccessDiscount")?.checked),
    rental_type: rentalType,
    rental_hours: rentalHours,
    addon_cleaning_maintenance: Boolean(root.querySelector("#calRentalCleaning")?.checked),
    addon_tables: Boolean(root.querySelector("#calRentalTables")?.checked),
    addon_chairs: Boolean(root.querySelector("#calRentalChairs")?.checked),
    addon_tarp: Boolean(root.querySelector("#calRentalTarp")?.checked),
    addon_heater: Boolean(root.querySelector("#calRentalHeater")?.checked),
    addon_ac: Boolean(root.querySelector("#calRentalAc")?.checked),
    addon_early_setup: Boolean(root.querySelector("#calRentalEarlySetup")?.checked) && !earlyDay,
    addon_early_day_rental: earlyDay,
    addon_late_cleanup: Boolean(root.querySelector("#calRentalLateCleanup")?.checked) && !lateDay,
    addon_late_day_rental: lateDay,
    estimated_total_cents: calculateCalendarRentalTotalCents(root),
    adminNotes: root.querySelector("#calRentalAdminNotes")?.value.trim() || null,
    rental_status: "confirmed"
  };
  const ownerId = String(root.querySelector("#calEventModal")?.dataset?.calendarOwnerId || "").trim();
  const ownerAccountId = String(root.querySelector("#calEventModal")?.dataset?.calendarOwnerAccountId || "").trim();
  if (ownerId) payload.claimed_member_id = ownerId;
  if (ownerAccountId) payload.claimed_account_id = ownerAccountId;
  return payload;
}

function collectCalendarRentalSchedulePayload(defaults) {
  return {
    event_name: defaults.title,
    event_date: defaults.date,
    ...rentalPublicWindowPatch(defaults)
  };
}

function rentalPublicWindowPatch(defaults) {
  const originalAllDay = Boolean(defaults.originalAllDay);
  const changedCalendarWindow = originalAllDay !== Boolean(defaults.allDay)
    || String(defaults.originalStart || "") !== String(defaults.start || "")
    || String(defaults.originalEnd || "") !== String(defaults.end || "");
  const hasExistingPublicWindow = Boolean(defaults.rentalPublicStart && defaults.rentalPublicEnd);

  if (defaults.allDay) {
    return defaults.existingRentalId ? { public_event_start_time: null, public_event_end_time: null } : {};
  }

  if (!defaults.start || !defaults.end) return {};
  if (!defaults.existingRentalId || hasExistingPublicWindow || changedCalendarWindow) {
    return { public_event_start_time: defaults.start, public_event_end_time: defaults.end };
  }

  return defaults.rentalLoaded
    ? { public_event_start_time: null, public_event_end_time: null }
    : {};
}

async function loadCalRentalInfo(root, rentalRequestId) {
  const rentalInfo = root.querySelector("#calRentalInfo");
  try {
    const token = currentAuthSession?.access_token || "";
    if (!token) return;
    const res = await appApiFetch("/api/rental-reviews", {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();
    if (!res.ok || !body.success) return;
    const rental = (body.requests || []).find((r) => r.id === rentalRequestId);
    if (!rental) return;
    const modal = root.querySelector("#calEventModal");
    modal.dataset.rentalLoaded = "true";
    modal.dataset.rentalPublicStart = rental.publicEventStartTime || "";
    modal.dataset.rentalPublicEnd = rental.publicEventEndTime || "";
    modal.dataset.rentalAccessStart = normalizeTimeFieldValue(rental.eventStartTime || "");
    modal.dataset.rentalAccessEnd = normalizeTimeFieldValue(rental.eventEndTime || "");
    populateCalendarRentalFields(root, rental);

    const addons = [
      rental.isPrivateEvent === false && "Non-private event",
      rental.specialAccessDiscount && "Special Access 20% discount",
      inferRentalCleaningMaintenance(rental) && "Standard Maintenance Fee",
      rental.addonTables && "Tables",
      rental.addonChairs && "Chairs",
      rental.addonTarp && "Tarp",
      rental.addonHeater && "Heater",
      rental.addonAc && "AC ($2/hr)",
      rental.addonEarlySetup && "Early Setup",
      rental.addonEarlyDayRental && "Extra Day (Early)",
      rental.addonLateCleanup && "Late Cleanup",
      rental.addonLateDayRental && "Extra Day (Late)"
    ].filter(Boolean);

    const totalDollars = rental.estimatedTotalCents ? `$${(rental.estimatedTotalCents / 100).toFixed(2)}` : "—";
    const statusLabel = rental.rentalStatus ? rental.rentalStatus.replace(/_/g, " ") : "—";

    rentalInfo.innerHTML = `
      <div class="cal-rental-divider">Linked Rental</div>
      <div class="cal-rental-row"><span class="cal-rental-label">Contact</span><span>${escapeHtml(rental.contactName || "—")}${rental.contactPhone ? " · " + escapeHtml(rental.contactPhone) : ""}${rental.contactEmail ? " · " + escapeHtml(rental.contactEmail) : ""}</span></div>
      <div class="cal-rental-row"><span class="cal-rental-label">Event</span><span>${escapeHtml(rental.eventType || "—")} · Est. attendance: ${rental.estimatedAttendance ?? "—"}</span></div>
      <div class="cal-rental-row"><span class="cal-rental-label">Rental Access</span><span>${escapeHtml(rental.eventStartTime || "—")} – ${escapeHtml(rental.eventEndTime || "—")}</span></div>
      ${rental.publicEventStartTime && rental.publicEventEndTime ? `<div class="cal-rental-row"><span class="cal-rental-label">Public Time</span><span>${escapeHtml(rental.publicEventStartTime)} – ${escapeHtml(rental.publicEventEndTime)}</span></div>` : ""}
      ${addons.length ? `<div class="cal-rental-row"><span class="cal-rental-label">Add-ons</span><span>${escapeHtml(addons.join(", "))}</span></div>` : ""}
      <div class="cal-rental-row"><span class="cal-rental-label">Total</span><span>${totalDollars}</span></div>
      <div class="cal-rental-row"><span class="cal-rental-label">Status</span><span class="cal-rental-status">${escapeHtml(statusLabel)}</span></div>
      <button class="app-admin-btn app-admin-btn-secondary cal-rental-goto" data-rental-id="${escapeAttribute(rentalRequestId)}">Go to Rental →</button>
    `;
    rentalInfo.hidden = false;

    rentalInfo.querySelector(".cal-rental-goto").addEventListener("click", () => {
      highlightRentalId  = rentalRequestId;
      rentalActiveFilter = rentalFilterKeyForRequest(rental);
      root.querySelector("#calEventModal").hidden = true;
      navigateTo("rentalReviews");
    });
  } catch {
    // silently fail — rental info is supplementary
  }
}

async function submitMemberCalendarRequest(root, options) {
  const modal = root.querySelector("#calEventModal");
  const errEl = root.querySelector("#calModalError");
  const saveBtn = root.querySelector("#calModalSave");
  const targetEvent = options.evId ? calendarEvents.find((event) => event.id === options.evId) : null;

  if (options.evId && !canEditCalendarEventForSession(targetEvent)) {
    showCalError(errEl, "You can only change your own approved events.");
    return;
  }

  errEl.hidden = true;
  saveBtn.disabled = true;
  saveBtn.textContent = "Submitting…";

  try {
    const token = currentAuthSession?.access_token || "";
    if (!token) throw new Error("Please sign in again before submitting.");

    const requestType = options.evId ? "update" : "create";
    const requestBodies = [];

    if (options.recurringEnabled && !options.evId) {
      const dateList = buildRecurringDateSeries(calendarRecurringOptions(root));
      if (!dateList.length) throw new Error("Could not create recurrence from current settings.");
      dateList.forEach((dateKey) => {
        requestBodies.push({
          requestType,
          event: {
            title: options.title,
            event_type: "rorc",
            start_at: options.allDay ? facilityWallTimeToIso(dateKey, "00:00") : facilityWallTimeToIso(dateKey, options.start || "00:00"),
            end_at: options.allDay ? facilityWallTimeToIso(dateKey, "23:59") : facilityWallTimeToIso(dateKey, options.end || "23:59"),
            all_day: options.allDay,
            is_public: true,
            description: options.desc || null,
            detail_only: options.detailOnly
          }
        });
      });
    } else {
      requestBodies.push({
        requestType,
        targetEventId: options.evId || null,
        event: {
          title: options.title,
          event_type: "rorc",
          start_at: options.startAt,
          end_at: options.endAt,
          all_day: options.allDay,
          is_public: true,
          description: options.desc || null,
          detail_only: options.detailOnly
        }
      });
    }

    for (const requestBody of requestBodies) {
      const response = await accountScopedFetch("/api/calendar-event-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(requestBody)
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body.success === false) {
        throw new Error(body.error || "Could not submit calendar request.");
      }
    }

    calendarRequestNotice = requestBodies.length > 1
      ? `${requestBodies.length} event requests were submitted for approval.`
      : (options.evId ? "Event edit submitted for approval." : "Event submitted for approval.");
    hasOwnedCalendarEvents = true;
    updateNavigationVisibility();
    modal.hidden = true;
    await refreshCalendarPageAfterMutation();
  } catch (error) {
    showCalError(errEl, error.message || "Could not submit calendar request.");
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Submit Request";
  }
}

async function saveCalendarEvent(root) {
  const canManageCalendar = isAccountManager(appUserSession);
  const canRequestCalendar = canRequestCalendarEventChanges(appUserSession);
  if (!canManageCalendar && !canRequestCalendar) return;
  const modal  = root.querySelector("#calEventModal");
  const errEl  = root.querySelector("#calModalError");
  const saveBtn = root.querySelector("#calModalSave");
  const evId   = modal.dataset.evId;

  const title   = root.querySelector("#calEvTitle").value.trim();
  const type    = root.querySelector("#calEvType").value;
  const date    = root.querySelector("#calEvDate").value;
  const start   = normalizeTimeFieldValue(root.querySelector("#calEvStart").value);
  const end     = normalizeTimeFieldValue(root.querySelector("#calEvEnd").value);
  const allDay  = root.querySelector("#calEvAllDay").checked;
  const isPublic = root.querySelector("#calEvPublic").checked;
  const detailOnly = root.querySelector("#calEvDetailOnly").checked;
  const desc    = root.querySelector("#calEvDesc").value.trim();
  const isRentalEvent = normalizeEventTypeForUi(type) === "rental";
  if (isRentalEvent) syncCalendarRentalScheduleFromEvent(root);
  const recurringEnabled = root.querySelector("#calEvRecurring").checked && !evId;
  const recurringEvery = Math.max(1, Number(root.querySelector("#calRecurringEvery")?.value || 1) || 1);
  const recurringUnit = root.querySelector("#calRecurringUnit")?.value || "week";
  const recurringCount = Math.min(240, Math.max(1, Number(root.querySelector("#calRecurringCount")?.value || 12) || 12));
  const recurringDays = [...root.querySelectorAll("[data-rec-day]:checked")]
    .map((input) => Number(input.getAttribute("data-rec-day")))
    .filter((value) => Number.isInteger(value) && value >= 0 && value <= 6);
  const recurringEndMode = root.querySelector("input[name='calRecurringEndsMode']:checked")?.value || "never";
  const recurringEndDate = root.querySelector("#calRecurringEndDate")?.value || "";
  const rentalPublicStart = normalizeTimeFieldValue(root.querySelector("#calRentalPublicStart")?.value || "");
  const rentalPublicEnd = normalizeTimeFieldValue(root.querySelector("#calRentalPublicEnd")?.value || "");

  if (!title) { showCalError(errEl, "Title is required."); return; }
  if (!date)  { showCalError(errEl, "Date is required.");  return; }
  if (!allDay && !start) { showCalError(errEl, "Valid start time is required."); return; }
  if (!allDay && !end) { showCalError(errEl, "Valid end time is required."); return; }
  if (!allDay && end <= start) { showCalError(errEl, "End time must be after start time."); return; }
  if (recurringEnabled && recurringUnit === "week" && !recurringDays.length) { showCalError(errEl, "Select at least one recurring day."); return; }
  if (recurringEnabled && recurringEndMode === "on" && !recurringEndDate) { showCalError(errEl, "Select an end date."); return; }
  if (modal.dataset.rentalRequestId && normalizeEventTypeForUi(type) !== "rental") {
    showCalError(errEl, "Linked rental calendar events must stay set to Rental. Use Rental Category inside booking details for the rental type.");
    return;
  }
  if (normalizeEventTypeForUi(type) === "rental" && Boolean(rentalPublicStart) !== Boolean(rentalPublicEnd)) {
    showCalError(errEl, "Rental access start/end must both be filled or both be blank.");
    return;
  }

  const startAt = allDay
    ? facilityWallTimeToIso(date, "00:00")
    : facilityWallTimeToIso(date, start || "00:00");
  const endAt = allDay
    ? facilityWallTimeToIso(date, "23:59")
    : facilityWallTimeToIso(date, end || "23:59");

  if (!canManageCalendar) {
    await submitMemberCalendarRequest(root, {
      evId,
      title,
      date,
      start,
      end,
      startAt,
      endAt,
      allDay,
      detailOnly,
      desc,
      recurringEnabled,
      recurringEvery,
      recurringUnit,
      recurringCount,
      recurringDays,
      recurringEndMode,
      recurringEndDate
    });
    return;
  }

  errEl.hidden = true;
  saveBtn.disabled = true;
  saveBtn.textContent = "Saving…";

  try {
    const token  = currentAuthSession?.access_token || "";
    if (!token) throw new Error("Please sign in again before saving.");
    const method = evId ? "PATCH" : "POST";
    const existingCreatedBy = String(modal.dataset.createdBy || "admin");
    const selectedOwnerCreatedBy = createdByForSelectedCalendarOwner(root, existingCreatedBy);
    const createdByCore = cleanCreatedByCore(selectedOwnerCreatedBy);
    const createdBy = detailOnly ? `${createdByCore}:detail` : createdByCore;
    const basePayload = { title, event_type: type, start_at: startAt, end_at: endAt, all_day: allDay, is_public: isPublic, description: desc || null, created_by: createdBy };
    const payload = evId ? { ...basePayload, id: evId } : { ...basePayload };

    if (isRentalEvent && recurringEnabled) {
      const dates = buildRecurringDateSeries(calendarRecurringOptions(root));
      if (!dates.length) throw new Error("No occurrences remain. Adjust dates or exclusions.");
      const rentals = dates.map((dateKey) => collectCalendarRentalPayload(root, { title, date: dateKey, start, end, allDay, existingRentalId: "", rentalLoaded: true }));
      await postRecurringRentalOperation(root, { action: "create", rentals, isPublic });
      modal.hidden = true;
      await refreshCalendarPageAfterMutation();
      return;
    }
    if (isRentalEvent && modal.dataset.rentalRequestId && modal.dataset.seriesId) {
      if (modal.dataset.rentalLoaded !== "true") throw new Error("Wait for booking details to load before changing the series.");
      const scope = root.querySelector("#calSeriesEditScope").value;
      const rental = collectCalendarRentalPayload(root, { title, date, start, end, allDay, existingRentalId: modal.dataset.rentalRequestId, rentalLoaded: true });
      const patch = { event_name: title, event_start_time: rental.event_start_time, event_end_time: rental.event_end_time, public_event_start_time: rental.public_event_start_time || null, public_event_end_time: rental.public_event_end_time || null };
      if (scope === "this") patch.event_date = date;
      await postRecurringRentalOperation(root, { action: "update", scope, rentalRequestId: modal.dataset.rentalRequestId, patch });
      modal.hidden = true;
      await refreshCalendarPageAfterMutation();
      return;
    }

    if (isRentalEvent && !recurringEnabled) {
      const existingRentalId = modal.dataset.rentalRequestId || "";
      const rentalDefaults = {
        title,
        date,
        start,
        end,
        allDay,
        existingRentalId,
        rentalLoaded: modal.dataset.rentalLoaded === "true",
        originalStart: modal.dataset.originalStart || "",
        originalEnd: modal.dataset.originalEnd || "",
        originalAllDay: modal.dataset.originalAllDay === "true",
        rentalPublicStart: modal.dataset.rentalPublicStart || "",
        rentalPublicEnd: modal.dataset.rentalPublicEnd || "",
        rentalAccessStart: modal.dataset.rentalAccessStart || "",
        rentalAccessEnd: modal.dataset.rentalAccessEnd || ""
      };
      const rentalPayload = existingRentalId && modal.dataset.rentalLoaded !== "true"
        ? collectCalendarRentalSchedulePayload(rentalDefaults)
        : collectCalendarRentalPayload(root, rentalDefaults);
      const rrRes = await appApiFetch("/api/rental-reviews", {
        method: existingRentalId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(existingRentalId ? { id: existingRentalId, ...rentalPayload } : rentalPayload)
      });
      const rrBody = await rrRes.json();
      if (!rrRes.ok || !rrBody.success) throw new Error(rrBody.error || "Could not save rental record");
      payload.rental_request_id = existingRentalId || rrBody.id;
      if (existingRentalId && evId) {
        delete payload.start_at;
        delete payload.end_at;
        delete payload.all_day;
      }
    }

    if (recurringEnabled && !evId) {
      const dateList = buildRecurringDateSeries(calendarRecurringOptions(root));
      if (!dateList.length) throw new Error("Could not create recurrence from current settings.");
      if (isRentalEvent) await preflightRecurringRentals(root, dateList);
      const seriesId = uidSeriesToken();
      const seriesBaseCreatedBy = calendarOwnerIdFromCreatedBy(createdByCore)
        ? `${createdByCore}:series:${seriesId}`
        : `series:${seriesId}`;
      const seriesCreatedBy = detailOnly ? `${seriesBaseCreatedBy}:detail` : seriesBaseCreatedBy;
      const concurrency = 1;
      for (let i = 0; i < dateList.length; i += concurrency) {
        const chunk = dateList.slice(i, i + concurrency);
        const results = await Promise.all(chunk.map(async (dateKey) => {
          const itemStart = allDay
            ? facilityWallTimeToIso(dateKey, "00:00")
            : facilityWallTimeToIso(dateKey, start || "00:00");
          const itemEnd = allDay
            ? facilityWallTimeToIso(dateKey, "23:59")
            : facilityWallTimeToIso(dateKey, end || "23:59");
          const itemPayload = { ...payload, start_at: itemStart, end_at: itemEnd, created_by: seriesCreatedBy };
          if (isRentalEvent) {
            const rentalPayload = collectCalendarRentalPayload(root, {
              title,
              date: dateKey,
              start,
              end,
              allDay,
              existingRentalId: "",
              rentalLoaded: true,
              originalStart: "",
              originalEnd: "",
              originalAllDay: false,
              rentalPublicStart: "",
              rentalPublicEnd: "",
              rentalAccessStart: "",
              rentalAccessEnd: ""
            });
            const rrRes = await appApiFetch("/api/rental-reviews", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify(rentalPayload)
            });
            const rrBody = await rrRes.json().catch(() => ({}));
            if (!rrRes.ok || rrBody.success === false) {
              return { ok: false, body: { error: rrBody.error || "Could not save rental record" } };
            }
            itemPayload.rental_request_id = rrBody.id;
          }
          const res = await appApiFetch("/api/events", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify(itemPayload)
          });
          const body = await res.json().catch(() => ({}));
          if ((!res.ok || body.success === false) && isRentalEvent && itemPayload.rental_request_id) {
            await appApiFetch("/api/rental-reviews", {
              method: "DELETE",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ id: itemPayload.rental_request_id, deleteLinkedEvent: false })
            }).catch(() => {});
          }
          return { ok: res.ok && body.success !== false, body };
        }));
        const failed = results.find((result) => !result.ok);
        if (failed) throw new Error(failed.body?.error || "Save failed");
      }
    } else {
      const res  = await appApiFetch("/api/events", {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body.error || "Save failed");
    }

    modal.hidden = true;
    await refreshCalendarPageAfterMutation();
  } catch (err) {
    showCalError(errEl, err.message || "Could not save event.");
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save Event";
  }
}

async function deleteCalendarEvent(root) {
  const canManageCalendar = isAccountManager(appUserSession);
  const canRequestCalendar = canRequestCalendarEventChanges(appUserSession);
  if (!canManageCalendar && !canRequestCalendar) return;
  const modal = root.querySelector("#calEventModal");
  const errEl = root.querySelector("#calModalError");
  const evId  = modal.dataset.evId;
  const rentalRequestId = modal.dataset.rentalRequestId || "";
  const seriesId = modal.dataset.seriesId || "";
  if (!evId) return;

  if (!canManageCalendar) {
    const targetEvent = calendarEvents.find((ev) => ev.id === evId);
    if (!canEditCalendarEventForSession(targetEvent)) {
      showCalError(errEl, "You can only delete your own approved events.");
      return;
    }
    const confirmed = await openLinkedDeleteDialog({
      title: "Request event delete?",
      message: "This hides the event from your calendar now. Admin approval finalizes the delete.",
      confirmLabel: "Submit Delete",
      cancelLabel: "Cancel"
    });
    if (!confirmed) return;

    try {
      const token = currentAuthSession?.access_token || "";
      if (!token) throw new Error("Please sign in again before submitting.");
      const response = await accountScopedFetch("/api/calendar-event-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ requestType: "delete", targetEventId: evId })
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body.success === false) {
        throw new Error(body.error || "Could not submit delete request.");
      }
      calendarRequestNotice = "Event delete submitted for approval.";
      hasOwnedCalendarEvents = true;
      updateNavigationVisibility();
      modal.hidden = true;
      await refreshCalendarPageAfterMutation();
    } catch (error) {
      showCalError(errEl, error.message || "Could not submit delete request.");
    }
    return;
  }

  let recurringScope = "this";
  if (seriesId) {
    const pickedScope = await openRecurringDeleteScopeDialog({ rental: Boolean(rentalRequestId) });
    if (!pickedScope) return;
    recurringScope = pickedScope;
  } else {
    const deleteEventConfirmed = await openLinkedDeleteDialog({
      title: "Delete calendar event?",
      message: "This will remove the event from the calendar.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel"
    });
    if (!deleteEventConfirmed) return;
  }

  if (rentalRequestId && seriesId) {
    try {
      await postRecurringRentalOperation(root, { action: "cancel", scope: recurringScope, rentalRequestId });
      modal.hidden = true;
      await refreshCalendarPageAfterMutation();
    } catch (error) { showCalError(errEl, error.message); }
    return;
  }

  let deleteRentalToo = false;
  if (rentalRequestId) {
    deleteRentalToo = await openLinkedDeleteDialog({
      title: "Delete linked rental request too?",
      message: seriesId
        ? "Do you want to delete the selected linked bookings from the rentals page as well?"
        : "Do you want to delete this booking from the rentals page as well?",
      confirmLabel: "Yes",
      cancelLabel: "No"
    });
  }

  try {
    const token = currentAuthSession?.access_token || "";
    if (!token) throw new Error("Please sign in again before deleting.");
    const targetEvent = calendarEvents.find((ev) => ev.id === evId);
    const deleteIds = !seriesId
      ? [evId]
      : recurringScope === "all"
        ? calendarEvents
          .filter((ev) => parseSeriesToken(ev.createdBy) === seriesId)
          .map((ev) => ev.id)
        : recurringScope === "following" && targetEvent
          ? calendarEvents
            .filter((ev) => parseSeriesToken(ev.createdBy) === seriesId && isSameOrAfterFacilityDate(ev.startAt, targetEvent.startAt))
            .map((ev) => ev.id)
          : [evId];
    const deleteRentalIds = deleteRentalToo
      ? [...new Set(calendarEvents
        .filter((ev) => deleteIds.includes(ev.id))
        .map((ev) => ev.rentalRequestId)
        .filter(Boolean))]
      : [];

    for (const id of deleteIds) {
      const res   = await appApiFetch("/api/events", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id })
      });
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body.error || "Delete failed");
    }

    for (const linkedRentalId of deleteRentalIds) {
      const rentalRes = await appApiFetch("/api/rental-reviews", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: linkedRentalId, deleteLinkedEvent: false })
      });
      const rentalBody = await rentalRes.json().catch(() => ({}));
      if (!rentalRes.ok || rentalBody.success === false) {
        throw new Error(rentalBody.error || "Event deleted, but linked rental could not be deleted.");
      }
    }

    modal.hidden = true;
    await refreshCalendarPageAfterMutation();
  } catch (err) {
    showCalError(errEl, err.message || "Could not delete event.");
  }
}

function showCalError(el, msg) {
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
}

function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = Number(statusCode) || 500;
  maybeRefreshForInvalidSession(error);
  return error;
}

function isInvalidSessionError(error) {
  const message = String(error?.message || error?.error_description || "").toLowerCase();
  const statusCode = Number(error?.statusCode || error?.status || 0);
  return statusCode === 401
    || message.includes("invalid session")
    || message.includes("invalid supabase session")
    || message.includes("missing session token")
    || message.includes("missing supabase session")
    || message.includes("jwt expired")
    || message.includes("refresh token");
}

function maybeRefreshForInvalidSession(error) {
  if (!isInvalidSessionError(error)) return false;
  scheduleInvalidSessionRefresh();
  return true;
}

function scheduleInvalidSessionRefresh() {
  if (invalidSessionRefreshTimer) return;

  const message = "Invalid session. Refreshing now...";
  try {
    sessionStorage.setItem(APP_INVALID_SESSION_REFRESH_KEY, "1");
  } catch {}

  showAppNotice(message, "Invalid Session");
  setAuthMessage(message, "error");

  invalidSessionRefreshTimer = window.setTimeout(() => {
    window.location.reload();
  }, 1100);
}

function mapTimesheetEntryRow(row) {
  return {
    id: row.id,
    memberId: row.member_id,
    memberOrGuest: row.member_or_guest,
    guestName: row.guest_name || "",
    dayPassOrOpenGym: row.day_pass_or_open_gym || "",
    memberEnteredWithId: row.member_entered_with_id || "",
    liabilityAccepted: Boolean(row.liability_accepted),
    signedInAt: row.signed_in_at,
    signedOutAt: row.signed_out_at || "",
    accountTypeAtSignIn: row.account_type_at_sign_in || "",
    locationLabel: row.location_label || ""
  };
}

function mapDoorAccessEntryRow(row) {
  return {
    id: row.id,
    requestedByMemberId: row.requested_by_member_id,
    accessRequestedAt: row.access_requested_at || row.created_at,
    requestStatus: row.request_status || "sent",
    requestSource: row.request_source || "app",
    note: row.note || "",
    createdAt: row.created_at
  };
}

function mergeTimesheetRows(...rowGroups) {
  const byId = new Map();
  rowGroups.flat().filter(Boolean).forEach((row) => {
    if (row.id) byId.set(row.id, row);
  });
  return [...byId.values()]
    .sort((a, b) => new Date(b.signed_in_at || 0) - new Date(a.signed_in_at || 0));
}

async function fetchVisibleTimesheetRows(client) {
  const [latestResult, openResult] = await Promise.all([
    client
      .from("timesheet_entries")
      .select("*")
      .order("signed_in_at", { ascending: false })
      .limit(250),
    client
      .from("timesheet_entries")
      .select("*")
      .is("signed_out_at", null)
      .order("signed_in_at", { ascending: false })
      .limit(100)
  ]);

  return {
    data: mergeTimesheetRows(latestResult.data || [], openResult.data || []),
    error: latestResult.error || openResult.error
  };
}

function upsertLocalTimesheetEntries(rows) {
  const nextRows = (Array.isArray(rows) ? rows : [rows])
    .filter(Boolean)
    .map((row) => (
      Object.prototype.hasOwnProperty.call(row, "memberOrGuest")
        ? row
        : mapTimesheetEntryRow(row)
    ))
    .filter((entry) => entry.id);

  if (!nextRows.length) return;

  const byId = new Map(timesheetEntries.map((entry) => [entry.id, entry]));
  nextRows.forEach((entry) => byId.set(entry.id, entry));
  timesheetEntries = [...byId.values()]
    .sort((a, b) => new Date(b.signedInAt || 0) - new Date(a.signedInAt || 0));
  refreshSessions(appState.authMemberId);
}

function markLocalTimesheetSignedOut(entryId, signedOutAt, signOutGuestsForMemberId = "") {
  timesheetEntries = timesheetEntries.map((entry) => {
    const isTargetEntry = entry.id === entryId;
    const isLinkedGuest = Boolean(signOutGuestsForMemberId)
      && entry.memberOrGuest === "Guest"
      && entry.memberEnteredWithId === signOutGuestsForMemberId
      && !entry.signedOutAt;

    return isTargetEntry || isLinkedGuest
      ? { ...entry, signedOutAt }
      : entry;
  });
  refreshSessions(appState.authMemberId);
}

function canUsePrivilegedTimesheetApi() {
  return Boolean(isKioskAccount(appUserSession));
}

async function fetchPrivilegedTimesheetEntries(viewName = "") {
  const token = currentAuthSession?.access_token || "";
  if (!token) return [];

  const query = new URLSearchParams();
  if (viewName) query.set("view", viewName);
  const endpoint = `/api/timesheet-entries${query.size ? `?${query.toString()}` : ""}`;

  const response = await appApiFetch(endpoint, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw createHttpError(body.error || "Could not load timesheet entries.", response.status);
  }

  return (body.entries || []).map(mapTimesheetEntryRow);
}

async function insertPrivilegedTimesheetEntries(entries) {
  const token = currentAuthSession?.access_token || "";
  if (!token) {
    throw new Error("Missing session token.");
  }

  const response = await appApiFetch("/api/timesheet-entries", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ entries })
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw createHttpError(body.error || "Could not save timesheet entry.", response.status);
  }

  return (body.entries || []).map(mapTimesheetEntryRow);
}

async function signOutPrivilegedTimesheetEntry(entryId, signOutGuestsForMemberId = "", signedOutAt = new Date().toISOString()) {
  const token = currentAuthSession?.access_token || "";
  if (!token) {
    throw new Error("Missing session token.");
  }

  const response = await appApiFetch("/api/timesheet-entries", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      entryId,
      signOutGuestsForMemberId,
      signedOutAt
    })
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw createHttpError(body.error || "Could not sign out.", response.status);
  }
}

async function requestImmediateFacilityAutomation() {
  const token = currentAuthSession?.access_token || "";
  if (!token) return;

  try {
    const response = await appApiFetch("/api/request-facility-automation-dispatch", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.error || `Immediate automation dispatch failed (${response.status}).`);
    }
  } catch (error) {
    console.warn("Immediate facility automation dispatch failed; cron fallback remains active.", error);
  }
}

async function fetchMemberNotifications() {
  const token = currentAuthSession?.access_token || "";
  if (!token) return [];

  const response = await accountScopedFetch("/api/member-notifications", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw createHttpError(body.error || "Could not load notifications.", response.status);
  }

  return (body.notifications || []).map((row) => ({
    id: row.id,
    title: row.title || "Notification",
    message: row.message || "",
    channelsLabel: Array.isArray(Object.keys(row.channels || {}))
      ? Object.entries(row.channels || {})
        .filter(([, enabled]) => Boolean(enabled))
        .map(([k]) => (k === "text" ? "Text" : k === "email" ? "Email" : ""))
        .filter(Boolean)
        .join(" + ")
      : "",
    recipientsLabel: row.recipient_member_id === appState.authMemberId ? "" : "Shared account",
    statusLabel: row.recipient_member_id === appState.authMemberId
      ? (row.read_at ? "Read" : "Unread")
      : "Delivered",
    createdAt: row.created_at,
    readAt: row.read_at,
    rawChannels: row.channels || {},
    recipientMemberId: row.recipient_member_id
  }));
}

async function fetchMessageHistory() {
  const token = currentAuthSession?.access_token || "";
  if (!token || !isAccountManager(appUserSession)) return [];

  const response = await appApiFetch("/api/message-history", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw createHttpError(body.error || "Could not load message history.", response.status);
  }

  return (body.history || []).map(normalizeMessageHistoryRecord);
}

async function refreshMessageHistory() {
  notificationDispatchRecords = await fetchMessageHistory();
}

function normalizeMessageHistoryRecord(row) {
  const channels = row.channels || {};
  const activeChannels = [
    channels.inApp ? "In-App" : "",
    channels.text ? "Text" : "",
    channels.email ? "Email" : ""
  ].filter(Boolean);
  const recipientCount = Number(row.recipientCount ?? row.recipient_count ?? 0) || 0;
  const sentTextCount = Number(row.sentTextCount ?? row.sent_text_count ?? 0) || 0;
  const sentEmailCount = Number(row.sentEmailCount ?? row.sent_email_count ?? 0) || 0;
  const sentInAppCount = Number(row.sentInAppCount ?? row.sent_in_app_count ?? 0) || 0;
  const scheduledFor = row.scheduledFor || row.scheduled_for || channels.scheduledFor || "";
  const scheduledStatus = String(row.scheduledStatus ?? row.scheduled_status ?? channels.scheduledStatus ?? channels.scheduled_status ?? "").trim();
  const scheduledMessageId = String(row.scheduledMessageId ?? row.scheduled_message_id ?? channels.scheduledMessageId ?? channels.scheduled_message_id ?? "").trim();
  const dispatchId = String(row.dispatchId ?? row.dispatch_id ?? channels.dispatchId ?? channels.dispatch_id ?? row.id ?? "").trim();
  const canceledAt = row.canceledAt || row.canceled_at || channels.canceledAt || "";
  const sentAt = row.sentAt || row.sent_at || channels.sentAt || "";
  const isScheduled = Boolean(row.scheduled || channels.scheduled || ["scheduled", "processing", "canceled", "failed"].includes(scheduledStatus));
  const warnings = Array.isArray(row.warnings)
    ? row.warnings
    : Array.isArray(row.errorMessages)
      ? row.errorMessages
      : [];
  const statusLabel = (() => {
    if (scheduledStatus === "canceled") return `Canceled ${formatFacilityShortDateTime(canceledAt || scheduledFor)}`;
    if (scheduledStatus === "failed") return `Failed ${formatFacilityShortDateTime(scheduledFor)}`;
    if (scheduledStatus === "processing") return `Processing ${formatFacilityShortDateTime(scheduledFor)}`;
    if (scheduledStatus === "scheduled" || isScheduled) return `Scheduled ${formatFacilityShortDateTime(scheduledFor)}`;
    return `Text ${sentTextCount} · Email ${sentEmailCount} · In-App ${sentInAppCount}`;
  })();

  return {
    id: row.id || dispatchId || `msg-${Date.now()}`,
    dispatchId,
    scheduledMessageId,
    scheduledStatus,
    canceledAt,
    sentAt,
    title: row.title || "Message",
    message: row.message || "",
    channelsLabel: activeChannels.join(" + ") || "Unspecified",
    recipientsLabel: `${recipientCount} ${recipientCount === 1 ? "member" : "members"}`,
    statusLabel,
    warningsLabel: warnings.length ? `Warnings: ${warnings.join("; ")}` : "",
    createdAt: row.createdAt || row.created_at || new Date().toISOString(),
    scheduledFor,
    rawChannels: {
      text: Boolean(channels.text),
      email: Boolean(channels.email),
      inApp: Boolean(channels.inApp),
      scheduled: isScheduled,
      scheduledStatus
    },
    warnings,
    canCancelScheduled: Boolean(row.canCancelScheduled ?? row.can_cancel_scheduled ?? (scheduledMessageId && scheduledStatus === "scheduled")),
    canDeleteScheduled: Boolean(row.canDeleteScheduled ?? row.can_delete_scheduled ?? (scheduledMessageId && ["scheduled", "canceled", "failed"].includes(scheduledStatus)))
  };
}

async function refreshMemberNotifications({ announceNew = false } = {}) {
  const rows = await fetchMemberNotifications();
  memberNotifications = rows;
  notificationUnreadCount = rows.filter((row) => row.recipientMemberId === appState.authMemberId && !row.readAt).length;
  updateNotificationBadge();

  if (announceNew) {
    rows.forEach((notification) => {
      if (!notifiedIds.has(notification.id)) {
        notifiedIds.add(notification.id);
      }
    });
  } else {
    rows.forEach((notification) => notifiedIds.add(notification.id));
  }
}

async function markOwnNotificationsRead() {
  const token = currentAuthSession?.access_token || "";
  if (!token) return;

  const ids = memberNotifications
    .filter((row) => row.recipientMemberId === appState.authMemberId && !row.readAt)
    .map((row) => row.id);

  if (!ids.length) return;

  const response = await accountScopedFetch("/api/member-notifications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ ids })
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw createHttpError(body.error || "Could not mark notifications as read.", response.status);
  }
}

function requireResourceCoordinator() {
  if (!resourceCoordinator) {
    throw new Error("The app resource coordinator did not load.");
  }
  return resourceCoordinator;
}

async function loadIdentityResource() {
  if (!currentAuthSession) throw new Error("Log in to load app data.");
  const client = await createSupabaseClient();
  if (!client) throw new Error("App data is not available.");

  const [identity, permissionsResult] = await Promise.all([
    window.RORC_SUPABASE.getCurrentMemberProfile(),
    client.from("account_type_permissions").select("*")
  ]);
  if (permissionsResult.error) throw permissionsResult.error;
  const profiles = identity.profiles;
  const currentProfile = identity.profile;
  linkedAccountChoices = identity.accounts || [];
  selectedAccountIsPrimary = identity.isPrimaryAccount;
  if (!profiles.length || !currentProfile) {
    throw new Error("This signed-in user is not linked to a RORC member profile.");
  }

  applyAccountProfileData(profiles, permissionsResult.data || []);
  appState.authMemberId = currentProfile.account_member_id;
  appState.currentUserEmail = currentAuthSession.user.email || currentProfile.email_address || "";
  refreshSessions(appState.authMemberId);
  updateDrawerIdentity();
  updateNavigationVisibility();
  return { profiles, permissions: permissionsResult.data || [], currentProfile };
}

async function loadAttendanceResource(viewName) {
  let rows;
  if (canUsePrivilegedTimesheetApi()) {
    rows = await fetchPrivilegedTimesheetEntries(viewName === "history" ? "" : viewName);
  } else {
    const client = await createSupabaseClient();
    if (!client) throw new Error("App data is not available.");
    const result = viewName === "open"
      ? await client
        .from("timesheet_entries")
        .select("*")
        .is("signed_out_at", null)
        .order("signed_in_at", { ascending: false })
        .limit(100)
      : await fetchVisibleTimesheetRows(client);
    if (result.error) throw result.error;
    rows = (result.data || []).map(mapTimesheetEntryRow);
  }

  timesheetEntries = rows;
  refreshSessions(appState.authMemberId);
  return timesheetEntries;
}

async function loadHeaterResource() {
  const client = await createSupabaseClient();
  if (!client) throw new Error("App data is not available.");
  const [heaterResult, groupResult] = await Promise.all([
    client
      .from("heater_use_entries_with_duration")
      .select("*")
      .order("start_at", { ascending: false, nullsFirst: false })
      .order("used_on", { ascending: false })
      .limit(500),
    client.from("heater_use_group_members").select("*")
  ]);
  if (heaterResult.error) throw heaterResult.error;
  if (groupResult.error) throw groupResult.error;

  const groupMap = (groupResult.data || []).reduce((map, row) => {
    const current = map.get(row.heater_use_entry_id) || [];
    current.push(row.account_member_id);
    map.set(row.heater_use_entry_id, current);
    return map;
  }, new Map());
  heaterUseEntries = (heaterResult.data || []).map((row) => ({
    id: row.id,
    usedOn: row.used_on,
    systemType: normalizeThermostatSystemType(row.system_type),
    event: row.event,
    responsibleMemberId: row.responsible_member_id,
    groupMemberIds: groupMap.get(row.id) || [],
    groupPay: Boolean(row.group_pay),
    turnHeaterOn: row.turn_heater_on || "On",
    targetTemperatureF: Number(row.target_temperature_f || 0) || null,
    setATimer: Boolean(row.set_a_timer),
    timerStart: row.timer_start || null,
    timerStop: row.timer_stop || null,
    startAt: row.start_at,
    endAt: row.end_at,
    paid: Boolean(row.paid),
    note: row.note || "",
    measuredRuntimeMinutes: row.measured_runtime_minutes == null ? null : Number(row.measured_runtime_minutes),
    runtimeVerificationStatus: row.runtime_verification_status || null,
    runtimeVerificationDetail: row.runtime_verification_detail || null
  }));
  return heaterUseEntries;
}

async function loadDoorAccessResource() {
  const client = await createSupabaseClient();
  if (!client) throw new Error("App data is not available.");
  const { data, error } = await client
    .from("door_access_entries")
    .select("*")
    .order("access_requested_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  doorAccessEntries = (data || []).map(mapDoorAccessEntryRow);
  return doorAccessEntries;
}

async function loadBillingResource() {
  const refreshed = await refreshBillingLineItems();
  if (!refreshed) throw new Error("Could not refresh billing records.");
  maybeReconcileStripeMembershipForBilling()
    .then((synchronized) => {
      if (synchronized) refreshRenderedScope("directory");
    })
    .catch((error) => console.warn("Background Stripe membership reconciliation failed.", error));
  return billingLineItems;
}

async function loadThermostatSettingsResource() {
  thermostatSystemAccess = await loadThermostatSystemAccess();
  await refreshGymLightsMode({ force: true });
  return { thermostatSystemAccess, gymLightsMode };
}

async function loadThermostatStatusResource() {
  await fetchThermostatStatus({ force: true });
  return thermostatStatus;
}

async function loadCalendarResource() {
  const token = currentAuthSession?.access_token || "";
  if (!token) throw new Error("Please sign in again.");
  const [eventsResult, requestsResult] = await Promise.all([
    appApiFetch("/api/events", { headers: { Authorization: `Bearer ${token}` } }),
    (isAccountManager(appUserSession) || canRequestCalendarEventChanges(appUserSession))
      ? fetchCalendarEventRequests()
      : Promise.resolve({ requests: [] })
  ]);
  const body = await eventsResult.json().catch(() => ({}));
  if (!eventsResult.ok || body.success === false) {
    throw createHttpError(body.error || "Could not load events.", eventsResult.status);
  }
  const sharedHours = body.facilityHours || {};
  facilityHours = normalizeFacilityHours(sharedHours);
  facilityHourOverrides = normalizeFacilityHourOverrides(sharedHours.overrides || {});
  calendarFacilityBlocks = Array.isArray(body.facilityBlocks) ? body.facilityBlocks : [];
  calendarEvents = (body.events || []).filter((event) => !["cancelled", "canceled"].includes(event.status));
  calendarEventRequests = requestsResult.requests || [];
  if (canViewOwnedCalendarEvents(appUserSession) && calendarEventRequests.length) {
    updateOwnedCalendarEventAvailability([], calendarEventRequests);
  }
  return { events: calendarEvents, requests: calendarEventRequests };
}

async function loadMyEventsResource() {
  const body = await fetchCalendarEventRequests({ includeEvents: true, mineOnly: true });
  calendarEventRequests = body.requests || [];
  calendarEvents = (body.events || []).filter((event) => !["cancelled", "canceled"].includes(event.status));
  updateOwnedCalendarEventAvailability(calendarEvents, calendarEventRequests);
  return { events: calendarEvents, requests: calendarEventRequests };
}

async function loadManagerBadgesResource() {
  await Promise.all([
    refreshContractReviewBadge(),
    refreshRentalReviewsBadge(),
    refreshSponsorSubmissionsBadge()
  ]);
  return {
    contractReviewPendingCount,
    rentalReviewsPendingCount,
    sponsorSubmissionsPendingCount
  };
}

function registerAppResources() {
  if (appResourcesRegistered) return;
  const coordinator = requireResourceCoordinator();
  coordinator.register("identity", { ttlMs: 5 * 60_000, loader: loadIdentityResource });
  coordinator.register("directory", { ttlMs: 5 * 60_000, loader: loadGlobalMemberDirectory });
  coordinator.register("attendanceOpen", { ttlMs: 15_000, loader: () => loadAttendanceResource("open") });
  coordinator.register("attendanceSignIn", { ttlMs: 15_000, loader: () => loadAttendanceResource("sign-in") });
  coordinator.register("attendanceHistory", { ttlMs: 15_000, loader: () => loadAttendanceResource("history") });
  coordinator.register("heater", { ttlMs: 15_000, loader: loadHeaterResource });
  coordinator.register("billing", { ttlMs: 60_000, loader: loadBillingResource });
  coordinator.register("doorAccess", { ttlMs: 60_000, loader: loadDoorAccessResource });
  coordinator.register("thermostatSettings", { ttlMs: 5 * 60_000, loader: loadThermostatSettingsResource });
  coordinator.register("thermostatStatus", { ttlMs: 60_000, loader: loadThermostatStatusResource });
  coordinator.register("calendar", { ttlMs: 60_000, loader: loadCalendarResource });
  coordinator.register("myEvents", { ttlMs: 60_000, loader: loadMyEventsResource });
  coordinator.register("notifications", {
    ttlMs: 60_000,
    loader: async () => {
      await refreshMemberNotifications({ announceNew: true });
      return memberNotifications;
    }
  });
  coordinator.register("messageHistory", {
    ttlMs: 60_000,
    loader: async () => {
      await refreshMessageHistory();
      return notificationDispatchRecords;
    }
  });
  coordinator.register("managerBadges", { ttlMs: 60_000, loader: loadManagerBadgesResource });
  appResourcesRegistered = true;
}

function resourceState(name) {
  registerAppResources();
  return requireResourceCoordinator().getState(name);
}

function ensureResource(name, options = {}) {
  registerAppResources();
  return requireResourceCoordinator().ensure(name, options);
}

function invalidateResource(name, version = 0) {
  registerAppResources();
  return requireResourceCoordinator().invalidate(name, { version });
}

function attendanceResourceForRoute(routeName = appState.currentRoute) {
  if (routeName === "memberSignIn" || routeName === "guestSignIn") return "attendanceSignIn";
  if (routeName === "masterLogs" && appState.masterLogsTab === "timesheet") return "attendanceHistory";
  if (routeName === "accountDetails" || routeName === "myAccount") return "attendanceHistory";
  return "attendanceOpen";
}

function masterLogsResourceName() {
  if (appState.masterLogsTab === "thermostat") return "heater";
  if (appState.masterLogsTab === "billing") return "billing";
  if (appState.masterLogsTab === "doorAccess") return "doorAccess";
  return "attendanceHistory";
}

async function ensureResources(names, options = {}) {
  const uniqueNames = [...new Set(names.filter(Boolean))];
  const results = await Promise.allSettled(uniqueNames.map((name) => ensureResource(name, options)));
  const failures = results.filter((result) => result.status === "rejected");
  if (failures.length) {
    appState.dataStatus = "partial";
    appState.syncStatus = navigator.onLine === false ? "offline" : "delayed";
    appState.dataError = failures[0].reason?.message || "Some data is delayed.";
  } else if (appState.dataStatus !== "loading") {
    appState.dataStatus = "live";
    appState.syncStatus = "live";
    appState.dataError = "";
  }
  return results;
}

function routeResourceNames(routeName = appState.currentRoute) {
  if (routeName === "currentlySignedIn") {
    return ["attendanceOpen", isKioskAccount(appUserSession) ? "directory" : ""];
  }
  if (routeName === "memberSignIn" || routeName === "guestSignIn") {
    return ["attendanceSignIn", (isKioskAccount(appUserSession) || isAccountManager(appUserSession)) ? "directory" : ""];
  }
  if (routeName === "heaterRecords" || routeName === "heaterForm") {
    return [
      "heater",
      "thermostatStatus",
      "thermostatSettings",
      isKioskAccount(appUserSession) ? "directory" : ""
    ];
  }
  if (routeName === "calendar") return ["calendar"];
  if (routeName === "myEvents") return ["myEvents"];
  if (routeName === "notifications") return ["notifications"];
  if (routeName === "notificationsEmail") return ["messageHistory"];
  if (routeName === "billingRecords") return ["billing", "heater", "directory"];
  if (routeName === "masterLogs") return [masterLogsResourceName()];
  if (routeName === "access") return ["doorAccess"];
  if (routeName === "message") return ["directory"];
  return [];
}

function missingRouteResourceError(routeName = appState.currentRoute) {
  for (const name of routeResourceNames(routeName).filter(Boolean)) {
    const state = resourceState(name);
    if (!state.hasValue && state.status === "error") {
      return state.error || new Error(`Could not load ${name}.`);
    }
  }
  return null;
}

function ensureRouteResources(routeName = appState.currentRoute, options = {}) {
  return ensureResources(routeResourceNames(routeName), options);
}

async function refreshTargetedResources(names, { scope = "", rerender = true } = {}) {
  const uniqueNames = [...new Set(names.filter(Boolean))];
  uniqueNames.forEach((name) => invalidateResource(name));
  await ensureResources(uniqueNames, { force: true });
  if (rerender && scope) refreshRenderedScope(scope);
  return true;
}

function refreshDirectoryResources(options = {}) {
  return refreshTargetedResources([
    "identity",
    (isKioskAccount(appUserSession) || isAccountManager(appUserSession)) ? "directory" : ""
  ], { scope: "directory", ...options });
}

function refreshHeaterResources(options = {}) {
  return refreshTargetedResources(["heater", "thermostatStatus", "billing"], { scope: "heater", ...options });
}

function routeHasActiveEditor() {
  return Boolean(document.querySelector(
    ".member-edit-overlay, .master-log-editor-overlay, .cal-modal:not([hidden]), .heater-confirm:not([hidden]), input:focus, textarea:focus, select:focus"
  ));
}

function deferRenderedScope(scope) {
  pendingRenderedScopes.add(scope);
  if (pendingScopeRenderTimer) return;
  pendingScopeRenderTimer = window.setTimeout(() => {
    pendingScopeRenderTimer = null;
    if (routeHasActiveEditor()) {
      [...pendingRenderedScopes].forEach(deferRenderedScope);
      return;
    }
    const scopes = [...pendingRenderedScopes];
    pendingRenderedScopes.clear();
    scopes.forEach(refreshRenderedScope);
  }, 750);
}

function refreshRenderedScope(scope) {
  if (routeHasActiveEditor()) {
    deferRenderedScope(scope);
    return;
  }
  if (scope === "attendance") {
    if (appState.currentRoute === "currentlySignedIn") {
      renderCurrentlySignedIn();
      bindRouteActions();
    } else if (appState.currentRoute === "memberSignIn" || appState.currentRoute === "guestSignIn") {
      populateMemberSignIn();
      populateGuestSignIn();
      bindMemberPickers();
    } else if (appState.currentRoute === "masterLogs" && appState.masterLogsTab === "timesheet") {
      renderMasterLogsPage();
    }
    return;
  }
  if (scope === "heater" && appState.currentRoute === "heaterRecords") {
    renderHeaterRecords();
    return;
  }
  if (scope === "calendar" && appState.currentRoute === "calendar") {
    const root = document.getElementById("feedbackContent");
    if (root) renderCalendarView(root);
    return;
  }
  if (scope === "calendar" && appState.currentRoute === "myEvents") {
    const root = document.getElementById("feedbackContent");
    if (root) renderMyEventsView(root, calendarEvents, calendarEventRequests);
    return;
  }
  if (scope === "directory") {
    if (appState.currentRoute === "accountInfo") renderAccountInfo();
    else if (appState.currentRoute === "otherUsers") renderOtherUsers();
    else if (appState.currentRoute === "myAccount") renderAccountDetail(appUserSession.memberId);
    updateNavigationVisibility();
  }
}

function invalidateScopeResources(scope, version) {
  const names = scope === "attendance"
    ? ["attendanceOpen", "attendanceSignIn", "attendanceHistory"]
    : scope === "directory"
      ? ["identity", "directory"]
      : scope === "heater"
        ? ["heater"]
        : scope === "calendar"
          ? ["calendar", "myEvents"]
          : scope === "settings"
            ? ["thermostatSettings", "thermostatStatus"]
            : [];
  names.forEach((name) => invalidateResource(name, version));
}

async function refreshKioskScope(scope, version) {
  invalidateScopeResources(scope, version);
  let names = [];
  if (scope === "attendance" && ["currentlySignedIn", "memberSignIn", "guestSignIn", "masterLogs"].includes(appState.currentRoute)) {
    names = [attendanceResourceForRoute()];
  } else if (scope === "directory") {
    names = ["identity", (isKioskAccount(appUserSession) || isAccountManager(appUserSession)) ? "directory" : ""];
  } else if (scope === "heater" && ["heaterRecords", "heaterForm"].includes(appState.currentRoute)) {
    names = ["heater"];
  } else if (scope === "calendar" && appState.currentRoute === "calendar") {
    names = ["calendar"];
  } else if (scope === "calendar" && appState.currentRoute === "myEvents") {
    names = ["myEvents"];
  } else if (scope === "settings" && ["heaterRecords", "currentlySignedIn", "message"].includes(appState.currentRoute)) {
    names = ["thermostatSettings", appState.currentRoute === "heaterRecords" ? "thermostatStatus" : ""];
  }
  await ensureResources(names, { force: true, version });
  refreshRenderedScope(scope);
}

async function fetchKioskSyncVersions() {
  const client = await createSupabaseClient();
  if (!client) return [];
  const { data, error } = await client
    .from("kiosk_sync_versions")
    .select("scope,version,updated_at");
  if (error) throw error;
  return data || [];
}

function subscribeKioskInvalidations(onInvalidate, onStatus) {
  let active = true;
  createSupabaseClient().then((client) => {
    if (!active || !client) return;
    kioskBroadcastChannel = client
      .channel("rorc:kiosk:v1", { config: { private: true } })
      .on("broadcast", { event: "invalidate" }, ({ payload }) => {
        onInvalidate(payload).catch((error) => {
          console.warn("Kiosk invalidation refresh failed.", error);
        });
      })
      .subscribe(onStatus);
  });
  return () => {
    active = false;
    const channel = kioskBroadcastChannel;
    kioskBroadcastChannel = null;
    if (channel) createSupabaseClient().then((client) => client?.removeChannel(channel)).catch(() => {});
  };
}

async function startNotificationBroadcast() {
  const client = await createSupabaseClient();
  const accountId = String(appUserSession.accountId || "");
  if (!client || !accountId) return;
  if (notificationBroadcastChannel) {
    await client.removeChannel(notificationBroadcastChannel).catch(() => {});
    notificationBroadcastChannel = null;
  }

  const refreshIfNeeded = () => {
    invalidateResource("notifications");
    const state = resourceState("notifications");
    if (appState.currentRoute !== "notifications" && !state.hasValue) return;
    ensureResource("notifications", { force: true })
      .then(() => {
        if (appState.currentRoute === "notifications" && !routeHasActiveEditor()) render("notifications");
      })
      .catch((error) => console.warn("Notification refresh failed.", error));
  };

  notificationBroadcastChannel = client
    .channel(`rorc:account:${accountId}:notifications:v1`, { config: { private: true } })
    .on("broadcast", { event: "invalidate" }, refreshIfNeeded)
    .subscribe();

  if (notificationWakeCleanup) notificationWakeCleanup();
  const refreshKnownNotifications = () => {
    if (document.visibilityState === "hidden" || !resourceState("notifications").hasValue) return;
    refreshIfNeeded();
  };
  document.addEventListener("visibilitychange", refreshKnownNotifications);
  window.addEventListener("online", refreshKnownNotifications);
  window.addEventListener("pageshow", refreshKnownNotifications);
  notificationWakeCleanup = () => {
    document.removeEventListener("visibilitychange", refreshKnownNotifications);
    window.removeEventListener("online", refreshKnownNotifications);
    window.removeEventListener("pageshow", refreshKnownNotifications);
    notificationWakeCleanup = null;
  };
}

async function startRealtimeSyncController() {
  stopRealtimeSyncController();
  const client = await createSupabaseClient();
  if (!client || !currentAuthSession) return;
  const authListener = client.auth.onAuthStateChange((event, session) => {
    if (!currentAuthSession) return;
    // INITIAL_SESSION can be null after a temporary network failure.
    if (!session && event !== "SIGNED_OUT") return;
    if (event === "SIGNED_OUT" || session.user.id !== currentAuthSession.user.id) {
      // Rebuild account-scoped state when this browser signs out or changes users.
      currentAuthSession = null;
      window.location.reload();
      return;
    }
    currentAuthSession = session;
  });
  realtimeAuthSubscription = authListener.data.subscription;

  await startNotificationBroadcast();
  if (!isKioskAccount(appUserSession) && !isAccountManager(appUserSession)) return;

  realtimeSyncController = window.RORC_RESOURCE_COORDINATOR.createSyncController({
    scopes: KIOSK_SYNC_SCOPES,
    fetchVersions: fetchKioskSyncVersions,
    refreshScope: refreshKioskScope,
    subscribe: subscribeKioskInvalidations,
    onStateChange(status) {
      if (status === "offline") appState.syncStatus = "offline";
      else if (status === "delayed") appState.syncStatus = navigator.onLine === false ? "offline" : "delayed";
      else if (status === "syncing") appState.syncStatus = "syncing";
      else if (status === "live") appState.syncStatus = "live";
    }
  });
  realtimeSyncController.start();
}

function stopRealtimeSyncController() {
  realtimeSyncController?.stop();
  realtimeSyncController = null;
  realtimeAuthSubscription?.unsubscribe?.();
  realtimeAuthSubscription = null;
  notificationWakeCleanup?.();
  if (notificationBroadcastChannel) {
    const channel = notificationBroadcastChannel;
    notificationBroadcastChannel = null;
    createSupabaseClient().then((client) => client?.removeChannel(channel)).catch(() => {});
  }
}

async function syncTimesheetEntries({ rerender = false, force = false } = {}) {
  await ensureResource(attendanceResourceForRoute(), { force });
  if (rerender) refreshRenderedScope("attendance");
}

async function syncHeaterEntries({ rerender = false, force = false } = {}) {
  await ensureResource("heater", { force });
  if (rerender) refreshRenderedScope("heater");
}

async function syncAccountTypeData({ rerender = false, force = false } = {}) {
  await ensureResources([
    "identity",
    (isKioskAccount(appUserSession) || isAccountManager(appUserSession)) ? "directory" : ""
  ], { force });
  if (rerender) refreshRenderedScope("directory");
}

async function hydrateFromSupabase() {
  performance.mark?.("rorc:init");
  const client = await createSupabaseClient();
  if (!client) {
    appState.dataStatus = "error";
    appState.dataError = hasSupabaseConfig()
      ? "App data client script did not load."
      : "App data is not configured for this app.";
    showAuthGate(appState.dataError, "error");
    return false;
  }

  const sessionResult = await client.auth.getSession();
  if (sessionResult.error) throw sessionResult.error;
  currentAuthSession = sessionResult.data.session || null;
  if (!currentAuthSession) {
    showAuthGate("Log in to open the RORC app.");
    return false;
  }

  if (window.RORC_SUPABASE?.getInitialAuthParams?.().type) {
    window.RORC_SUPABASE.cleanAuthUrl?.();
  }
  const initialRoute = requestedInitialRoute() || storedRefreshRoute();
  if (initialRoute) appState.currentRoute = initialRoute;

  showAppShell();
  appState.dataStatus = "loading";
  appState.dataError = "";
  appState.syncStatus = navigator.onLine === false ? "offline" : "syncing";
  showRouteLoading(appState.currentRoute);

  try {
    registerAppResources();
    await ensureResource("identity", { force: true });
    performance.mark?.("rorc:identity-ready");

    appState.dataStatus = "live";
    await ensureRouteResources(appState.currentRoute);
    render(appState.currentRoute);
    performance.mark?.("rorc:first-route-render");
    performance.mark?.("rorc:route-data-ready");
    showInvalidSessionRefreshReturnMessage();

    startRealtimeSyncController()
      .then(() => performance.mark?.("rorc:realtime-ready"))
      .catch((error) => {
        appState.syncStatus = navigator.onLine === false ? "offline" : "delayed";
        console.warn("Could not start durable realtime sync.", error);
      });
    return appState.dataStatus === "live";
  } catch (error) {
    console.error("Supabase identity load failed.", error);
    if (maybeRefreshForInvalidSession(error)) return false;
    appState.dataStatus = "error";
    appState.dataError = error.message || "Data load failed.";
    appState.syncStatus = navigator.onLine === false ? "offline" : "delayed";
    refreshSessions();
    updateDrawerIdentity();
    showAuthGate(appState.dataError, "error");
    return false;
  }
}

async function loadGlobalMemberDirectory() {
  const canLoadFullDirectory = isAccountManager(appUserSession) || isKioskAccount(appUserSession);
  const token = currentAuthSession?.access_token || "";
  if (!canLoadFullDirectory || !token) return globalMemberDirectory;

  const response = await appApiFetch("/api/member-directory", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not load full member directory.");
  }

  const rows = Array.isArray(body.members) ? body.members : [];
  globalMemberDirectory = rows.map((row) => ({
    id: row.account_member_id,
    accountId: row.account_id,
    accountNumber: row.account_number || "",
    memberName: row.member_name || "Unnamed Member",
    accountType: canonicalAccountType(row.account_type),
    legacyAccountType: "",
    phoneNumber: row.phone_number || "",
    emailAddress: row.email_address || "",
    mailingAddress: row.mailing_address || "",
    imagePath: "",
    allowGuestEntry: Boolean(row.allow_guest_entry),
    allowHeaterUse: Boolean(row.allow_heater_use),
    isBillingOwner: Boolean(row.is_billing_owner),
    dateOfBirth: row.date_of_birth || "",
    guardianMemberId: row.guardian_member_id || "",
    canAccessIndependently: row.can_access_independently !== false
  }));
  return globalMemberDirectory;
}

function applyAccountProfileData(profiles = [], permissionsRows = []) {
  supportsMinorMemberFields = profiles.some((row) => (
    Object.prototype.hasOwnProperty.call(row, "date_of_birth")
    || Object.prototype.hasOwnProperty.call(row, "guardian_member_id")
    || Object.prototype.hasOwnProperty.call(row, "can_access_independently")
  ));

  const accountsById = new Map();

  profiles.forEach((row) => {
    if (!accountsById.has(row.account_id)) {
      accountsById.set(row.account_id, {
        id: row.account_id,
        accountNumber: row.account_number || "",
        membershipDetails: row.membership_details || "",
        notesOnAccount: row.notes_on_account || "",
        expirationDate: row.expiration_date || null,
        billingIdHeater: row.billing_id_heater || "",
        marksAgainstAccount: row.marks_against_account || "",
        heaterPin: row.heater_pin || "",
        billingStatus: row.billing_status || "none",
        stripeCustomerId: row.stripe_customer_id || "",
        stripeStatus: row.stripe_status || "None",
        currentPeriodEnd: row.current_period_end || null,
        lastSync: row.last_sync || null
      });
    }
  });

  accounts = [...accountsById.values()];
  accountMembers = profiles.map((row) => ({
    id: row.account_member_id,
    accountId: row.account_id,
    accountNumber: row.account_number || "",
    memberName: row.member_name || "Unnamed Member",
    accountType: canonicalAccountType(row.account_type),
    legacyAccountType: row.legacy_account_type || "",
    phoneNumber: row.phone_number || "",
    emailAddress: row.email_address || "",
    mailingAddress: row.mailing_address || "",
    imagePath: row.image_path || "",
    allowGuestEntry: Boolean(row.allow_guest_entry),
    allowHeaterUse: Boolean(row.allow_heater_use),
    isBillingOwner: Boolean(row.is_billing_owner),
    dateOfBirth: row.date_of_birth || "",
    guardianMemberId: row.guardian_member_id || "",
    canAccessIndependently: row.can_access_independently !== false
  }));

  accountTypePolicies = normalizeAccountTypePolicies(permissionsRows);
}

function applySupabaseData({
  profiles,
  timesheetRows,
  heaterRows,
  heaterGroupRows,
  billingRows,
  doorAccessRows,
  permissionsRows
}) {
  applyAccountProfileData(profiles, permissionsRows);

  timesheetEntries = timesheetRows.map(mapTimesheetEntryRow);

  const heaterGroupMap = heaterGroupRows.reduce((map, row) => {
    const current = map.get(row.heater_use_entry_id) || [];
    current.push(row.account_member_id);
    map.set(row.heater_use_entry_id, current);
    return map;
  }, new Map());

  heaterUseEntries = heaterRows.map((row) => ({
    id: row.id,
    usedOn: row.used_on,
    systemType: normalizeThermostatSystemType(row.system_type),
    event: row.event,
    responsibleMemberId: row.responsible_member_id,
    groupMemberIds: heaterGroupMap.get(row.id) || [],
    groupPay: Boolean(row.group_pay),
    turnHeaterOn: row.turn_heater_on || "On",
    targetTemperatureF: Number(row.target_temperature_f || 0) || null,
    setATimer: Boolean(row.set_a_timer),
    timerStart: row.timer_start || null,
    timerStop: row.timer_stop || null,
    startAt: row.start_at,
    endAt: row.end_at,
    paid: Boolean(row.paid),
    note: row.note || "",
    measuredRuntimeMinutes: row.measured_runtime_minutes == null ? null : Number(row.measured_runtime_minutes),
    runtimeVerificationStatus: row.runtime_verification_status || null,
    runtimeVerificationDetail: row.runtime_verification_detail || null
  }));

  billingLineItems = billingRows.map(mapBillingLineItemRow);

  doorAccessEntries = (doorAccessRows || []).map(mapDoorAccessEntryRow);
}

function mapBillingLineItemRow(row) {
  return {
    id: row.id,
    accountMemberId: row.account_member_id,
    timesheetEntryId: row.timesheet_entry_id,
    heaterUseEntryId: row.heater_use_entry_id,
    rentalRequestId: row.rental_request_id || "",
    createdAt: row.created_at,
    amountCents: row.amount_cents || 0,
    reason: row.reason || "Billing item",
    postedToStripeAt: row.posted_to_stripe_at,
    paymentMethod: normalizeBillingPaymentMethod(row.payment_method),
    paymentRecordedAt: row.payment_recorded_at || null,
    paymentRecordedByMemberId: row.payment_recorded_by_member_id || "",
    paymentNote: row.payment_note || "",
    stripeInvoiceId: row.stripe_invoice_id || "",
    stripeInvoiceUrl: row.stripe_invoice_url || "",
    stripeInvoiceStatus: normalizeStripeInvoiceStatus(row.stripe_invoice_status)
  };
}

async function refreshBillingLineItems() {
  const client = await createSupabaseClient();
  if (!client) return false;
  const { data, error } = await fetchBillingRows(client);
  if (error) {
    console.warn("Billing refresh failed:", error.message || error);
    return false;
  }
  billingLineItems = (data || []).map(mapBillingLineItemRow);
  return true;
}

async function fetchBillingRows(client) {
  const openResult = await fetchOpenBillingRows(client);
  if (openResult.error) return openResult;

  const recentResult = await client
    .from("billing_line_items")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (recentResult.error) return recentResult;

  const rowsById = new Map();
  [...(openResult.data || []), ...(recentResult.data || [])].forEach((row) => {
    if (row?.id) rowsById.set(row.id, row);
  });

  return {
    data: [...rowsById.values()]
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)),
    error: null
  };
}

async function fetchOpenBillingRows(client) {
  const pageSize = 1000;
  const rows = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await client
      .from("billing_line_items")
      .select("*")
      .is("posted_to_stripe_at", null)
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) return { data: rows, error };
    rows.push(...(data || []));
    if (!data || data.length < pageSize) break;
  }

  return { data: rows, error: null };
}

function normalizeAccountTypePolicies(rows = []) {
  const defaults = defaultAccountTypePolicies();
  const next = { ...defaults };

  rows.forEach((row) => {
    const accountType = canonicalAccountType(row.account_type);
    const allowedDays = Array.isArray(row.allowed_days)
      ? row.allowed_days.map((value) => Number(value)).filter((value) => Number.isInteger(value) && value >= 0 && value <= 6)
      : [];

    next[accountType] = {
      accountType,
      canSignIn: Boolean(row.can_sign_in),
      bypassTimeWindows: Boolean(row.bypass_time_windows),
      allowedDays,
      allowedStartTime: row.allowed_start_time || null,
      allowedEndTime: row.allowed_end_time || null
    };
  });

  return next;
}

function resolveMemberId(preferredName, fallbackType) {
  const preferred = accountMembers.find((member) => (
    member.memberName.toLowerCase() === preferredName.toLowerCase()
  ));

  if (preferred) return preferred.id;

  return accountMembers.find((member) => member.accountType === fallbackType)?.id
    || accountMembers[0]?.id
    || "";
}

function refreshSessions(memberId = appState.authMemberId) {
  const sessionMemberId = findMember(memberId)
    ? memberId
    : resolveMemberId("RORC", "Account Manager");

  frontDoorSession = buildSession(sessionMemberId);
  appUserSession = buildSession(sessionMemberId);

  if (!findMember(appState.selectedMemberId)) {
    appState.selectedMemberId = accountMembers[0]?.id || "";
  }
}

function dataSourceNotice() {
  if (appState.dataStatus === "loading" || appState.syncStatus === "syncing") {
    return `<p class="data-source-note is-warning">Syncing…</p>`;
  }
  if (appState.syncStatus === "offline") {
    return `<p class="data-source-note is-warning">Offline. Showing the most recent data on this screen.</p>`;
  }
  if (appState.dataStatus === "partial" || appState.syncStatus === "delayed") {
    return `<p class="data-source-note is-warning">Sync delayed. ${escapeHtml(appState.dataError || "Retrying automatically.")}</p>`;
  }
  if (appState.dataStatus === "error") {
    return `<p class="data-source-note is-warning">Could not load data. ${escapeHtml(appState.dataError)}</p>`;
  }
  return "";
}

function openDrawer() {
  if (!appDrawer || !drawerOverlay || !navControl) return;

  appDrawer.classList.add("is-open");
  appDrawer.setAttribute("aria-hidden", "false");
  drawerOverlay.hidden = false;
  navControl.setAttribute("aria-expanded", "true");
  document.body.classList.add("drawer-open");

  if (isAccountManager(appUserSession)) {
    ensureResource("managerBadges").catch((error) => {
      console.warn("Could not refresh manager badges.", error);
    });
  }
}

function closeDrawer() {
  if (!appDrawer || !drawerOverlay || !navControl) return;

  appDrawer.classList.remove("is-open");
  appDrawer.setAttribute("aria-hidden", "true");
  drawerOverlay.hidden = true;
  navControl.setAttribute("aria-expanded", "false");
  document.body.classList.remove("drawer-open");
}

function visibleMembersForSession(session) {
  const kioskOrManager = (
    isAccountManager(session)
    || isKioskAccount(session)
    || isAccountManager(appUserSession)
    || isKioskAccount(appUserSession)
    || isAccountManager(frontDoorSession)
    || isKioskAccount(frontDoorSession)
  );

  if (kioskOrManager) {
    return globalMemberDirectory.length ? globalMemberDirectory : accountMembers;
  }

  return accountMembers.filter((member) => member.accountId === session.accountId);
}

function guestSponsorsForSession(session) {
  return visibleMembersForSession(session)
    .filter((member) => !isKioskAccount(member) && !isRentalAccount(member));
}

function memberPickerOptions(source) {
  const hideFromNormalPickers = (member) => canonicalAccountType(member?.accountType) !== "Rental Account";
  const sortOnly = (members) => [...members].filter(hideFromNormalPickers).sort(sortMembers);
  const kioskOrManager = isAccountManager(appUserSession) || isKioskAccount(appUserSession);

  if (source === "adminSmsRecipients") {
    return sortOnly(globalMemberDirectory.length ? globalMemberDirectory : accountMembers)
      .filter((member) => (
        canonicalAccountType(member.accountType) === "Account Manager"
        && Boolean(normalizeCommunicationsPhone(member.phoneNumber || member.phone_number))
      ));
  }

  if ((source === "memberSignIn" || source === "heaterResponsible") && kioskOrManager) {
    return sortOnly(globalMemberDirectory.length ? globalMemberDirectory : accountMembers);
  }

  if (source === "guestSponsors") {
    return sortOnly(guestSponsorsForSession(frontDoorSession));
  }

  if (source === "heaterResponsible") {
    return sortOnly(visibleMembersForSession(frontDoorSession));
  }

  return sortOnly(visibleMembersForSession(frontDoorSession));
}

function memberPickerLabel(member) {
  if (!member) {
    return `<span class="member-picker-placeholder">Select member</span>`;
  }

  return `
    <span class="status-dot ${accountTypeTone(member.accountType)}" aria-hidden="true"></span>
    <span>${escapeHtml(member.memberName)}</span>
  `;
}

function setMemberPickerValue(inputId, memberId) {
  const input = document.getElementById(inputId);
  const button = document.querySelector(`[data-member-picker="${inputId}"]`);
  const label = button?.querySelector(".member-picker-selected");
  const member = findMember(memberId);

  if (!input || !button || !label) return;

  input.value = member?.id || "";
  input.dispatchEvent(new Event("change", { bubbles: true }));
  label.innerHTML = memberPickerLabel(member);
  button.classList.toggle("has-value", Boolean(member));
  if (inputId === "guestMemberSelect") renderRecentGuestWindowOptions();
}

function selectedMemberIdsFromInput(input) {
  return (input?.value || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

function setMultiMemberPickerValue(inputId, memberIds) {
  const input = document.getElementById(inputId);
  const button = document.querySelector(`[data-member-multi-picker="${inputId}"]`);
  const label = button?.querySelector(".member-picker-selected");
  const placeholder = button?.dataset.memberPickerPlaceholder || "Select members";
  const selectedMembers = memberIds
    .map((memberId) => findMember(memberId))
    .filter(Boolean);

  if (!input || !button || !label) return;

  input.value = selectedMembers.map((member) => member.id).join(",");
  input.dispatchEvent(new Event("change", { bubbles: true }));
  button.classList.toggle("has-value", selectedMembers.length > 0);

  if (selectedMembers.length === 0) {
    label.innerHTML = `<span class="member-picker-placeholder">${escapeHtml(placeholder)}</span>`;
    return;
  }

  if (inputId === "messageMembers") {
    const previewNames = selectedMembers.slice(0, 2).map((member) => member.memberName).join(", ");
    const remaining = Math.max(0, selectedMembers.length - 2);
    label.innerHTML = `
      <span class="announcement-recipient-selection">
        <strong>${selectedMembers.length} ${selectedMembers.length === 1 ? "member" : "members"} selected</strong>
        <small>${escapeHtml(previewNames)}${remaining ? ` +${remaining} more` : ""}</small>
      </span>
    `;
    return;
  }

  label.innerHTML = `
    <span class="member-picker-chip-row">
      ${selectedMembers.map((member) => `
        <span class="member-picker-chip">
          <span class="status-dot ${accountTypeTone(member.accountType)}" aria-hidden="true"></span>
          <span>${escapeHtml(member.memberName)}</span>
        </span>
      `).join("")}
    </span>
  `;
}

function bindMemberPickerCompletion({ doneButton, searchInput, close, hasSelection }) {
  const complete = (event) => {
    event?.preventDefault();
    event?.stopPropagation();
    searchInput?.blur();
    close();
  };

  // Keep the focused search field from blurring and moving the button mid-tap.
  // Leave the overlay in place until click so the release cannot hit navigation
  // underneath it. Click also handles keyboard and accessibility activation.
  doneButton?.addEventListener("pointerdown", (event) => event.preventDefault());
  doneButton?.addEventListener("click", complete);
  searchInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && hasSelection()) {
      complete(event);
    }
  });
}

function openMemberPicker(button) {
  const inputId = button.dataset.memberPicker;
  const input = document.getElementById(inputId);
  const source = button.dataset.memberPickerSource;
  const title = button.dataset.memberPickerTitle || "Name";
  const options = memberPickerOptions(source);
  let selectedMemberId = input?.value || "";

  const overlay = document.createElement("div");
  overlay.className = "member-picker-overlay";
  overlay.innerHTML = `
    <section class="member-picker-dialog" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <header class="member-picker-header">
        <h2>${escapeHtml(title)}</h2>
      </header>
      <div class="member-picker-search-wrap">
        <label>
          <span>Search</span>
          <input class="member-picker-search" type="search" autocomplete="off" enterkeyhint="done" />
        </label>
      </div>
      <div class="member-picker-list" role="radiogroup">
        ${options.map((member) => renderMemberPickerOption(member, selectedMemberId)).join("")}
      </div>
      <footer class="member-picker-footer">
        <button class="member-picker-done" type="button">Done</button>
      </footer>
    </section>
  `;

  document.body.appendChild(overlay);
  document.body.classList.add("picker-open");

  const searchInput = overlay.querySelector(".member-picker-search");
  const doneButton = overlay.querySelector(".member-picker-done");
  const optionButtons = [...overlay.querySelectorAll("[data-member-picker-option]")];

  const close = () => {
    overlay.remove();
    document.body.classList.remove("picker-open");
    document.removeEventListener("keydown", handleKeydown);
  };

  const selectMember = (memberId) => {
    selectedMemberId = memberId;
    optionButtons.forEach((option) => {
      const isSelected = option.dataset.memberPickerOption === memberId;
      option.classList.toggle("is-selected", isSelected);
      option.setAttribute("aria-checked", String(isSelected));
    });
    setMemberPickerValue(inputId, memberId);
  };

  optionButtons.forEach((option) => {
    option.addEventListener("click", () => {
      selectMember(option.dataset.memberPickerOption);
      close();
    });
  });

  searchInput?.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();

    optionButtons.forEach((option) => {
      option.hidden = query !== "" && !option.dataset.search.includes(query);
    });
  });

  bindMemberPickerCompletion({
    doneButton,
    searchInput,
    close,
    hasSelection: () => Boolean(selectedMemberId)
  });
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      close();
    }
  });

  const handleKeydown = (event) => {
    if (event.key === "Escape") {
      close();
    }
  };

  document.addEventListener("keydown", handleKeydown);
}

function memberPickerAccountTypeGroups(options) {
  const groups = new Map();
  options.forEach((member) => {
    const type = canonicalAccountType(member.accountType) || "Other";
    if (!groups.has(type)) groups.set(type, []);
    groups.get(type).push(member.id);
  });
  return [...groups].map(([type, memberIds]) => ({ type, memberIds }));
}

function openMultiMemberPicker(button) {
  const inputId = button.dataset.memberMultiPicker;
  const input = document.getElementById(inputId);
  const source = button.dataset.memberPickerSource;
  const title = button.dataset.memberPickerTitle || "Names";
  const options = memberPickerOptions(source);
  const selectedMemberIds = new Set(selectedMemberIdsFromInput(input));
  const accountTypeGroups = inputId === "messageMembers" ? memberPickerAccountTypeGroups(options) : [];
  const isAdminSmsMenu = source === "adminSmsRecipients";
  const useContactMenu = inputId === "messageMembers" || isAdminSmsMenu;
  const contactMenuKicker = isAdminSmsMenu ? "Automation alerts" : "Announcement audience";
  const contactMenuHelper = isAdminSmsMenu
    ? "Choose one or more Account Manager contacts with a saved phone number."
    : "Choose one or more members. Membership colors match the rest of the RORC app.";

  const overlay = document.createElement("div");
  overlay.className = "member-picker-overlay";
  overlay.innerHTML = `
    <section class="member-picker-dialog ${useContactMenu ? "member-picker-contact-dialog" : ""}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <header class="member-picker-header">
        ${useContactMenu ? `<p class="page-kicker">${escapeHtml(contactMenuKicker)}</p>` : ""}
        <h2>${escapeHtml(title)}</h2>
        ${useContactMenu ? `<p class="member-picker-helper">${escapeHtml(contactMenuHelper)}</p>` : ""}
      </header>
      <div class="member-picker-search-wrap">
        <label>
          <span class="${useContactMenu ? "sr-only" : ""}">Search</span>
          <input class="member-picker-search" type="search" autocomplete="off" enterkeyhint="done" ${useContactMenu ? `placeholder="Search name, phone, or membership"` : ""} />
        </label>
        ${accountTypeGroups.length ? `
          <div class="member-picker-quick-selection" role="group" aria-label="Add by account type">
            <p>Add by account type <span>Scroll for more →</span></p>
            <div class="member-picker-quick-buttons">
              ${accountTypeGroups.map((group, index) => `
                <button type="button" class="member-picker-quick-button" data-member-picker-account-type="${index}" aria-label="${escapeHtml(`Select all ${group.type} members`)}">
                  <span class="status-dot ${accountTypeTone(group.type)}" aria-hidden="true"></span>
                  <span>${escapeHtml(group.type)}</span>
                  <small data-quick-selection-count></small>
                </button>
              `).join("")}
            </div>
          </div>
        ` : ""}
      </div>
      <div class="member-picker-list" role="group">
        ${options.map((member) => renderMemberPickerOption(member, selectedMemberIds.has(member.id), "checkbox", useContactMenu ? "contact" : "default")).join("")}
      </div>
      <footer class="member-picker-footer">
        ${useContactMenu ? `<span class="member-picker-selection-count" aria-live="polite">${selectedMemberIds.size} selected</span>` : ""}
        <button class="member-picker-done" type="button">Done</button>
      </footer>
    </section>
  `;

  document.body.appendChild(overlay);
  document.body.classList.add("picker-open");

  const searchInput = overlay.querySelector(".member-picker-search");
  const doneButton = overlay.querySelector(".member-picker-done");
  const selectionCount = overlay.querySelector(".member-picker-selection-count");
  const optionButtons = [...overlay.querySelectorAll("[data-member-picker-option]")];

  const quickButtons = [...overlay.querySelectorAll("[data-member-picker-account-type]")];

  const syncQuickSelections = () => {
    quickButtons.forEach((quickButton, index) => {
      const group = accountTypeGroups[index];
      const count = group.memberIds.filter((id) => selectedMemberIds.has(id)).length;
      quickButton.querySelector("[data-quick-selection-count]").textContent = `${count}/${group.memberIds.length}`;
      quickButton.classList.toggle("is-selected", count === group.memberIds.length);
    });
  };

  const close = () => {
    overlay.remove();
    document.body.classList.remove("picker-open");
    document.removeEventListener("keydown", handleKeydown);
  };

  const syncSelection = () => {
    optionButtons.forEach((option) => {
      const isSelected = selectedMemberIds.has(option.dataset.memberPickerOption);
      option.classList.toggle("is-selected", isSelected);
      option.setAttribute("aria-checked", String(isSelected));
    });
    syncQuickSelections();
    if (selectionCount) selectionCount.textContent = `${selectedMemberIds.size} selected`;
    setMultiMemberPickerValue(inputId, [...selectedMemberIds]);
  };

  syncQuickSelections();
  quickButtons.forEach((quickButton, index) => {
    quickButton.addEventListener("click", () => {
      accountTypeGroups[index].memberIds.forEach((id) => selectedMemberIds.add(id));
      // Show the whole audience again so newly added members can be reviewed.
      searchInput.value = "";
      optionButtons.forEach((option) => { option.hidden = false; });
      syncSelection();
    });
  });

  optionButtons.forEach((option) => {
    option.addEventListener("click", () => {
      const memberId = option.dataset.memberPickerOption;

      if (selectedMemberIds.has(memberId)) {
        selectedMemberIds.delete(memberId);
      } else {
        selectedMemberIds.add(memberId);
      }

      syncSelection();
    });
  });

  searchInput?.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();

    optionButtons.forEach((option) => {
      option.hidden = query !== "" && !option.dataset.search.includes(query);
    });
  });

  bindMemberPickerCompletion({
    doneButton,
    searchInput,
    close,
    hasSelection: () => selectedMemberIds.size > 0
  });
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      close();
    }
  });

  const handleKeydown = (event) => {
    if (event.key === "Escape") {
      close();
    }
  };

  document.addEventListener("keydown", handleKeydown);
}

function renderMemberPickerOption(member, selectedMember, role = "radio", variant = "default") {
  const account = accountForMember(member);
  const memberAccountNumber = displayAccountNumberForMember(member);
  const phone = formatCommunicationsPhone(member.phoneNumber || member.phone_number || "");
  const isSelected = typeof selectedMember === "boolean"
    ? selectedMember
    : member.id === selectedMember;
  const searchValue = [
    member.memberName,
    member.accountType,
    memberAccountNumber,
    member.emailAddress,
    phone
  ].join(" ").toLowerCase();

  const controlClass = role === "checkbox" ? "member-picker-checkbox" : "member-picker-radio";

  if (variant === "contact") {
    return `
      <button
        class="member-picker-option member-picker-contact-option ${isSelected ? "is-selected" : ""}"
        data-member-picker-option="${escapeHtml(member.id)}"
        data-search="${escapeHtml(searchValue)}"
        role="checkbox"
        aria-checked="${isSelected}"
        type="button"
      >
        <span class="member-picker-checkbox" aria-hidden="true"></span>
        <span class="communications-contact-avatar" aria-hidden="true">${escapeHtml(member.memberName.charAt(0).toUpperCase() || "#")}</span>
        <span class="member-picker-contact-copy">
          <strong>${escapeHtml(member.memberName)}</strong>
          <small>${escapeHtml(phone || "No phone number")}</small>
          <span class="communications-contact-status">
            <span class="status-dot ${accountTypeTone(member.accountType)}" aria-hidden="true"></span>
            <span>${escapeHtml(member.accountType)}</span>
          </span>
        </span>
      </button>
    `;
  }

  return `
    <button
      class="member-picker-option ${role === "checkbox" ? "is-checkbox" : "is-radio"} ${isSelected ? "is-selected" : ""}"
      data-member-picker-option="${escapeHtml(member.id)}"
      data-search="${escapeHtml(searchValue)}"
      role="${escapeHtml(role)}"
      aria-checked="${isSelected}"
      type="button"
    >
      <span class="${controlClass}" aria-hidden="true"></span>
      <span class="status-dot ${accountTypeTone(member.accountType)}" aria-hidden="true"></span>
      <span class="member-picker-name">${escapeHtml(member.memberName)}</span>
    </button>
  `;
}

function bindMemberPickers() {
  document.querySelectorAll("[data-member-picker]").forEach((button) => {
    const inputId = button.dataset.memberPicker;
    const input = document.getElementById(inputId);

    if (input?.value) {
      setMemberPickerValue(inputId, input.value);
    } else {
      setMemberPickerValue(inputId, "");
    }

    button.addEventListener("click", () => openMemberPicker(button));
  });

  document.querySelectorAll("[data-member-multi-picker]").forEach((button) => {
    const inputId = button.dataset.memberMultiPicker;
    const input = document.getElementById(inputId);

    setMultiMemberPickerValue(inputId, selectedMemberIdsFromInput(input));
    button.addEventListener("click", () => openMultiMemberPicker(button));
  });
}

function formatDateTime(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(date);
}

function formatDateOnly(date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric"
  }).format(date);
}

function formatShortDate(value) {
  if (!value) return "Not set";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(parseDateValue(value));
}

function formatShortDateTime(value) {
  if (!value) return "Open";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

function formatFacilityShortDateTime(value) {
  if (!value) return "Open";

  return new Intl.DateTimeFormat("en-US", {
    timeZone: FACILITY_TIME_ZONE,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short"
  }).format(new Date(value));
}

function formatShortTime(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function parseDateValue(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00`);
  }

  return new Date(value);
}

function formatCurrency(cents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(cents / 100);
}

function durationMinutes(start, end) {
  if (!start || !end) return null;

  return Math.max(0, Math.round((new Date(end) - new Date(start)) / 60000));
}

function formatDuration(start, end) {
  const minutes = durationMinutes(start, end);

  if (minutes === null) return "Still signed in";

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes}m`;
  if (remainingMinutes === 0) return `${hours}h`;
  return `${hours}h ${remainingMinutes}m`;
}

function facilityClockParts(dateLike) {
  const date = dateLike instanceof Date ? dateLike : new Date(dateLike);
  if (Number.isNaN(date.getTime())) {
    return { weekday: "", weekdayIndex: null, hour: 0, minute: 0 };
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: FACILITY_TIME_ZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(date).reduce((acc, part) => {
    if (part.type !== "literal") acc[part.type] = part.value;
    return acc;
  }, {});

  const weekdayIndexes = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const hour = parts.hour === "24" ? 0 : Number(parts.hour || 0);
  const minute = Number(parts.minute || 0);
  return {
    weekday: parts.weekday || "",
    weekdayIndex: Object.prototype.hasOwnProperty.call(weekdayIndexes, parts.weekday) ? weekdayIndexes[parts.weekday] : null,
    hour: Number.isFinite(hour) ? hour : 0,
    minute: Number.isFinite(minute) ? minute : 0
  };
}

function facilityWeekdayIndex(date) {
  const parts = facilityClockParts(date);
  return parts.weekdayIndex ?? date.getDay();
}

function minuteOfDayFacility(date) {
  const parts = facilityClockParts(date);
  return (parts.hour * 60) + parts.minute;
}

function isOpenGymWindow(date) {
  const parts = facilityClockParts(date);
  const minutes = (parts.hour * 60) + parts.minute;
  const startsAt = (17 * 60) + 50;
  const endsAt = (20 * 60) + 10;

  return ["Tue", "Thu"].includes(parts.weekday) && minutes >= startsAt && minutes <= endsAt;
}

function canUseDoorAccess(memberOrSession = appUserSession, now = new Date()) {
  const accountType = canonicalAccountType(memberOrSession?.accountType);
  if (["Account Manager", "Special Access Account", "Active Membership", "Work Exchange Membership Program"].includes(accountType)) {
    return true;
  }
  if (accountType === "Open Gym Only") {
    return isOpenGymWindow(now);
  }
  return false;
}

function accountTypeTone(accountType) {
  const normalizedType = canonicalAccountType(accountType);
  if (normalizedType === "Account Manager") return "gray";
  if (normalizedType === "Kiosk Account") return "gray";
  if (normalizedType === "Open Gym Only") return "blue";
  if (normalizedType === "Work Exchange Membership Program") return "green";
  if (normalizedType === "Weight Room Only") return "green";
  if (["RESTRICTED ACCOUNT", "Account Past Due NO ACCESS ALLOWED"].includes(normalizedType)) return "red";
  if (normalizedType === "Special Access Account") return "purple";
  return "green";
}

function heaterDisplayState(entry) {
  return heaterRecordStatus(entry).label;
}

function normalizeThermostatSystemType(systemType) {
  return String(systemType || "").trim().toLowerCase() === "ac" ? "ac" : "heat";
}

function thermostatTemperatureRange(systemType) {
  return normalizeThermostatSystemType(systemType) === "ac"
    ? { min: 60, max: 80 }
    : { min: 45, max: 80 };
}

function thermostatTemperatureChoices(systemType) {
  return normalizeThermostatSystemType(systemType) === "ac"
    ? [60, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80]
    : [45, 50, 55, 60, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80];
}

function thermostatSystemLabel(systemType) {
  return normalizeThermostatSystemType(systemType) === "ac" ? "AC" : "Heat";
}

function thermostatRuntimeConflictError(systemType, activeSystemType = "") {
  const requestedLabel = thermostatSystemLabel(systemType);
  const activeLabel = activeSystemType ? thermostatSystemLabel(activeSystemType) : "Another thermostat";
  if (activeSystemType && normalizeThermostatSystemType(activeSystemType) === normalizeThermostatSystemType(systemType)) {
    return new Error(`${requestedLabel} already has an active runtime. Use the existing runtime instead of starting another one.`);
  }
  return new Error(`${activeLabel} is already active. Turn it off before starting ${requestedLabel}.`);
}

function normalizeThermostatInsertError(error, systemType) {
  const code = String(error?.code || "");
  const detail = `${error?.message || ""} ${error?.details || ""}`;
  if (code === "23505" && (
    detail.includes("idx_heater_use_entries_one_active_thermostat")
    || detail.includes("idx_heater_use_entries_one_active_per_system")
  )) {
    return thermostatRuntimeConflictError(systemType);
  }
  return error;
}

function thermostatTempLabel(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? `${Math.round(numeric)}°F` : "Not set";
}

function thermostatSetPointLabel(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? `${Math.round(numeric)}°F` : "-";
}

function thermostatSetPointForSystem(systemType, item, activeEntry = null) {
  const recordValue = Number(activeEntry?.targetTemperatureF);
  if (Number.isFinite(recordValue) && recordValue > 0) {
    return recordValue;
  }

  const liveValue = systemType === "ac" ? Number(item?.desiredCoolF) : Number(item?.desiredHeatF);
  if (Number.isFinite(liveValue) && liveValue > 0) {
    return liveValue;
  }

  return null;
}

function setThermostatActionFeedback(action, systemType, message) {
  thermostatActionFeedback = {
    action,
    systemType: systemType === "ac" ? "ac" : "heat",
    message: message || "",
    startedAt: Date.now()
  };
}

function clearThermostatActionFeedback() {
  thermostatActionFeedback = null;
}

function thermostatPendingActionFor(systemType) {
  if (!thermostatActionFeedback) return null;
  return thermostatActionFeedback.systemType === systemType ? thermostatActionFeedback : null;
}

function thermostatPendingStatusLabel(action) {
  if (action === "off") return "Turning Off...";
  if (action === "temp") return "Updating Temp...";
  if (action === "start") return "Starting...";
  return "";
}

function thermostatPercentLabel(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? `${Math.round(numeric)}%` : "Not set";
}

function thermostatModeLabel(value) {
  const raw = String(value || "").trim();
  return raw ? raw.toUpperCase() : "UNKNOWN";
}

function thermostatActivityLabel(item) {
  return String(item?.currentActivity || "").trim()
    || (String(item?.equipmentStatus || "").trim() || "Idle");
}

function thermostatSystemActivityLabel(systemType, item) {
  if (systemType === "ac") {
    if (item?.isCooling) return "AC Cooling";
    if (item?.isFanRunning) return "Fan Running";
  }

  if (systemType === "heat") {
    if (item?.isHeating) return "Heating";
    if (item?.isFanRunning) return "Fan Running";
  }

  return thermostatActivityLabel(item);
}

function isLiveThermostatActive(systemType, item) {
  if (!isLiveThermostatStateKnown(item)) return false;
  if (systemType === "ac") return Boolean(item?.isCooling);
  if (systemType === "heat") return Boolean(item?.isHeating);
  return false;
}

function isLiveThermostatStateKnown(item) {
  return Boolean(thermostatStatus && item?.configured && item.connected === true && !item.error && !item.stale);
}

function thermostatEquipmentParts(item) {
  return String(item?.equipmentStatus || "")
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
}

function isThermostatShutdownComplete(systemType, item, requestedAt = 0) {
  if (!isLiveThermostatStateKnown(item)) return false;
  const checkedAt = Date.parse(item.connectionCheckedAt || "");
  if (!Number.isFinite(checkedAt) || checkedAt <= requestedAt) return false;
  if (String(item?.hvacMode || "").trim().toLowerCase() !== "off") return false;
  if (systemType === "ac" && item?.isCooling) return false;
  if (systemType === "heat" && item?.isHeating) return false;

  const equipmentFanRunning = thermostatEquipmentParts(item)
    .some((part) => part.includes("fan") || part.includes("blower"));
  const circulationFanRequested = String(item?.desiredFanMode || "").trim().toLowerCase() === "on";
  return !equipmentFanRunning || circulationFanRequested;
}

function latestCompletedThermostatEntry(systemType) {
  const normalizedSystemType = normalizeThermostatSystemType(systemType);
  return [...heaterUseEntries]
    .filter((entry) => (
      normalizeThermostatSystemType(entry?.systemType) === normalizedSystemType
      && entry?.endAt
      && !isActiveThermostatEntry(entry)
    ))
    .sort((a, b) => new Date(b.endAt) - new Date(a.endAt))[0] || null;
}

function isThermostatShutdownPending(systemType, item, activeEntry = null) {
  const normalizedSystemType = normalizeThermostatSystemType(systemType);
  if (!normalizedSystemType || activeEntry) return false;

  const modeIsOff = isLiveThermostatStateKnown(item)
    && String(item?.hvacMode || "").trim().toLowerCase() === "off";
  const automaticFanRunning = modeIsOff
    && thermostatEquipmentParts(item).some((part) => part.includes("fan") || part.includes("blower"))
    && String(item?.desiredFanMode || "").trim().toLowerCase() !== "on";
  const shutdownEquipmentRunning = modeIsOff && (
    (normalizedSystemType === "ac" && item?.isCooling)
    || (normalizedSystemType === "heat" && item?.isHeating)
    || automaticFanRunning
  );
  if (shutdownEquipmentRunning) return true;

  const acceptedAt = unconfirmedThermostatShutdowns.get(normalizedSystemType);
  if (acceptedAt && (!isLiveThermostatStateKnown(item) || !(Date.parse(item.connectionCheckedAt) > acceptedAt))) return true;

  const pendingAction = thermostatPendingActionFor(normalizedSystemType);
  const completedEntry = latestCompletedThermostatEntry(normalizedSystemType);
  const transitionStartedAt = pendingAction?.action === "off"
    ? Number(pendingAction.startedAt || 0)
    : acceptedAt || Date.parse(completedEntry?.endAt || "");
  if (!Number.isFinite(transitionStartedAt) || transitionStartedAt <= 0) return false;
  if (Date.now() - transitionStartedAt > THERMOSTAT_SHUTDOWN_LOCK_MAX_MS) return false;

  return !isThermostatShutdownComplete(normalizedSystemType, item, transitionStartedAt);
}

function stopThermostatShutdownMonitor() {
  if (thermostatShutdownPollTimer) {
    window.clearTimeout(thermostatShutdownPollTimer);
    thermostatShutdownPollTimer = null;
  }
}

function monitorThermostatShutdown() {
  if (thermostatShutdownPollTimer || appState.currentRoute !== "heaterRecords") return;
  thermostatShutdownPollTimer = window.setTimeout(async () => {
    if (appState.currentRoute !== "heaterRecords") {
      thermostatShutdownPollTimer = null;
      return;
    }
    try {
      await fetchThermostatStatus({ force: true });
    } catch (error) {
      console.warn("Could not confirm thermostat status.", error);
      // Preserve the last readings, but do not present them as current after a failed check.
      for (const item of Object.values(thermostatStatus?.thermostats || {})) {
        item.connected = null;
        item.stale = true;
      }
      thermostatStatusFetchedAt = Date.now();
    } finally {
      thermostatShutdownPollTimer = null;
      if (appState.currentRoute === "heaterRecords") render("heaterRecords");
    }
  }, THERMOSTAT_SHUTDOWN_POLL_MS);
}

function patchThermostatStatus(systemType, updates = {}) {
  const normalizedSystemType = normalizeThermostatSystemType(systemType);
  if (!normalizedSystemType || !thermostatStatus?.thermostats) return;

  const current = thermostatStatus.thermostats[normalizedSystemType] || {
    systemType: normalizedSystemType,
    configured: true
  };

  thermostatStatus = {
    ...thermostatStatus,
    thermostats: {
      ...thermostatStatus.thermostats,
      [normalizedSystemType]: {
        ...current,
        ...updates,
        systemType: normalizedSystemType,
        configured: current.configured !== false,
        error: "",
        stale: false,
        staleReason: ""
      }
    },
    fetchedAt: new Date().toISOString(),
    localOverride: true
  };
  thermostatStatusFetchedAt = Date.now();
}

function markThermostatSystemOff(systemType, endAt) {
  const system = normalizeThermostatSystemType(systemType);
  unconfirmedThermostatShutdowns.set(system, Date.parse(endAt) || Date.now());
  if (thermostatPendingActionFor(system)?.action === "off") clearThermostatActionFeedback();
}

function markThermostatSystemOn(systemType, targetTemperatureF = null) {
  const normalizedSystemType = normalizeThermostatSystemType(systemType);
  if (!normalizedSystemType) return;

  unconfirmedThermostatShutdowns.delete(normalizedSystemType);
  const roundedTarget = Number.isFinite(Number(targetTemperatureF))
    ? Math.round(Number(targetTemperatureF))
    : null;
  const updates = {
    hvacMode: normalizedSystemType === "ac" ? "cool" : "heat",
    equipmentStatus: "",
    currentActivity: "Idle",
    isCooling: false,
    isHeating: false,
    isFanRunning: false
  };

  if (roundedTarget !== null) {
    updates[normalizedSystemType === "ac" ? "desiredCoolF" : "desiredHeatF"] = roundedTarget;
  }

  patchThermostatStatus(normalizedSystemType, updates);
}

function thermostatFanLabel(value) {
  const raw = String(value || "").trim();
  if (!raw) return "Auto";
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function thermostatAirQualityMetric(item) {
  const air = item?.airQuality || {};
  const status = String(air.status || "").trim().toLowerCase();
  const value = Number(air.value);
  const co2 = Number(air.co2);

  if (["clean", "good", "excellent"].includes(status)) {
    return { label: "Air quality clean", tone: "good" };
  }
  if (["fair", "moderate", "average"].includes(status)) {
    return { label: "Air quality fair", tone: "fair" };
  }
  if (["poor", "bad", "unhealthy"].includes(status)) {
    return { label: "Air quality poor", tone: "bad" };
  }

  if (Number.isFinite(co2) && co2 > 0) {
    if (co2 <= 800) return { label: `CO2 good · ${Math.round(co2)} ppm`, tone: "good" };
    if (co2 <= 1000) return { label: `CO2 fair · ${Math.round(co2)} ppm`, tone: "fair" };
    return { label: `CO2 high · ${Math.round(co2)} ppm`, tone: "bad" };
  }

  if (Number.isFinite(value) && value >= 0) {
    if (value <= 50) return { label: "Air quality clean", tone: "good" };
    if (value <= 100) return { label: "Air quality fair", tone: "fair" };
    return { label: "Air quality poor", tone: "bad" };
  }

  return { label: "Air quality -", tone: "unknown" };
}

function renderThermostatMetric(metric) {
  const resolved = typeof metric === "string" ? { label: metric, tone: "" } : (metric || {});
  const tone = String(resolved.tone || "").trim();
  const className = tone ? ` class="is-${escapeAttribute(tone)}"` : "";
  return `<small${className}>${escapeHtml(resolved.label || "-")}</small>`;
}

function thermostatWeatherLabel(weather, roomHumidity = null) {
  if (!weather) return "Weather unavailable";
  const pieces = [];
  if (Number.isFinite(Number(weather.temperatureF))) {
    pieces.push(`Outside ${Math.round(Number(weather.temperatureF))}°F`);
  }
  const outsideHumidity = Number(weather.humidity);
  const insideHumidity = Number(roomHumidity);
  const humidityLooksDuplicated = Number.isFinite(outsideHumidity)
    && Number.isFinite(insideHumidity)
    && Math.round(outsideHumidity) === Math.round(insideHumidity);

  if (Number.isFinite(outsideHumidity) && !humidityLooksDuplicated) {
    pieces.push(`Outside humidity ${Math.round(outsideHumidity)}%`);
  }
  if (weather.condition) {
    pieces.push(String(weather.condition));
  }
  return pieces.length ? pieces.join(" · ") : "Weather unavailable";
}

function thermostatSensorLabel(item) {
  const sensors = Array.isArray(item?.sensors) ? item.sensors : [];
  if (!sensors.length) return "No sensors";

  const occupied = sensors.filter((sensor) => sensor.occupancy === "occupied").length;
  const inUse = Number(item?.activeSensorCount || 0);
  if (occupied > 0) return `${occupied} occupied`;
  if (inUse > 0) return `${inUse} active sensor${inUse === 1 ? "" : "s"}`;
  return `${sensors.length} sensor${sensors.length === 1 ? "" : "s"}`;
}

function firstConfiguredThermostat(...items) {
  return items.find(isLiveThermostatStateKnown) || null;
}

function renderThermostatSystemStatus(label, item, activeEntry = null) {
  const systemType = label === "AC" ? "ac" : "heat";
  const systemEnabled = isThermostatSystemEnabled(systemType);
  const isRecordActive = activeEntry != null && normalizeThermostatSystemType(activeEntry.systemType) === systemType;
  const isLiveActive = isLiveThermostatActive(systemType, item);
  const shutdownPending = isThermostatShutdownPending(systemType, item, activeEntry);

  const pendingAction = thermostatPendingActionFor(systemType);
  const acceptedAt = unconfirmedThermostatShutdowns.get(systemType);
  const retryShutdown = Boolean(acceptedAt && !shutdownPending && !isRecordActive);
  if (item?.configured && !isLiveThermostatStateKnown(item)) {
    let statusLabel = "Connection unknown";
    if (item.connected === false) statusLabel = "Ecobee offline";
    else if (item.stale) statusLabel = "Status stale";
    else if (item.error) statusLabel = "Status unavailable";
    const shutdownRequested = acceptedAt || shutdownPending || pendingAction?.action === "off";
    const timerText = heaterAutoShutoffText(activeEntry);
    return `
      <article class="${isRecordActive ? "is-active" : "is-disabled"}">
        <span>${escapeHtml(label)}</span>
        <strong>${statusLabel}</strong>
        <small>${shutdownRequested ? "Shutdown unconfirmed" : "Equipment status unavailable"}</small>
        ${timerText ? `<small class="thermostat-timer-chip">${escapeHtml(timerText)}</small>` : ""}
        ${isRecordActive ? `<button class="thermostat-card-off-button" data-turn-thermostat-off="${systemType}" data-turn-thermostat-entry-id="${escapeAttribute(activeEntry.id)}" type="button"${pendingAction ? " disabled" : ""}>${pendingAction?.action === "off" ? "Requesting shutdown…" : "Turn Off"}</button>` : ""}
      </article>
    `;
  }

  if (shutdownPending) {
    const fanFinishing = isLiveThermostatStateKnown(item) && item.hvacMode === "off" && Boolean(item?.isFanRunning)
      && String(item?.desiredFanMode || "").trim().toLowerCase() !== "on";
    return `
      <article class="is-active is-shutting-down" aria-label="${escapeAttribute(label)} thermostat shutting down" aria-busy="true">
        <span>${escapeHtml(label)}</span>
        <strong>Turning Off...</strong>
        <small>${fanFinishing ? "Finishing the shutdown fan cycle" : "Waiting for Ecobee confirmation"}</small>
        <button class="thermostat-card-off-button" type="button" disabled>Turning Off...</button>
      </article>
    `;
  }

  if (isRecordActive || isLiveActive) {
    const activity = isLiveActive && item?.configured && !item.error
      ? thermostatSystemActivityLabel(systemType, item)
      : "Currently On";
    const statusLabel = thermostatPendingStatusLabel(pendingAction?.action)
      || (activity && activity !== "Idle" && activity !== "Off" ? activity : "Currently On");
    const setPoint = thermostatSetPointForSystem(systemType, item, activeEntry);
    const timerText = heaterAutoShutoffText(activeEntry);
    const disabledAttr = pendingAction ? " disabled" : "";

    return `
      <article class="is-active" aria-label="${escapeAttribute(label)} thermostat active">
        <span>${escapeHtml(label)}</span>
        <strong>${escapeHtml(statusLabel)}</strong>
        <button class="thermostat-setpoint-button" data-change-thermostat-temp="${escapeAttribute(systemType)}" data-change-thermostat-entry-id="${escapeAttribute(activeEntry?.id || "")}" type="button"${disabledAttr}>
          <span>Set Temp</span>
          <b>${escapeHtml(thermostatSetPointLabel(setPoint))}</b>
        </button>
        ${timerText ? `<small class="thermostat-timer-chip">${escapeHtml(timerText)}</small>` : ""}
        <button class="thermostat-card-off-button" data-turn-thermostat-off="${escapeAttribute(systemType)}" data-turn-thermostat-entry-id="${escapeAttribute(activeEntry?.id || "")}" type="button"${disabledAttr}>${pendingAction?.action === "off" ? "Turning Off..." : "Turn Off"}</button>
      </article>
    `;
  }

  if (retryShutdown && isLiveThermostatStateKnown(item)) {
    return `
      <article class="is-active">
        <span>${escapeHtml(label)}</span>
        <strong>Shutdown unconfirmed</strong>
        <small>Ecobee reports ${escapeHtml(thermostatModeLabel(item.hvacMode))} mode</small>
        <button class="thermostat-card-off-button" data-turn-thermostat-off="${systemType}" type="button"${pendingAction ? " disabled" : ""}>Turn Off</button>
      </article>
    `;
  }

  if (!thermostatStatus) {
    return `
      <article class="is-disabled" aria-disabled="true">
        <span>${escapeHtml(label)}</span>
        <strong>Checking...</strong>
        <small>Waiting for live status</small>
      </article>
    `;
  }

  if (!item?.configured) {
    return `
      <article data-open-thermostat-system="${escapeAttribute(systemType)}" class="${systemEnabled ? "" : "is-disabled"}" role="button" tabindex="${systemEnabled ? "0" : "-1"}" aria-disabled="${systemEnabled ? "false" : "true"}">
        <span>${escapeHtml(label)}</span>
        <strong>Not configured</strong>
        <small>${systemEnabled ? "Tap to turn on" : "Disabled by admin"}</small>
      </article>
    `;
  }

  const activity = thermostatSystemActivityLabel(systemType, item);

  return `
    <article data-open-thermostat-system="${escapeAttribute(systemType)}" class="${systemEnabled ? "" : "is-disabled"}" role="button" tabindex="${systemEnabled ? "0" : "-1"}" aria-disabled="${systemEnabled ? "false" : "true"}">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(activity)}</strong>
      <small>${systemEnabled ? "Tap to turn on" : "Disabled by admin"}</small>
    </article>
  `;
}

function renderThermostatStatusPanel() {
  const status = thermostatStatus?.thermostats || {};
  const activeHeatEntry = activeHeaterEntry("heat");
  const activeAcEntry = activeHeaterEntry("ac");
  const room = firstConfiguredThermostat(status.heat, status.ac) || status.heat || status.ac || {};
  const isLoading = !thermostatStatus;
  const hasRoomData = isLiveThermostatStateKnown(room);
  const roomTitle = isLoading ? "Checking..." : (hasRoomData ? thermostatTempLabel(room.temperatureF) : "Status unavailable");
  const roomSubtitle = isLoading
    ? "Waiting for live status"
    : hasRoomData
    ? `Humidity ${thermostatPercentLabel(room.humidity)}`
    : "-";
  const roomMetrics = isLoading ? ["Air quality waiting", "Weather waiting"] : hasRoomData ? [
    thermostatAirQualityMetric(room),
    thermostatWeatherLabel(room.weather, room.humidity)
  ].filter(Boolean) : ["Air quality -", "-"];

  const refreshed = thermostatStatus?.fetchedAt ? `Updated ${formatShortDateTime(thermostatStatus.fetchedAt)}` : "";
  const systemCards = [
    renderThermostatSystemStatus("Heat", status.heat, activeHeatEntry),
    renderThermostatSystemStatus("AC", status.ac, activeAcEntry)
  ];

  return `
    <div class="thermostat-room-card" aria-label="Live room thermostat data">
      <span>Room</span>
      <strong>${escapeHtml(roomTitle)}</strong>
      <b class="thermostat-activity">${escapeHtml(roomSubtitle)}</b>
      <div class="thermostat-metric-grid">
        ${roomMetrics.map(renderThermostatMetric).join("")}
      </div>
    </div>
    <div class="thermostat-system-grid" aria-label="Heat and AC status">
      ${systemCards.join("")}
    </div>
    ${thermostatActionFeedback?.message ? `<p class="thermostat-action-feedback">${escapeHtml(thermostatActionFeedback.message)}</p>` : ""}
    ${refreshed ? `<p class="data-source-note thermostat-refresh-note">${escapeHtml(refreshed)}</p>` : ""}
  `;
}

function heaterRecordStatus(entry) {
  const isCurrentlyOn = isActiveThermostatEntry(entry);

  return {
    key: isCurrentlyOn ? "currently-on" : "complete",
    label: isCurrentlyOn ? "Currently On" : "Complete"
  };
}

function isOpenThermostatEntry(entry) {
  if (!entry) return false;
  const endAt = String(entry.endAt || "").trim();
  return !endAt;
}

function isActiveThermostatEntry(entry) {
  if (!isOpenThermostatEntry(entry)) return false;
  const state = String(entry?.turnHeaterOn || "On").trim().toLowerCase();
  return state === "on" || !state;
}

function heaterTimerTarget(entry) {
  if (!entry?.setATimer || !entry?.timerStop) return null;
  const startAt = entry.startAt ? new Date(entry.startAt) : null;
  const usedOn = String(entry.usedOn || "").slice(0, 10);
  const stop = String(entry.timerStop || "").slice(0, 5);
  if (!stop) return null;

  const base = startAt && !Number.isNaN(startAt.getTime())
    ? new Date(startAt)
    : (usedOn ? new Date(`${usedOn}T00:00:00`) : null);
  if (!base || Number.isNaN(base.getTime())) return null;

  const [hh, mm] = stop.split(":").map((value) => Number(value));
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;

  const target = new Date(base);
  target.setHours(hh, mm, 0, 0);

  if (startAt && target.getTime() < startAt.getTime()) {
    target.setDate(target.getDate() + 1);
  }

  return target;
}

function heaterCountdownText(entry) {
  if (!entry?.setATimer || entry?.endAt) return "";
  const target = heaterTimerTarget(entry);
  if (!target || Number.isNaN(target.getTime())) return "";
  const diffMs = target.getTime() - Date.now();
  if (diffMs <= 0) return "Timer reached";
  const totalMin = Math.max(1, Math.ceil(diffMs / 60000));
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return hours > 0 ? `Timer ${hours}h ${mins}m left` : `Timer ${mins}m left`;
}

function heaterAutoShutoffText(entry) {
  if (!entry?.setATimer || entry?.endAt) return "";
  const target = heaterTimerTarget(entry);
  if (!target || Number.isNaN(target.getTime())) return "";

  const countdown = heaterCountdownText(entry);
  const shutoffTime = formatShortTime(target);
  if (!shutoffTime && !countdown) return "";

  const pieces = [];
  if (shutoffTime) pieces.push(`Auto shutoff ${shutoffTime}`);
  if (countdown) pieces.push(countdown.replace(/^Timer\s+/i, ""));
  return pieces.join(" · ");
}

function configuredTimerMinutes(entry) {
  const target = heaterTimerTarget(entry);
  const start = entry?.startAt ? new Date(entry.startAt) : null;
  if (!target || !start || Number.isNaN(target.getTime()) || Number.isNaN(start.getTime())) return null;
  const minutes = Math.round((target.getTime() - start.getTime()) / 60000);
  return minutes > 0 ? minutes : null;
}

function sortMembers(a, b) {
  const pickerOrder = ["Account Manager", "Kiosk Account", "Special Access Account", "Active Membership", "Work Exchange Membership Program", "Weight Room Only", "Open Gym Only", "Rental Account", "RESTRICTED ACCOUNT"];
  const resolveTypeIndex = (accountType) => {
    const pickerIndex = pickerOrder.indexOf(accountType);
    if (pickerIndex >= 0) return pickerIndex;
    const statusIndex = statusOrder.indexOf(accountType);
    if (statusIndex >= 0) return statusIndex;
    return 999;
  };

  const typeA = canonicalAccountType(a.accountType);
  const typeB = canonicalAccountType(b.accountType);
  const typeIndexA = resolveTypeIndex(typeA);
  const typeIndexB = resolveTypeIndex(typeB);
  const typeDifference = typeIndexA - typeIndexB;

  if (typeDifference !== 0) return typeDifference;

  const accountA = accountForMember(a)?.accountNumber || "";
  const accountB = accountForMember(b)?.accountNumber || "";
  return accountA.localeCompare(accountB, undefined, { numeric: true }) || a.memberName.localeCompare(b.memberName);
}

function recordsForMember(memberId) {
  const member = findMember(memberId);
  const sameAccountMembers = accountMembers
    .filter((accountMember) => accountMember.accountId === member?.accountId)
    .map((accountMember) => accountMember.id);

  return {
    timesheet: timesheetEntries.filter((entry) => entry.memberId === memberId),
    guests: timesheetEntries.filter((entry) => entry.memberOrGuest === "Guest" && entry.memberEnteredWithId === memberId),
    heater: heaterUseEntries.filter((entry) => entry.responsibleMemberId === memberId || entry.groupMemberIds.includes(memberId)),
    doorAccess: doorAccessEntries.filter((entry) => entry.requestedByMemberId === memberId),
    billing: billingLineItems.filter((item) => (
      item.accountMemberId === memberId
      || (member?.isBillingOwner && sameAccountMembers.includes(item.accountMemberId))
    ))
  };
}

function openBillingSourceIds(items, sourceKey) {
  return new Set(
    (items || [])
      .filter((item) => !isBillingItemPaid(item))
      .map((item) => item?.[sourceKey])
      .filter(Boolean)
  );
}

function currentMonthRecords(records, dateField) {
  const now = new Date();

  return records.filter((record) => {
    const recordDate = new Date(record[dateField]);
    return recordDate.getMonth() === now.getMonth() && recordDate.getFullYear() === now.getFullYear();
  });
}

function billingStatusLabel(item) {
  if (item?.stripeInvoiceId) {
    return stripeInvoiceStatusLabel(item);
  }
  if (!item?.postedToStripeAt) return "Ready to bill";
  const method = normalizeBillingPaymentMethod(item.paymentMethod);
  return method ? `Paid by ${paymentMethodLabel(method)} · RORC record` : "Paid · RORC record";
}

function accessCopy(accountType) {
  const normalizedType = canonicalAccountType(accountType);
  if (normalizedType === "Open Gym Only") return "Open Gym access Tuesday and Thursday nights from 6pm - 8pm.";
  if (normalizedType === "Work Exchange Membership Program") return "Basic Membership Access From 7am - 9pm. Follow calendar events for times closed.";
  if (normalizedType === "Weight Room Only") return "Weight room access during member hours.";
  if (normalizedType === "Account Manager") return "Account Manager access with full administrative permissions.";
  if (normalizedType === "Kiosk Account") return "Kiosk account access for member sign-in, guest sign-in, currently signed in, heater records, feedback, and calendar.";
  if (normalizedType === "Special Access Account") return "Custom contract access for approved organizations and special-use accounts.";
  if (normalizedType === "Rental Account") return "Limited booking access for calendar, about, and My Events. No facility sign-in privileges.";
  if (normalizedType === "RESTRICTED ACCOUNT") return "Access is blocked until the account is approved or restored.";
  return "Basic Membership Access From 7am - 9pm. Follow calendar events for times closed.";
}

function renderCurrentlySignedIn() {
  const root = document.getElementById("currentlySignedInContent");

  if (!root) return;

  const openEntries = timesheetEntries
    .filter((entry) => !entry.signedOutAt)
    .sort((a, b) => new Date(b.signedInAt) - new Date(a.signedInAt));

  if (openEntries.length === 0) {
    root.innerHTML = `
      <section class="empty-state">
        <p>No items</p>
      </section>
    `;
    return;
  }

  root.innerHTML = `
    <section class="live-record-page">
      <div class="account-page-heading">
        <div>
          <p class="eyebrow">Open Timesheet</p>
          <h2>Currently Signed In</h2>
          ${dataSourceNotice()}
        </div>
      </div>
      ${renderGymLightsModeBar(openEntries)}
      <div class="status-panel">
        <div class="member-card-list">
          ${openEntries.map(renderSignedInCard).join("")}
        </div>
      </div>
    </section>
  `;
}

function renderGymLightsModeBar(openEntries) {
  if (!Array.isArray(openEntries) || openEntries.length < 1) return "";
  const halfMode = gymLightsMode === "half";
  return `
    <section class="detail-card gym-lights-mode-card">
      <div class="gym-lights-mode-head">
        <p class="eyebrow">Lights Control</p>
        <p class="gym-lights-mode-status">${halfMode ? "Current mode: Half lights" : "Current mode: Full lights"}</p>
      </div>
      <div class="feedback-actions gym-lights-mode-actions">
        <button data-gym-lights-mode-action="${halfMode ? "full" : "half"}" type="button">
          ${halfMode ? "Turn All Lights On" : "Turn Half The Lights Off"}
        </button>
      </div>
    </section>
  `;
}

async function renderSignInRoute(routeName) {
  await ensureRouteResources(routeName);
  if (appState.currentRoute !== routeName) return;
  const missingError = missingRouteResourceError(routeName);
  if (missingError) {
    renderRouteLoadError(routes[routeName], missingError);
    return;
  }
  populateMemberSignIn();
  populateGuestSignIn();
  bindMemberPickers();
  bindRouteActions();
}

async function renderCurrentlySignedInRoute() {
  renderCurrentlySignedIn();
  const root = document.getElementById("currentlySignedInContent");
  const attendanceState = resourceState("attendanceOpen");
  if (!attendanceState.hasValue && root) {
    root.innerHTML = `<section class="empty-state"><p>Loading currently signed in…</p></section>`;
  }
  await ensureRouteResources("currentlySignedIn");
  if (appState.currentRoute !== "currentlySignedIn") return;
  const missingError = missingRouteResourceError("currentlySignedIn");
  if (missingError && !resourceState("attendanceOpen").hasValue && root) {
    root.innerHTML = `
      <section class="empty-state">
        <p>${escapeHtml(missingError.message || "Could not load attendance.")}</p>
        <button class="text-action" data-retry-resource="attendanceOpen" type="button">Retry</button>
      </section>`;
    bindRouteActions();
    return;
  }
  renderCurrentlySignedIn();
  bindRouteActions();
}

async function renderHeaterRecordsRoute() {
  renderHeaterRecords();
  const root = document.getElementById("heaterRecordsContent");
  const state = resourceState("heater");
  if (!state.hasValue && root) {
    root.innerHTML = `<section class="empty-state"><p>Loading thermostat records…</p></section>`;
  }
  await ensureRouteResources("heaterRecords");
  if (appState.currentRoute !== "heaterRecords") return;
  const missingError = missingRouteResourceError("heaterRecords");
  if (missingError && !resourceState("heater").hasValue && root) {
    root.innerHTML = `
      <section class="empty-state">
        <p>${escapeHtml(missingError.message || "Could not load thermostat records.")}</p>
        <button class="text-action" data-retry-resource="heater" type="button">Retry</button>
      </section>`;
    bindRouteActions();
    return;
  }
  if (!routeHasActiveEditor()) renderHeaterRecords();
}

function renderSignedInCard(entry) {
  const member = entry.memberOrGuest === "Member"
    ? findMember(entry.memberId)
    : findMember(entry.memberEnteredWithId);
  const isGuest = entry.memberOrGuest === "Guest";
  const primaryName = isGuest
    ? entry.guestName || "Guest"
    : member?.memberName || "Unknown Member";
  const guestContext = isGuest
    ? `signed in with ${member?.memberName || "Unknown Member"}`
    : "";

  return `
    <article class="member-list-card as-row signed-in-name-row">
      <span class="status-dot ${accountTypeTone(member?.accountType)}" aria-hidden="true"></span>
      <span class="member-list-main">
        <strong>${escapeHtml(primaryName)}</strong>${isGuest ? `<span class="guest-signin-context">${escapeHtml(guestContext)}</span>` : ""}
      </span>
      <span class="member-list-actions">
        <button class="inline-signout-button" data-sign-out-entry="${escapeAttribute(entry.id)}" type="button">Sign Out</button>
      </span>
    </article>
  `;
}

async function signOutTimesheetEntry(entryId) {
  const button = document.querySelector(`[data-sign-out-entry="${CSS.escape(entryId)}"]`);
  const entry = timesheetEntries.find((item) => item.id === entryId);
  const signedOutAt = new Date().toISOString();
  const linkedGuestMemberId = entry?.memberOrGuest === "Member" ? entry.memberId : "";
  if (button) {
    button.disabled = true;
    button.textContent = "Signing Out...";
  }

  try {
    if (canUsePrivilegedTimesheetApi()) {
      await signOutPrivilegedTimesheetEntry(
        entryId,
        linkedGuestMemberId,
        signedOutAt
      );
    } else {
      const client = await createSupabaseClient();

      if (!client) {
        throw new Error("App data is not available.");
      }

      const { error } = await client
        .from("timesheet_entries")
        .update({ signed_out_at: signedOutAt })
        .eq("id", entryId)
        .is("signed_out_at", null);

      if (error) {
        throw error;
      }

      if (entry?.memberOrGuest === "Member" && entry.memberId) {
        const guestSignOutResult = await client
          .from("timesheet_entries")
          .update({ signed_out_at: signedOutAt })
          .eq("member_or_guest", "Guest")
          .eq("member_entered_with_id", entry.memberId)
          .is("signed_out_at", null);

        if (guestSignOutResult.error) {
          throw guestSignOutResult.error;
        }
      }

      await requestImmediateFacilityAutomation();
    }

    markLocalTimesheetSignedOut(entryId, signedOutAt, linkedGuestMemberId);
    render("currentlySignedIn");
  } catch (error) {
    showDetailActionMessage(error.message || "Could not sign out.");
    if (button) {
      button.disabled = false;
      button.textContent = "Sign Out";
    }
  }
}

function renderHeaterRecords() {
  const root = document.getElementById("heaterRecordsContent");

  if (!root) {
    bindHeaterRecordsActions();
    return;
  }

  const allRecords = [...heaterUseEntries]
    .sort((a, b) => new Date(b.startAt || b.usedOn) - new Date(a.startAt || a.usedOn))
    .slice(0, 50);
  const canSeeAllRecords = isAccountManager(appUserSession) || isKioskAccount(appUserSession);
  const canSelectRecords = !isKioskAccount(appUserSession);
  const records = canSeeAllRecords
    ? allRecords
    : allRecords.filter((entry) => (
      entry.responsibleMemberId === appUserSession.memberId
      || entry.groupMemberIds.includes(appUserSession.memberId)
    ));
  const recordsNote = isKioskAccount(appUserSession)
    ? "Kiosk view shows all thermostat records. Records are view-only."
    : isAccountManager(appUserSession)
      ? "Admin view shows all thermostat records. Select a record to manage it."
      : "Showing your thermostat records. Select a record to view details.";
  const activeTimerEntry = allRecords.find((entry) => !entry.endAt && entry.setATimer && entry.timerStop);
  const activeTimerCountdown = activeTimerEntry ? heaterCountdownText(activeTimerEntry) : "";
  const activeTimerShutoff = activeTimerEntry ? heaterAutoShutoffText(activeTimerEntry) : "";
  const timerStatusNote = activeTimerEntry
    ? `
      <p class="data-source-note heater-timer-note">
        <span class="heater-timer-note-desktop">${escapeHtml(activeTimerShutoff || "Timer is active")} · Can be turned off early.</span>
        <span class="heater-timer-note-mobile">${escapeHtml(activeTimerCountdown || "Timer is active")} · Can be turned off early.</span>
      </p>
    `
    : "";
  if (!thermostatStatus || (Date.now() - thermostatStatusFetchedAt) > THERMOSTAT_STATUS_CACHE_MS) {
    fetchThermostatStatus().then(() => {
      if (appState.currentRoute === "heaterRecords") {
        render("heaterRecords");
      }
    }).catch((error) => {
      console.warn("Could not refresh thermostat status.", error);
    });
  }

  root.innerHTML = `
    <section class="live-record-page">
      ${dataSourceNotice()}
      ${renderThermostatStatusPanel()}
      <p class="heater-personal-record-note">${escapeHtml(recordsNote)}</p>
      ${timerStatusNote}
      ${records.length === 0 ? `
        <section class="empty-state">
          <p>No thermostat records yet.</p>
        </section>
      ` : `
      <div class="detail-card thermostat-record-card">
        <ol class="record-list heater-record-list">
          ${records.map((entry) => {
            const member = findMember(entry.responsibleMemberId);
            const heaterState = heaterRecordStatus(entry);
            const timerCountdown = heaterCountdownText(entry);
            const rowAttributes = canSelectRecords
              ? ` data-detail-log-type="heater" data-detail-log-id="${escapeAttribute(entry.id)}" role="button" tabindex="0"`
              : "";
            return `
              <li${rowAttributes}>
                <strong class="heater-record-event">${escapeHtml(thermostatSystemLabel(entry.systemType))}</strong>
                <span class="heater-record-meta">${formatShortDate(entry.usedOn)} · ${escapeHtml(member?.memberName || "No responsible member")} · Set ${thermostatTempLabel(entry.targetTemperatureF)}${timerCountdown ? ` <span class="heater-row-timer">· ${escapeHtml(timerCountdown)}</span>` : ""}</span>
                <button class="heater-state-action is-${escapeHtml(heaterState.key)}" data-heater-state="${escapeHtml(heaterState.key)}" type="button">${escapeHtml(heaterState.label)}</button>
              </li>
            `;
          }).join("")}
        </ol>
      </div>
      `}
    </section>
  `;

  const confirmMessage = document.querySelector("#heaterConfirm .confirm-dialog p");
  const confirmAccept = document.querySelector("[data-heater-confirm-accept]");
  const confirmSystem = document.querySelector("[data-confirm-thermostat-system]");

  if (confirmMessage && confirmAccept) {
    confirmAccept.textContent = "THERMOSTAT ON";
    confirmMessage.innerHTML = "Turn Thermostat On<br /><span>Select heat or AC before starting</span>";
    if (confirmSystem) {
      confirmSystem.hidden = false;
    }
  }

  bindHeaterRecordsActions();

  const needsStatusCheck = ["heat", "ac"].some((system) => {
    const item = thermostatStatus?.thermostats?.[system];
    return (item?.configured && !isLiveThermostatStateKnown(item))
      || unconfirmedThermostatShutdowns.has(system)
      || isThermostatShutdownPending(system, item, activeHeaterEntry(system));
  });
  if (needsStatusCheck) monitorThermostatShutdown();
  else stopThermostatShutdownMonitor();

  if (heaterCountdownTimer) {
    window.clearTimeout(heaterCountdownTimer);
    heaterCountdownTimer = null;
  }

  const hasActiveTimer = allRecords.some((entry) => !entry.endAt && entry.setATimer && entry.timerStop);
  if (hasActiveTimer && appState.currentRoute === "heaterRecords") {
    heaterCountdownTimer = window.setTimeout(() => {
      if (appState.currentRoute === "heaterRecords") {
        render("heaterRecords");
      }
    }, 30000);
  }
}

function activeHeaterEntry(systemType = "") {
  const requestedSystemType = systemType ? normalizeThermostatSystemType(systemType) : "";
  return [...heaterUseEntries]
    .filter((entry) => {
      if (!isActiveThermostatEntry(entry)) return false;
      return requestedSystemType
        ? normalizeThermostatSystemType(entry.systemType) === requestedSystemType
        : true;
    })
    .sort((a, b) => new Date(b.startAt || b.usedOn) - new Date(a.startAt || a.usedOn))[0] || null;
}

function findActiveEntryByIdAndSystem(entryId, systemType = "") {
  const id = String(entryId || "").trim();
  if (!id) return null;
  const requestedSystemType = systemType ? normalizeThermostatSystemType(systemType) : "";
  const entry = heaterUseEntries.find((item) => String(item?.id || "") === id) || null;
  if (!entry || !isActiveThermostatEntry(entry)) return null;
  if (requestedSystemType && normalizeThermostatSystemType(entry.systemType) !== requestedSystemType) return null;
  return entry;
}

async function turnHeaterOffActiveEntry(systemType = "", preferredEntryId = "") {
  const normalizedSystemType = systemType ? normalizeThermostatSystemType(systemType) : "";
  const selectedRun = () => preferredEntryId
    ? findActiveEntryByIdAndSystem(preferredEntryId, normalizedSystemType)
    : activeHeaterEntry(normalizedSystemType);
  let activeEntry = selectedRun();
  if (!activeEntry) {
    await refreshHeaterResources({ rerender: false });
    activeEntry = selectedRun();
  }

  if (!activeEntry) {
    if (preferredEntryId) {
      if (appState.currentRoute === "heaterRecords") render("heaterRecords");
      return;
    }
    if (normalizedSystemType) {
      const systemLabel = thermostatSystemLabel(normalizedSystemType);
      setThermostatActionFeedback("off", normalizedSystemType, `Turning ${systemLabel} off. This can take a moment.`);
      render("heaterRecords");
      await triggerHeaterOffSequence([], {
        systemType: normalizedSystemType,
        heaterUseEntryId: null,
        timerTriggered: false
      });
      markThermostatSystemOff(normalizedSystemType);
    }

    await refreshHeaterResources({ rerender: false });
    if (appState.currentRoute === "heaterRecords") render("heaterRecords");
    return;
  }

  const activeSystemType = normalizeThermostatSystemType(activeEntry.systemType);
  const systemLabel = thermostatSystemLabel(activeSystemType);
  setThermostatActionFeedback("off", activeSystemType, `Turning ${systemLabel} off. This can take a moment.`);
  render("heaterRecords");

  const offRecipients = activeEntry.groupPay
    ? activeEntry.groupMemberIds
    : [activeEntry.responsibleMemberId];

  const result = await triggerHeaterOffSequence(offRecipients, {
    systemType: activeSystemType,
    heaterUseEntryId: activeEntry.id,
    timerTriggered: false
  });

  const endAtIso = result?.endAt || new Date().toISOString();
  heaterUseEntries = heaterUseEntries.map((entry) => (
    entry.id === activeEntry.id ? { ...entry, endAt: endAtIso, turnHeaterOn: "Off" } : entry
  ));
  markThermostatSystemOff(activeSystemType, endAtIso);
  await refreshHeaterResources({ rerender: false });
  render("heaterRecords");
}

async function turnHeaterOffEntry(entry, { timerTriggered = false } = {}) {
  if (!entry?.id || pendingHeaterAutoOffIds.has(entry.id)) return;
  pendingHeaterAutoOffIds.add(entry.id);

  try {
    const offRecipients = entry.groupPay ? entry.groupMemberIds : [entry.responsibleMemberId];
    const result = await triggerHeaterOffSequence(offRecipients, {
      systemType: normalizeThermostatSystemType(entry.systemType),
      heaterUseEntryId: entry.id,
      timerTriggered,
      timerMinutes: timerTriggered ? configuredTimerMinutes(entry) : null
    });

    markThermostatSystemOff(entry.systemType, result?.endAt);
    await refreshHeaterResources({ rerender: false });
    if (appState.currentRoute === "heaterRecords") {
      render("heaterRecords");
    }
  } catch (error) {
    console.warn("Auto heater off failed.", error);
  } finally {
    pendingHeaterAutoOffIds.delete(entry.id);
  }
}

async function changeActiveThermostatTemperature(systemType = "", preferredEntryId = "") {
  const normalizedSystemType = systemType ? normalizeThermostatSystemType(systemType) : "";
  let activeEntry = findActiveEntryByIdAndSystem(preferredEntryId, normalizedSystemType)
    || activeHeaterEntry(normalizedSystemType);

  if (!activeEntry) {
    await refreshHeaterResources({ rerender: false });
    activeEntry = findActiveEntryByIdAndSystem(preferredEntryId, normalizedSystemType)
      || activeHeaterEntry(normalizedSystemType);
  }

  if (!activeEntry) {
    clearThermostatActionFeedback();
    await refreshHeaterResources({ rerender: false });
    if (appState.currentRoute === "heaterRecords") render("heaterRecords");
    showDetailActionMessage("No active thermostat runtime was found. Start a billed runtime before changing the temperature.");
    return;
  }

  const nextTemp = await openThermostatTemperatureDialog(activeEntry);
  if (nextTemp === null) return;
  const activeSystemType = normalizeThermostatSystemType(activeEntry.systemType);
  const allowedRange = thermostatTemperatureRange(activeSystemType);

  if (!Number.isFinite(nextTemp) || nextTemp < allowedRange.min || nextTemp > allowedRange.max) {
    showDetailActionMessage(`Enter a temperature between ${allowedRange.min} and ${allowedRange.max}.`);
    return;
  }

  setThermostatActionFeedback("temp", activeSystemType, `Updating ${thermostatSystemLabel(activeSystemType)} to ${Math.round(nextTemp)}°F.`);
  render("heaterRecords");

  await triggerHeaterOnSequence([], {
    systemType: activeSystemType,
    targetTemperatureF: Math.round(nextTemp),
    silent: true,
    action: "temperature",
    heaterUseEntryId: activeEntry.id
  });

  heaterUseEntries = heaterUseEntries.map((entry) => (
    entry.id === activeEntry.id ? { ...entry, targetTemperatureF: Math.round(nextTemp) } : entry
  ));
  markThermostatSystemOn(activeSystemType, nextTemp);
  await refreshHeaterResources({ rerender: false });
  clearThermostatActionFeedback();
  render("heaterRecords");
}

function openThermostatTemperatureDialog(activeEntry) {
  return new Promise((resolve) => {
    const systemLabel = thermostatSystemLabel(activeEntry.systemType);
    const activeSystem = normalizeThermostatSystemType(activeEntry.systemType);
    const allowedRange = thermostatTemperatureRange(activeSystem);
    const statusItem = thermostatStatus?.thermostats?.[activeSystem === "ac" ? "ac" : "heat"] || null;
    const currentTemp = thermostatSetPointForSystem(activeEntry.systemType, statusItem, activeEntry)
      || (activeSystem === "ac" ? 66 : 74);
    const overlay = document.createElement("div");
    overlay.className = "thermostat-temp-modal-overlay";
    overlay.innerHTML = `
      <section class="thermostat-temp-modal" role="dialog" aria-modal="true" aria-label="Set ${escapeAttribute(systemLabel)} temperature">
        <h3>Set ${escapeHtml(systemLabel)} Temperature</h3>
        <label>
          <span>Set Temp</span>
          <input id="thermostatTempModalInput" type="number" min="${allowedRange.min}" max="${allowedRange.max}" inputmode="numeric" value="${escapeAttribute(currentTemp)}" />
        </label>
        <p id="thermostatTempModalError" class="thermostat-temp-modal-error"></p>
        <footer>
          <button class="thermostat-temp-cancel" type="button">Cancel</button>
          <button class="thermostat-temp-save" type="button">Confirm</button>
        </footer>
      </section>
    `;

    const close = (value) => {
      overlay.remove();
      document.removeEventListener("keydown", onKeydown);
      resolve(value);
    };

    const setError = (message) => {
      const error = overlay.querySelector("#thermostatTempModalError");
      if (error) error.textContent = message;
    };

    const save = () => {
      const input = overlay.querySelector("#thermostatTempModalInput");
      const value = Number(String(input?.value || "").replace(/[^\d.]/g, ""));
      if (!Number.isFinite(value) || value < allowedRange.min || value > allowedRange.max) {
        setError(`Enter a temperature between ${allowedRange.min} and ${allowedRange.max}.`);
        return;
      }
      close(Math.round(value));
    };

    const onKeydown = (event) => {
      if (event.key === "Escape") {
        close(null);
      }
      if (event.key === "Enter") {
        event.preventDefault();
        save();
      }
    };

    overlay.querySelector(".thermostat-temp-cancel")?.addEventListener("click", () => close(null));
    overlay.querySelector(".thermostat-temp-save")?.addEventListener("click", save);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close(null);
    });

    document.addEventListener("keydown", onKeydown);
    document.body.appendChild(overlay);
    overlay.querySelector("#thermostatTempModalInput")?.focus();
    overlay.querySelector("#thermostatTempModalInput")?.select();
  });
}

function renderAccountInfo() {
  const root = document.getElementById("accountInfoContent");

  if (!root) return;

  if (!isAccountManager(appUserSession)) {
    root.innerHTML = `
      <div class="restricted-card">
        <p class="eyebrow">Admin Only</p>
        <h2>Members & Accounts is restricted.</h2>
        <p>Use My Account to view your own membership information.</p>
      </div>
    `;
    return;
  }

  const members = accountMembers
    .filter((member) => !isRentalAccount(member))
    .sort(sortMembers);
  const groups = statusOrder
    .map((status) => ({
      status,
      members: members.filter((member) => member.accountType === status)
    }))
    .filter((group) => group.members.length > 0);

  root.innerHTML = `
    <div class="account-page-heading">
      <div class="account-summary-strip">
        <span><strong>${members.length}</strong> members</span>
        <span><strong>${accounts.length}</strong> accounts</span>
        <span><strong>${members.filter((member) => member.accountType === "Open Gym Only").length}</strong> open gym</span>
      </div>
    </div>
    <label class="account-search">
      <span>Search accounts</span>
      <input id="accountSearch" type="search" placeholder="Name, account number, email, phone, or status" autocomplete="off" />
    </label>
    <div id="accountStatusGroups" class="account-status-groups">
      ${groups.map(renderAccountStatusGroup).join("")}
    </div>
    <p id="accountSearchEmpty" class="directory-empty" role="status" hidden>No members match your search. Try a different name or account number.</p>
    ${members.length === 0 ? `<p class="directory-empty">No member accounts yet.</p>` : ""}
  `;

  bindAccountInfoActions();
}

function renderOtherUsers() {
  const root = document.getElementById("otherUsersContent");

  if (!root) return;

  const currentMember = findMember(appUserSession.memberId);
  const account = accountForMember(currentMember);
  const members = otherUsersOnCurrentAccount();

  if (members.length === 0) {
    render("myAccount");
    return;
  }

  const groups = statusOrder
    .map((status) => ({
      status,
      members: members.filter((member) => member.accountType === status)
    }))
    .filter((group) => group.members.length > 0);

  root.innerHTML = `
    <div class="account-page-heading">
      <div class="account-summary-strip">
        <span><strong>${members.length}</strong> other users</span>
        <span><strong>${escapeHtml(account?.accountNumber || "N/A")}</strong> account</span>
        <span><strong>${escapeHtml(currentMember?.accountType || "Member")}</strong></span>
      </div>
    </div>

    <label class="account-search">
      <span>Search users on my account</span>
      <input id="otherUsersSearch" type="search" placeholder="Name, email, phone, or status" autocomplete="off" />
    </label>
    <div id="otherUsersStatusGroups" class="account-status-groups">
      ${groups.map(renderAccountStatusGroup).join("")}
    </div>
  `;

  bindOtherUsersActions();
}

function renderAccountStatusGroup(group) {
  return `
    <section class="status-panel" data-status-panel>
      <header class="status-panel-header">
        <h3>${escapeHtml(group.status)}</h3>
        <span>${group.members.length}</span>
      </header>
      <div class="member-card-list">
        ${group.members.map(renderMemberListCard).join("")}
      </div>
    </section>
  `;
}

function renderMemberListCard(member) {
  const account = accountForMember(member);
  const memberAccountNumber = displayAccountNumberForMember(member);
  const records = recordsForMember(member.id);
  const monthlySignIns = currentMonthRecords(records.timesheet, "signedInAt").length;
  const openBilling = records.billing
    .filter((item) => !isBillingItemPaid(item))
    .reduce((total, item) => total + item.amountCents, 0);
  const searchValue = [
    member.memberName,
    member.accountType,
    member.emailAddress,
    member.phoneNumber,
    memberAccountNumber
  ].join(" ").toLowerCase();

  return `
    <button class="member-list-card" data-member-detail="${escapeHtml(member.id)}" data-search="${escapeHtml(searchValue)}" type="button">
      <span class="status-dot ${accountTypeTone(member.accountType)}" aria-hidden="true"></span>
      <span class="member-list-main">
        <strong>${escapeHtml(member.memberName)}</strong>
        <small>${escapeHtml(member.accountType)}</small>
      </span>
      <span class="member-list-meta">
        <strong>${escapeHtml(memberAccountNumber || "")}</strong>
        <small>${monthlySignIns} sign-ins this month</small>
      </span>
      <span class="member-list-actions" aria-hidden="true">
        <small>${openBilling > 0 ? formatCurrency(openBilling) : "No open balance"}</small>
        <span>Details</span>
      </span>
    </button>
  `;
}

function bindMemberDirectoryActions(searchId, returnRoute) {
  document.querySelectorAll("[data-member-detail]").forEach((button) => {
    button.addEventListener("click", () => {
      appState.selectedMemberId = button.dataset.memberDetail;
      appState.detailReturnRoute = returnRoute;
      render("accountDetails");
    });
  });

  const search = document.getElementById(searchId);
  if (!search) return;

  search.addEventListener("input", () => {
    const query = search.value.trim().toLowerCase();

    document.querySelectorAll(".member-list-card").forEach((card) => {
      card.hidden = query !== "" && !card.dataset.search.includes(query);
    });

    document.querySelectorAll("[data-status-panel]").forEach((panel) => {
      const hasVisibleRows = [...panel.querySelectorAll(".member-list-card")]
        .some((card) => !card.hidden);
      panel.hidden = !hasVisibleRows;
    });
    const empty = document.getElementById("accountSearchEmpty");
    if (empty) empty.hidden = !query || [...document.querySelectorAll(".member-list-card")].some(card => !card.hidden);
  });
}

function bindAccountInfoActions() {
  bindMemberDirectoryActions("accountSearch", "accountInfo");
}

function bindOtherUsersActions() {
  bindMemberDirectoryActions("otherUsersSearch", "otherUsers");
}

function renderAccountDetailRoute(memberId) {
  renderAccountDetail(memberId);
}

function detailPanelResourceName(panelName) {
  if (panelName === "billing") return "billing";
  if (panelName === "timesheet" || panelName === "guests") return "attendanceHistory";
  if (panelName === "heater") return "heater";
  if (panelName === "doorAccess") return "doorAccess";
  return "";
}

function renderLoadedDetailPanel(memberId, panelName) {
  const panel = document.querySelector(`[data-detail-panel-view="${CSS.escape(panelName)}"]`);
  if (!panel) return;
  const records = recordsForMember(memberId);
  if (panelName === "billing") panel.innerHTML = renderBillingPanel(records.billing);
  if (panelName === "timesheet") panel.innerHTML = renderTimesheetPanel(records.timesheet);
  if (panelName === "guests") panel.innerHTML = renderGuestPanel(records.guests);
  if (panelName === "heater") panel.innerHTML = renderHeaterPanel(records.heater);
  if (panelName === "doorAccess") panel.innerHTML = renderDoorAccessPanel(records.doorAccess);
  bindDetailLogOpenActions();
}

function renderAccountDetail(memberId) {
  const root = document.getElementById("accountDetailContent");
  const member = findMember(memberId);

  if (!root) return;
  const isMyAccount = appState.currentRoute === "myAccount";
  root.classList.toggle("my-account-page", isMyAccount);

  if (!member) {
    root.innerHTML = `
      <section class="empty-state">
        <p>Account not found</p>
      </section>
    `;
    return;
  }

  const account = accountForMember(member);
  const memberAccountNumber = displayAccountNumberForMember(member);
  const canView = canUseAccountAdminTools()
    || member.id === appUserSession.memberId
    || member.accountId === appUserSession.accountId;

  if (!canView) {
    root.innerHTML = `
      <div class="restricted-card">
        <p class="eyebrow">Restricted</p>
        <h2>This account is not visible to your login.</h2>
      </div>
    `;
    return;
  }

  const records = recordsForMember(member.id);
  const monthlySignIns = currentMonthRecords(records.timesheet, "signedInAt").length;
  const openBilling = records.billing
    .filter((item) => !isBillingItemPaid(item))
    .reduce((total, item) => total + item.amountCents, 0);
  const openBillableGuestIds = openBillingSourceIds(records.billing, "timesheetEntryId");
  const openBillableHeaterIds = openBillingSourceIds(records.billing, "heaterUseEntryId");
  const openGuestEntryCount = records.guests.filter((entry) => openBillableGuestIds.has(entry.id)).length;
  const openHeaterMinutes = records.heater
    .filter((entry) => openBillableHeaterIds.has(entry.id))
    .reduce((total, entry) => {
    const minutes = durationMinutes(entry.startAt, entry.endAt);
    return total + (minutes || 0);
  }, 0);
  const doorAccessCount = currentMonthRecords(records.doorAccess, "accessRequestedAt").length;
  const canEditDetails = canEditMember(member);
  const canManageBilling = canManageBillingForMember(member);

  root.innerHTML = `
    <div class="member-detail-shell">
      <header class="detail-hero">
        <div class="detail-identity">
          ${isMyAccount ? "" : `<span class="status-dot status-dot-large ${accountTypeTone(member.accountType)}" aria-hidden="true"></span>`}
          <div>
            <p class="eyebrow">${escapeHtml(member.accountType)}</p>
            <h2>${escapeHtml(member.memberName)}</h2>
            <p>${escapeHtml(memberAccountNumber || "")} · ${escapeHtml(account?.membershipDetails || accessCopy(member.accountType))}</p>
          </div>
        </div>
        <div class="detail-quick-actions">
          ${!isMyAccount ? `
          <button data-detail-action="phone" data-member-id="${escapeAttribute(member.id)}" type="button">Phone Call</button>
          <button data-detail-action="text" data-member-id="${escapeAttribute(member.id)}" type="button">Text Message</button>
          <button data-detail-action="email" data-member-id="${escapeAttribute(member.id)}" type="button">Email</button>
          ${isAccountManager(appUserSession) ? `<button data-detail-action="saveContact" data-member-id="${escapeAttribute(member.id)}" type="button">Save Contact</button>` : ""}
          ` : ""}
          ${canUseAccountAdminTools() ? `<button data-detail-action="membershipSettings" data-member-id="${escapeAttribute(member.id)}" type="button">Membership settings</button>` : ""}
          ${canManageBilling ? `<button data-detail-action="billing" data-member-id="${escapeAttribute(member.id)}" type="button">Manage Billing</button>` : ""}
          ${canEditDetails ? `<button class="edit-chip" data-detail-action="edit" data-member-id="${escapeAttribute(member.id)}" type="button">${isMyAccount ? "Edit profile" : "Edit"}</button>` : ""}
        </div>
        <div class="detail-stat-grid">
          <article>
            <span>${isMyAccount ? "Open balance" : "Open Billing"}</span>
            <strong>${formatCurrency(openBilling)}</strong>
          </article>
          <article>
            <span>${isMyAccount ? "Sign-ins this month" : "Sign-ins This Month"}</span>
            <strong>${monthlySignIns}</strong>
          </article>
          <article>
            <span>${isMyAccount ? "Guest entries to pay" : "Guest Entries"}</span>
            <strong>${openGuestEntryCount}</strong>
          </article>
          <article>
            <span>${isMyAccount ? "Heater hours to pay" : "Heater Hours"}</span>
            <strong>${(openHeaterMinutes / 60).toFixed(1)}</strong>
          </article>
          <article>
            <span>${isMyAccount ? "Door access this month" : "Door Access"}</span>
            <strong>${doorAccessCount}</strong>
          </article>
        </div>
      </header>

      <nav class="detail-tabs" aria-label="Account detail sections">
        <button class="detail-tab is-active" data-detail-panel="overview" aria-pressed="true" type="button">Overview</button>
        <button class="detail-tab" data-detail-panel="billing" aria-pressed="false" type="button">Billing</button>
        <button class="detail-tab" data-detail-panel="timesheet" aria-pressed="false" type="button">Timesheet</button>
        <button class="detail-tab" data-detail-panel="guests" aria-pressed="false" type="button">Guest Entries</button>
        <button class="detail-tab" data-detail-panel="heater" aria-pressed="false" type="button">Heater Use</button>
        <button class="detail-tab" data-detail-panel="doorAccess" aria-pressed="false" type="button">Door Access</button>
      </nav>

      <div class="detail-panel-stack">
        <section class="detail-panel is-active" data-detail-panel-view="overview">
          ${isMyAccount ? renderMyAccountOverviewPanel(member, account) : renderOverviewPanel(member, account)}
        </section>
        <section class="detail-panel" data-detail-panel-view="billing">
          ${renderBillingPanel(records.billing)}
        </section>
        <section class="detail-panel" data-detail-panel-view="timesheet">
          ${renderTimesheetPanel(records.timesheet)}
        </section>
        <section class="detail-panel" data-detail-panel-view="guests">
          ${renderGuestPanel(records.guests)}
        </section>
        <section class="detail-panel" data-detail-panel-view="heater">
          ${renderHeaterPanel(records.heater)}
        </section>
        <section class="detail-panel" data-detail-panel-view="doorAccess">
          ${renderDoorAccessPanel(records.doorAccess)}
        </section>
      </div>
    </div>
  `;

  bindAccountDetailActions();
  if (isMyAccount && linkedAccountChoices.length > 1) {
    const overview = document.createElement("section");
    overview.className = "linked-account-overview";
    root.prepend(overview);
    window.RORC_LINKED_ACCOUNTS?.mount(overview, currentAuthSession?.access_token);
  }
}

function renderOverviewPanel(member, account) {
  const memberAccountNumber = displayAccountNumberForMember(member);
  const memberDetails = [
    ["Member Name", member.memberName],
    ["Account Number", memberAccountNumber],
    ["Account Type", member.accountType],
    ["Phone Number", member.phoneNumber || "Not set"],
    ["Email Address", member.emailAddress || "Not set"],
    ["Billing Owner", member.isBillingOwner ? "Yes" : "No"],
    ["Day Pass Guest Entry", member.allowGuestEntry ? "Allowed" : "Not allowed"],
    ["Heater Use", member.allowHeaterUse ? "Allowed" : "Not allowed"]
  ];

  if (supportsMinorMemberFields) {
    memberDetails.push(
      ["Date of Birth", member.dateOfBirth ? formatShortDate(member.dateOfBirth) : "Not set"],
      ["Age", ageFromDateOfBirth(member.dateOfBirth) || "Not set"],
      ["Guardian", guardianNameForMember(member)],
      ["Independent Access", member.canAccessIndependently ? "Yes" : "No"]
    );
  }

  memberDetails.push(["Notes On Account", account?.notesOnAccount || "None"]);

  return `
    <div class="detail-card">
      <h3>Member</h3>
      ${renderDefinitionGrid(memberDetails)}
    </div>
    ${canUseAccountAdminTools() ? `
    <div class="detail-card member-login-card" data-member-login-card data-member-id="${escapeAttribute(member.id)}">
      <h3>Login</h3>
      <div data-member-login-body><p class="member-login-note">Checking login…</p></div>
    </div>` : ""}
  `;
}

// Member profiles and their sign-in logins are stored separately, so an
// Account Manager needs to see the login behind a profile and repair it.
async function memberLoginAdminRequest(memberId, action, extra = {}) {
  const token = currentAuthSession?.access_token || "";
  if (!token) throw new Error("Sign in again to manage member logins.");
  const response = await appApiFetch("/api/member-login-admin", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ action, memberId, ...extra })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || `Login request failed (${response.status}).`);
  }
  return body;
}

async function syncLoginEmailAfterAdminEdit(member, nextEmail) {
  const previous = String(member.emailAddress || "").trim().toLowerCase();
  const next = String(nextEmail || "").trim().toLowerCase();
  if (!next || next === previous) return;
  try {
    // Only follows the profile when the login used the old profile email, so a
    // login deliberately kept on a different address is left alone.
    await memberLoginAdminRequest(member.id, "syncEmail", { onlyIfLoginEmail: previous });
  } catch (error) {
    window.setTimeout(() => showAppNotice(
      `${member.memberName}'s profile was saved, but their login email could not be updated: ${error.message} Use the Login section on their Overview to fix it.`,
      "Login email not updated"
    ), 250);
  }
}

function loadMemberLoginCard() {
  const card = document.querySelector("[data-member-login-card]");
  if (!card || card.dataset.loginState) return;
  card.dataset.loginState = "loading";
  const memberId = card.dataset.memberId;
  memberLoginAdminRequest(memberId, "status")
    .then((body) => renderMemberLoginCardBody(card, body.login))
    .catch((error) => {
      card.dataset.loginState = "error";
      const target = card.querySelector("[data-member-login-body]");
      if (target) target.innerHTML = `<p class="member-login-note">${escapeHtml(error.message || "Could not load login details.")}</p>`;
    });
}

function renderMemberLoginCardBody(card, login, resultMessage = "", resultTone = "") {
  const target = card.querySelector("[data-member-login-body]");
  if (!target) return;
  card.dataset.loginState = "ready";
  const memberEmail = String(login?.memberEmail || "");
  let html = "";

  if (!login?.exists) {
    html = `
      <p class="member-login-note">${login?.missingLinkedUser
        ? "This member was linked to a login that no longer exists, so they cannot sign in."
        : "This member has no login, so they cannot sign in to the website or app."}</p>
      ${memberEmail
        ? `<div class="member-login-actions">
            <button type="button" data-member-login-action="createLogin">Create login &amp; send invite</button>
          </div>`
        : `<p class="member-login-note">Add an email address with Edit before creating a login.</p>`}
    `;
  } else {
    html = `
      ${renderDefinitionGrid([
        ["Login Email", login.loginEmail],
        ["Last Login", login.lastSignInAt ? formatShortDateTime(login.lastSignInAt) : "Never"],
        ["Email Verified", login.confirmed ? "Yes" : (login.invitedAt ? "Invite not accepted yet" : "No")]
      ])}
      ${!login.emailMatches && memberEmail ? `
        <p class="member-login-warning">The login email doesn't match the member's email (${escapeHtml(memberEmail)}). They must sign in with ${escapeHtml(login.loginEmail)}, and reset emails go there.</p>
      ` : ""}
      <div class="member-login-actions">
        <button type="button" data-member-login-action="sendReset">Send password reset</button>
        <button type="button" data-member-login-action="sendLoginLink">Send login link</button>
        ${!login.emailMatches && memberEmail ? `<button type="button" class="member-login-primary" data-member-login-action="syncEmail">Fix login email</button>` : ""}
      </div>
    `;
  }

  target.innerHTML = `${html}<p class="member-login-result ${resultTone ? `is-${resultTone}` : ""}" data-member-login-result role="status">${escapeHtml(resultMessage)}</p>`;
  target.querySelectorAll("[data-member-login-action]").forEach((button) => {
    button.addEventListener("click", () => runMemberLoginAction(card, login, button));
  });
}

async function runMemberLoginAction(card, login, button) {
  const action = button.dataset.memberLoginAction;
  const memberId = card.dataset.memberId;
  const member = findMember(memberId);
  const name = member?.memberName || "this member";
  const confirmations = {
    createLogin: `Create a login for ${name} and email an invitation to ${login?.memberEmail}?`,
    syncEmail: `Change ${name}'s login email from ${login?.loginEmail} to ${login?.memberEmail}? Their password stays the same, but they will sign in with the new email.`,
    sendReset: `Email a password reset link to ${login?.loginEmail}?`,
    sendLoginLink: `Email a one-time login link to ${login?.loginEmail}?`
  };
  if (confirmations[action] && !window.confirm(confirmations[action])) return;

  const result = card.querySelector("[data-member-login-result]");
  card.querySelectorAll("[data-member-login-action]").forEach((item) => { item.disabled = true; });
  if (result) {
    result.className = "member-login-result";
    result.textContent = "Working…";
  }

  try {
    const body = await memberLoginAdminRequest(memberId, action);
    renderMemberLoginCardBody(card, body.login || login, body.message || "Done.", "success");
  } catch (error) {
    renderMemberLoginCardBody(card, login, error.message || "Something went wrong.", "error");
  }
}

function renderMyAccountOverviewPanel(member, account) {
  const sections = [
    ["Contact details", [
      ["Phone number", member.phoneNumber || "Not set"],
      ["Email address", member.emailAddress || "Not set"]
    ]],
    ["Account details", [
      ["Account number", displayAccountNumberForMember(member)],
      ["Account type", member.accountType],
      ["Billing owner", member.isBillingOwner ? "Yes" : "No"]
    ]],
    ["Facility access", [
      ["Day pass guests", member.allowGuestEntry ? "Allowed" : "Not allowed"],
      ["Heater use", member.allowHeaterUse ? "Allowed" : "Not allowed"],
      ...(supportsMinorMemberFields ? [["Independent access", member.canAccessIndependently ? "Yes" : "No"]] : [])
    ]]
  ];
  if (supportsMinorMemberFields) {
    const age = ageFromDateOfBirth(member.dateOfBirth);
    sections.push(["Personal details", [
      ["Date of birth", member.dateOfBirth ? formatShortDate(member.dateOfBirth) : "Not set"],
      ["Age", age === null || age === undefined ? "Not set" : String(age)],
      ["Guardian", guardianNameForMember(member)]
    ]]);
  }
  return `<div class="my-account-overview">
    ${sections.map(([title, fields]) => `<section class="detail-card"><h3>${title}</h3>${renderDefinitionGrid(fields)}</section>`).join("")}
    <section class="detail-card my-account-notes"><h3>Account notes</h3><p>${escapeHtml(account?.notesOnAccount || "No account notes.")}</p></section>
  </div>`;
}

function renderDefinitionGrid(items) {
  return `
    <dl class="definition-grid">
      ${items.map(([label, value]) => `
        <div>
          <dt>${escapeHtml(label)}</dt>
          <dd>${escapeHtml(value || "Not set")}</dd>
        </div>
      `).join("")}
    </dl>
  `;
}

function renderBillingPanel(items) {
  if (items.length === 0) return renderPanelEmpty("No billing line items yet.");

  return `
    <div class="detail-card">
      <h3>Billing Line Items</h3>
      <ul class="record-list">
        ${items.map((item) => `
          <li data-detail-log-type="billing" data-detail-log-id="${escapeAttribute(item.id)}" role="button" tabindex="0">
            <div>
              <strong>${escapeHtml(item.reason)}</strong>
              <span>${formatShortDateTime(item.createdAt)} · ${escapeHtml(billingStatusLabel(item))}</span>
            </div>
            <b>${formatCurrency(item.amountCents)}</b>
          </li>
        `).join("")}
      </ul>
    </div>
  `;
}

function renderTimesheetPanel(items) {
  if (items.length === 0) return renderPanelEmpty("No member sign-ins yet.");

  return `
    <div class="detail-card">
      <h3>Timesheet History</h3>
      <ul class="record-list">
        ${items.map((item) => `
          <li data-detail-log-type="timesheet" data-detail-log-id="${escapeAttribute(item.id)}" role="button" tabindex="0">
            <div>
              <strong>${formatShortDateTime(item.signedInAt)}</strong>
              <span>${formatDuration(item.signedInAt, item.signedOutAt)} · ${item.signedOutAt ? `Out ${formatShortDateTime(item.signedOutAt)}` : "Currently signed in"}</span>
            </div>
            <b>${escapeHtml(item.memberOrGuest)}</b>
          </li>
        `).join("")}
      </ul>
    </div>
  `;
}

function renderGuestPanel(items) {
  if (items.length === 0) return renderPanelEmpty("No guest entries for this member.");

  return `
    <div class="detail-card">
      <h3>Guest Entries</h3>
      <ul class="record-list">
        ${items.map((item) => `
          <li data-detail-log-type="timesheet" data-detail-log-id="${escapeAttribute(item.id)}" role="button" tabindex="0">
            <div>
              <strong>${escapeHtml(item.guestName)}</strong>
              <span>${formatShortDateTime(item.signedInAt)} · ${escapeHtml(item.dayPassOrOpenGym || "Day Pass")} · Liability ${item.liabilityAccepted ? "accepted" : "not accepted"}</span>
            </div>
            <b>${item.dayPassOrOpenGym === "Open Gym" ? "Free" : "10 free/mo"}</b>
          </li>
        `).join("")}
      </ul>
    </div>
  `;
}

function renderHeaterPanel(items) {
  if (items.length === 0) return renderPanelEmpty("No thermostat use records for this member.");

  return `
    <div class="detail-card">
      <h3>Thermostat Use</h3>
      <ul class="record-list">
        ${items.map((item) => `
          <li data-detail-log-type="heater" data-detail-log-id="${escapeAttribute(item.id)}" role="button" tabindex="0">
            <div>
              <strong>${escapeHtml(thermostatSystemLabel(item.systemType))}</strong>
              <span>${formatShortDate(item.usedOn)} · ${formatDuration(item.startAt, item.endAt)} · Set ${thermostatTempLabel(item.targetTemperatureF)}</span>
            </div>
            <b>${escapeHtml(heaterDisplayState(item))}</b>
          </li>
        `).join("")}
      </ul>
    </div>
  `;
}

function renderDoorAccessPanel(items) {
  if (items.length === 0) return renderPanelEmpty("No door access requests for this member.");

  return `
    <div class="detail-card">
      <h3>Door Access</h3>
      <ul class="record-list">
        ${items.map((item) => `
          <li data-detail-log-type="doorAccess" data-detail-log-id="${escapeAttribute(item.id)}" role="button" tabindex="0">
            <div>
              <strong>${formatShortDateTime(item.accessRequestedAt)}</strong>
              <span>${escapeHtml(item.requestSource || "app")} · ${escapeHtml(item.note || "Entrance unlock requested")}</span>
            </div>
            <b>${escapeHtml(item.requestStatus || "sent")}</b>
          </li>
        `).join("")}
      </ul>
    </div>
  `;
}

function renderPanelEmpty(message) {
  return `
    <div class="detail-card detail-empty">
      <p>${escapeHtml(message)}</p>
    </div>
  `;
}

function syncLocalMember(memberId, updates) {
  const index = accountMembers.findIndex((member) => member.id === memberId);

  if (index < 0) return;

  accountMembers[index] = {
    ...accountMembers[index],
    ...updates
  };
}

function removeLocalMember(memberId) {
  const index = accountMembers.findIndex((member) => member.id === memberId);

  if (index < 0) return;

  accountMembers.splice(index, 1);
}

function canEditMember(member) {
  return Boolean(canUseAccountAdminTools() || member?.id === appUserSession.memberId);
}

function showDetailActionMessage(message) {
  showAppNotice(message);
}

function showAppNotice(message, title = "Notice") {
  const existing = document.querySelector(".app-notice-overlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.className = "app-notice-overlay";
  overlay.innerHTML = `
    <section class="app-notice-dialog" role="alertdialog" aria-modal="true" aria-label="${escapeAttribute(title)}">
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(String(message || ""))}</p>
      <footer>
        <button class="app-notice-ok" type="button">OK</button>
      </footer>
    </section>
  `;

  const close = () => {
    overlay.remove();
    document.removeEventListener("keydown", onKeydown);
  };

  const onKeydown = (event) => {
    if (event.key === "Escape" || event.key === "Enter") {
      close();
    }
  };

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  overlay.querySelector(".app-notice-ok")?.addEventListener("click", close);
  document.addEventListener("keydown", onKeydown);
  document.body.appendChild(overlay);
}

async function fetchAutomatedMessagePreview(payload) {
  const token = currentAuthSession?.access_token || "";
  if (!token) throw new Error("Log in again before confirming this automation.");

  const response = await appApiFetch("/api/communication-preview", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not build email preview.");
  }
  return body.preview;
}

async function confirmAutomatedEmailBeforeSave(payload, options = {}) {
  try {
    const preview = await fetchAutomatedMessagePreview(payload);
    if (!preview?.willSend) return true;
    return showAutomationConfirmDialog(preview, options);
  } catch (error) {
    console.warn("Could not load the automated email preview.", error);
    return window.confirm(
      `${options.title || "Confirm this action"}\n\n`
      + "The email preview could not be loaded. The account action can still be saved, "
      + "but the notification email may not be sent.\n\n"
      + "Do you want to continue?"
    );
  }
}

function showAutomationConfirmDialog(preview, options = {}) {
  const existing = document.querySelector(".communication-preview-overlay");
  if (existing) existing.remove();

  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "communication-preview-overlay";
    overlay.innerHTML = `
      <section class="communication-preview-dialog automation-confirm-dialog" role="dialog" aria-modal="true" aria-label="Confirm automated email">
        <header>
          <div>
            <p class="eyebrow">Automation Check</p>
            <h3>${escapeHtml(options.title || "Continue with this save?")}</h3>
          </div>
        </header>
        <div class="automation-confirm-banner">
          <span class="admin-delivery-check" aria-hidden="true">&#10003;</span>
          <div>
            <strong>Email will be sent</strong>
            <p>${escapeHtml(options.message || "This admin action has an automated email scheduled after save.")}</p>
          </div>
        </div>
        <div class="communication-preview-meta">
          <span><strong>To</strong>${escapeHtml(preview?.to || "No recipient on file")}</span>
          <span><strong>Subject</strong>${escapeHtml(preview?.subject || "Email Preview")}</span>
        </div>
        <label class="automation-confirm-checkbox">
          <input class="automation-confirm-check" type="checkbox" />
          <span>Yes, send this automated email when I save.</span>
        </label>
        <button class="admin-message-more automation-preview-toggle" type="button">More Info</button>
        <div class="automation-preview-panel" hidden>
          <iframe class="communication-preview-frame" title="Email preview"></iframe>
          <details class="communication-preview-text">
            <summary>Plain text version</summary>
            <pre>${escapeHtml(preview?.text || "")}</pre>
          </details>
        </div>
        <footer class="communication-preview-actions">
          <button class="communication-preview-cancel" type="button">Cancel</button>
          <button class="communication-preview-confirm" type="button" disabled>${escapeHtml(options.confirmLabel || "Save & Send Email")}</button>
        </footer>
      </section>
    `;

    const close = (confirmed) => {
      overlay.remove();
      document.removeEventListener("keydown", onKeydown);
      resolve(Boolean(confirmed));
    };
    const onKeydown = (event) => {
      if (event.key === "Escape") close(false);
    };

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close(false);
    });
    const checkbox = overlay.querySelector(".automation-confirm-check");
    const confirmButton = overlay.querySelector(".communication-preview-confirm");
    checkbox?.addEventListener("change", () => {
      if (confirmButton) confirmButton.disabled = !checkbox.checked;
    });
    overlay.querySelector(".communication-preview-cancel")?.addEventListener("click", () => close(false));
    confirmButton?.addEventListener("click", () => close(true));
    overlay.querySelector(".automation-preview-toggle")?.addEventListener("click", (event) => {
      const panel = overlay.querySelector(".automation-preview-panel");
      if (!panel) return;
      const nextHidden = !panel.hidden;
      panel.hidden = nextHidden;
      event.currentTarget.textContent = nextHidden ? "More Info" : "Hide Info";
    });
    document.addEventListener("keydown", onKeydown);
    document.body.appendChild(overlay);

    const frame = overlay.querySelector(".communication-preview-frame");
    if (frame) {
      frame.srcdoc = preview?.html || `<pre>${escapeHtml(preview?.text || "")}</pre>`;
    }
  });
}

async function maybeReconcileStripeMembershipForBilling() {
  const member = findMember(appState.authMemberId || appUserSession.memberId);
  const account = accountForMember(member);
  const accountId = String(account?.id || member?.accountId || "");
  const canSync = Boolean(member && accountId && (member.isBillingOwner || isAccountManager(appUserSession)));
  if (!canSync) return false;

  const lastSyncAt = Date.parse(account?.lastSync || "");
  const syncIsFresh = Number.isFinite(lastSyncAt) && (Date.now() - lastSyncAt) < 24 * 60 * 60 * 1000;
  if (syncIsFresh) return false;

  const existing = stripeReconciliationByAccount.get(accountId);
  if (existing?.promise) return existing.promise;
  if (existing?.attemptedAt && (Date.now() - existing.attemptedAt) < 5 * 60 * 1000) return false;

  const attemptedAt = Date.now();
  const promise = (async () => {
    const synchronized = await syncStripeMembershipForProfile({
      account_id: accountId,
      account_type: member.accountType,
      is_billing_owner: member.isBillingOwner
    });
    if (!synchronized) return false;

    account.lastSync = new Date().toISOString();
    invalidateResource("identity");
    await ensureResource("identity", { force: true });
    return true;
  })().finally(() => {
    stripeReconciliationByAccount.set(accountId, { attemptedAt, promise: null });
  });

  stripeReconciliationByAccount.set(accountId, { attemptedAt, promise });
  return promise;
}

async function syncStripeMembershipForProfile(profile) {
  const canSync = profile?.is_billing_owner || profile?.account_type === "Account Manager";
  const token = currentAuthSession?.access_token || "";

  if (!canSync || !token) {
    return false;
  }

  try {
    const response = await accountScopedFetch("/api/sync-stripe-membership", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        accountId: profile.account_id
      })
    });

    const payload = await response.json().catch(() => ({}));
    if (response.status === 403 || response.status === 404) {
      return false;
    }

    if (!response.ok || payload.success === false) {
      console.warn("Stripe membership sync failed.", payload.error || response.status);
      return false;
    }

    return true;
  } catch (error) {
    console.warn("Stripe membership sync failed.", error);
    return false;
  }
}

async function openMembershipSettings(member) {
  if (!canUseAccountAdminTools()) return;
  const client = await createSupabaseClient();
  const [profile, billing] = await Promise.all([
    client.from("account_members").select("announcement_email_enabled,account_type").eq("id", member.id).single(),
    client.from("account_billing").select("stripe_subscription_id,stripe_status").eq("account_id", member.accountId).maybeSingle()
  ]);
  if (profile.error || billing.error) throw (profile.error || billing.error);
  let emailEnabled = profile.data.announcement_email_enabled;
  const subscriptionId = billing.data?.stripe_subscription_id;
  const canCancel = subscriptionId && billing.data.stripe_status !== "canceled" && profile.data.account_type === "Open Gym Only";
  const dialog = document.createElement("dialog");
  dialog.className = "member-edit-dialog";
  dialog.setAttribute("aria-label", "Membership settings");
  dialog.innerHTML = `
    <header><p class="eyebrow">Membership settings</p><h2>${escapeHtml(member.memberName)}</h2></header>
    <p>Member announcement emails: <strong data-email-status></strong></p>
    <button class="member-edit-cancel" data-email type="button"></button>
    ${canCancel ? '<button class="member-edit-delete-user" data-cancel-gym type="button">Cancel Open Gym subscription</button>' : ''}
    <p role="status" data-result>${billing.data?.stripe_status === "canceled" ? "The linked subscription is canceled." : ""}</p>
    <footer><button class="member-edit-cancel" data-close type="button">Done</button></footer>`;
  document.body.appendChild(dialog);
  const email = dialog.querySelector("[data-email]");
  const status = dialog.querySelector("[data-result]");
  function renderPreference() {
    dialog.querySelector("[data-email-status]").textContent = emailEnabled ? "Subscribed" : "Unsubscribed";
    email.textContent = emailEnabled ? "Unsubscribe from emails" : "Resubscribe to emails";
  }
  renderPreference();
  email.onclick = async () => {
    email.disabled = true;
    try {
      const { data, error } = await client.from("account_members").update({ announcement_email_enabled: !emailEnabled })
        .eq("id", member.id).select("announcement_email_enabled").single();
      if (error) throw error;
      emailEnabled = data.announcement_email_enabled;
      renderPreference();
      status.textContent = "Email preference saved.";
    } catch (error) { status.textContent = error.message; }
    finally { email.disabled = false; }
  };
  const cancel = dialog.querySelector("[data-cancel-gym]");
  if (cancel) cancel.onclick = async () => {
    if (cancel.dataset.confirming !== "yes") {
      cancel.dataset.confirming = "yes";
      cancel.textContent = "Confirm cancellation";
      status.textContent = `Cancel Open Gym now for account ${displayAccountNumberForMember(member)} (${member.memberName})? Future renewals will stop. Choose Done to leave without canceling.`;
      return;
    }
    cancel.disabled = true;
    try {
      const response = await accountScopedFetch("/api/sync-stripe-membership", {
        method: "POST",
        headers: { Authorization: `Bearer ${currentAuthSession.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: member.accountId, subscriptionId, action: "cancelOpenGym" })
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || "Could not cancel Open Gym.");
      cancel.hidden = true;
      status.textContent = "Open Gym subscription canceled.";
    } catch (error) { status.textContent = error.message; cancel.disabled = false; }
  };
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  dialog.showModal();
}

async function openBillingPortalForMember(member, triggerButton) {
  if (!canManageBillingForMember(member)) {
    showDetailActionMessage("Billing is managed by the account owner.");
    return;
  }

  const token = currentAuthSession?.access_token || "";

  if (!token) {
    showAuthGate("Please sign in to manage billing.", "error");
    return;
  }

  const originalText = triggerButton?.textContent || "";

  if (triggerButton) {
    triggerButton.disabled = true;
    triggerButton.textContent = "Opening...";
  }

  try {
    const response = await accountScopedFetch("/api/member-portal", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        accountId: member.accountId,
        returnPath: `${window.location.pathname}${window.location.search}`
      })
    });

    const payload = await response.json().catch(() => ({}));

    if (response.ok && payload.success && payload.url) {
      window.location.href = payload.url;
      return;
    }

    if (response.status === 404) {
      window.open(STRIPE_FALLBACK_PORTAL, "_blank", "noopener");
      return;
    }

    throw new Error(payload.error || "Could not open billing portal.");
  } catch (error) {
    showDetailActionMessage(error.message || "Could not open billing portal.");
  } finally {
    if (triggerButton) {
      triggerButton.disabled = false;
      triggerButton.textContent = originalText;
    }
  }
}

async function updateMemberContact(member, updates) {
  const client = await createSupabaseClient();
  const canUseAdminTools = canUseAccountAdminTools();

  if (!client) {
    throw new Error("App data is not available.");
  }

  const dbUpdates = {
    phone_number: updates.phoneNumber,
    email_address: updates.emailAddress
  };

  if (canUseAdminTools) {
    dbUpdates.member_name = updates.memberName;
    dbUpdates.account_type = updates.accountType || member.accountType;
    dbUpdates.allow_guest_entry = Boolean(updates.allowGuestEntry);
    dbUpdates.allow_heater_use = Boolean(updates.allowHeaterUse);

    if (supportsMinorMemberFields) {
      if (Object.prototype.hasOwnProperty.call(updates, "dateOfBirth")) {
        dbUpdates.date_of_birth = updates.dateOfBirth || null;
      }

      if (Object.prototype.hasOwnProperty.call(updates, "guardianMemberId")) {
        dbUpdates.guardian_member_id = updates.guardianMemberId || null;
      }

      if (Object.prototype.hasOwnProperty.call(updates, "canAccessIndependently")) {
        dbUpdates.can_access_independently = Boolean(updates.canAccessIndependently);
      }
    }
  }

  const { error } = !canUseAdminTools && !selectedAccountIsPrimary && member.id === appUserSession.memberId
    ? await client.rpc("update_my_account_contact", {phone: dbUpdates.phone_number ?? member.phoneNumber, email: dbUpdates.email_address ?? member.emailAddress})
    : await client.from("account_members").update(dbUpdates).eq("id", member.id);

  if (error) {
    if (
      updates.accountType === "Special Access Account"
      && String(error.message || "").toLowerCase().includes("membership_account_type")
    ) {
      throw new Error("Special Access Account is not added yet. Run supabase/add_special_access_account_type.sql first.");
    }

    throw error;
  }

  if (canUseAdminTools) {
    const { error: accountTypeError } = await client
      .from("account_members")
      .update({ account_type: updates.accountType || member.accountType })
      .eq("account_id", member.accountId);

    if (accountTypeError) {
      if (
        updates.accountType === "Special Access Account"
        && String(accountTypeError.message || "").toLowerCase().includes("membership_account_type")
      ) {
        throw new Error("Special Access Account is not added yet. Run supabase/add_special_access_account_type.sql first.");
      }

      throw accountTypeError;
    }
  }

  if (canUseAdminTools && updates.accountNumber) {
    const currentAccountNumber = displayAccountNumberForMember(member);
    const targetAccountNumber = String(updates.accountNumber || "").trim();

    if (targetAccountNumber && targetAccountNumber !== currentAccountNumber) {
      const token = currentAuthSession?.access_token || "";
      let moved = false;
      let apiErrorMessage = "";

      if (token) {
        try {
          const response = await appApiFetch("/api/move-member-account", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              memberId: member.id,
              targetAccountNumber
            })
          });

          const body = await response.json().catch(() => ({}));

          if (!response.ok || body.success === false) {
            if (response.status === 409) throw Object.assign(new Error(body.error || "Account move conflict."), { accountMoveConflict: true });
            apiErrorMessage = body.error || `Move endpoint failed (${response.status}).`;
          } else {
            moved = true;
          }
        } catch (error) {
          if (error.accountMoveConflict) throw error;
          apiErrorMessage = error.message || "Move endpoint request failed.";
        }
      }

      if (!moved) {
        try {
          await moveMemberToAccountClientFallback(member, targetAccountNumber);
          moved = true;
        } catch (fallbackError) {
          throw new Error(fallbackError.message || apiErrorMessage || "Could not move member to account.");
        }
      }

      if (!moved) {
        throw new Error(apiErrorMessage || "Could not move member to account.");
      }
    }
  }

  if (canUseAdminTools && Object.prototype.hasOwnProperty.call(updates, "stripeCustomerId")) {
    const nextStripeCustomerId = String(updates.stripeCustomerId || "").trim();
    const currentStripeCustomerId = String(accountForMember(member)?.stripeCustomerId || "").trim();

    if (nextStripeCustomerId !== currentStripeCustomerId) {
      await updateAccountStripeCustomerId(member.accountId, nextStripeCustomerId);
      const accountIndex = accounts.findIndex((account) => account.id === member.accountId);
      if (accountIndex >= 0) {
        accounts[accountIndex] = {
          ...accounts[accountIndex],
          stripeCustomerId: nextStripeCustomerId
        };
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(updates, "heaterPin")) {
    const nextHeaterPin = String(updates.heaterPin || "").trim();
    const currentHeaterPin = String(accountForMember(member)?.heaterPin || "").trim();

    if (nextHeaterPin !== currentHeaterPin) {
      await updateAccountHeaterPin(member.accountId, nextHeaterPin);
      const accountIndex = accounts.findIndex((account) => account.id === member.accountId);
      if (accountIndex >= 0) {
        accounts[accountIndex] = {
          ...accounts[accountIndex],
          heaterPin: nextHeaterPin
        };
      }
    }
  }

  if (canUseAdminTools && member.id !== appUserSession.memberId) {
    await syncLoginEmailAfterAdminEdit(member, updates.emailAddress);
  }

  if (selectedAccountIsPrimary && member.id === appUserSession.memberId) {
    const metadata = currentAuthSession?.user?.user_metadata || {};
    const authUpdate = {
      data: {
        ...metadata,
        display_name: updates.memberName,
        email: updates.emailAddress,
        full_name: updates.memberName,
        member_name: updates.memberName,
        name: updates.memberName,
        phone: updates.phoneNumber,
        phone_number: updates.phoneNumber
      }
    };

    if (updates.emailAddress && updates.emailAddress !== String(currentAuthSession?.user?.email || "").trim().toLowerCase()) {
      authUpdate.email = updates.emailAddress;
    }

    const { error: authError } = await client.auth.updateUser(authUpdate);

    if (authError) {
      throw authError;
    }

    const sessionResult = await client.auth.getSession();
    currentAuthSession = sessionResult.data?.session || currentAuthSession;
    appState.currentUserEmail = currentAuthSession?.user?.email || updates.emailAddress;
  }

  const localMemberUpdates = {
    phoneNumber: updates.phoneNumber,
    emailAddress: updates.emailAddress
  };

  if (canUseAdminTools) {
    Object.assign(localMemberUpdates, {
      memberName: updates.memberName,
      accountType: updates.accountType || member.accountType,
      allowGuestEntry: Boolean(updates.allowGuestEntry),
      allowHeaterUse: Boolean(updates.allowHeaterUse)
    });

    if (supportsMinorMemberFields) {
      if (Object.prototype.hasOwnProperty.call(updates, "dateOfBirth")) {
        localMemberUpdates.dateOfBirth = updates.dateOfBirth || "";
      }

      if (Object.prototype.hasOwnProperty.call(updates, "guardianMemberId")) {
        localMemberUpdates.guardianMemberId = updates.guardianMemberId || "";
      }

      if (Object.prototype.hasOwnProperty.call(updates, "canAccessIndependently")) {
        localMemberUpdates.canAccessIndependently = Boolean(updates.canAccessIndependently);
      }
    }
  }

  syncLocalMember(member.id, localMemberUpdates);

  if (canUseAdminTools) {
    accountMembers.forEach((accountMember) => {
      if (accountMember.accountId === member.accountId) {
        syncLocalMember(accountMember.id, {
          accountType: updates.accountType || member.accountType
        });
      }
    });
  }

  refreshSessions(appState.authMemberId);
  updateDrawerIdentity();
}

async function updateAccountStripeCustomerId(accountId, stripeCustomerId) {
  const token = currentAuthSession?.access_token || "";

  if (!token) {
    throw new Error("Missing session token.");
  }

  const response = await appApiFetch("/api/update-account-billing", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      accountId,
      stripeCustomerId: stripeCustomerId || null
    })
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not update Stripe customer ID.");
  }
}

async function updateAccountHeaterPin(accountId, heaterPin) {
  const token = currentAuthSession?.access_token || "";

  if (!token) {
    throw new Error("Missing session token.");
  }

  const response = await accountScopedFetch("/api/update-account-heater-pin", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      accountId,
      heaterPin: heaterPin || null
    })
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not update account heater PIN.");
  }
}

async function moveMemberToAccountClientFallback(member, targetAccountNumber) {
  const client = await createSupabaseClient();

  if (!client) {
    throw new Error("App data is not available.");
  }

  const sourceBilling = await client.from("account_billing")
    .select("stripe_customer_id,stripe_subscription_id").eq("account_id", member.accountId).maybeSingle();
  if (sourceBilling.error) throw sourceBilling.error;
  if (sourceBilling.data?.stripe_customer_id || sourceBilling.data?.stripe_subscription_id) {
    throw new Error("This account has Stripe billing attached. Its number must be changed through the account service to keep billing connected.");
  }

  let targetAccountId = "";
  const existingAccountResult = await client
    .from("accounts")
    .select("id,account_number")
    .eq("account_number", targetAccountNumber)
    .maybeSingle();

  if (existingAccountResult.error) {
    throw existingAccountResult.error;
  }

  if (existingAccountResult.data?.id) {
    targetAccountId = existingAccountResult.data.id;
  } else {
    const renameResult = await client
      .from("accounts")
      .update({ account_number: targetAccountNumber })
      .eq("id", member.accountId)
      .select("id")
      .single();

    if (renameResult.error) {
      throw renameResult.error;
    }
    return;
  }

  if (!targetAccountId) {
    throw new Error("Could not resolve target account.");
  }

  if (member.isBillingOwner) {
    const billingOwnerResult = await client
      .from("account_members")
      .select("id")
      .eq("account_id", targetAccountId)
      .eq("is_billing_owner", true)
      .limit(1)
      .maybeSingle();

    if (billingOwnerResult.error) {
      throw billingOwnerResult.error;
    }

    if (billingOwnerResult.data) {
      throw new Error("Target account already has a billing owner. Move a non-billing-owner profile or reassign billing owner first.");
    }
  }

  const updateResult = await client
    .from("account_members")
    .update({ account_id: targetAccountId })
    .eq("id", member.id);

  if (updateResult.error) {
    throw updateResult.error;
  }
}

async function deleteSupabaseUserAccount(member) {
  const token = currentAuthSession?.access_token || "";

  if (!token) {
    throw new Error("Missing session token.");
  }

  const response = await appApiFetch("/api/delete-user-account", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      memberId: member?.id || ""
    })
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not delete the full user account.");
  }
}

async function openMemberEditDialog(member) {
  if (!canEditMember(member)) {
    showDetailActionMessage("You can view this account, but you cannot edit it.");
    return;
  }

  const canUseAdminTools = canUseAccountAdminTools();
  const canEditName = canUseAdminTools;
  const canDeleteUserAccount = Boolean(member.id) && canUseAdminTools && member.id !== appUserSession.memberId;
  let account = accountForMember(member);
  try {
    const client = await createSupabaseClient();
    if (!client) throw new Error("App data is not available.");
    const [accountResult, billingResult] = await Promise.all([
      client.from("accounts").select("*").eq("id", member.accountId).single(),
      client.from("account_billing").select("stripe_customer_id").eq("account_id", member.accountId).maybeSingle()
    ]);
    if (accountResult.error) throw accountResult.error;
    if (billingResult.error) throw billingResult.error;
    const row = accountResult.data;
    account = { ...account, id: member.accountId, accountNumber: row.account_number,
      heaterPin: row.heater_pin || "", stripeCustomerId: billingResult.data?.stripe_customer_id || "" };
    const index = accounts.findIndex(item => item.id === member.accountId);
    if (index >= 0) accounts[index] = account;
    else accounts.push(account);
  } catch (error) {
    window.alert(error.message || "Could not load account details. Please try again.");
    return;
  }
  const guardianOptions = accountMembers
    .filter((candidate) => candidate.accountId === member.accountId && candidate.id !== member.id)
    .sort(sortMembers)
    .map((candidate) => `
      <option value="${escapeAttribute(candidate.id)}" ${candidate.id === member.guardianMemberId ? "selected" : ""}>${escapeHtml(candidate.memberName)}</option>
    `)
    .join("");
  const overlay = document.createElement("div");
  overlay.className = "member-edit-overlay";
  overlay.innerHTML = `
    <section class="member-edit-dialog" role="dialog" aria-modal="true" aria-label="Edit member">
      <header>
        <p class="eyebrow">Edit Member</p>
        <h2>${escapeHtml(member.memberName)}</h2>
      </header>

      <label>
        <span>Member Name</span>
        <input id="editMemberName" type="text" value="${escapeAttribute(member.memberName)}" ${canEditName ? "" : "disabled"} />
      </label>

      <label>
        <span>Phone Number</span>
        <input id="editMemberPhone" type="tel" value="${escapeAttribute(member.phoneNumber)}" inputmode="tel" />
      </label>

      <label>
        <span>Email Address</span>
        <input id="editMemberEmail" type="email" value="${escapeAttribute(member.emailAddress)}" inputmode="email" />
      </label>

      <label>
        <span>Shared Account Heater PIN</span>
        <input id="editAccountHeaterPin" type="password" value="${escapeAttribute(account?.heaterPin || "")}" inputmode="numeric" pattern="[0-9]*" maxlength="4" minlength="4" autocomplete="off" />
      </label>

      ${canEditName ? `
      <label>
        <span>Account Number</span>
        <input id="editAccountNumber" type="text" value="${escapeAttribute(displayAccountNumberForMember(member))}" />
      </label>
      <label>
        <span>Account Type</span>
        <select id="editMemberAccountType">
          ${accountTypeOptions.map((accountType) => `
            <option value="${escapeAttribute(accountType)}" ${accountType === member.accountType ? "selected" : ""}>${escapeHtml(accountType)}</option>
          `).join("")}
        </select>
      </label>
      <label>
        <span>Day Pass Guest Permission</span>
        <select id="editAllowGuestEntry">
          <option value="yes" ${member.allowGuestEntry ? "selected" : ""}>Yes</option>
          <option value="no" ${member.allowGuestEntry ? "" : "selected"}>No</option>
        </select>
      </label>
      ${supportsMinorMemberFields ? `
      <label>
        <span>Date of Birth</span>
        <input id="editDateOfBirth" type="date" value="${escapeAttribute(member.dateOfBirth || "")}" />
      </label>
      <label>
        <span>Guardian / Responsible Adult</span>
        <select id="editGuardianMemberId">
          <option value="" ${member.guardianMemberId ? "" : "selected"}>No guardian linked</option>
          ${guardianOptions}
        </select>
      </label>
      <label>
        <span>Can Access Independently</span>
        <select id="editCanAccessIndependently">
          <option value="yes" ${member.canAccessIndependently ? "selected" : ""}>Yes</option>
          <option value="no" ${member.canAccessIndependently ? "" : "selected"}>No</option>
        </select>
      </label>
      ` : ""}
      <label>
        <span>Heater Permission</span>
        <select id="editAllowHeaterUse">
          <option value="yes" ${member.allowHeaterUse ? "selected" : ""}>Yes</option>
          <option value="no" ${member.allowHeaterUse ? "" : "selected"}>No</option>
        </select>
      </label>
      <label>
        <span>Stripe Customer ID</span>
        <input id="editStripeCustomerId" type="text" value="${escapeAttribute(account?.stripeCustomerId || "")}" placeholder="cus_..." autocapitalize="off" autocomplete="off" spellcheck="false" />
      </label>
      ` : ""}

      <p id="editMemberResult" class="member-edit-result"></p>

      <footer>
        ${canDeleteUserAccount ? `<button class="member-edit-delete-user" type="button">Delete User Account</button>` : ""}
        <button class="member-edit-cancel" type="button">Cancel</button>
        <button class="member-edit-save" type="button">Save</button>
      </footer>
    </section>
  `;

  document.body.appendChild(overlay);

  const close = () => {
    overlay.remove();
    document.removeEventListener("keydown", handleKeydown);
  };

  const setResult = (message, tone = "default") => {
    const result = overlay.querySelector("#editMemberResult");
    if (!result) return;
    result.textContent = message;
    result.dataset.tone = tone;
  };

  const saveButton = overlay.querySelector(".member-edit-save");
  const deleteUserAccountButton = overlay.querySelector(".member-edit-delete-user");
  const openDeleteConfirmDialog = ({
    title = `Delete ${member.memberName}?`,
    message = "This permanently removes this member record.",
    confirmLabel = "Delete"
  } = {}) => new Promise((resolve) => {
    const confirmOverlay = document.createElement("div");
    confirmOverlay.className = "member-delete-confirm-overlay";
    confirmOverlay.innerHTML = `
      <section class="member-delete-confirm-dialog" role="dialog" aria-modal="true" aria-label="Confirm member delete">
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message)}</p>
        <footer>
          <button class="member-delete-confirm-cancel" type="button">Cancel</button>
          <button class="member-delete-confirm-accept" type="button">${escapeHtml(confirmLabel)}</button>
        </footer>
      </section>
    `;

    overlay.appendChild(confirmOverlay);

    const closeConfirm = (confirmed) => {
      confirmOverlay.remove();
      resolve(confirmed);
    };

    confirmOverlay.querySelector(".member-delete-confirm-cancel")?.addEventListener("click", () => closeConfirm(false));
    confirmOverlay.querySelector(".member-delete-confirm-accept")?.addEventListener("click", () => closeConfirm(true));
    confirmOverlay.addEventListener("click", (event) => {
      if (event.target === confirmOverlay) {
        closeConfirm(false);
      }
    });
  });
  const save = async () => {
    const memberName = String(overlay.querySelector("#editMemberName")?.value || "").trim();
    const phoneNumber = String(overlay.querySelector("#editMemberPhone")?.value || "").trim();
    const emailAddress = String(overlay.querySelector("#editMemberEmail")?.value || "").trim().toLowerCase();
    const accountNumber = String(overlay.querySelector("#editAccountNumber")?.value || displayAccountNumberForMember(member) || "").trim();
    const accountType = String(overlay.querySelector("#editMemberAccountType")?.value || member.accountType);
    const allowGuestEntry = String(overlay.querySelector("#editAllowGuestEntry")?.value || "no") === "yes";
    const allowHeaterUse = String(overlay.querySelector("#editAllowHeaterUse")?.value || "no") === "yes";
    const dateOfBirth = String(overlay.querySelector("#editDateOfBirth")?.value || "").trim();
    const guardianMemberId = String(overlay.querySelector("#editGuardianMemberId")?.value || "").trim();
    const canAccessIndependently = String(overlay.querySelector("#editCanAccessIndependently")?.value || "yes") === "yes";
    const stripeCustomerId = String(overlay.querySelector("#editStripeCustomerId")?.value || account?.stripeCustomerId || "").trim();
    const heaterPin = String(overlay.querySelector("#editAccountHeaterPin")?.value || "").trim();

    if (!memberName) {
      setResult("Member name is required.", "error");
      return;
    }

    if (canEditName && !accountNumber) {
      setResult("Account number is required.", "error");
      return;
    }

    if (heaterPin && !/^\d{4}$/.test(heaterPin)) {
      setResult("Shared account heater PIN must be 4 digits.", "error");
      return;
    }

    saveButton.disabled = true;
    setResult("Saving...");

    try {
      await updateMemberContact(member, {
        memberName,
        phoneNumber,
        emailAddress,
        accountType,
        allowGuestEntry,
        allowHeaterUse,
        ...(supportsMinorMemberFields && canEditName ? {
          dateOfBirth,
          guardianMemberId,
          canAccessIndependently
        } : {}),
        accountNumber,
        stripeCustomerId,
        heaterPin
      });

      setResult("Saved.", "success");
      close();
      window.setTimeout(() => {
        refreshDirectoryResources().catch((error) => console.warn("Member refresh failed.", error));
      }, 180);
    } catch (error) {
      setResult(error.message || "Could not save member.", "error");
    } finally {
      saveButton.disabled = false;
    }
  };

  overlay.querySelector(".member-edit-cancel")?.addEventListener("click", close);
  saveButton?.addEventListener("click", save);
  deleteUserAccountButton?.addEventListener("click", async () => {
    const confirmed = await openDeleteConfirmDialog({
      title: `Delete ${member.memberName}'s user account?`,
      message: "This permanently removes the member profile, the linked Supabase Auth user, and related account data.",
      confirmLabel: "Delete User Account"
    });
    if (!confirmed) return;

    deleteUserAccountButton.disabled = true;
    saveButton.disabled = true;
    setResult("Deleting full user account...");

    try {
      await deleteSupabaseUserAccount(member);
      close();
      render(appState.detailReturnRoute || "accountInfo");
      window.setTimeout(() => {
        refreshDirectoryResources().catch((error) => console.warn("Member refresh failed.", error));
      }, 180);
    } catch (error) {
      setResult(error.message || "Could not delete the full user account.", "error");
      deleteUserAccountButton.disabled = false;
      saveButton.disabled = false;
    }
  });
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      close();
    }
  });

  const handleKeydown = (event) => {
    if (event.key === "Escape") {
      close();
    }

    if (event.key === "Enter" && event.target?.tagName === "INPUT") {
      save();
    }
  };

  document.addEventListener("keydown", handleKeydown);
  overlay.querySelector(canEditName ? "#editMemberName" : "#editMemberPhone")?.focus();
}

function handleDetailQuickAction(button) {
  const member = findMember(button.dataset.memberId);

  if (!member) {
    showDetailActionMessage("Member not found.");
    return;
  }

  const action = String(button.dataset.detailAction || "");
  if (["phone", "text", "email"].includes(action) && openAdminInternalCommunication(member, action)) {
    return;
  }

  if (action === "phone") {
    const href = phoneHref(member.phoneNumber, "tel");

    if (!href) {
      showDetailActionMessage("No phone number is saved for this member.");
      return;
    }

    window.location.href = href;
    return;
  }

  if (action === "text") {
    const href = phoneHref(member.phoneNumber, "sms");

    if (!href) {
      showDetailActionMessage("No phone number is saved for this member.");
      return;
    }

    window.location.href = href;
    return;
  }

  if (action === "email") {
    const href = emailHref(member.emailAddress, "RORC");

    if (!href) {
      showDetailActionMessage("No email address is saved for this member.");
      return;
    }

    window.location.href = href;
    return;
  }

  if (button.dataset.detailAction === "saveContact") {
    downloadMemberContact(member, button).catch((error) => {
      console.error("Could not save member contact.", error);
      showDetailActionMessage("Could not open this contact. Please try again.");
    });
    return;
  }

  if (action === "membershipSettings") {
    openMembershipSettings(member).catch(error => showDetailActionMessage(error.message));
    return;
  }

  if (button.dataset.detailAction === "billing") {
    openBillingPortalForMember(member, button);
    return;
  }

  if (button.dataset.detailAction === "edit") {
    openMemberEditDialog(member);
  }
}

function openAdminInternalCommunication(member, action) {
  if (!canUseAccountAdminTools()) return false;

  if (action === "email") {
    if (!String(member.emailAddress || "").trim()) {
      showDetailActionMessage("No email address is saved for this member.");
      return true;
    }
    pendingAdminEmailMemberId = member.id;
    render("messageCompose");
    return true;
  }

  const phone = normalizeCommunicationsPhone(member.phoneNumber);
  if (!phone) {
    showDetailActionMessage("No valid phone number is saved for this member.");
    return true;
  }

  communicationsState.contactPickerOpen = false;
  communicationsState.contactPickerIndex = -1;
  if (action === "phone") {
    communicationsState.callPhone = phone;
    communicationsState.callStatus = `Ready to call ${member.memberName}`;
    communicationsState.activeTab = "call";
  } else {
    const matchingThread = communicationsState.threads.find((thread) => (
      normalizeCommunicationsPhone(thread.phone) === phone
    ));
    communicationsState.activeTab = "messages";
    communicationsState.pendingThreadPhone = phone;
    communicationsState.draftPhone = phone;
    communicationsState.draftBody = "";
    communicationsState.selectedThreadId = matchingThread?.id || "";
    communicationsState.messages = [];
  }
  render("communications");
  return true;
}

function bindAccountDetailActions() {
  document.querySelectorAll("[data-detail-action]").forEach((button) => {
    button.addEventListener("click", () => handleDetailQuickAction(button));
  });

  bindDetailLogOpenActions();
  loadMemberLoginCard();

  document.querySelectorAll(".detail-tab").forEach((button) => {
    button.addEventListener("click", async () => {
      const panelName = button.dataset.detailPanel;

      document.querySelectorAll(".detail-tab").forEach((tab) => {
        tab.classList.toggle("is-active", tab === button);
        tab.setAttribute("aria-pressed", String(tab === button));
      });

      document.querySelectorAll("[data-detail-panel-view]").forEach((panel) => {
        panel.classList.toggle("is-active", panel.dataset.detailPanelView === panelName);
      });

      const resourceName = detailPanelResourceName(panelName);
      if (!resourceName) return;
      const panel = document.querySelector(`[data-detail-panel-view="${CSS.escape(panelName)}"]`);
      const state = resourceState(resourceName);
      if (!state.hasValue && panel) {
        panel.innerHTML = `<div class="detail-card detail-empty"><p>Loading ${escapeHtml(panelName)}…</p></div>`;
      }
      try {
        await ensureResource(resourceName);
        if (appState.currentRoute === "accountDetails" || appState.currentRoute === "myAccount") {
          renderLoadedDetailPanel(
            appState.currentRoute === "myAccount" ? appUserSession.memberId : appState.selectedMemberId,
            panelName
          );
        }
      } catch (error) {
        if (panel) {
          panel.innerHTML = `<div class="detail-card detail-empty"><p>${escapeHtml(error.message || `Could not load ${panelName}.`)}</p></div>`;
        }
      }
    });
  });
}

function bindDetailLogOpenActions() {
  document.querySelectorAll("[data-detail-log-id]").forEach((row) => {
    const open = () => {
      const recordType = String(row.dataset.detailLogType || "").trim();
      const recordId = String(row.dataset.detailLogId || "").trim();
      if (!recordType || !recordId) return;
      openRecordDetail(recordType, recordId);
    };

    row.addEventListener("click", open);
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  });
}

function bindHeaterRecordsActions() {
  bindDetailLogOpenActions();

  document.querySelectorAll("[data-change-thermostat-temp]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const systemType = String(event.currentTarget?.dataset?.changeThermostatTemp || "").trim();
      const entryId = String(event.currentTarget?.dataset?.changeThermostatEntryId || "").trim();
      changeActiveThermostatTemperature(systemType, entryId).catch((error) => {
        clearThermostatActionFeedback();
        if (appState.currentRoute === "heaterRecords") render("heaterRecords");
        showDetailActionMessage(error.message || "Could not change thermostat temperature.");
      });
    });
  });

  document.querySelectorAll("[data-turn-thermostat-off]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const systemType = String(event.currentTarget?.dataset?.turnThermostatOff || "").trim();
      const entryId = String(event.currentTarget?.dataset?.turnThermostatEntryId || "").trim();
      turnHeaterOffActiveEntry(systemType, entryId).catch((error) => {
        clearThermostatActionFeedback();
        if (appState.currentRoute === "heaterRecords") render("heaterRecords");
        showDetailActionMessage(error.message || "Could not turn thermostat off.");
      });
    });
  });

  const confirm = document.getElementById("heaterConfirm");
  const closeButton = document.querySelector("[data-heater-confirm-close]");
  const acceptButton = document.querySelector("[data-heater-confirm-accept]");
  const confirmSystem = document.querySelector("[data-confirm-thermostat-system]");

  if (!confirm || !closeButton || !acceptButton) return;

  const openConfirm = (systemType = "") => {
    if (!hasAnyThermostatSystemEnabled()) {
      showDetailActionMessage("Thermostat use is currently disabled by admin settings.");
      return;
    }
    if (systemType === "heat" || systemType === "ac") {
      if (!isThermostatSystemEnabled(systemType)) {
        showDetailActionMessage(`${thermostatSystemLabel(systemType)} is currently disabled by admin settings.`);
        return;
      }
      appState.pendingThermostatSystem = systemType;
    }
    confirmSystem?.querySelectorAll("[data-confirm-system]").forEach((button) => {
      const system = button.dataset.confirmSystem === "ac" ? "ac" : "heat";
      const enabled = isThermostatSystemEnabled(system);
      button.classList.toggle("is-disabled", !enabled);
      button.setAttribute("aria-disabled", enabled ? "false" : "true");
      button.classList.toggle("is-selected", button.dataset.confirmSystem === appState.pendingThermostatSystem);
    });
    const confirmMessage = confirm.querySelector(".confirm-dialog p");
    const selectedLabel = appState.pendingThermostatSystem === "ac" ? "AC" : "Heat";
    const costCopy = appState.pendingThermostatSystem === "ac"
      ? "AC costs $2 per hour and is billed monthly."
      : "Heat costs $13 per hour and is billed monthly.";
    if (confirmMessage) {
      confirmMessage.innerHTML = `Confirm ${selectedLabel}<br /><span>${escapeHtml(costCopy)}</span>`;
    }
    if (confirmSystem) {
      confirmSystem.hidden = systemType === "heat" || systemType === "ac";
    }
    acceptButton.textContent = "CONFIRM";
    confirm.hidden = false;
  };

  document.querySelectorAll("[data-open-thermostat-system]").forEach((card) => {
    const openFromCard = () => openConfirm(card.dataset.openThermostatSystem);
    card.addEventListener("click", openFromCard);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openFromCard();
      }
    });
  });

  confirmSystem?.querySelectorAll("[data-confirm-system]").forEach((button) => {
    button.addEventListener("click", () => {
      const selectedType = button.dataset.confirmSystem === "ac" ? "ac" : "heat";
      if (!isThermostatSystemEnabled(selectedType)) return;
      appState.pendingThermostatSystem = selectedType;
      confirmSystem.querySelectorAll("[data-confirm-system]").forEach((segment) => {
        segment.classList.toggle("is-selected", segment === button);
      });
    });
  });

  closeButton.addEventListener("click", () => {
    confirm.hidden = true;
  });

  acceptButton.addEventListener("click", () => {
    const selectedSystem = appState.pendingThermostatSystem
      || confirmSystem?.querySelector("[data-confirm-system].is-selected")?.dataset.confirmSystem
      || "";
    if (!["heat", "ac"].includes(selectedSystem)) {
      showDetailActionMessage("Select Heat or AC before starting.");
      return;
    }
    if (!isThermostatSystemEnabled(selectedSystem)) {
      showDetailActionMessage(`${thermostatSystemLabel(selectedSystem)} is currently disabled by admin settings.`);
      return;
    }

    confirm.hidden = true;
    appState.pendingThermostatSystem = selectedSystem;
    render("heaterForm");
  });

  confirm.addEventListener("click", (event) => {
    if (event.target === confirm) {
      confirm.hidden = true;
    }
  });
}

function populateHeaterForm() {
  addFormAccountSelector(document.querySelector(".heater-form-card"), "heater");
  const heaterDate = document.getElementById("heaterDate");

  if (heaterDate) {
    heaterDate.value = formatDateOnly(new Date());
  }

  const systemSegments = document.querySelectorAll('.heater-use-screen [aria-label="Thermostat system"] .segment');
  if (!hasAnyThermostatSystemEnabled()) {
    appState.pendingThermostatSystem = "";
    systemSegments.forEach((segment) => {
      segment.classList.remove("is-selected");
    });
    applyThermostatSystemAccessToHeaterForm();
    const saveButton = document.querySelector(".heater-use-screen .save-action");
    if (saveButton) saveButton.disabled = true;
    showDetailActionMessage("Thermostat use is currently disabled by admin settings.");
    return;
  }
  const saveButton = document.querySelector(".heater-use-screen .save-action");
  if (saveButton) saveButton.disabled = false;

  const preferredSystem = appState.pendingThermostatSystem === "ac" ? "ac" : "heat";
  const selectedSystem = isThermostatSystemEnabled(preferredSystem)
    ? preferredSystem
    : (thermostatSystemAccess.heatEnabled ? "heat" : "ac");
  appState.pendingThermostatSystem = selectedSystem;
  setThermostatFormSystemValue(selectedSystem);

  systemSegments.forEach((segment) => {
    segment.classList.toggle("is-selected", segment.dataset.thermostatSystem === selectedSystem);
  });
  applyThermostatSystemAccessToHeaterForm();

  const turnHeaterSegments = document.querySelectorAll('.heater-use-screen [aria-label="Turn thermostat on"] .segment');
  turnHeaterSegments.forEach((segment, index) => {
    segment.classList.toggle("is-selected", index === 0);
  });

  const costSegments = document.querySelectorAll('.heater-use-screen [aria-label="Thermostat cost accepted"] .segment');
  costSegments.forEach((segment) => {
    segment.classList.remove("is-selected");
  });

  const groupPaySegments = document.querySelectorAll('.heater-use-screen [aria-label="Group pay"] .segment');
  groupPaySegments.forEach((segment) => {
    segment.classList.toggle("is-selected", segment.dataset.heaterGroupPay === "N");
  });

  const timerEnabledSegments = document.querySelectorAll('.heater-use-screen [aria-label="Add timer"] .segment');
  timerEnabledSegments.forEach((segment) => {
    segment.classList.toggle("is-selected", segment.dataset.heaterTimerEnabled === "N");
  });

  const timerModeSegments = document.querySelectorAll('.heater-use-screen [aria-label="Timer type"] .segment');
  timerModeSegments.forEach((segment, index) => {
    segment.classList.toggle("is-selected", index === 0);
  });

  const timerDuration = document.getElementById("heaterTimerDuration");
  if (timerDuration) {
    timerDuration.value = "15";
  }

  const timerUntil = document.getElementById("heaterTimerUntil");
  if (timerUntil) {
    const inTwoHours = new Date(Date.now() + (2 * 60 * 60 * 1000));
    timerUntil.value = `${String(inTwoHours.getHours()).padStart(2, "0")}:${String(inTwoHours.getMinutes()).padStart(2, "0")}`;
  }

  updateHeaterGroupPayFields();
  updateHeaterTimerFields();
  updateThermostatSystemFields();
  if (linkedAccountChoices.length > 1) setMemberPickerValue("heaterResponsibleMember", appState.authMemberId);
}

function populateMemberSignIn() {
  addFormAccountSelector(document.querySelector(".member-sign-in-screen .form-card"), "memberSignIn");
  const input = document.getElementById("memberNameSelect");
  const dateTimeIn = document.getElementById("dateTimeIn");

  if (!input || !dateTimeIn) return;

  dateTimeIn.value = formatDateTime(new Date());
  setMultiMemberPickerValue(input.id, selectedMemberIdsFromInput(input));
}

function populateGuestSignIn() {
  addFormAccountSelector(document.querySelector(".guest-sign-in-screen .form-card"), "guestSignIn");
  const input = document.getElementById("guestMemberSelect");
  const dateTimeIn = document.getElementById("guestDateTimeIn");

  if (!input || !dateTimeIn) return;

  dateTimeIn.value = formatDateTime(new Date());
  setMemberPickerValue(input.id, input.value);
  renderRecentGuestWindowOptions();
  startRecentGuestWindowTimer();
}

function normalizeGuestDayName(name) {
  return String(name || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function accountIdForMemberId(memberId) {
  return findMember(memberId)?.accountId || "";
}

function memberIdsForAccountId(accountId) {
  if (!accountId) return new Set();
  const members = globalMemberDirectory.length ? globalMemberDirectory : accountMembers;
  return new Set(members.filter((member) => member.accountId === accountId).map((member) => member.id));
}

function recentDayPassGuestWindows(referenceDate = new Date(), sponsorMemberId = "") {
  const nowMs = referenceDate.getTime();
  const byGuest = new Map();
  const sponsorAccountId = accountIdForMemberId(sponsorMemberId);
  const sameAccountMemberIds = memberIdsForAccountId(sponsorAccountId);

  timesheetEntries
    .filter((entry) => (
      entry.memberOrGuest === "Guest"
      && entry.dayPassOrOpenGym === "Day Pass"
      && entry.guestName
      && entry.signedInAt
      && (!sponsorAccountId || sameAccountMemberIds.has(entry.memberEnteredWithId))
    ))
    .forEach((entry) => {
      const signedInMs = new Date(entry.signedInAt).getTime();
      if (!Number.isFinite(signedInMs)) return;
      const expiresAtMs = signedInMs + GUEST_DAY_WINDOW_MS;
      if (expiresAtMs <= nowMs) return;

      const name = String(entry.guestName || "").trim().replace(/\s+/g, " ");
      const key = normalizeGuestDayName(name);
      if (!key) return;

      const existing = byGuest.get(key);
      if (!existing || signedInMs > existing.signedInMs) {
        byGuest.set(key, { name, signedInMs, expiresAtMs });
      }
    });

  return [...byGuest.values()]
    .sort((a, b) => a.expiresAtMs - b.expiresAtMs)
    .slice(0, 30);
}

function formatGuestWindowRemaining(expiresAtMs, referenceDate = new Date()) {
  const remainingMs = Math.max(0, expiresAtMs - referenceDate.getTime());
  const totalMinutes = Math.ceil(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `${minutes}m left`;
  if (minutes === 0) return `${hours}h left`;
  return `${hours}h ${minutes}m left`;
}

function renderRecentGuestWindowOptions() {
  const datalist = document.getElementById("recentGuestNames");
  const list = document.getElementById("recentGuestWindowList");
  if (!datalist && !list) return;

  const now = new Date();
  const sponsorMemberId = String(document.getElementById("guestMemberSelect")?.value || "").trim();
  const windows = recentDayPassGuestWindows(now, sponsorMemberId);

  if (datalist) {
    datalist.innerHTML = windows
      .map((guest) => `<option value="${escapeAttribute(guest.name)}" label="${escapeAttribute(formatGuestWindowRemaining(guest.expiresAtMs, now))}"></option>`)
      .join("");
  }

  if (!list) return;
  list.hidden = windows.length === 0;
  if (!windows.length) {
    list.innerHTML = "";
    return;
  }

  const recentGuestNote = sponsorMemberId
    ? "Recent Day Pass guests stay reusable for 24 hours under the same account without using another free guest day or adding another $0.25 charge."
    : "Select the member entered with to narrow recent Day Pass guests to that account. Reuse lasts 24 hours under the same account.";

  list.innerHTML = `
    <p class="recent-guest-window-note">${escapeHtml(recentGuestNote)}</p>
    <div class="recent-guest-window-items">
      ${windows.map((guest) => `
        <button class="recent-guest-chip" type="button" data-recent-guest="${escapeAttribute(guest.name)}">
          <span class="recent-guest-name">${escapeHtml(guest.name)}</span>
          <span class="recent-guest-time">${escapeHtml(formatGuestWindowRemaining(guest.expiresAtMs, now))}</span>
        </button>
      `).join("")}
    </div>
  `;

  list.querySelectorAll("[data-recent-guest]").forEach((button) => {
    button.addEventListener("click", () => {
      const guestNameInput = document.getElementById("guestNameInput");
      if (!guestNameInput) return;
      guestNameInput.value = button.dataset.recentGuest || "";
      guestNameInput.focus();
    });
  });
}

function startRecentGuestWindowTimer() {
  if (recentGuestWindowTimer) window.clearInterval(recentGuestWindowTimer);
  recentGuestWindowTimer = window.setInterval(() => {
    if (!document.getElementById("recentGuestWindowList")) {
      window.clearInterval(recentGuestWindowTimer);
      recentGuestWindowTimer = null;
      return;
    }
    renderRecentGuestWindowOptions();
  }, 60000);
}

function updateOpenGymWarning(selectedButton) {
  const warning = document.getElementById("openGymWarning");

  if (!warning) return;

  warning.hidden = selectedButton.textContent.trim() !== "Open Gym" || isOpenGymWindow(new Date());
}

function applyThermostatSystemAccessToHeaterForm() {
  const systemSegments = document.querySelectorAll('.heater-use-screen [data-thermostat-system]');
  systemSegments.forEach((segment) => {
    const systemType = segment.dataset.thermostatSystem === "ac" ? "ac" : "heat";
    const enabled = isThermostatSystemEnabled(systemType);
    segment.classList.toggle("is-disabled", !enabled);
    segment.setAttribute("aria-disabled", enabled ? "false" : "true");
  });
}

function setThermostatFormSystemValue(systemType) {
  const normalizedSystemType = normalizeThermostatSystemType(systemType);
  const input = document.getElementById("thermostatSystemValue");
  if (input) {
    input.value = normalizedSystemType;
  }
  appState.pendingThermostatSystem = normalizedSystemType;
  return normalizedSystemType;
}

function selectedThermostatFormSystem(form = document) {
  const selectedValue = String(form?.querySelector?.('[aria-label="Thermostat system"] .segment.is-selected')?.dataset?.thermostatSystem || "").trim();
  if (selectedValue === "heat" || selectedValue === "ac") {
    setThermostatFormSystemValue(selectedValue);
    return selectedValue;
  }

  const explicitValue = String(form?.querySelector?.("#thermostatSystemValue")?.value || "").trim();
  if (explicitValue === "heat" || explicitValue === "ac") {
    return explicitValue;
  }

  return appState.pendingThermostatSystem === "ac" ? "ac" : "heat";
}

function updateHeaterGroupPayFields(selectedButton) {
  const systemType = selectedThermostatFormSystem(document.querySelector(".heater-use-screen") || document);
  const forceSingleResponsible = systemType === "ac";
  const selectedValue = selectedButton?.dataset.heaterGroupPay
    || document.querySelector("[data-heater-group-pay].is-selected")?.dataset.heaterGroupPay
    || "";
  const singleField = document.getElementById("heaterResponsiblePartyField");
  const multiField = document.getElementById("heaterResponsiblePartiesField");

  if (!singleField || !multiField) return;

  singleField.hidden = forceSingleResponsible ? false : selectedValue !== "N";
  multiField.hidden = forceSingleResponsible ? true : selectedValue !== "Y";

  if (forceSingleResponsible) {
    setMultiMemberPickerValue("heaterResponsibleMembers", []);
  } else if (selectedButton && selectedValue === "N") {
    setMultiMemberPickerValue("heaterResponsibleMembers", []);
  } else if (selectedButton && selectedValue === "Y") {
    setMemberPickerValue("heaterResponsibleMember", "");
    const heaterPin = document.getElementById("heaterPin");
    if (heaterPin) {
      heaterPin.value = "";
    }
  }
}

function updateThermostatSystemFields(selectedButton) {
  const requestedSystemType = selectedButton?.dataset.thermostatSystem
    || document.querySelector("[data-thermostat-system].is-selected")?.dataset.thermostatSystem
    || "heat";
  const systemType = isThermostatSystemEnabled(requestedSystemType)
    ? requestedSystemType
    : (thermostatSystemAccess.heatEnabled ? "heat" : "ac");
  setThermostatFormSystemValue(systemType);
  const isAc = systemType === "ac";
  const targetTemp = document.getElementById("thermostatTargetTemp");
  const costCopy = document.getElementById("thermostatCostCopy");
  const groupPayField = document.querySelector('.heater-use-screen [aria-label="Group pay"]')?.closest(".segmented-field");
  const heaterPinField = document.querySelector(".heater-pin-field");
  const allowedRange = thermostatTemperatureRange(systemType);

  if (targetTemp) {
    const previousValue = selectedButton ? Number(targetTemp.value) : NaN;
    targetTemp.replaceChildren(...thermostatTemperatureChoices(systemType).map((value) => {
      const option = document.createElement("option");
      option.value = String(value);
      option.textContent = `${value}°F`;
      return option;
    }));
    targetTemp.value = Number.isFinite(previousValue) && previousValue >= allowedRange.min && previousValue <= allowedRange.max
      ? String(previousValue)
      : (isAc ? "66" : "72");
  }

  if (costCopy) {
    costCopy.innerHTML = isAc
      ? "AC costs $2 per hour and is billed monthly.<mark>*</mark>"
      : "Heat costs $13 per hour and is billed monthly.<mark>*</mark>";
  }

  if (groupPayField) {
    groupPayField.hidden = isAc;
  }

  if (heaterPinField) {
    heaterPinField.hidden = false;
  }

  if (isAc) {
    document.querySelectorAll("[data-heater-group-pay]").forEach((segment) => {
      segment.classList.toggle("is-selected", segment.dataset.heaterGroupPay === "N");
    });
  }

  document.querySelectorAll("[data-thermostat-system]").forEach((segment) => {
    if (segment.dataset.thermostatSystem === systemType) {
      segment.classList.add("is-selected");
    } else {
      segment.classList.remove("is-selected");
    }
  });

  updateHeaterGroupPayFields();
}

function updateHeaterTimerFields(selectedButton) {
  const timerEnabledValue = selectedButton?.dataset.heaterTimerEnabled
    || document.querySelector("[data-heater-timer-enabled].is-selected")?.dataset.heaterTimerEnabled
    || "N";
  const optionsField = document.getElementById("heaterTimerOptionsField");
  const durationField = document.getElementById("heaterTimerDurationField");
  const untilField = document.getElementById("heaterTimerUntilField");
  if (!optionsField || !durationField || !untilField) return;

  const enabled = timerEnabledValue === "Y";
  optionsField.hidden = !enabled;
  if (!enabled) return;

  const mode = selectedButton?.dataset.heaterTimerMode
    || document.querySelector("[data-heater-timer-mode].is-selected")?.dataset.heaterTimerMode
    || "duration";
  durationField.hidden = mode !== "duration";
  untilField.hidden = mode !== "until";
}

function openTimesheetCount() {
  return timesheetEntries.filter((entry) => !entry.signedOutAt).length;
}

function parseTimeStringToMinutes(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  const parts = raw.split(":");
  if (parts.length < 2) return null;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return (hours * 60) + minutes;
}

function isWithinTimeWindow(nowMinutes, startMinutes, endMinutes) {
  if (startMinutes === null || endMinutes === null) return true;
  if (startMinutes <= endMinutes) {
    return nowMinutes >= startMinutes && nowMinutes <= endMinutes;
  }
  return nowMinutes >= startMinutes || nowMinutes <= endMinutes;
}

function canMemberSignInNow(member, signedInAt) {
  const type = canonicalAccountType(member?.accountType);
  const policy = accountTypePolicies[type] || defaultAccountTypePolicies()[type];

  if (!member) {
    return { allowed: false, reason: "Member not found." };
  }

  if (!policy?.canSignIn) {
    return { allowed: false, reason: `${type} is temporarily restricted from sign-in.` };
  }

  if (policy.bypassTimeWindows) {
    return { allowed: true, reason: "" };
  }

  const weekday = facilityWeekdayIndex(signedInAt);
  const allowedDays = Array.isArray(policy.allowedDays) ? policy.allowedDays : [];
  if (allowedDays.length && !allowedDays.includes(weekday)) {
    return { allowed: false, reason: `${type} cannot sign in on this day.` };
  }

  const nowMinutes = minuteOfDayFacility(signedInAt);
  const startMinutes = parseTimeStringToMinutes(policy.allowedStartTime);
  const endMinutes = parseTimeStringToMinutes(policy.allowedEndTime);
  if (!isWithinTimeWindow(nowMinutes, startMinutes, endMinutes)) {
    return { allowed: false, reason: `${type} is outside its allowed sign-in time window.` };
  }

  return { allowed: true, reason: "" };
}

async function loadGymLightsMode() {
  const token = currentAuthSession?.access_token || "";
  if (!token) return { mode: "full" };
  const response = await appApiFetch("/api/gym-lights-mode", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not load gym lights mode.");
  }
  return body.settings || { mode: "full" };
}

async function saveGymLightsMode(mode) {
  const token = currentAuthSession?.access_token || "";
  const response = await appApiFetch("/api/gym-lights-mode", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ mode })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(body.error || "Could not change gym lights mode.");
  }
  return body.settings || { mode };
}

async function refreshGymLightsMode({ rerender = false, force = false } = {}) {
  if (gymLightsModeLoading) return;
  const isStale = (Date.now() - gymLightsModeFetchedAt) > 15000;
  if (!force && !isStale) return;
  gymLightsModeLoading = true;
  try {
    const settings = await loadGymLightsMode();
    gymLightsMode = settings.mode === "half" ? "half" : "full";
    gymLightsModeFetchedAt = Date.now();
    if (rerender && appState.currentRoute === "currentlySignedIn") {
      renderCurrentlySignedIn();
    }
  } catch (error) {
    console.warn("Could not refresh gym lights mode.", error);
  } finally {
    gymLightsModeLoading = false;
  }
}

async function setGymLightsMode(mode) {
  const targetMode = mode === "half" ? "half" : "full";
  const settings = await saveGymLightsMode(targetMode);
  gymLightsMode = settings.mode === "half" ? "half" : "full";
  gymLightsModeFetchedAt = Date.now();
}

async function saveMemberSignIn() {
  const memberInput = document.getElementById("memberNameSelect");
  const saveButton = document.querySelector(".member-sign-in-screen .save-action");
  const selectedMemberIds = selectedMemberIdsFromInput(memberInput);

  if (selectedMemberIds.length === 0) {
    showDetailActionMessage("Select at least one member.");
    return;
  }

  const uniqueMemberIds = [...new Set(selectedMemberIds)];
  const signedInAtDate = new Date();
  const blockedMembers = uniqueMemberIds
    .map((memberId) => {
      const member = findMember(memberId);
      const validation = canMemberSignInNow(member, signedInAtDate);
      return { member, validation };
    })
    .filter(({ validation }) => !validation.allowed);

  if (blockedMembers.length > 0) {
    const firstBlocked = blockedMembers[0];
    const name = firstBlocked.member?.memberName || "Selected member";
    showDetailActionMessage(`${name}: ${firstBlocked.validation.reason}`);
    return;
  }

  const alreadySignedIn = uniqueMemberIds.filter((memberId) => (
    timesheetEntries.some((entry) => (
      entry.memberOrGuest === "Member"
      && entry.memberId === memberId
      && !entry.signedOutAt
    ))
  ));

  if (alreadySignedIn.length > 0) {
    const names = alreadySignedIn
      .map((memberId) => findMember(memberId)?.memberName || "Member")
      .join(", ");
    showDetailActionMessage(`${names} already signed in.`);
    return;
  }

  if (saveButton) {
    saveButton.disabled = true;
    saveButton.textContent = "Saving...";
  }

  try {
    const rows = uniqueMemberIds.map((memberId) => ({
      member_or_guest: "Member",
      member_id: memberId,
      signed_in_at: signedInAtDate.toISOString()
    }));
    let createdEntries = [];

    if (canUsePrivilegedTimesheetApi()) {
      createdEntries = await insertPrivilegedTimesheetEntries(rows);
    } else {
      const client = await createSupabaseClient();

      if (!client) {
        throw new Error("App data is not available.");
      }

      const { data, error } = await client
        .from("timesheet_entries")
        .insert(rows)
        .select("*");

      if (error) {
        throw error;
      }

      createdEntries = data || [];
      await requestImmediateFacilityAutomation();
    }

    upsertLocalTimesheetEntries(createdEntries);
    render("currentlySignedIn");
  } catch (error) {
    showDetailActionMessage(error.message || "Could not save member sign-in.");
  } finally {
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.textContent = "Save";
    }
  }
}

async function saveGuestSignIn() {
  const form = document.querySelector(".guest-sign-in-screen");
  const saveButton = form?.querySelector(".save-action");
  const guestName = String(document.getElementById("guestNameInput")?.value || "").trim();
  const memberEnteredWithId = String(document.getElementById("guestMemberSelect")?.value || "").trim();
  const passType = String(form?.querySelector('[aria-label="Guest pass type"] .segment.is-selected')?.textContent || "").trim();
  const liabilityValue = String(form?.querySelector('[aria-label="Liability accepted"] .segment.is-selected')?.textContent || "").trim();
  const liabilityAccepted = liabilityValue === "Y";

  if (!guestName) {
    showDetailActionMessage("Guest name is required.");
    return;
  }

  if (!memberEnteredWithId) {
    showDetailActionMessage("Select the member entered with.");
    return;
  }

  if (!["Day Pass", "Open Gym"].includes(passType)) {
    showDetailActionMessage("Select Day Pass or Open Gym.");
    return;
  }

  if (!["Y", "N"].includes(liabilityValue)) {
    showDetailActionMessage("Select liability accepted: Y or N.");
    return;
  }

  if (!liabilityAccepted) {
    showDetailActionMessage("Liability must be accepted to sign in a guest.");
    return;
  }

  if (passType === "Open Gym" && !isOpenGymWindow(new Date())) {
    showDetailActionMessage("Open Gym is only available Tuesday and Thursday nights 6pm to 8pm.");
    return;
  }

  const sponsorMember = findMember(memberEnteredWithId);
  const sponsorValidation = canMemberSignInNow(sponsorMember, new Date());
  if (!sponsorValidation.allowed) {
    showDetailActionMessage(`${sponsorMember?.memberName || "Selected member"}: ${sponsorValidation.reason}`);
    return;
  }

  if (passType !== "Open Gym" && !sponsorMember?.allowGuestEntry) {
    showDetailActionMessage(`${sponsorMember?.memberName || "Selected member"} cannot bring Day Pass guests outside Open Gym.`);
    return;
  }

  if (saveButton) {
    saveButton.disabled = true;
    saveButton.textContent = "Saving...";
  }

  try {
    const nowIso = new Date().toISOString();
    const sponsorSignedIn = timesheetEntries.some((entry) => (
      entry.memberOrGuest === "Member"
      && entry.memberId === memberEnteredWithId
      && !entry.signedOutAt
    ));
    const rows = [];

    if (!sponsorSignedIn) {
      rows.push({
        member_or_guest: "Member",
        member_id: memberEnteredWithId,
        signed_in_at: nowIso
      });
    }

    rows.push({
      member_or_guest: "Guest",
      guest_name: guestName,
      day_pass_or_open_gym: passType,
      member_entered_with_id: memberEnteredWithId,
      liability_accepted: true,
      signed_in_at: nowIso
    });
    let createdEntries = [];

    if (canUsePrivilegedTimesheetApi()) {
      createdEntries = await insertPrivilegedTimesheetEntries(rows);
    } else {
      const client = await createSupabaseClient();

      if (!client) {
        throw new Error("App data is not available.");
      }

      const { data, error } = await client
        .from("timesheet_entries")
        .insert(rows)
        .select("*");

      if (error) {
        throw error;
      }

      createdEntries = data || [];
      await requestImmediateFacilityAutomation();
    }

    upsertLocalTimesheetEntries(createdEntries);
    render("currentlySignedIn");
  } catch (error) {
    showDetailActionMessage(error.message || "Could not save guest sign-in.");
  } finally {
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.textContent = "Save";
    }
  }
}

async function saveHeaterUse() {
  const form = document.querySelector(".heater-use-screen");
  const saveButton = form?.querySelector(".save-action");

  if (!form) return;
  if (!hasAnyThermostatSystemEnabled()) {
    showDetailActionMessage("Thermostat use is currently disabled by admin settings.");
    return;
  }

  const systemType = selectedThermostatFormSystem(form);
  const turnHeaterOn = "On";
  const targetTemperatureF = Number(document.getElementById("thermostatTargetTemp")?.value || 0);
  const costAccepted = String(form.querySelector('[aria-label="Thermostat cost accepted"] .segment.is-selected')?.dataset.thermostatCostAccepted || "N").trim() === "Y";
  const groupPayValue = systemType === "ac"
    ? "N"
    : String(form.querySelector('[aria-label="Group pay"] .segment.is-selected')?.dataset.heaterGroupPay || "").trim();
  const timerEnabledValue = String(form.querySelector('[aria-label="Add timer"] .segment.is-selected')?.dataset.heaterTimerEnabled || "N").trim();
  const timerMode = String(form.querySelector('[aria-label="Timer type"] .segment.is-selected')?.dataset.heaterTimerMode || "duration").trim();
  const timerDurationMinutes = Number(document.getElementById("heaterTimerDuration")?.value || 0);
  const timerUntilValue = String(document.getElementById("heaterTimerUntil")?.value || "").trim();
  const note = String(form.querySelector("textarea")?.value || "").trim();
  const singleResponsibleMemberId = String(document.getElementById("heaterResponsibleMember")?.value || "").trim();
  const multiResponsibleMemberIds = selectedMemberIdsFromInput(document.getElementById("heaterResponsibleMembers"));
  const heaterPin = String(document.getElementById("heaterPin")?.value || "").trim();

  if (!["heat", "ac"].includes(systemType)) {
    showDetailActionMessage("Select Heat or AC.");
    return;
  }
  if (!isThermostatSystemEnabled(systemType)) {
    showDetailActionMessage(`${thermostatSystemLabel(systemType)} is currently disabled by admin settings.`);
    return;
  }

  const allowedRange = thermostatTemperatureRange(systemType);
  if (turnHeaterOn === "On" && (!Number.isFinite(targetTemperatureF) || targetTemperatureF < allowedRange.min || targetTemperatureF > allowedRange.max)) {
    showDetailActionMessage("Select a desired temperature.");
    return;
  }

  if (turnHeaterOn === "On" && !costAccepted) {
    showDetailActionMessage(systemType === "ac"
      ? "Accept the AC use acknowledgement before turning it on."
      : "Accept the heat cost acknowledgement before turning it on.");
    return;
  }

  if (!["N", "Y"].includes(groupPayValue)) {
    showDetailActionMessage("Select Group Pay: N or Y.");
    return;
  }

  if (groupPayValue === "N" && !singleResponsibleMemberId) {
    showDetailActionMessage("Select a responsible party.");
    return;
  }

  if (groupPayValue === "Y" && multiResponsibleMemberIds.length === 0) {
    showDetailActionMessage("Select at least one responsible party.");
    return;
  }

  const timerEnabled = timerEnabledValue === "Y";
  if (timerEnabled) {
    if (timerMode === "duration" && (!Number.isFinite(timerDurationMinutes) || timerDurationMinutes <= 0)) {
      showDetailActionMessage("Select a timer length.");
      return;
    }
    if (timerMode === "until" && !/^\d{2}:\d{2}$/.test(timerUntilValue)) {
      showDetailActionMessage("Select a valid turn-off time.");
      return;
    }
  }

  if (groupPayValue === "N" && !/^\d{4}$/.test(heaterPin)) {
    showDetailActionMessage(`Enter the 4-digit ${thermostatSystemLabel(systemType)} PIN.`);
    return;
  }

  const client = await createSupabaseClient();

  if (!client) {
    showDetailActionMessage("App data is not available.");
    return;
  }

  const systemLabel = thermostatSystemLabel(systemType);
  setThermostatActionFeedback("start", systemType, `Starting ${systemLabel}. This can take a moment.`);

  if (saveButton) {
    saveButton.disabled = true;
    saveButton.textContent = `Starting ${systemLabel}...`;
  }

  const groupPay = groupPayValue === "Y";
  const responsibleMemberId = groupPay ? (multiResponsibleMemberIds[0] || null) : singleResponsibleMemberId;
  let createdEntryId = "";
  let startRequestSent = false;
  let startConfirmed = false;

  try {
    const usedOn = formatDateOnly(new Date());
    const now = new Date();
    const startAtIso = now.toISOString();
    const timerStart = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:00`;
    let timerStop = null;

    if (timerEnabled && timerMode === "duration") {
      const stopDate = new Date(now.getTime() + (timerDurationMinutes * 60000));
      timerStop = `${String(stopDate.getHours()).padStart(2, "0")}:${String(stopDate.getMinutes()).padStart(2, "0")}:00`;
    } else if (timerEnabled && timerMode === "until") {
      timerStop = `${timerUntilValue}:00`;
    }

    if (!groupPay && responsibleMemberId) {
      await verifyHeaterPin(responsibleMemberId, heaterPin);
    }

    await refreshHeaterResources({ rerender: false });
    const existingRuntime = activeHeaterEntry();
    if (existingRuntime) {
      throw thermostatRuntimeConflictError(systemType, existingRuntime.systemType);
    }
    const statusItem = thermostatStatus?.thermostats?.[systemType] || null;
    if (statusItem?.connected === false) {
      throw new Error(`Ecobee reports the ${thermostatSystemLabel(systemType)} thermostat is offline. Wait for it to reconnect before starting a timer.`);
    }
    if (isThermostatShutdownPending(systemType, statusItem)) {
      throw new Error(`${thermostatSystemLabel(systemType)} is still finishing shutdown. Wait for Ecobee to confirm it is fully off before turning it on again.`);
    }

    const { data: createdEntry, error } = await client
      .from("heater_use_entries")
      .insert({
        used_on: usedOn,
        system_type: systemType,
        responsible_member_id: responsibleMemberId,
        group_pay: groupPay,
        turn_heater_on: turnHeaterOn,
        target_temperature_f: turnHeaterOn === "On" ? targetTemperatureF : null,
        set_a_timer: timerEnabled,
        timer_start: timerEnabled ? timerStart : null,
        timer_stop: timerEnabled ? timerStop : null,
        start_at: startAtIso,
        note: note || null
      })
      .select("id")
      .single();

    if (error) {
      throw normalizeThermostatInsertError(error, systemType);
    }
    createdEntryId = String(createdEntry?.id || "");

    if (groupPay && createdEntry?.id) {
      const groupRows = [...new Set(multiResponsibleMemberIds)].map((memberId) => ({
        heater_use_entry_id: createdEntry.id,
        account_member_id: memberId
      }));

      const { error: groupError } = await client
        .from("heater_use_group_members")
        .insert(groupRows);

      if (groupError) {
        throw groupError;
      }
    }

    if (createdEntry?.id) {
      heaterUseEntries = [
        {
          id: createdEntry.id,
          usedOn,
          systemType,
          event: null,
          responsibleMemberId,
          groupMemberIds: groupPay ? [...new Set(multiResponsibleMemberIds)] : [],
          groupPay,
          turnHeaterOn,
          targetTemperatureF: turnHeaterOn === "On" ? targetTemperatureF : null,
          setATimer: timerEnabled,
          timerStart: timerEnabled ? timerStart : null,
          timerStop: timerEnabled ? timerStop : null,
          startAt: startAtIso,
          endAt: null,
          paid: false,
          note: note || ""
        },
        ...heaterUseEntries.filter((entry) => entry.id !== createdEntry.id)
      ];
      render("heaterRecords");
    }

    if (turnHeaterOn === "On") {
      const smsRecipients = groupPay ? multiResponsibleMemberIds : [singleResponsibleMemberId];
      startRequestSent = true;
      await triggerHeaterOnSequence(smsRecipients, {
        systemType,
        targetTemperatureF,
        action: "start",
        heaterUseEntryId: createdEntry?.id || null
      });
      startConfirmed = true;
      markThermostatSystemOn(systemType, targetTemperatureF);
    } else if (turnHeaterOn === "Off") {
      const smsRecipients = groupPay ? multiResponsibleMemberIds : [singleResponsibleMemberId];
      await triggerHeaterOffSequence(smsRecipients, {
        systemType,
        heaterUseEntryId: createdEntry?.id || null,
        timerTriggered: false
      }).catch((sequenceError) => {
        console.warn("Heater off sequence failed.", sequenceError);
      });
      markThermostatSystemOff(systemType);
    }

    await refreshHeaterResources({ rerender: false });
    clearThermostatActionFeedback();
    render("heaterRecords");
  } catch (error) {
    if (createdEntryId && !startConfirmed) {
      try {
        if (startRequestSent) {
          await triggerHeaterOffSequence([], {
            systemType,
            heaterUseEntryId: createdEntryId,
            silent: true
          });
        } else {
          await cancelThermostatStart(createdEntryId, systemType);
        }
      } catch (rollbackError) {
        console.error("Thermostat start rollback failed.", rollbackError);
      }
      await refreshHeaterResources({ rerender: false }).catch(() => null);
    }
    clearThermostatActionFeedback();
    if (appState.currentRoute === "heaterRecords") render("heaterRecords");
    showDetailActionMessage(error.message || "Could not save heater record.");
  } finally {
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.textContent = "Save";
    }
  }
}

function bindRouteActions() {
  document.querySelectorAll("[data-route-target]").forEach((button) => {
    button.addEventListener("click", () => render(button.dataset.routeTarget));
  });

  document.querySelectorAll("[data-retry-resource]").forEach((button) => {
    button.addEventListener("click", async () => {
      const resourceName = String(button.dataset.retryResource || "");
      if (!resourceName) return;
      button.disabled = true;
      try {
        await ensureResource(resourceName, { force: true });
        appState.dataStatus = "live";
        appState.dataError = "";
        appState.syncStatus = navigator.onLine === false ? "offline" : "live";
        render(appState.currentRoute);
      } catch (error) {
        button.disabled = false;
        showDetailActionMessage(error.message || "Could not refresh data.");
      }
    });
  });

  document.querySelectorAll(".segmented-control").forEach((group) => {
    if (group.dataset.multiSelect === "true") {
      return;
    }

    group.querySelectorAll(".segment").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.classList.contains("is-disabled")) return;
        group.querySelectorAll(".segment").forEach((segment) => {
          segment.classList.toggle("is-selected", segment === button);
        });
        updateOpenGymWarning(button);
        updateHeaterGroupPayFields(button);
        updateHeaterTimerFields(button);
        updateThermostatSystemFields(button);
      });
    });
  });

  document.querySelectorAll(".segment.is-selected").forEach(updateOpenGymWarning);

  const memberSignInSave = document.querySelector(".member-sign-in-screen .save-action");
  memberSignInSave?.addEventListener("click", saveMemberSignIn);

  const guestSignInSave = document.querySelector(".guest-sign-in-screen .save-action");
  guestSignInSave?.addEventListener("click", saveGuestSignIn);

  const heaterUseSave = document.querySelector(".heater-use-screen .save-action");
  heaterUseSave?.addEventListener("click", saveHeaterUse);

  document.querySelectorAll("[data-gym-lights-mode-action]").forEach((button) => {
    button.addEventListener("click", async () => {
      const targetMode = button.dataset.gymLightsModeAction === "half" ? "half" : "full";
      button.disabled = true;
      button.textContent = "Working...";
      try {
        await setGymLightsMode(targetMode);
        render("currentlySignedIn");
      } catch (error) {
        showDetailActionMessage(error.message || "Could not change lights mode.");
      } finally {
        button.disabled = false;
      }
    });
  });

  document.querySelectorAll("[data-sign-out-entry]").forEach((button) => {
    button.addEventListener("click", () => signOutTimesheetEntry(button.dataset.signOutEntry));
  });
}

function loginEmailValue() {
  return String(appLoginEmail?.value || "").trim().toLowerCase();
}

async function handlePasswordLogin() {
  const email = loginEmailValue();
  const password = String(appLoginPassword?.value || "");

  if (!email || !password) {
    setAuthMessage("Enter your email and password.", "error");
    return;
  }

  setAuthButtonBusy(appLoginButton, true, "Logging in...");
  setAuthMessage("Checking login...");

  try {
    const client = await createSupabaseClient();

    if (!client) {
      throw new Error("App data is not available.");
    }

    const { error } = await client.auth.signInWithPassword({ email, password });

    if (error) {
      throw error;
    }

    if (appLoginPassword) {
      appLoginPassword.value = "";
    }

    setAuthMessage("Loading RORC app...", "success");
    await hydrateFromSupabase();
  } catch (error) {
    setAuthMessage(error.message || "Could not log in.", "error");
  } finally {
    setAuthButtonBusy(appLoginButton, false);
  }
}

async function handleMagicLinkLogin() {
  const email = loginEmailValue();

  if (!email) {
    setAuthMessage("Enter your email first.", "error");
    return;
  }

  setAuthButtonBusy(appMagicLinkButton, true, "Sending...");
  setAuthMessage("Sending secure login link...");

  try {
    const client = await createSupabaseClient();

    if (!client) {
      throw new Error("App data is not available.");
    }

    const { error } = await client.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: appUrl(),
        shouldCreateUser: false
      }
    });

    if (error) {
      throw error;
    }

    setAuthMessage("Check your email for the RORC app login link.", "success");
  } catch (error) {
    setAuthMessage(error.message || "Could not send login link.", "error");
  } finally {
    setAuthButtonBusy(appMagicLinkButton, false);
  }
}

async function handlePasswordReset() {
  const email = loginEmailValue();

  if (!email) {
    setAuthMessage("Enter your email first.", "error");
    return;
  }

  setAuthButtonBusy(appResetPasswordButton, true, "Sending...");
  setAuthMessage("Sending password reset link...");

  try {
    const client = await createSupabaseClient();

    if (!client) {
      throw new Error("App data is not available.");
    }

    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: dashboardUrl()
    });

    if (error) {
      throw error;
    }

    setAuthMessage("Check your email for the password reset link.", "success");
  } catch (error) {
    setAuthMessage(error.message || "Could not send reset link.", "error");
  } finally {
    setAuthButtonBusy(appResetPasswordButton, false);
  }
}

async function handleLogout() {
  const client = await createSupabaseClient();

  stopRealtimeSyncController();

  if (client) {
    await client.auth.signOut({ scope: "local" });
  }

  currentAuthSession = null;
  appState.authMemberId = "";
  appState.currentUserEmail = "";
  appState.dataStatus = "loading";
  appState.dataError = "";
  appState.syncStatus = "syncing";
  clearLiveData();
  resourceCoordinator?.clear?.();
  if (pendingScopeRenderTimer) window.clearTimeout(pendingScopeRenderTimer);
  pendingScopeRenderTimer = null;
  pendingRenderedScopes.clear();
  stripeReconciliationByAccount.clear();
  stopCommunicationsPolling();
  clearCommunicationsCallTimer();
  if (communicationsActiveCall) communicationsActiveCall.disconnect();
  communicationsActiveCall = null;
  if (communicationsVoiceDevice) communicationsVoiceDevice.destroy();
  communicationsVoiceDevice = null;
  try {
    sessionStorage.removeItem(APP_REFRESH_ROUTE_KEY);
  } catch {}
  updateNavigationVisibility();
  showAuthGate("Signed out.", "success");
}

function bindAuthActions() {
  appLoginButton?.addEventListener("click", handlePasswordLogin);
  appMagicLinkButton?.addEventListener("click", handleMagicLinkLogin);
  appResetPasswordButton?.addEventListener("click", handlePasswordReset);
  appLogoutButton?.addEventListener("click", handleLogout);

  [appLoginEmail, appLoginPassword].forEach((input) => {
    input?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        handlePasswordLogin();
      }
    });
  });
}

function render(routeName) {
  if (appState.dataStatus === "loading") {
    const pendingRouteName = routes[routeName] ? routeName : "currentlySignedIn";
    appState.currentRoute = pendingRouteName;
    rememberRefreshRoute(pendingRouteName);
    showRouteLoading(pendingRouteName);
    return;
  }

  let resolvedRouteName = routeName;

  if (isKioskAccount(appUserSession) && !kioskAllowedRoutes.has(resolvedRouteName)) {
    resolvedRouteName = "currentlySignedIn";
  }

  if (isRentalAccount(appUserSession) && !rentalAccountAllowedRoutes.has(resolvedRouteName)) {
    resolvedRouteName = canViewCalendarRoute(appUserSession) ? "calendar" : "myAccount";
  }

  if (isRestrictedAccount(appUserSession) && !restrictedAccountAllowedRoutes.has(resolvedRouteName)) {
    resolvedRouteName = "myAccount";
  }

  if (accountManagerOnlyRoutes.has(resolvedRouteName) && !isAccountManager(appUserSession)) {
    resolvedRouteName = "myAccount";
  }

  if (resolvedRouteName === "calendar" && !canViewCalendarRoute(appUserSession)) {
    resolvedRouteName = "myAccount";
  }

  if (resolvedRouteName === "access" && !canUseDoorAccess(appUserSession)) {
    resolvedRouteName = "currentlySignedIn";
  }

  if (resolvedRouteName === "myEvents" && !canViewMyEventsRoute(appUserSession)) {
    resolvedRouteName = "myAccount";
  }

  if (resolvedRouteName === "otherUsers" && !hasOtherUsersOnCurrentAccount()) {
    resolvedRouteName = "myAccount";
  }

  if (resolvedRouteName !== "communications") {
    stopCommunicationsPolling();
  }

  const route = routes[resolvedRouteName] || routes.currentlySignedIn;
  const template = document.getElementById(route.template);
  const resetScrollTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    if (view) {
      view.scrollTop = 0;
    }
  };

  if (!template || !view || !screenTitle || !appShell || !navControl) return;

  closeDrawer();
  appState.currentRoute = resolvedRouteName;
  rememberRefreshRoute(resolvedRouteName);
  const renderSequence = ++routeRenderSequence;

  const backRoute = Boolean(route.formRoute || route.detailRoute);
  const activeRouteName = resolvedRouteName === "accountDetails" ? appState.detailReturnRoute : resolvedRouteName;

  screenTitle.textContent = route.title;
  appShell.classList.toggle("is-form-route", Boolean(route.formRoute));
  appShell.classList.toggle("is-detail-route", Boolean(route.detailRoute));
  navControl.classList.toggle("is-back", backRoute);
  navControl.setAttribute("aria-label", backRoute ? "Go back" : "Open menu");

  resetScrollTop();
  setRouteViewPending(true);

  view.innerHTML = "";
  view.appendChild(template.content.cloneNode(true));

  navItems.forEach((item) => {
    item.classList.toggle("is-active", item.dataset.route === activeRouteName);
  });

  drawerItems.forEach((item) => {
    item.classList.toggle("is-active", item.dataset.route === activeRouteName);
  });

  let afterRenderResult;
  try {
    afterRenderResult = route.afterRender?.();
  } catch (error) {
    console.error(`Route render failed for ${resolvedRouteName}.`, error);
    renderRouteLoadError(route, error);
  }

  resetScrollTop();
  populateMemberSignIn();
  populateGuestSignIn();
  bindMemberPickers();
  bindRouteActions();

  if (afterRenderResult && typeof afterRenderResult.then === "function") {
    Promise.resolve(afterRenderResult)
      .catch((error) => {
        console.error(`Route render failed for ${resolvedRouteName}.`, error);
        if (renderSequence === routeRenderSequence) {
          renderRouteLoadError(route, error);
        }
      })
      .finally(() => {
        if (renderSequence === routeRenderSequence) {
          setRouteViewPending(false);
          restoreRelatedFormDraft();
          resetScrollTop();
        }
      });
  } else {
    setRouteViewPending(false);
    restoreRelatedFormDraft();
  }
}

function navigateTo(routeName) {
  render(routeName);
}

navItems.forEach((item) => {
  item.addEventListener("click", () => render(item.dataset.route));
});

drawerItems.forEach((item) => {
  item.addEventListener("click", () => {
    const route = routes[item.dataset.route];

    if (route?.action) {
      route.action();
      return;
    }

    render(item.dataset.route);
    closeDrawer();
  });
});

drawerOverlay?.addEventListener("click", closeDrawer);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeDrawer();
  }
});

navControl?.addEventListener("click", () => {
  if (appShell?.classList.contains("is-form-route")) {
    render(routes[appState.currentRoute]?.returnRoute || "currentlySignedIn");
    return;
  }

  if (appShell?.classList.contains("is-detail-route")) {
    render(appState.detailReturnRoute || "accountInfo");
    return;
  }

  if (appDrawer?.classList.contains("is-open")) {
    closeDrawer();
  } else {
    openDrawer();
  }
});

async function initApp() {
  bindAuthActions();

  try {
    await hydrateFromSupabase();
  } catch (error) {
    console.error("RORC app auth failed.", error);
    if (maybeRefreshForInvalidSession(error)) return;
    showAuthGate(error.message || "Could not check your RORC login.", "error");
  }
}

function registerAppServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    scheduleInstallRequestIfNeeded();
    return;
  }

  const reloadForAppUpdate = () => {
    if (appReloadingForUpdate) return;
    appReloadingForUpdate = true;
    window.location.reload();
  };

  navigator.serviceWorker.addEventListener("controllerchange", reloadForAppUpdate);
  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data?.type === "RORC_APP_UPDATED") {
      reloadForAppUpdate();
    }
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { scope: "./", updateViaCache: "none" })
      .then((registration) => {
        const checkForUpdate = () => {
          registration.update().catch((error) => {
            console.warn("RORC app update check failed.", error);
          });
        };

        checkForUpdate();
        window.setInterval(checkForUpdate, 5 * 60 * 1000);
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            checkForUpdate();
          }
        });
      })
      .catch((error) => {
        console.warn("RORC app service worker registration failed.", error);
      })
      .finally(scheduleInstallRequestIfNeeded);
  });
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;

  if (installFallbackTimer) {
    window.clearTimeout(installFallbackTimer);
    installFallbackTimer = null;
  }

  if (installRequestedFromUrl()) {
    showInstallSheet({
      title: "Download RORC App",
      message: "Install the RORC App to your home screen for faster member sign-in, guest sign-in, and heater records.",
      primaryLabel: "Install App",
      primaryAction: requestAppInstall
    });
  }
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  cleanInstallUrl();
});

initApp();
registerAppServiceWorker();
