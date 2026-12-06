// =========================================================================
// 1. KULB FOUNDATION — DATABASE-FIRST STATE & CONSTANTS (PERMANENT DEFAULT DB)
// =========================================================================
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
let selectedBloodGroup = 'O+';
let currentAdminSession = null;
let dbUnlockedThisSession = false;

const DEFAULT_SUPABASE_URL = 'https://whkycffeopmgjwkbvrkh.supabase.co';
const DEFAULT_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indoa3ljZmZlb3BtZ2p3a2J2cmtoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0ODQwMzcsImV4cCI6MjExMjA2MDAzN30.M-UgnSGSTvh6DsGvfJvvk5jZ0IwegR0QSkhtVT1jyoE';

const compatibilityInfo = {
  'O-': { name: 'O Negative (Universal Donor)', receive: ['O-'], donate: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] },
  'O+': { name: 'O Positive', receive: ['O-', 'O+'], donate: ['O+', 'A+', 'B+', 'AB+'] },
  'A-': { name: 'A Negative', receive: ['O-', 'A-'], donate: ['A-', 'A+', 'AB-', 'AB+'] },
  'A+': { name: 'A Positive', receive: ['O-', 'O+', 'A-', 'A+'], donate: ['A+', 'AB+'] },
  'B-': { name: 'B Negative', receive: ['O-', 'B-'], donate: ['B-', 'B+', 'AB-', 'AB+'] },
  'B+': { name: 'B Positive', receive: ['O-', 'O+', 'B-', 'B+'], donate: ['B+', 'AB+'] },
  'AB-': { name: 'AB Negative', receive: ['O-', 'A-', 'B-', 'AB-'], donate: ['AB-', 'AB+'] },
  'AB+': { name: 'AB Positive (Universal Recipient)', receive: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], donate: ['AB+'] }
};

const STORAGE_KEY = 'kulb_foundation_enterprise_db_v18';
const CREDENTIALS_KEY = 'kulb_permanent_db_credentials_v18';

const DEFAULT_TEAM_MEMBERS = [
  {
    id: 'team-1',
    full_name: 'Ahmad Raza',
    designation: 'CEO & Founder',
    department: 'Executive Leadership',
    bio: 'Founder and Chief Executive Officer leading humanitarian blood donation operations, hospital alliances, and emergency response across Gujranwala.',
    photo_url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80',
    self_units_donated: 14,
    display_order: 1,
    show_on_public: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'team-2',
    full_name: 'Qasim Abdullah',
    designation: 'Operational Head',
    department: 'Operations & Field Logistics',
    bio: 'Oversees emergency blood dispatch, donor verification, blood camp logistics, and real-time hospital coordination.',
    photo_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
    self_units_donated: 11,
    display_order: 2,
    show_on_public: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'team-3',
    full_name: 'Muhammad Ahmad Bukhari',
    designation: 'Public Relations Head',
    department: 'Communications & Outreach',
    bio: 'Leads community blood awareness campaigns, university blood drives, media relations, and institutional outreach.',
    photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    self_units_donated: 9,
    display_order: 3,
    show_on_public: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'team-4',
    full_name: 'Muhammad Amir',
    designation: 'Financial Head',
    department: 'Finance & Transparency',
    bio: 'Manages foundation treasury, medical camp budgeting, donor welfare funds, and transparent financial governance.',
    photo_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    self_units_donated: 8,
    display_order: 4,
    show_on_public: true,
    created_at: new Date().toISOString()
  }
];

function loadPermanentCredentials() {
  try {
    const stored = JSON.parse(localStorage.getItem(CREDENTIALS_KEY) || 'null');
    if (stored && stored.supabaseUrl && stored.supabaseKey) {
      return stored;
    }
  } catch (_) {}
  // Default pre-configured Supabase credentials saved permanently on first boot
  const defaults = {
    isConnected: true,
    mode: 'supabase',
    supabaseUrl: DEFAULT_SUPABASE_URL,
    supabaseKey: DEFAULT_SUPABASE_KEY
  };
  try {
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(defaults));
  } catch (_) {}
  return defaults;
}

function savePermanentCredentials(creds) {
  localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(creds));
}

function getDefaultEmptyDB() {
  const creds = loadPermanentCredentials();
  return {
    isConnected: true,
    connectionMode: creds.mode || 'supabase',
    supabaseUrl: creds.supabaseUrl || DEFAULT_SUPABASE_URL,
    supabaseKey: creds.supabaseKey || DEFAULT_SUPABASE_KEY,
    storageLimitMb: 500,
    admins: [
      {
        id: 'adm-1',
        admin_id_code: '236505',
        email: 'firstadmin@kulbfoundation.org',
        password_hash: 'AhmadRaza123@',
        role: 'first_admin',
        status: 'approved',
        created_at: new Date().toISOString()
      }
    ],
    admin_change_requests: [],
    blood_appeals: [],
    donors: [],
    blood_requests: [],
    events: [],
    event_volunteers: [],
    achievements: [],
    affiliations: [],
    team_members: JSON.parse(JSON.stringify(DEFAULT_TEAM_MEMBERS))
  };
}

let db = (() => {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  const creds = loadPermanentCredentials();
  if (!saved) {
    const fresh = getDefaultEmptyDB();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  }
  saved.supabaseUrl = creds.supabaseUrl || saved.supabaseUrl || DEFAULT_SUPABASE_URL;
  saved.supabaseKey = creds.supabaseKey || saved.supabaseKey || DEFAULT_SUPABASE_KEY;
  saved.isConnected = true;
  saved.connectionMode = saved.supabaseUrl && saved.supabaseKey ? 'supabase' : 'local';

  if (!Array.isArray(saved.achievements)) saved.achievements = [];
  if (!Array.isArray(saved.affiliations)) saved.affiliations = [];
  if (!Array.isArray(saved.team_members)) {
    saved.team_members = JSON.parse(JSON.stringify(DEFAULT_TEAM_MEMBERS));
  } else {
    saved.team_members = saved.team_members.map(m => Object.assign({ self_units_donated: 0 }, m));
  }
  if (!saved.admins || !saved.admins.some(a => a.admin_id_code === '236505')) {
    saved.admins = getDefaultEmptyDB().admins.concat(saved.admins || []);
  }
  return saved;
})();

function persistDB() {
  savePermanentCredentials({
    isConnected: true,
    mode: db.supabaseUrl && db.supabaseKey ? 'supabase' : 'local',
    supabaseUrl: db.supabaseUrl || DEFAULT_SUPABASE_URL,
    supabaseKey: db.supabaseKey || DEFAULT_SUPABASE_KEY
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  syncAllUI();
  if (db.supabaseUrl && db.supabaseKey) {
    syncAllTablesToSupabase();
  }
}

function calculateStorageMB() {
  const recordCount =
    db.blood_appeals.length +
    db.donors.length +
    db.blood_requests.length +
    db.events.length +
    db.event_volunteers.length +
    db.achievements.length +
    db.affiliations.length +
    db.team_members.length;
  if (recordCount === 0) return 0;
  const recordsPayload = {
    blood_appeals: db.blood_appeals,
    donors: db.donors,
    blood_requests: db.blood_requests,
    events: db.events,
    event_volunteers: db.event_volunteers,
    achievements: db.achievements,
    affiliations: db.affiliations,
    team_members: db.team_members
  };
  const bytes = new Blob([JSON.stringify(recordsPayload)]).size;
  return Number(Math.max(0.01, (bytes / 1024) * 0.18).toFixed(2));
}

// =========================================================================
// 2. AUTOMATICALLY CALCULATED STOCK & PUBLIC IMPACT METRICS
// =========================================================================
function getEventCalculatedStock() {
  const totals = { 'A+': 0, 'A-': 0, 'B+': 0, 'B-': 0, 'O+': 0, 'O-': 0, 'AB+': 0, 'AB-': 0 };
  db.events
    .filter(ev => ev.status === 'completed')
    .forEach(ev => {
      const b = ev.blood_breakdown_json || {};
      BLOOD_GROUPS.forEach(bg => {
        totals[bg] += Number(b[bg] || 0);
      });
    });
  return totals;
}

function getCalculatedImpactMetrics() {
  const registeredDonors = db.donors.length;
  const eventStock = getEventCalculatedStock();
  const eventUnits = Object.values(eventStock).reduce((a, b) => a + b, 0);

  const appealUnitsProvided = db.blood_appeals.reduce((sum, a) => sum + Number(a.donated_units || 0), 0);
  const completedRequests = db.blood_requests.filter(r => r.status === 'completed');
  const completedRequestUnits = completedRequests.reduce((sum, r) => sum + Number(r.units_needed || 0), 0);

  const totalDonatedUnits = eventUnits + appealUnitsProvided + completedRequestUnits;
  const livesSaved = totalDonatedUnits * 3;
  const requestsFulfilled = completedRequests.length;
  const totalAppeals = db.blood_appeals.length;

  return {
    registeredDonors,
    totalDonatedUnits,
    livesSaved,
    requestsFulfilled,
    totalAppeals,
    appealUnitsProvided
  };
}

// =========================================================================
// 3. LIVE SUPABASE REST SYNC ENGINE (EXISTING + NEW TABLES COMPATIBLE)
// =========================================================================
const SUPABASE_TABLE_CANDIDATES = {
  admins: ['admins'],
  admin_change_requests: ['admin_change_requests', 'pending_admin_actions'],
  blood_appeals: ['blood_appeals', 'appeals'],
  donors: ['donors'],
  blood_requests: ['blood_requests'],
  events: ['events'],
  event_volunteers: ['event_volunteers'],
  achievements: ['achievements'],
  affiliations: ['affiliations'],
  team_members: ['team_members']
};

const resolvedSupabaseTableMap = {};
let supabaseSyncInFlight = false;

function getSupabaseHeaders(extra = {}) {
  return Object.assign({
    'apikey': db.supabaseKey,
    'Authorization': 'Bearer ' + db.supabaseKey,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  }, extra);
}

async function resolveSupabaseTableName(logicalName) {
  if (resolvedSupabaseTableMap[logicalName]) return resolvedSupabaseTableMap[logicalName];
  const candidates = SUPABASE_TABLE_CANDIDATES[logicalName] || [logicalName];
  for (const tbl of candidates) {
    try {
      const res = await fetch(`${db.supabaseUrl.replace(/\/$/, '')}/rest/v1/${tbl}?select=*&limit=1`, {
        method: 'GET',
        headers: getSupabaseHeaders()
      });
      if (res.ok) {
        resolvedSupabaseTableMap[logicalName] = tbl;
        return tbl;
      }
    } catch (_) {}
  }
  return candidates[0];
}

async function pullFromSupabase(silent = true) {
  if (!db.supabaseUrl || !db.supabaseKey || supabaseSyncInFlight) return false;
  supabaseSyncInFlight = true;
  const baseUrl = db.supabaseUrl.replace(/\/$/, '');
  const logicalTables = Object.keys(SUPABASE_TABLE_CANDIDATES);
  let anySuccess = false;

  try {
    for (const logicalName of logicalTables) {
      const remoteTable = await resolveSupabaseTableName(logicalName);
      try {
        const res = await fetch(`${baseUrl}/rest/v1/${remoteTable}?select=*`, {
          method: 'GET',
          headers: getSupabaseHeaders()
        });
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows)) {
            anySuccess = true;
            if (logicalName === 'admins') {
              const firstAdmin = getDefaultEmptyDB().admins[0];
              const hasFirst = rows.some(a => String(a.admin_id_code) === '236505');
              db.admins = hasFirst ? rows : [firstAdmin, ...rows];
            } else if (logicalName === 'team_members') {
              if (rows.length === 0 && db.team_members.length > 0) {
                await pushTableSnapshotToSupabase('team_members');
              } else {
                db.team_members = rows.map(m => Object.assign({ self_units_donated: 0 }, m));
              }
            } else {
              db[logicalName] = rows;
            }
          }
        }
      } catch (_) {}
    }

    if (anySuccess) {
      db.isConnected = true;
      db.connectionMode = 'supabase';
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      syncAllUI();
      if (!silent && typeof showToast === 'function') {
        showToast('Live data synchronized from Supabase!', 'success');
      }
    }
  } finally {
    supabaseSyncInFlight = false;
  }
  return anySuccess;
}

async function pushTableSnapshotToSupabase(logicalName) {
  if (!db.supabaseUrl || !db.supabaseKey) return false;
  const baseUrl = db.supabaseUrl.replace(/\/$/, '');
  const remoteTable = await resolveSupabaseTableName(logicalName);
  const rows = Array.isArray(db[logicalName]) ? db[logicalName] : [];
  if (rows.length === 0) return true;

  try {
    const res = await fetch(`${baseUrl}/rest/v1/${remoteTable}`, {
      method: 'POST',
      headers: getSupabaseHeaders({ 'Prefer': 'resolution=merge-duplicates,return=representation' }),
      body: JSON.stringify(rows)
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error(`Supabase sync failed (${remoteTable}):`, res.status, errText);
      if (typeof showToast === 'function') {
        showToast(`Supabase sync warning (${remoteTable}): HTTP ${res.status}`, 'error');
      }
      return false;
    }
    return true;
  } catch (err) {
    console.error(`Supabase network error (${remoteTable}):`, err);
    return false;
  }
}

async function deleteRemoteRowFromSupabase(logicalName, id) {
  if (!db.supabaseUrl || !db.supabaseKey || !id) return;
  const baseUrl = db.supabaseUrl.replace(/\/$/, '');
  const remoteTable = await resolveSupabaseTableName(logicalName);
  try {
    await fetch(`${baseUrl}/rest/v1/${remoteTable}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getSupabaseHeaders({ 'Prefer': 'return=minimal' })
    });
  } catch (_) {}
}

async function syncAllTablesToSupabase() {
  if (!db.supabaseUrl || !db.supabaseKey) return;
  const tables = [
    'admins',
    'blood_appeals',
    'donors',
    'blood_requests',
    'events',
    'event_volunteers',
    'achievements',
    'affiliations',
    'team_members',
    'admin_change_requests'
  ];
  for (const t of tables) {
    await pushTableSnapshotToSupabase(t);
  }
  try {
    const baseUrl = db.supabaseUrl.replace(/\/$/, '');
    await fetch(`${baseUrl}/rest/v1/system_settings`, {
      method: 'POST',
      headers: getSupabaseHeaders({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify([{
        id: 1,
        supabase_url: db.supabaseUrl,
        supabase_key: db.supabaseKey,
        storage_used_mb: calculateStorageMB(),
        storage_limit_mb: db.storageLimitMb || 500,
        updated_at: new Date().toISOString()
      }])
    });
  } catch (_) {}
}
