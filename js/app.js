// =========================================================================
// 3. PUBLIC PORTAL RENDERING
// =========================================================================
function syncAllUI() {
  const hasRecords =
    db.isConnected ||
    db.blood_appeals.length > 0 ||
    db.donors.length > 0 ||
    db.blood_requests.length > 0 ||
    db.events.length > 0 ||
    db.achievements.length > 0 ||
    db.affiliations.length > 0;
  document.getElementById('empty-db-notice').classList.toggle('hidden', hasRecords);

  const dot = document.getElementById('db-live-dot');
  const lbl = document.getElementById('db-live-label');
  if (dot) dot.className = 'w-2 h-2 rounded-full bg-crimson-500 animate-pulse';
  if (lbl) lbl.textContent = 'Blood not save life, save family';

  const activeAppeals = db.blood_appeals.filter(a => a.status === 'active' && a.show_on_public);
  document.getElementById('nav-appeals-badge').textContent = activeAppeals.length;

  renderPublicImpactMetrics();
  renderHeroAndStock();
  renderPublicAppeals();
  renderPublicDonors();
  renderPublicEvents();
  renderPublicAchievements();
  renderPublicAffiliations();
  renderPublicTeam();

  if (currentAdminSession) {
    renderAdminDashboard();
  }
}

function renderPublicImpactMetrics() {
  const m = getCalculatedImpactMetrics();
  document.getElementById('pub-stat-donors').textContent = m.registeredDonors;
  document.getElementById('pub-stat-units').textContent = m.totalDonatedUnits;
  document.getElementById('pub-stat-lives').textContent = m.livesSaved;
  document.getElementById('pub-stat-req-fulfilled').textContent = m.requestsFulfilled;
  document.getElementById('pub-stat-appeals-count').textContent = m.totalAppeals;
  document.getElementById('pub-stat-appeal-units').textContent = m.appealUnitsProvided;
}

function renderHeroAndStock() {
  const stock = getEventCalculatedStock();
  const totalUnits = Object.values(stock).reduce((a, b) => a + b, 0);

  document.getElementById('hero-blood-badge').textContent = selectedBloodGroup;
  document.getElementById('hero-event-units-readout').textContent = `${stock[selectedBloodGroup]} Units`;
  document.getElementById('total-event-stock-badge').textContent = `${totalUnits} Units`;

  document.getElementById('hero-blood-pills').innerHTML = BLOOD_GROUPS.map(bg => `
    <button type="button" onclick="selectBloodGroup('${bg}')" class="blood-pill-btn h-9 rounded-xl border border-slate-200 bg-slate-50 font-display font-extrabold text-xs text-slate-800 ${selectedBloodGroup === bg ? 'active' : ''}">
      ${bg}
    </button>
  `).join('');

  document.getElementById('event-stock-grid').innerHTML = BLOOD_GROUPS.map(bg => {
    const units = stock[bg];
    const isSel = selectedBloodGroup === bg;
    return `
      <button type="button" onclick="selectBloodGroup('${bg}')" class="p-3.5 rounded-2xl border text-center transition flex flex-col items-center justify-center ${isSel ? 'bg-gradient-to-br from-crimson-700 to-crimson-950 border-crimson-700 text-white shadow-md' : 'bg-white border-slate-200 hover:border-crimson-700 text-slate-900'}">
        <span class="font-display font-extrabold text-xl ${isSel ? 'text-white' : 'text-crimson-700'}">${bg}</span>
        <span class="font-mono text-xs font-bold mt-1">${units} Units</span>
        <span class="mt-1.5 text-[10px] font-semibold ${isSel ? 'text-crimson-200' : 'text-slate-400'}">From Events</span>
      </button>
    `;
  }).join('');

  const info = compatibilityInfo[selectedBloodGroup];
  document.getElementById('compat-selected-badge').textContent = selectedBloodGroup;
  document.getElementById('compat-selected-name').textContent = info.name;
  document.getElementById('compat-selected-units').textContent = `${stock[selectedBloodGroup]} Units Collected in Completed Events`;

  document.getElementById('compat-receive-list').innerHTML = info.receive.map(g =>
    `<span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-xs font-bold">${g}</span>`
  ).join('');

  document.getElementById('compat-donate-list').innerHTML = info.donate.map(g =>
    `<span class="px-2 py-0.5 rounded-md bg-crimson-50 text-crimson-700 border border-crimson-200 font-mono text-xs font-bold">${g}</span>`
  ).join('');
}

function selectBloodGroup(bg) {
  selectedBloodGroup = bg;
  renderHeroAndStock();
}

function filterDonorsByHero() {
  document.getElementById('donor-filter-blood').value = selectedBloodGroup;
  renderPublicDonors();
}

function renderPublicAppeals() {
  const activeList = db.blood_appeals.filter(a => a.status === 'active' && a.show_on_public);
  const historyList = db.blood_appeals.filter(a => a.status === 'completed' && a.show_on_public);

  document.getElementById('public-active-appeals-grid').innerHTML = activeList.length ? activeList.map(a => {
    const pct = Math.min(100, Math.round((a.donated_units / Math.max(1, a.required_units)) * 100));
    const orgBadge = a.organization_type ? `<span class="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold uppercase">${a.organization_type}</span>` : '';
    return `
      <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-1.5">
              <span class="px-2.5 py-0.5 rounded-full bg-crimson-50 text-crimson-700 border border-crimson-200 text-[10px] font-extrabold uppercase">● ${a.urgency}</span>
              ${orgBadge}
            </div>
            <span class="w-10 h-10 rounded-xl bg-crimson-700 text-white font-display font-extrabold text-sm flex items-center justify-center">${a.blood_group}</span>
          </div>
          <h3 class="font-display font-bold text-base text-slate-900">${a.patient_name}</h3>
          <p class="text-xs font-semibold text-crimson-700 mt-1">🏥 ${a.hospital}</p>
          <p class="text-xs text-slate-500 mt-0.5">Dispatch Contact: <span class="font-mono font-bold text-slate-700">${a.contact_person}</span></p>

          <div class="grid grid-cols-3 gap-2 mt-4 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
            <div>
              <div class="text-[10px] font-bold text-slate-400 uppercase">Required</div>
              <div class="font-mono font-extrabold text-sm text-slate-900">${a.required_units}</div>
            </div>
            <div>
              <div class="text-[10px] font-bold text-slate-400 uppercase">Donated</div>
              <div class="font-mono font-extrabold text-sm text-emerald-700">${a.donated_units}</div>
            </div>
            <div>
              <div class="text-[10px] font-bold text-slate-400 uppercase">Remaining</div>
              <div class="font-mono font-extrabold text-sm text-crimson-700">${a.remaining_units}</div>
            </div>
          </div>

          <div class="mt-2.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full bg-crimson-700 rounded-full" style="width:${pct}%"></div>
          </div>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <button onclick="openGeneralRequestModal('${a.blood_group}', '${a.hospital.replace(/'/g, "\'")}')" class="flex-1 py-2 rounded-xl bg-slate-900 hover:bg-crimson-700 text-white text-xs font-bold transition">
            Respond / Request
          </button>
          ${a.share_enabled
            ? `<button onclick="openShareAppealModal('${a.id}')" class="px-3.5 py-2 rounded-xl bg-crimson-50 hover:bg-crimson-700 text-crimson-700 hover:text-white border border-crimson-200 text-xs font-bold transition">Share</button>`
            : `<span class="px-2.5 py-2 rounded-xl bg-slate-100 text-slate-400 text-[10px] font-bold">Share Disabled</span>`}
        </div>
      </div>
    `;
  }).join('') : `<div class="col-span-full bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">No active Hospital, Foundation, or NGO blood appeals published yet.</div>`;

  document.getElementById('public-history-appeals-grid').innerHTML = historyList.length ? historyList.map(h => `
    <div class="bg-white rounded-2xl p-4 border border-emerald-200/80 shadow-2xs flex items-center justify-between gap-3">
      <div>
        <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase">✓ Completed Case</span>
        <h4 class="font-display font-bold text-sm text-slate-900 mt-1">${h.patient_name}</h4>
        <p class="text-xs text-slate-500">${h.hospital} • <strong>${h.required_units} Units Fulfilled</strong></p>
      </div>
      <div class="w-10 h-10 rounded-xl bg-emerald-600 text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0">${h.blood_group}</div>
    </div>
  `).join('') : `<div class="col-span-full bg-white p-5 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">No completed history appeals published yet.</div>`;
}


// =========================================================================
// DONOR 2-MONTH / 1-MONTH COOLDOWN & MULTI-CRITERIA SIMILARITY ENGINE (v18)
// =========================================================================
const DONOR_COMPATIBILITY_MAP = {
  'O-':  ['O-'],
  'O+':  ['O+', 'O-'],
  'A-':  ['A-', 'O-'],
  'A+':  ['A+', 'A-', 'O+', 'O-'],
  'B-':  ['B-', 'O-'],
  'B+':  ['B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-']
};

function getDonorDonationEligibility(donor) {
  const rawDate = (donor.last_donation_date || '').trim();
  if (!rawDate) {
    return {
      statusKey: 'available',
      label: 'Active Donor',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-emerald-500',
      daysSince: null,
      lastDateFormatted: 'No prior donation',
      underOneMonth: false,
      underTwoMonths: false,
      adminCanAssign: true,
      eligibilityNote: 'Eligible (2+ months / First-time donor)'
    };
  }

  const parsed = new Date(rawDate);
  if (isNaN(parsed.getTime())) {
    return {
      statusKey: 'available',
      label: 'Active Donor',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-emerald-500',
      daysSince: null,
      lastDateFormatted: rawDate,
      underOneMonth: false,
      underTwoMonths: false,
      adminCanAssign: true,
      eligibilityNote: 'Eligible'
    };
  }

  const now = new Date();
  const diffDays = Math.max(0, Math.floor((now - parsed) / (1000 * 60 * 60 * 24)));
  const lastDateFormatted = parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  if (diffDays >= 60) {
    return {
      statusKey: 'available',
      label: 'Active Donor',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-emerald-500',
      daysSince: diffDays,
      lastDateFormatted,
      underOneMonth: false,
      underTwoMonths: false,
      adminCanAssign: true,
      eligibilityNote: `${diffDays} days since last donation (2+ months passed)`
    };
  }

  if (diffDays < 30) {
    return {
      statusKey: 'time_bound',
      label: 'Time Bound (< 1 Month)',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
      dotClass: 'bg-rose-600',
      daysSince: diffDays,
      lastDateFormatted,
      underOneMonth: true,
      underTwoMonths: true,
      adminCanAssign: false,
      eligibilityNote: `Donated ${diffDays}d ago — Locked under 30 days`
    };
  }

  return {
    statusKey: 'time_bound',
    label: 'Time Bound (< 2 Months)',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    dotClass: 'bg-amber-500',
    daysSince: diffDays,
    lastDateFormatted,
    underOneMonth: false,
    underTwoMonths: true,
    adminCanAssign: true,
    eligibilityNote: `Donated ${diffDays}d ago — Within 2 months (Admin can assign)`
  };
}

function refreshAllDonorCooldownStatuses() {
  if (!Array.isArray(db.donors)) return;
  db.donors.forEach(d => {
    const elig = getDonorDonationEligibility(d);
    d.status = elig.statusKey;
  });
}

function scoreAndRankDonorsForRequest(req) {
  const reqGroup = (req.blood_group || '').trim().toUpperCase();
  const compatibleGroups = DONOR_COMPATIBILITY_MAP[reqGroup] || [reqGroup];
  const reqArea = (req.requester_area || '').trim().toLowerCase();
  const reqHospital = (req.hospital || '').trim().toLowerCase();

  // Only show donors with Exact Blood Group match OR Compatible Blood Group who can donate to reqGroup
  const bloodEligibleDonors = db.donors.filter(donor => {
    const dGroup = (donor.blood_group || '').trim().toUpperCase();
    return dGroup === reqGroup || compatibleGroups.includes(dGroup);
  });

  // Highest donation count among blood-eligible donors in the matched area
  const areaDonorCounts = bloodEligibleDonors
    .filter(d => reqArea && (d.area || '').trim().toLowerCase().includes(reqArea))
    .map(d => Number(d.donations_count || 0));
  const topAreaDonations = areaDonorCounts.length ? Math.max(...areaDonorCounts) : 0;

  return bloodEligibleDonors
    .map(donor => {
      const elig = getDonorDonationEligibility(donor);
      const dGroup = (donor.blood_group || '').trim().toUpperCase();
      const dArea = (donor.area || '').trim().toLowerCase();
      const donations = Number(donor.donations_count || 0);

      const isExactBlood = dGroup === reqGroup;
      const isCompatibleBlood = !isExactBlood && compatibleGroups.includes(dGroup);
      const isAreaMatch = Boolean(
        (reqArea && dArea && (dArea.includes(reqArea) || reqArea.includes(dArea))) ||
        (dArea && reqHospital && reqHospital.includes(dArea))
      );
      const isTopAreaDonor = isAreaMatch && donations > 0 && donations === topAreaDonations;
      const isExperiencedDonor = donations >= 3;

      // Sequence-wise Priority Tier (1 = First Priority -> 6)
      let sequenceTier = 6;
      let sequenceLabel = 'Step 6: Compatible Blood Group';
      if (isExactBlood && isTopAreaDonor) {
        sequenceTier = 1;
        sequenceLabel = 'Step 1: Exact Blood + Area + Most Donations';
      } else if (isExactBlood && isAreaMatch) {
        sequenceTier = 2;
        sequenceLabel = 'Step 2: Exact Blood + Area Match';
      } else if (isExactBlood) {
        sequenceTier = 3;
        sequenceLabel = 'Step 3: Exact Blood Group Match';
      } else if (isCompatibleBlood && isTopAreaDonor) {
        sequenceTier = 4;
        sequenceLabel = 'Step 4: Compatible Blood + Area + Most Donations';
      } else if (isCompatibleBlood && isAreaMatch) {
        sequenceTier = 5;
        sequenceLabel = 'Step 5: Compatible Blood + Area Match';
      } else {
        sequenceTier = 6;
        sequenceLabel = 'Step 6: Compatible Blood Group';
      }

      const similarities = [];
      if (isExactBlood) {
        similarities.push({ label: `1st: Exact Blood Group (${dGroup})`, tone: 'emerald' });
      } else if (isCompatibleBlood) {
        similarities.push({ label: `1st: Compatible Blood (${dGroup} → ${reqGroup})`, tone: 'blue' });
      }

      if (isAreaMatch) {
        similarities.push({ label: `2nd: Area Match (${donor.area})`, tone: 'amber' });
      }

      if (isTopAreaDonor) {
        similarities.push({ label: `3rd: Most Donations in Area (${donations})`, tone: 'purple' });
      } else if (isExperiencedDonor) {
        similarities.push({ label: `${donations} Verified Donations`, tone: 'slate' });
      }

      return {
        donor,
        elig,
        similarities,
        matchCount: similarities.length,
        sequenceTier,
        sequenceLabel,
        isExactBlood,
        isCompatibleBlood,
        isAreaMatch,
        isTopAreaDonor
      };
    })
    .sort((a, b) => {
      // 1. Sequence Priority Order (Exact Blood -> Compatible Blood -> Area -> Most Donations)
      if (a.sequenceTier !== b.sequenceTier) return a.sequenceTier - b.sequenceTier;
      // 2. Active Donors (>= 2 months) before Time-Bound Donors (< 2 months)
      const aActive = a.elig.statusKey === 'available' ? 0 : (a.elig.underOneMonth ? 2 : 1);
      const bActive = b.elig.statusKey === 'available' ? 0 : (b.elig.underOneMonth ? 2 : 1);
      if (aActive !== bActive) return aActive - bActive;
      // 3. Most similarity matches
      if (b.matchCount !== a.matchCount) return b.matchCount - a.matchCount;
      // 4. Highest donations count
      return Number(b.donor.donations_count || 0) - Number(a.donor.donations_count || 0);
    });
}

function renderPublicDonors() {
  const q = (document.getElementById('donor-filter-search')?.value || '').toLowerCase();
  const bg = document.getElementById('donor-filter-blood')?.value || 'All';
  const area = document.getElementById('donor-filter-area')?.value || 'All';

  const visibleDonors = db.donors.filter(d =>
    d.show_on_public &&
    (d.full_name.toLowerCase().includes(q) || d.area.toLowerCase().includes(q)) &&
    (bg === 'All' || d.blood_group === bg) &&
    (area === 'All' || d.area === area)
  );

  document.getElementById('public-donors-grid').innerHTML = visibleDonors.length ? visibleDonors.map(d => {
    const elig = getDonorDonationEligibility(d);
    return `
    <div class="bg-slate-50 rounded-2xl p-4 border border-slate-200/90 flex flex-col justify-between hover:border-crimson-400 transition">
      <div>
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-xl bg-crimson-700 text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0">${d.blood_group}</div>
          <div class="min-w-0">
            <h4 class="font-display font-bold text-sm text-slate-900 truncate">${d.full_name} ✓</h4>
            <p class="text-xs text-slate-500 truncate">📍 ${d.area}, Gujranwala</p>
          </div>
        </div>
        <div class="flex items-center justify-between gap-1.5 mt-3 pt-2.5 border-t border-slate-200/70 text-[11px]">
          <span class="px-2 py-0.5 rounded-full border font-bold ${elig.badgeClass}">
            ${elig.statusKey === 'available' ? '● Active Donor' : '⏳ Time Bound Donor'}
          </span>
          <span class="font-mono text-slate-600 font-semibold">${d.donations_count || 0} Donations</span>
        </div>
        <div class="mt-1.5 text-[11px] text-slate-500 flex items-center justify-between">
          <span>Last Donation:</span>
          <span class="font-mono font-semibold text-slate-700">${elig.lastDateFormatted}${elig.daysSince !== null ? ` (${elig.daysSince}d)` : ''}</span>
        </div>
      </div>

      <button onclick="openTargetedDonorRequest('${d.id}')" class="mt-3 w-full py-2.5 rounded-xl bg-slate-900 hover:bg-crimson-700 text-white text-xs font-bold uppercase tracking-wider transition">
        Request This Donor
      </button>
    </div>
  `;
  }).join('') : `<div class="col-span-full bg-slate-50 p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">No verified public donors registered yet. Click <strong>Donate / Register</strong> to add the first donor.</div>`;
}

function renderPublicEvents() {
  const upcoming = db.events.filter(e => e.status === 'upcoming' && e.show_on_public);
  const past = db.events.filter(e => e.status === 'completed' && e.show_on_public);

  document.getElementById('public-upcoming-events-grid').innerHTML = upcoming.length ? upcoming.map(ev => {
    const remSlots = Math.max(0, ev.total_slots - ev.booked_slots);
    return `
      <div class="bg-slate-50 rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col justify-between">
        <div>
          <div class="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold">
            <span>📅 ${ev.event_date}</span>
            <span class="text-crimson-400">${remSlots} Slots Left</span>
          </div>
          <div class="p-4">
            <h3 class="font-display font-bold text-base text-slate-900">${ev.title}</h3>
            <p class="text-xs text-slate-600 mt-1">📍 ${ev.location}</p>
            <p class="text-xs text-slate-500 mt-0.5">⏰ ${ev.time_slot}</p>
          </div>
        </div>
        <div class="px-4 py-3 bg-white border-t border-slate-200/80 flex items-center justify-between">
          <span class="font-mono text-xs font-bold text-slate-700">${ev.booked_slots}/${ev.total_slots} Volunteers</span>
          <button ${remSlots === 0 ? 'disabled' : ''} onclick="openJoinVolunteerModal('${ev.id}')" class="px-3.5 py-1.5 rounded-xl ${remSlots === 0 ? 'bg-slate-300 text-slate-500' : 'bg-crimson-700 hover:bg-crimson-800 text-white'} text-xs font-bold transition">
            ${remSlots === 0 ? 'Full' : 'Join as Volunteer'}
          </button>
        </div>
      </div>
    `;
  }).join('') : `<div class="col-span-full bg-slate-50 p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">No upcoming blood drives scheduled right now.</div>`;

  document.getElementById('public-past-events-grid').innerHTML = past.length ? past.map(ev => {
    const cover = (ev.photos_json && ev.photos_json[0]) || 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=800&q=80';
    return `
      <div onclick="openPastEventShowcase('${ev.id}')" class="cursor-pointer group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-md hover:border-crimson-400 transition flex flex-col justify-between">
        <div>
          <div class="h-40 bg-slate-900 overflow-hidden relative">
            <img src="${cover}" alt="${ev.title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
            <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/80 text-emerald-400 font-mono text-[10px] font-bold">
              ${ev.units_collected} Units Collected
            </span>
          </div>
          <div class="p-4">
            <div class="text-[11px] font-bold text-slate-400 uppercase">${ev.event_date} • ${ev.location}</div>
            <h4 class="font-display font-bold text-base text-slate-900 mt-1 group-hover:text-crimson-700 transition">${ev.title}</h4>
            <p class="text-xs text-slate-600 mt-1 line-clamp-2">${ev.summary || 'Click to view event photos and blood collection report.'}</p>
          </div>
        </div>
        <div class="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
          <span class="text-slate-700">👥 ${ev.volunteers_count} Volunteers</span>
          <span class="text-crimson-700">View Photos & Report →</span>
        </div>
      </div>
    `;
  }).join('') : `<div class="col-span-full bg-slate-50 p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">No completed past events archived yet.</div>`;
}

function renderPublicAchievements() {
  const visible = db.achievements.filter(a => a.show_on_public);
  document.getElementById('public-achievements-grid').innerHTML = visible.length ? visible.map(a => `
    <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between mb-3">
          <span class="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold uppercase">🏆 ${a.category}</span>
          <span class="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold">${a.year}</span>
        </div>
        <h3 class="font-display font-bold text-base text-slate-900">${a.title}</h3>
        <p class="text-xs font-semibold text-crimson-700 mt-1">Awarded by: ${a.issuer}</p>
        <p class="text-xs text-slate-600 mt-2 leading-relaxed">${a.description}</p>
      </div>
      <div class="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-emerald-700 font-bold">
        <span>✓ Official Kulb Foundation Milestone</span>
      </div>
    </div>
  `).join('') : `<div class="col-span-full bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">No public achievements published yet. Admin can add & allow achievements in the Admin Portal.</div>`;
}

function renderPublicAffiliations() {
  const visible = db.affiliations.filter(p => p.show_on_public);
  document.getElementById('public-affiliations-grid').innerHTML = visible.length ? visible.map(p => {
    const badgeColor = p.organization_type === 'Hospital'
      ? 'bg-crimson-50 text-crimson-700 border-crimson-200'
      : p.organization_type === 'Foundation'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : 'bg-blue-50 text-blue-700 border-blue-200';
    return `
      <div class="bg-slate-50 rounded-2xl p-4 border border-slate-200/90 flex flex-col justify-between hover:border-crimson-400 transition">
        <div>
          <div class="flex items-center justify-between mb-2.5">
            <span class="px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold uppercase ${badgeColor}">${p.organization_type}</span>
            <span class="text-xs font-bold text-emerald-700">✓ Affiliated</span>
          </div>
          <h3 class="font-display font-bold text-sm text-slate-900">${p.name}</h3>
          <p class="text-xs font-semibold text-crimson-700 mt-1">${p.partnership_role}</p>
          <p class="text-xs text-slate-500 mt-1">📍 ${p.location}</p>
        </div>
        ${p.contact_info ? `<div class="mt-3 pt-2 border-t border-slate-200/70 font-mono text-[11px] text-slate-700">📞 ${p.contact_info}</div>` : ''}
      </div>
    `;
  }).join('') : `<div class="col-span-full bg-slate-50 p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">No affiliated Hospitals, Foundations, or NGOs published yet. Admin can add & allow partners in the Admin Portal.</div>`;
}

// =========================================================================
// 4. PUBLIC INTERACTIONS (DONOR REQUEST, TRACKING, SHARE, VOLUNTEER)
// =========================================================================
function openDonorRegisterModal() {
  openModal('modal-donor-register');
}

function handlePublicDonorSubmit(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const lastDate = (fd.get('last_donation_date') || '').trim() || null;
  const elig = getDonorDonationEligibility({ last_donation_date: lastDate });
  db.donors.unshift({
    id: 'dnr-' + Date.now(),
    full_name: fd.get('full_name'),
    blood_group: fd.get('blood_group'),
    city: 'Gujranwala',
    area: (fd.get('area') || '').trim(),
    last_donation_date: lastDate,
    status: elig.statusKey,
    is_verified: true,
    show_on_public: true,
    phone: (fd.get('phone') || '').trim(),
    cnic: (fd.get('cnic') || '').trim(),
    email: (fd.get('email') || '').trim(),
    donations_count: 0,
    created_at: new Date().toISOString()
  });
  persistDB();
  e.target.reset();
  closeModal('modal-donor-register');
  showToast('Thank you! Your donor profile is now stored in the database.', 'success');
}

function openTargetedDonorRequest(donorId) {
  const donor = db.donors.find(d => d.id === donorId);
  if (!donor) return;
  document.getElementById('req-target-donor-id').value = donor.id;
  document.getElementById('req-source-type').value = 'donor_specific';
  document.getElementById('target-donor-label').textContent = `Verified Voluntary Donor: ${donor.full_name} (${donor.blood_group} • ${donor.area})`;
  document.getElementById('req-modal-blood-group').value = donor.blood_group;
  document.getElementById('req-modal-hospital').value = '';
  openModal('modal-donor-request');
}

function openGeneralRequestModal(bg = 'O-', hospital = '') {
  document.getElementById('req-target-donor-id').value = '';
  document.getElementById('req-source-type').value = 'individual';
  document.getElementById('target-donor-label').textContent = 'Individual Blood Request (Admin Will Match & Share Donors)';
  document.getElementById('req-modal-blood-group').value = bg;
  document.getElementById('req-modal-hospital').value = hospital || '';
  openModal('modal-donor-request');
}

function handleBloodRequestSubmit(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const reqNum = `KULB-REQ-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const targetDonorId = fd.get('donor_id') || null;
  const sourceType = fd.get('request_source') || (targetDonorId ? 'donor_specific' : 'individual');

  db.blood_requests.unshift({
    id: 'req-' + Date.now(),
    request_number: reqNum,
    request_source: sourceType,
    donor_id: targetDonorId,
    assigned_donor_ids: targetDonorId ? [targetDonorId] : [],
    requester_name: (fd.get('requester_name') || '').trim(),
    requester_area: (fd.get('requester_area') || '').trim(),
    patient_name: (fd.get('patient_name') || '').trim(),
    blood_group: fd.get('blood_group'),
    units_needed: Number(fd.get('units_needed')),
    hospital: fd.get('hospital'),
    urgency: fd.get('urgency'),
    phone: fd.get('phone'),
    email: fd.get('email') || '',
    notes: fd.get('notes') || '',
    status: 'pending',
    admin_allowed: false,
    visible_fields_json: {
      donorName: true,
      donorArea: true,
      donorPhone: true,
      donorEmail: false,
      donorCnic: false,
      hospital: true
    },
    admin_notes: 'Under verification by Kulb Foundation Admin Dispatch.',
    completed_by: null,
    completed_at: null,
    created_at: new Date().toISOString()
  });
  persistDB();
  e.target.reset();
  closeModal('modal-donor-request');

  document.getElementById('receipt-request-number').textContent = reqNum;
  openModal('modal-request-receipt');
}

function copyGeneratedRequestNumber() {
  const num = document.getElementById('receipt-request-number').textContent;
  navigator.clipboard.writeText(num);
  showToast(`Copied ${num}`, 'success');
}

function openTrackModal(prefill = '') {
  if (prefill) document.getElementById('track-input-id').value = prefill;
  document.getElementById('track-result-box').classList.add('hidden');
  openModal('modal-track-request');
  if (prefill) lookupRequestStatus();
}

function lookupRequestStatus() {
  const code = document.getElementById('track-input-id').value.trim().toUpperCase();
  const box = document.getElementById('track-result-box');
  const req = db.blood_requests.find(r => r.request_number.toUpperCase() === code);

  box.classList.remove('hidden');
  if (!req) {
    box.innerHTML = `<div class="text-crimson-700 font-bold">No request found matching "${code}". Please check your tracking ID.</div>`;
    return;
  }

  if (req.status === 'completed') {
    box.innerHTML = `
      <div class="flex items-center justify-between flex-wrap gap-2">
        <span class="font-mono font-bold text-slate-900">${req.request_number}</span>
        <span class="px-2.5 py-0.5 rounded-full bg-slate-800 text-white font-bold uppercase text-[10px]">🔒 Track Closed</span>
      </div>
      <div class="p-3.5 rounded-xl bg-slate-100 border border-slate-300 text-slate-800 text-xs leading-relaxed">
        <strong>Track Closed:</strong> This Track ID (<strong>${req.request_number}</strong>) is now closed because the blood donation has been completed.
      </div>
    `;
    return;
  }

  const vf = req.visible_fields_json || {
    donorName: true,
    donorArea: true,
    donorPhone: true,
    donorEmail: false,
    donorCnic: false,
    hospital: true
  };

  const assignedIds = Array.isArray(req.assigned_donor_ids) && req.assigned_donor_ids.length
    ? req.assigned_donor_ids
    : (req.donor_id ? [req.donor_id] : []);
  const sharedDonors = assignedIds
    .map(id => db.donors.find(d => d.id === id))
    .filter(Boolean);

  if (!req.admin_allowed && req.status !== 'completed') {
    box.innerHTML = `
      <div class="flex items-center justify-between">
        <span class="font-mono font-bold text-slate-900">${req.request_number}</span>
        <span class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold uppercase text-[10px]">Pending Admin Approval</span>
      </div>
      <p class="text-slate-600">Patient: <strong>${req.patient_name}</strong> (${req.blood_group} • ${req.units_needed} Units at ${req.hospital})</p>
      <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
        Your request is currently being verified by the Kulb Foundation Admin team. Once approved, matched donor details allowed by the Admin will appear here.
      </div>
    `;
    return;
  }

  const isCompleted = req.status === 'completed';

  box.innerHTML = `
    <div class="flex items-center justify-between flex-wrap gap-2">
      <span class="font-mono font-bold text-slate-900">${req.request_number}</span>
      ${isCompleted
        ? `<span class="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-bold uppercase text-[10px]">✓ Donation Completed</span>`
        : `<span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold uppercase text-[10px]">✓ Approved & Active</span>`}
    </div>

    <div class="grid grid-cols-2 gap-2 pt-1">
      <div><span class="text-slate-400">Patient:</span> <strong>${req.patient_name}</strong></div>
      <div><span class="text-slate-400">Required:</span> <strong class="font-mono text-crimson-700">${req.blood_group} (${req.units_needed} Units)</strong></div>
      ${vf.hospital ? `<div class="col-span-2"><span class="text-slate-400">Hospital Clearance:</span> <strong>${req.hospital} (Cleared)</strong></div>` : ''}
    </div>

    ${sharedDonors.length ? `
      <div class="space-y-2">
        <div class="font-bold text-emerald-800 uppercase text-[10px]">Admin-Authorized Matched Donor(s) (${sharedDonors.length})</div>
        ${sharedDonors.map((donor, i) => `
          <div class="p-3 rounded-xl bg-white border border-emerald-200 space-y-1">
            <div class="flex items-center justify-between flex-wrap gap-1">
              <span class="text-[10px] font-mono font-bold text-crimson-700">DONOR #${i + 1} (${donor.blood_group})</span>
              <span class="text-[10px] font-bold text-emerald-700">✓ ${getDonorDonationEligibility(donor).label} • Last Donation: ${getDonorDonationEligibility(donor).lastDateFormatted}</span>
            </div>
            ${vf.donorName ? `<div>Name: <strong>${donor.full_name}</strong></div>` : ''}
            ${vf.donorArea ? `<div>Sector / Area: <strong>${donor.area}, Gujranwala</strong></div>` : ''}
            ${vf.donorPhone ? `<div>Phone Number: <a href="tel:${donor.phone}" class="font-mono font-bold text-crimson-700 underline">${donor.phone}</a></div>` : ''}
            ${vf.donorEmail ? `<div>Email: <span class="font-mono">${donor.email}</span></div>` : ''}
            ${vf.donorCnic ? `<div>CNIC: <span class="font-mono">${donor.cnic}</span></div>` : ''}
            ${(!vf.donorName && !vf.donorArea && !vf.donorPhone && !vf.donorEmail && !vf.donorCnic)
              ? `<div class="text-slate-500 italic">Donor identity fields hidden by Admin policy.</div>`
              : ''}
          </div>
        `).join('')}
      </div>
    ` : `<div class="p-3 rounded-xl bg-white border border-slate-200">Request approved. Admin is finalizing donor assignment.</div>`}

    ${req.admin_notes ? `<div class="p-2.5 rounded-lg bg-slate-900 text-slate-200"><strong>Admin Note:</strong> ${req.admin_notes}</div>` : ''}

    ${isCompleted
      ? `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
           ✓ Blood donation marked as <strong>Completed</strong>${req.completed_by ? ` (${req.completed_by})` : ''}. Thank you for saving a life!
         </div>`
      : `<div class="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
           <span class="text-[11px] text-slate-500">Blood received from donor?</span>
           <button onclick="markRequestCompletedByRequester('${req.id}')" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition">
             ✓ Mark Blood Donation Completed
           </button>
         </div>`}
  `;
}

function markRequestCompletedByRequester(reqId) {
  const req = db.blood_requests.find(r => r.id === reqId);
  if (!req) return;
  req.status = 'completed';
  req.completed_by = 'Marked Completed via Track ID';
  req.completed_at = new Date().toISOString();

  const assignedIds = Array.isArray(req.assigned_donor_ids) && req.assigned_donor_ids.length
    ? req.assigned_donor_ids
    : (req.donor_id ? [req.donor_id] : []);
  assignedIds.forEach(dId => {
    const donor = db.donors.find(d => d.id === dId);
    if (donor) donor.donations_count = (donor.donations_count || 0) + 1;
  });

  persistDB();
  lookupRequestStatus();
  showToast(`Request ${req.request_number} marked as Completed!`, 'success');
}

function openShareAppealModal(appealId) {
  const a = db.blood_appeals.find(x => x.id === appealId);
  if (!a || !a.share_enabled) return;

  const shareUrl = `${window.location.origin}${window.location.pathname}?appeal=${a.id}`;
  document.getElementById('share-appeal-subtitle').textContent = `${a.blood_group} Blood Needed for ${a.patient_name} at ${a.hospital}`;
  document.getElementById('share-direct-url').value = shareUrl;

  new QRious({
    element: document.getElementById('appeal-qr-canvas'),
    value: shareUrl,
    size: 165,
    foreground: '#0F172A'
  });

  openModal('modal-share-appeal');
}

function copyShareLink() {
  const url = document.getElementById('share-direct-url').value;
  navigator.clipboard.writeText(url);
  showToast('Appeal link copied!', 'success');
}

function sendAppealEmailShare(e) {
  e.preventDefault();
  const email = document.getElementById('share-friend-email').value;
  document.getElementById('share-friend-email').value = '';
  showToast(`Emergency appeal link emailed to ${email}!`, 'success');
}

function openJoinVolunteerModal(eventId) {
  const ev = db.events.find(x => x.id === eventId);
  if (!ev) return;
  document.getElementById('join-vol-event-id').value = ev.id;
  document.getElementById('join-vol-event-title').textContent = `Volunteer for: ${ev.title}`;
  openModal('modal-join-volunteer');
}

function submitEventVolunteer(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const eventId = document.getElementById('join-vol-event-id').value;
  const ev = db.events.find(x => x.id === eventId);
  if (!ev || ev.booked_slots >= ev.total_slots) return;

  ev.booked_slots += 1;
  db.event_volunteers.unshift({
    id: 'vol-' + Date.now(),
    event_id: eventId,
    full_name: fd.get('full_name'),
    phone: fd.get('phone'),
    address: fd.get('address'),
    cnic: fd.get('cnic'),
    email: fd.get('email'),
    created_at: new Date().toISOString()
  });

  persistDB();
  e.target.reset();
  closeModal('modal-join-volunteer');
  showToast(`Volunteer slot confirmed for ${ev.title}!`, 'success');
}

function openPastEventShowcase(eventId) {
  const ev = db.events.find(x => x.id === eventId);
  if (!ev) return;

  document.getElementById('past-modal-title').textContent = ev.title;
  document.getElementById('past-modal-meta').textContent = `📅 ${ev.event_date} • 📍 ${ev.location}`;
  document.getElementById('past-modal-units').textContent = ev.units_collected;
  document.getElementById('past-modal-vols').textContent = ev.volunteers_count;
  document.getElementById('past-modal-lives').textContent = ev.units_collected * 3;
  document.getElementById('past-modal-summary').textContent = ev.summary || 'Completed Kulb Foundation community blood donation drive.';

  const bd = ev.blood_breakdown_json || {};
  document.getElementById('past-modal-breakdown').innerHTML = BLOOD_GROUPS.map(bg => `
    <div class="p-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
      <div class="font-display font-extrabold text-xs text-crimson-700">${bg}</div>
      <div class="font-mono font-bold text-xs text-slate-900">${bd[bg] || 0}u</div>
    </div>
  `).join('');

  const photos = (ev.photos_json && ev.photos_json.length) ? ev.photos_json : [
    'https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=800&q=80'
  ];
  document.getElementById('past-modal-photos').innerHTML = photos.map(url => `
    <img src="${url.trim()}" alt="Event Photo" class="w-full h-44 object-cover rounded-xl border border-slate-200" />
  `).join('');

  openModal('modal-past-event-view');
}

function switchGuideTab(tab) {
  document.querySelectorAll('.guide-panel').forEach(p => p.classList.add('hidden'));
  document.getElementById(`guide-panel-${tab}`).classList.remove('hidden');

  document.querySelectorAll('.guide-tab-btn').forEach(b => {
    b.className = 'guide-tab-btn px-4 py-2 rounded-xl bg-white text-slate-700 border border-slate-200 text-xs font-bold hover:bg-slate-100 transition';
  });
  document.getElementById(`guide-tab-${tab}`).className = 'guide-tab-btn px-4 py-2 rounded-xl bg-crimson-700 text-white text-xs font-bold shadow-xs transition';
}

// =========================================================================
// 5. ADMIN AUTHENTICATION, SINGLE NAVBAR SWITCHING & HAMBURGER DRAWER
// =========================================================================
function handleAdminNavClick() {
  if (currentAdminSession) {
    navigateView('admin');
  } else {
    openAdminLoginModal();
  }
}

function openAdminLoginModal() {
  toggleAdminAuthMode('login');
  openModal('modal-admin-auth');
}

function toggleAdminAuthMode(mode) {
  const loginBox = document.getElementById('admin-login-box');
  const signupBox = document.getElementById('admin-signup-box');
  if (loginBox) loginBox.classList.toggle('hidden', mode !== 'login');
  if (signupBox) signupBox.classList.toggle('hidden', mode !== 'signup');
}

function handleAdminLogin(e) {
  e.preventDefault();
  const inputId = document.getElementById('login-admin-id').value.trim();
  const pass = document.getElementById('login-admin-pass').value;

  const matched = db.admins.find(a =>
    (a.admin_id_code === inputId || a.email.toLowerCase() === inputId.toLowerCase()) &&
    a.password_hash === pass
  );

  if (!matched) {
    showToast('Invalid Admin ID/Email or Password.', 'error');
    return;
  }
  if (matched.status === 'pending') {
    showToast('Your admin account is awaiting First Admin (236505) approval.', 'error');
    return;
  }
  if (matched.status === 'revoked') {
    showToast('Your admin access has been revoked by the First Admin.', 'error');
    return;
  }

  currentAdminSession = matched;
  dbUnlockedThisSession = false;
  closeModal('modal-admin-auth');
  document.getElementById('login-admin-pass').value = '';
  navigateView('admin');
  showToast(`Welcome back, ${matched.role === 'first_admin' ? 'First Admin' : matched.email}!`, 'success');
}

function handleSubAdminSignup(e) {
  e.preventDefault();
  const email = document.getElementById('signup-admin-email').value.trim();
  const pass = document.getElementById('signup-admin-pass').value;

  if (db.admins.some(a => a.email.toLowerCase() === email.toLowerCase())) {
    showToast('An admin request with this email already exists.', 'error');
    return;
  }

  db.admins.push({
    id: 'adm-' + Date.now(),
    admin_id_code: 'SUB-' + Math.floor(100 + Math.random() * 900),
    email,
    password_hash: pass,
    role: 'sub_admin',
    status: 'pending',
    created_at: new Date().toISOString()
  });
  persistDB();
  e.target.reset();
  toggleAdminAuthMode('login');
  showToast('Admin registration sent to First Admin (236505) for approval.', 'success');
}

function logoutAdmin() {
  currentAdminSession = null;
  dbUnlockedThisSession = false;
  navigateView('public');
  showToast('Signed out of Admin Portal.', 'info');
}

function navigateView(view) {
  const isAdmin = view === 'admin' && currentAdminSession;
  document.getElementById('view-public').classList.toggle('hidden', isAdmin);
  document.getElementById('view-admin').classList.toggle('hidden', !isAdmin);

  // Single Unified Navbar Adaptation (NO second navbar)
  document.getElementById('admin-hamburger-btn').classList.toggle('hidden', !isAdmin);
  document.getElementById('public-desktop-nav').classList.toggle('hidden', isAdmin);
  document.getElementById('public-desktop-nav').classList.toggle('lg:flex', !isAdmin);
  document.getElementById('mobile-public-menu-btn').classList.toggle('hidden', isAdmin);
  document.getElementById('navbar-donate-btn').classList.toggle('hidden', isAdmin);

  document.getElementById('admin-navbar-context').classList.toggle('hidden', !isAdmin);
  document.getElementById('admin-navbar-actions').classList.toggle('hidden', !isAdmin);
  document.getElementById('navbar-sub-subtitle').textContent = isAdmin ? 'Admin Command Portal' : 'Blood Donor Society & Registry';
  document.getElementById('navbar-admin-label').textContent = currentAdminSession ? (isAdmin ? 'Admin Active' : 'Admin Panel') : 'Admin Login';

  if (isAdmin) {
    const isFirst = currentAdminSession.role === 'first_admin';
    document.getElementById('drawer-role-badge').textContent = isFirst ? 'First Admin (236505)' : `Sub-Admin (${currentAdminSession.email})`;
    document.getElementById('header-admin-role-pill').textContent = isFirst ? 'FIRST ADMIN' : 'SUB-ADMIN';
    document.getElementById('subadmin-governance-banner').classList.toggle('hidden', isFirst);
    renderAdminDashboard();
  } else {
    toggleAdminDrawer(false);
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

let isAdminDrawerOpen = false;

function toggleAdminDrawer(forceState) {
  const drawer = document.getElementById('admin-drawer');
  const backdrop = document.getElementById('admin-drawer-backdrop');
  const adminView = document.getElementById('view-admin');
  const topNav = document.getElementById('main-top-navbar');
  const burgerBtn = document.getElementById('admin-hamburger-btn');
  if (!drawer) return;

  isAdminDrawerOpen = typeof forceState === 'boolean' ? forceState : !isAdminDrawerOpen;

  if (isAdminDrawerOpen) {
    if (backdrop) backdrop.classList.remove('hidden');
    drawer.classList.remove('-translate-x-full');
    if (window.innerWidth >= 1024) {
      if (adminView) adminView.classList.add('lg:pl-72');
      if (topNav) topNav.classList.add('lg:pl-72');
    }
    if (burgerBtn) {
      burgerBtn.classList.remove('bg-slate-900');
      burgerBtn.classList.add('bg-crimson-700');
    }
  } else {
    drawer.classList.add('-translate-x-full');
    if (backdrop) backdrop.classList.add('hidden');
    if (adminView) adminView.classList.remove('lg:pl-72');
    if (topNav) topNav.classList.remove('lg:pl-72');
    if (burgerBtn) {
      burgerBtn.classList.remove('bg-crimson-700');
      burgerBtn.classList.add('bg-slate-900');
    }
  }
}

const tabTitles = {
  overview: 'Dashboard Overview & Stats',
  appeals: 'Hospital, Foundation & NGO Blood Appeals',
  requests: 'Blood Requests (Update, Match & Delete)',
  completed_requests: 'Completed Blood Requests (Full Requester & Donor Records)',
  donors: 'Voluntary Donors (Update, Allow & Delete)',
  events: 'Blood Drives & Past Events',
  achievements: 'Achievements & Awards Showcase',
  affiliations: 'Affiliated Hospitals, Foundations & NGOs',
  team: 'Kulb Foundation Executive Team Management',
  governance: 'Admin Users & Sub-Admin Approvals',
  database: 'Database, Schema, Table CRUD & Backup'
};

function selectAdminTab(tab) {
  document.getElementById('admin-current-title').textContent = tabTitles[tab] || 'Admin Dashboard';
  document.querySelectorAll('.admin-panel').forEach(p => p.classList.add('hidden'));
  const targetPanel = document.getElementById(`admintab-${tab}`);
  if (targetPanel) targetPanel.classList.remove('hidden');

  document.querySelectorAll('.admin-nav-btn').forEach(btn => {
    const active = btn.dataset.admintab === tab;
    btn.className = active
      ? 'admin-nav-btn w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl font-display text-[12.5px] font-bold tracking-tight bg-crimson-700 text-white text-left shadow-sm transition'
      : 'admin-nav-btn w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl font-display text-[12.5px] font-semibold tracking-tight text-slate-300 hover:bg-slate-900 hover:text-white text-left transition';
  });

  renderAdminDashboard();
}

function requestDatabaseSectionAccess() {
  if (!currentAdminSession || currentAdminSession.role !== 'first_admin') {
    showToast('Access Denied: Only First Admin (236505) can access Database Controls.', 'error');
    return;
  }
  if (dbUnlockedThisSession) {
    selectAdminTab('database');
    return;
  }
  openModal('modal-db-password');
}

function verifyDatabasePassword(e) {
  e.preventDefault();
  const entered = document.getElementById('db-gate-password').value;
  const firstAdmin = db.admins.find(a => a.role === 'first_admin');
  if (firstAdmin && entered === firstAdmin.password_hash) {
    dbUnlockedThisSession = true;
    document.getElementById('db-gate-password').value = '';
    closeModal('modal-db-password');
    selectAdminTab('database');
    showToast('Database Manager unlocked.', 'success');
  } else {
    showToast('Incorrect First Admin password.', 'error');
  }
}

// =========================================================================
// 6. MAKER-CHECKER MUTATION HELPER
// =========================================================================
function executeOrQueueMutation(actionType, targetTable, recordId, summary, applyFn) {
  if (!currentAdminSession) return;
  if (currentAdminSession.role === 'first_admin') {
    applyFn();
    persistDB();
  } else {
    db.admin_change_requests.unshift({
      id: 'chg-' + Date.now(),
      sub_admin_email: currentAdminSession.email,
      action_type: actionType,
      target_table: targetTable,
      record_id: recordId || '',
      payload_json: { summary },
      status: 'pending',
      created_at: new Date().toISOString()
    });
    persistDB();
    showToast('Change submitted to First Admin (236505) for approval.', 'info');
  }
}

// =========================================================================
// 7. ADMIN WORKSPACE RENDERERS & CONTROLS
// =========================================================================
let adminStockChart = null;
let adminDonorsGroupChart = null;
let adminRequestsStatusChart = null;
let adminAppealsProgressChart = null;
let adminTeamUnitsChart = null;

function renderAdminDashboard() {
  const stock = getEventCalculatedStock();
  const totalUnits = Object.values(stock).reduce((a, b) => a + b, 0);
  const pendingSignups = db.admins.filter(a => a.status === 'pending').length;
  const pendingChanges = db.admin_change_requests.filter(c => c.status === 'pending').length;
  const totalApprovals = pendingSignups + pendingChanges;

  const completedReqs = db.blood_requests.filter(r => r.status === 'completed');
  const completedReqUnits = completedReqs.reduce((s, r) => s + Number(r.units_needed || 0), 0);
  const totalVerifiedDonorDonations = db.donors.reduce((s, d) => s + Number(d.donations_count || 0), 0);
  const totalSystemRecords = db.donors.length + db.blood_requests.length + db.blood_appeals.length + db.events.length + db.achievements.length + db.affiliations.length;

  document.getElementById('stat-event-units').textContent = totalUnits;
  document.getElementById('stat-active-appeals').textContent = db.blood_appeals.filter(a => a.status === 'active').length;
  document.getElementById('stat-total-donors').textContent = db.donors.length;
  document.getElementById('stat-blood-requests').textContent = db.blood_requests.length;
  if (document.getElementById('stat-completed-requests')) document.getElementById('stat-completed-requests').textContent = completedReqs.length;
  if (document.getElementById('stat-completed-units-sub')) document.getElementById('stat-completed-units-sub').textContent = `${completedReqUnits} Units • ${totalVerifiedDonorDonations} Donor Donations`;
  if (document.getElementById('stat-total-system-count')) document.getElementById('stat-total-system-count').textContent = totalSystemRecords;
  if (document.getElementById('stat-completed-fulfillments')) document.getElementById('stat-completed-fulfillments').textContent = `${totalVerifiedDonorDonations} Donations / ${completedReqs.length} Requests`;
  document.getElementById('stat-showcase-count').textContent = `${db.achievements.length} / ${db.affiliations.length}`;
  document.getElementById('stat-pending-approvals').textContent = totalApprovals;
  document.getElementById('drawer-pending-approvals-badge').textContent = totalApprovals;
  document.getElementById('drawer-appeals-badge').textContent = db.blood_appeals.length;
  document.getElementById('drawer-requests-badge').textContent = db.blood_requests.length;
  document.getElementById('drawer-achievements-badge').textContent = db.achievements.length;
  document.getElementById('drawer-affiliations-badge').textContent = db.affiliations.length;

  const urlInput = document.getElementById('db-sb-url');
  const keyInput = document.getElementById('db-sb-key');
  const connBadge = document.getElementById('db-conn-badge');
  if (urlInput && db.supabaseUrl && !urlInput.value) urlInput.value = db.supabaseUrl;
  if (keyInput && db.supabaseKey && !keyInput.value) keyInput.value = db.supabaseKey;
  if (connBadge) {
    if (db.supabaseUrl && db.supabaseKey) {
      connBadge.textContent = 'PERMANENTLY CONNECTED';
      connBadge.className = 'px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-mono text-[11px] font-bold';
    } else if (db.isConnected) {
      connBadge.textContent = 'LOCAL DB ACTIVE';
      connBadge.className = 'px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-mono text-[11px] font-bold';
    } else {
      connBadge.textContent = 'DISCONNECTED';
      connBadge.className = 'px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-mono text-[11px] font-bold';
    }
  }

  const usedMb = calculateStorageMB();
  const pct = Math.min(100, Math.round((usedMb / db.storageLimitMb) * 100));
  document.getElementById('overview-storage-text').textContent = `${usedMb} / ${db.storageLimitMb} MB`;
  document.getElementById('overview-storage-bar').style.width = `${Math.max(usedMb > 0 ? 2 : 0, pct)}%`;
  document.getElementById('db-storage-fraction').textContent = `${usedMb} / ${db.storageLimitMb} MB (${pct}%)`;
  document.getElementById('db-storage-meter-bar').style.width = `${Math.max(usedMb > 0 ? 2 : 0, pct)}%`;
  document.getElementById('db-storage-meter-bar').className = `h-full transition-all ${pct >= 80 ? 'bg-crimson-700' : 'bg-emerald-600'}`;

  if (pct >= 80) {
    document.getElementById('storage-warn-pct').textContent = `${pct}%`;
    document.getElementById('storage-warning-banner').classList.remove('hidden');
  } else {
    document.getElementById('storage-warning-banner').classList.add('hidden');
  }

  const ctx = document.getElementById('adminEventStockChart');
  if (ctx && typeof Chart !== 'undefined') {
    if (adminStockChart) adminStockChart.destroy();
    adminStockChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: BLOOD_GROUPS,
        datasets: [{
          label: 'Collected Units',
          data: BLOOD_GROUPS.map(bg => stock[bg]),
          backgroundColor: ['#BE123C', '#E11D48', '#9F1239', '#F43F5E', '#881337', '#FB7185', '#4C0519', '#FDA4AF'],
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, grid: { color: '#f1f5f9' } }, x: { grid: { display: false } } }
      }
    });
  }

  const donorsCtx = document.getElementById('adminDonorsGroupChart');
  if (donorsCtx && typeof Chart !== 'undefined') {
    if (adminDonorsGroupChart) adminDonorsGroupChart.destroy();
    const donorCounts = BLOOD_GROUPS.map(bg => db.donors.filter(d => d.blood_group === bg).length);
    const hasDonors = donorCounts.some(v => v > 0);
    adminDonorsGroupChart = new Chart(donorsCtx, {
      type: 'doughnut',
      data: {
        labels: BLOOD_GROUPS,
        datasets: [{
          data: hasDonors ? donorCounts : [1, 1, 1, 1, 1, 1, 1, 1],
          backgroundColor: ['#BE123C', '#0F172A', '#059669', '#D97706', '#2563EB', '#7C3AED', '#E11D48', '#475569'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { position: 'right', labels: { boxWidth: 11, font: { size: 11, weight: 'bold' } } },
          tooltip: {
            callbacks: {
              label: (c) => hasDonors ? ` ${c.label}: ${c.raw} Donors` : ` ${c.label}: 0 Donors`
            }
          }
        }
      }
    });
  }

  const reqCtx = document.getElementById('adminRequestsStatusChart');
  if (reqCtx && typeof Chart !== 'undefined') {
    if (adminRequestsStatusChart) adminRequestsStatusChart.destroy();
    const pendingReq = db.blood_requests.filter(r => r.status === 'pending').length;
    const approvedReq = db.blood_requests.filter(r => r.status === 'approved').length;
    const completedReq = db.blood_requests.filter(r => r.status === 'completed').length;
    const rejectedReq = db.blood_requests.filter(r => r.status === 'rejected').length;
    const hasReqs = (pendingReq + approvedReq + completedReq + rejectedReq) > 0;
    adminRequestsStatusChart = new Chart(reqCtx, {
      type: 'doughnut',
      data: {
        labels: ['Pending', 'Approved', 'Completed', 'Rejected'],
        datasets: [{
          data: hasReqs ? [pendingReq, approvedReq, completedReq, rejectedReq] : [1, 1, 1, 0],
          backgroundColor: ['#F59E0B', '#2563EB', '#10B981', '#EF4444'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '58%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11, weight: 'bold' } } }
        }
      }
    });
  }

  const appCtx = document.getElementById('adminAppealsProgressChart');
  if (appCtx && typeof Chart !== 'undefined') {
    if (adminAppealsProgressChart) adminAppealsProgressChart.destroy();
    const appealsSlice = db.blood_appeals.slice(0, 5);
    const labels = appealsSlice.length ? appealsSlice.map(a => (a.organization_name || a.title || 'Appeal').slice(0, 14)) : ['No Active Appeals'];
    const reqUnits = appealsSlice.length ? appealsSlice.map(a => Number(a.required_units || 0)) : [0];
    const donUnits = appealsSlice.length ? appealsSlice.map(a => Number(a.donated_units || 0)) : [0];
    adminAppealsProgressChart = new Chart(appCtx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Required Units', data: reqUnits, backgroundColor: '#0F172A', borderRadius: 6 },
          { label: 'Donated Units', data: donUnits, backgroundColor: '#BE123C', borderRadius: 6 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } },
        scales: { y: { beginAtZero: true, grid: { color: '#f1f5f9' } }, x: { grid: { display: false } } }
      }
    });
  }

  const teamCtx = document.getElementById('adminTeamUnitsChart');
  if (teamCtx && typeof Chart !== 'undefined') {
    if (adminTeamUnitsChart) adminTeamUnitsChart.destroy();
    const teamList = [...(db.team_members || [])].sort((a, b) => Number(a.display_order || 99) - Number(b.display_order || 99));
    adminTeamUnitsChart = new Chart(teamCtx, {
      type: 'bar',
      data: {
        labels: teamList.map(m => (m.full_name || '').split(' ').slice(0, 2).join(' ')),
        datasets: [{
          label: 'Self Donated Units',
          data: teamList.map(m => Number(m.self_units_donated || 0)),
          backgroundColor: ['#BE123C', '#0F172A', '#D97706', '#059669'],
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true, grid: { color: '#f1f5f9' } }, y: { grid: { display: false } } }
      }
    });
  }

  renderAdminAppealsTable();
  renderAdminDonorsTable();
  renderAdminRequestsTable();
  renderCompletedRequestsTable();
  renderTopUsersAnalyticsCharts();
  renderAdminEventsCards();
  renderAdminAchievementsTable();
  renderAdminAffiliationsTable();
  renderAdminTeamTable();
  renderAdminGovernanceTables();
  if (!document.getElementById('admintab-database').classList.contains('hidden')) {
    renderDatabaseTableInspector();
  }
}

// Separate Hospital / Foundation / NGO Appeals Admin
function openCreateAppealModal() {
  openModal('modal-create-appeal');
}

function handleAdminCreateAppeal(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const reqUnits = Number(fd.get('required_units'));
  const newAppeal = {
    id: 'apl-' + Date.now(),
    organization_type: fd.get('organization_type') || 'Hospital',
    patient_name: fd.get('patient_name'),
    hospital: fd.get('hospital'),
    blood_group: fd.get('blood_group'),
    required_units: reqUnits,
    donated_units: 0,
    remaining_units: reqUnits,
    urgency: fd.get('urgency'),
    contact_person: fd.get('contact_person'),
    status: 'active',
    show_on_public: true,
    share_enabled: true,
    created_at: new Date().toISOString()
  };

  executeOrQueueMutation('CREATE', 'blood_appeals', newAppeal.id, `Add ${newAppeal.organization_type} Appeal: ${newAppeal.patient_name}`, () => {
    db.blood_appeals.unshift(newAppeal);
    showToast(`${newAppeal.organization_type} Blood Appeal published!`, 'success');
  });

  e.target.reset();
  closeModal('modal-create-appeal');
}

function renderAdminAppealsTable() {
  const tbody = document.getElementById('admin-appeals-tbody');
  if (!db.blood_appeals.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="px-4 py-6 text-center text-slate-400">No Hospital, Foundation, or NGO appeals added yet. Click <strong>+ Add Hospital / NGO Appeal</strong> to publish one.</td></tr>`;
    return;
  }

  tbody.innerHTML = db.blood_appeals.map(a => `
    <tr>
      <td class="px-4 py-3">
        <div class="font-bold text-slate-900">${a.patient_name}</div>
        <div class="text-slate-500">${a.hospital}</div>
      </td>
      <td class="px-4 py-3">
        <span class="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold">${a.organization_type || 'Hospital'}</span>
      </td>
      <td class="px-4 py-3 font-mono font-extrabold text-crimson-700">${a.blood_group}</td>
      <td class="px-4 py-3 font-mono">
        <span class="font-bold">${a.required_units}</span> /
        <span class="text-emerald-700 font-bold">${a.donated_units}</span> /
        <span class="text-crimson-700 font-bold">${a.remaining_units}</span>
        ${a.status === 'active' ? `<button onclick="incrementAppealDonated('${a.id}')" class="ml-1.5 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">+1 Unit</button>` : ''}
      </td>
      <td class="px-4 py-3">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${a.status === 'active' ? 'bg-crimson-50 text-crimson-700' : 'bg-emerald-50 text-emerald-700'}">
          ${a.status === 'active' ? 'Active' : 'History'}
        </span>
      </td>
      <td class="px-4 py-3">
        <button onclick="toggleAppealPublic('${a.id}')" class="px-2.5 py-1 rounded-lg font-bold ${a.show_on_public ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}">
          ${a.show_on_public ? 'Allowed' : 'Blocked'}
        </button>
      </td>
      <td class="px-4 py-3">
        <button onclick="toggleAppealShare('${a.id}')" class="px-2.5 py-1 rounded-lg font-bold ${a.share_enabled ? 'bg-blue-50 text-blue-700' : 'bg-slate-200 text-slate-600'}">
          ${a.share_enabled ? 'Share On' : 'Blocked'}
        </button>
      </td>
      <td class="px-4 py-3 text-right space-x-1.5">
        ${a.status === 'active' ? `<button onclick="markAppealCompleted('${a.id}')" class="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold">Move to History</button>` : ''}
        <button onclick="deleteAppealRecord('${a.id}')" class="text-crimson-700 font-bold hover:underline">Delete</button>
      </td>
    </tr>
  `).join('');
}

function incrementAppealDonated(id) {
  const a = db.blood_appeals.find(x => x.id === id);
  if (!a) return;
  executeOrQueueMutation('UPDATE', 'blood_appeals', id, `Increment donated unit for ${a.patient_name}`, () => {
    a.donated_units = Math.min(a.required_units, a.donated_units + 1);
    a.remaining_units = Math.max(0, a.required_units - a.donated_units);
    if (a.remaining_units === 0) a.status = 'completed';
  });
}

function toggleAppealPublic(id) {
  const a = db.blood_appeals.find(x => x.id === id);
  if (!a) return;
  executeOrQueueMutation('TOGGLE', 'blood_appeals', id, `Toggle public visibility for ${a.patient_name}`, () => {
    a.show_on_public = !a.show_on_public;
  });
}

function toggleAppealShare(id) {
  const a = db.blood_appeals.find(x => x.id === id);
  if (!a) return;
  executeOrQueueMutation('TOGGLE', 'blood_appeals', id, `Toggle share option for ${a.patient_name}`, () => {
    a.share_enabled = !a.share_enabled;
  });
}

function markAppealCompleted(id) {
  const a = db.blood_appeals.find(x => x.id === id);
  if (!a) return;
  executeOrQueueMutation('COMPLETE', 'blood_appeals', id, `Move ${a.patient_name} to History Appeals`, () => {
    a.status = 'completed';
    a.donated_units = a.required_units;
    a.remaining_units = 0;
  });
}

function deleteAppealRecord(id) {
  executeOrQueueMutation('DELETE', 'blood_appeals', id, `Delete appeal ${id}`, () => {
    db.blood_appeals = db.blood_appeals.filter(x => x.id !== id);
  });
}

// Donors Admin (MODERN ENTERPRISE TABLE WITH SEARCH, FILTER, UPDATE, ALLOW/BLOCK & REMOVE)
function renderAdminDonorsTable() {
  const tbody = document.getElementById('admin-donors-tbody');
  if (!tbody) return;

  const q = (document.getElementById('admin-donor-search')?.value || '').trim().toLowerCase();
  const bgFilter = document.getElementById('admin-donor-group-filter')?.value || 'all';

  const filtered = db.donors.filter(d => {
    const matchesGroup = bgFilter === 'all' || d.blood_group === bgFilter;
    const matchesQuery = !q ||
      (d.full_name || '').toLowerCase().includes(q) ||
      (d.cnic || '').toLowerCase().includes(q) ||
      (d.area || '').toLowerCase().includes(q) ||
      (d.phone || '').toLowerCase().includes(q);
    return matchesGroup && matchesQuery;
  });

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-10 text-center text-xs text-slate-400">No voluntary donors match the current view. Click <strong>+ Register Donor</strong> to add a verified donor.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(d => {
    const elig = getDonorDonationEligibility(d);
    const initials = (d.full_name || 'DN')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(s => s[0].toUpperCase())
      .join('');

    return `
      <tr class="align-middle hover:bg-rose-50/25 transition">
        <td class="px-5 py-4 align-middle">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-slate-900 text-white font-display font-extrabold text-xs flex items-center justify-center shrink-0">
              ${initials}
            </div>
            <div class="min-w-0">
              <div class="font-bold text-slate-900 text-xs leading-snug">${d.full_name}</div>
              <div class="font-mono text-[11px] text-slate-500 mt-0.5">CNIC: ${d.cnic}</div>
            </div>
          </div>
        </td>
        <td class="px-5 py-4 align-middle">
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-crimson-50 text-crimson-700 border border-crimson-200 font-mono font-extrabold text-xs">
              ${d.blood_group}
            </span>
            <span class="text-[11px] text-slate-600 font-mono font-semibold">${d.donations_count || 0} Donations</span>
          </div>
          <div class="text-[11px] text-slate-500 mt-1">Last Donation: <strong class="font-mono text-slate-700">${elig.lastDateFormatted}</strong></div>
        </td>
        <td class="px-5 py-4 align-middle">
          <div class="font-semibold text-slate-800 text-xs">${d.area}</div>
          <span class="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${elig.badgeClass}">
            <span class="w-1.5 h-1.5 rounded-full ${elig.dotClass}"></span>
            ${elig.label}
          </span>
        </td>
        <td class="px-5 py-4 align-middle">
          <div class="font-mono text-xs font-semibold text-slate-800">${d.phone}</div>
          <div class="text-[11px] text-slate-500 mt-0.5">${d.email}</div>
        </td>
        <td class="px-5 py-4 align-middle">
          <button onclick="toggleDonorPublic('${d.id}')" class="px-3 py-1.5 rounded-xl text-[11px] font-bold transition border ${d.show_on_public ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'}">
            ${d.show_on_public ? '✓ Allowed on Site' : '✕ Blocked'}
          </button>
        </td>
        <td class="px-5 py-4 text-right align-middle whitespace-nowrap">
          <div class="inline-flex items-center justify-end gap-2">
            <button onclick="openEditDonorModal('${d.id}')" class="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-700 text-white text-[11px] font-bold transition shadow-2xs">
              Edit
            </button>
            <button onclick="deleteDonorRecord('${d.id}')" class="px-3 py-1.5 rounded-xl bg-crimson-50 hover:bg-crimson-700 text-crimson-700 hover:text-white border border-crimson-200/70 text-[11px] font-bold transition">
              Remove
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openEditDonorModal(id) {
  const d = db.donors.find(x => x.id === id);
  if (!d) return;
  document.getElementById('edit-donor-id').value = d.id;
  document.getElementById('edit-donor-name').value = d.full_name;
  document.getElementById('edit-donor-group').value = d.blood_group;
  document.getElementById('edit-donor-phone').value = d.phone;
  document.getElementById('edit-donor-cnic').value = d.cnic;
  document.getElementById('edit-donor-email').value = d.email;
  document.getElementById('edit-donor-area').value = d.area;
  if (document.getElementById('edit-donor-last-date')) {
    document.getElementById('edit-donor-last-date').value = d.last_donation_date ? String(d.last_donation_date).slice(0, 10) : '';
  }
  document.getElementById('edit-donor-count').value = d.donations_count || 0;
  openModal('modal-edit-donor');
}

function handleAdminUpdateDonor(e) {
  e.preventDefault();
  const id = document.getElementById('edit-donor-id').value;
  const d = db.donors.find(x => x.id === id);
  if (!d) return;

  const lastDate = (document.getElementById('edit-donor-last-date')?.value || '').trim() || null;
  const elig = getDonorDonationEligibility({ last_donation_date: lastDate });

  const updated = {
    full_name: document.getElementById('edit-donor-name').value.trim(),
    blood_group: document.getElementById('edit-donor-group').value,
    phone: document.getElementById('edit-donor-phone').value.trim(),
    cnic: document.getElementById('edit-donor-cnic').value.trim(),
    email: document.getElementById('edit-donor-email').value.trim(),
    area: document.getElementById('edit-donor-area').value,
    last_donation_date: lastDate,
    status: elig.statusKey,
    donations_count: Number(document.getElementById('edit-donor-count').value || 0)
  };

  executeOrQueueMutation('UPDATE', 'donors', id, `Update donor: ${updated.full_name}`, () => {
    Object.assign(d, updated);
    showToast(`Donor ${d.full_name} updated (${elig.label})!`, 'success');
  });

  closeModal('modal-edit-donor');
}

function toggleDonorPublic(id) {
  const d = db.donors.find(x => x.id === id);
  if (!d) return;
  executeOrQueueMutation('TOGGLE', 'donors', id, `Toggle donor visibility: ${d.full_name}`, () => {
    d.show_on_public = !d.show_on_public;
  });
}

function deleteDonorRecord(id) {
  executeOrQueueMutation('DELETE', 'donors', id, `Delete donor ${id}`, () => {
    db.donors = db.donors.filter(x => x.id !== id);
    deleteRemoteRowFromSupabase('donors', id);
    showToast('Donor record removed from database.', 'info');
  });
}

// Blood Requests Admin (MODERN ENTERPRISE TABLE WITH SEARCH, FILTER, MATCHING & ACTIONS)
function renderAdminRequestsTable() {
  const filterVal = document.getElementById('admin-req-type-filter')?.value || 'all';
  const q = (document.getElementById('admin-req-search')?.value || '').trim().toLowerCase();

  const list = db.blood_requests.filter(r => {
    const src = r.request_source || (r.donor_id ? 'donor_specific' : 'individual');
    const matchesSource = filterVal === 'all' || src === filterVal;
    const matchesQuery = !q ||
      (r.request_number || '').toLowerCase().includes(q) ||
      (r.requester_name || '').toLowerCase().includes(q) ||
      (r.requester_area || '').toLowerCase().includes(q) ||
      (r.patient_name || '').toLowerCase().includes(q) ||
      (r.hospital || '').toLowerCase().includes(q) ||
      (r.blood_group || '').toLowerCase().includes(q);
    return matchesSource && matchesQuery;
  });

  const tbody = document.getElementById('admin-requests-tbody');
  if (!tbody) return;
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-10 text-center text-xs text-slate-400">No blood requests match your filter. Requests submitted individually or via <strong>Request This Donor</strong> appear here automatically.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(r => {
    const src = r.request_source || (r.donor_id ? 'donor_specific' : 'individual');
    const assignedIds = Array.isArray(r.assigned_donor_ids) && r.assigned_donor_ids.length
      ? r.assigned_donor_ids
      : (r.donor_id ? [r.donor_id] : []);
    const assignedDonors = assignedIds.map(id => db.donors.find(d => d.id === id)).filter(Boolean);

    const statusBadge = r.status === 'completed'
      ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-emerald-600 text-white whitespace-nowrap">✓ Completed</span>`
      : r.admin_allowed
        ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">✓ Approved</span>`
        : `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">⏳ Pending</span>`;

    const urgencyBadge = r.urgency === 'Critical'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : r.urgency === 'High'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-slate-100 text-slate-700 border-slate-200';

    return `
      <tr class="align-top hover:bg-rose-50/30 transition">
        <td class="px-4 py-4 align-top">
          <div class="font-mono font-extrabold text-slate-900 text-xs break-words">${r.request_number}</div>
          <span class="inline-block mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${src === 'donor_specific' ? 'bg-crimson-50 text-crimson-700 border border-crimson-200' : 'bg-slate-100 text-slate-700 border border-slate-200'}">
            ${src === 'donor_specific' ? 'Targeted Donor' : 'General Request'}
          </span>
        </td>
        <td class="px-4 py-4 align-top break-words">
          <div class="font-bold text-slate-900 text-xs leading-snug">Patient: ${r.patient_name}</div>
          <div class="text-[11px] text-slate-600 mt-1 leading-snug">Requester: <span class="font-semibold text-slate-800">${r.requester_name}</span></div>
          <div class="font-mono text-[11px] text-slate-600 mt-0.5">📞 ${r.phone}</div>
          <div class="text-[11px] text-slate-600 mt-0.5">📍 Area: <span class="font-semibold text-slate-800">${r.requester_area || 'Gujranwala'}</span></div>
          ${r.notes ? `<div class="text-[11px] text-slate-400 mt-1 italic">Note: ${r.notes}</div>` : ''}
        </td>
        <td class="px-4 py-4 align-top break-words">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="px-2 py-0.5 rounded-md bg-crimson-50 text-crimson-700 border border-crimson-200 font-mono font-extrabold text-xs">${r.blood_group}</span>
            <span class="font-mono font-bold text-slate-800 text-xs">${r.units_needed} Unit(s)</span>
            <span class="px-2 py-0.5 rounded-md border text-[10px] font-bold ${urgencyBadge}">${r.urgency}</span>
          </div>
          <div class="text-[11px] font-medium text-slate-700 mt-1.5 leading-snug">🏥 ${r.hospital}</div>
        </td>
        <td class="px-4 py-4 align-top">
          ${assignedDonors.length
            ? `<div class="flex flex-col gap-1.5">
                ${assignedDonors.map(d => `<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-crimson-50 text-crimson-800 border border-crimson-200 font-bold text-[10px] leading-tight break-words">🩸 ${d.full_name} (${d.blood_group})</span>`).join('')}
               </div>`
            : `<span class="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-400 text-[11px] font-medium">Unassigned</span>`}
        </td>
        <td class="px-4 py-4 align-top">${statusBadge}</td>
        <td class="px-4 py-4 text-right align-top">
          <div class="flex flex-col items-end gap-1.5">
            ${r.status === 'completed'
              ? `<button type="button" disabled title="Inactive: Blood request is completed" class="w-full max-w-[145px] px-3 py-1.5 rounded-xl bg-slate-200 text-slate-400 border border-slate-300 text-[11px] font-bold cursor-not-allowed opacity-75 text-center">
                  Match &amp; Visibility
                </button>`
              : `<button onclick="openRequestVisibilityModal('${r.id}')" class="w-full max-w-[145px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-crimson-700 text-white text-[11px] font-bold transition shadow-2xs text-center">
                  Match &amp; Visibility
                </button>`}
            <div class="inline-flex items-center justify-end gap-1.5">
              <button onclick="openEditRequestModal('${r.id}')" class="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200/80 text-[11px] font-bold transition">
                Edit
              </button>
              <button onclick="deleteBloodRequestRecord('${r.id}')" class="px-2.5 py-1 rounded-lg bg-crimson-50 hover:bg-crimson-700 text-crimson-700 hover:text-white border border-crimson-200/80 text-[11px] font-bold transition">
                Remove
              </button>
            </div>
            ${r.status !== 'completed' ? `
              <button onclick="markRequestCompletedByAdmin('${r.id}')" class="w-full max-w-[145px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition text-center">
                ✓ Mark Completed
              </button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openEditRequestModal(reqId) {
  const r = db.blood_requests.find(x => x.id === reqId);
  if (!r) return;
  document.getElementById('edit-req-id').value = r.id;
  document.getElementById('edit-req-requester').value = r.requester_name;
  document.getElementById('edit-req-patient').value = r.patient_name;
  document.getElementById('edit-req-group').value = r.blood_group;
  document.getElementById('edit-req-units').value = r.units_needed;
  document.getElementById('edit-req-urgency').value = r.urgency || 'Critical';
  document.getElementById('edit-req-hospital').value = r.hospital;
  if (document.getElementById('edit-req-area')) document.getElementById('edit-req-area').value = r.requester_area || '';
  document.getElementById('edit-req-phone').value = r.phone;
  document.getElementById('edit-req-notes').value = r.notes || '';
  openModal('modal-edit-request');
}

function handleAdminUpdateRequest(e) {
  e.preventDefault();
  const id = document.getElementById('edit-req-id').value;
  const r = db.blood_requests.find(x => x.id === id);
  if (!r) return;

  const updated = {
    requester_name: document.getElementById('edit-req-requester').value.trim(),
    patient_name: document.getElementById('edit-req-patient').value.trim(),
    blood_group: document.getElementById('edit-req-group').value,
    units_needed: Number(document.getElementById('edit-req-units').value || 1),
    urgency: document.getElementById('edit-req-urgency').value,
    hospital: document.getElementById('edit-req-hospital').value.trim(),
    requester_area: (document.getElementById('edit-req-area')?.value || '').trim(),
    phone: document.getElementById('edit-req-phone').value.trim(),
    notes: document.getElementById('edit-req-notes').value.trim()
  };

  executeOrQueueMutation('UPDATE', 'blood_requests', id, `Update request ${r.request_number}`, () => {
    Object.assign(r, updated);
    showToast(`Blood request ${r.request_number} updated!`, 'success');
  });

  closeModal('modal-edit-request');
}

function deleteBloodRequestRecord(reqId) {
  const r = db.blood_requests.find(x => x.id === reqId);
  executeOrQueueMutation('DELETE', 'blood_requests', reqId, `Delete request ${r ? r.request_number : reqId}`, () => {
    db.blood_requests = db.blood_requests.filter(x => x.id !== reqId); deleteRemoteRowFromSupabase('blood_requests', reqId);
    showToast('Blood request deleted from database.', 'info');
  });
}

function openRequestVisibilityModal(reqId) {
  const r = db.blood_requests.find(x => x.id === reqId);
  if (!r) return;
  if (r.status === 'completed') {
    showToast(`Request ${r.request_number} is already completed. Match & Visibility is inactive.`, 'info');
    return;
  }
  const vf = r.visible_fields_json || {
    donorName: true,
    donorArea: true,
    donorPhone: true,
    donorEmail: false,
    donorCnic: false,
    hospital: true
  };

  document.getElementById('vis-request-id').value = r.id;
  document.getElementById('vis-modal-req-id').textContent = `${r.request_number} • ${r.request_source === 'donor_specific' ? 'Requested via Verified Voluntary Donor Card' : 'Individual Blood Request'}`;
  document.getElementById('vis-request-summary-box').innerHTML = `
    <div class="flex flex-wrap justify-between gap-2">
      <span><strong>Requester:</strong> ${r.requester_name} (<span class="font-mono">${r.phone}</span>) • Area: <strong>${r.requester_area || 'Gujranwala'}</strong></span>
      <span><strong>Patient:</strong> ${r.patient_name}</span>
      <span><strong>Blood Needed:</strong> <span class="font-mono font-bold text-crimson-700">${r.blood_group} (${r.units_needed} Units)</span></span>
      <span><strong>Hospital:</strong> ${r.hospital}</span>
    </div>
  `;

  document.getElementById('vis-admin-allowed').checked = !!r.admin_allowed;
  document.getElementById('vis-request-status').value = r.status || (r.admin_allowed ? 'approved' : 'pending');

  document.getElementById('vis-f-donor-name').checked = !!vf.donorName;
  document.getElementById('vis-f-donor-area').checked = !!vf.donorArea;
  document.getElementById('vis-f-donor-phone').checked = !!vf.donorPhone;
  document.getElementById('vis-f-donor-email').checked = !!vf.donorEmail;
  document.getElementById('vis-f-donor-cnic').checked = !!vf.donorCnic;
  document.getElementById('vis-f-hospital').checked = !!vf.hospital;
  document.getElementById('vis-admin-notes').value = r.admin_notes || '';

  const assignedIds = Array.isArray(r.assigned_donor_ids) && r.assigned_donor_ids.length
    ? r.assigned_donor_ids
    : (r.donor_id ? [r.donor_id] : []);

  const rankedDonors = scoreAndRankDonorsForRequest(r);
  const chipToneMap = {
    emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    blue:    'bg-sky-100 text-sky-800 border-sky-200',
    amber:   'bg-amber-100 text-amber-900 border-amber-300',
    purple:  'bg-purple-100 text-purple-800 border-purple-200',
    slate:   'bg-slate-100 text-slate-700 border-slate-200'
  };

  const donorsListEl = document.getElementById('vis-matched-donors-list');
  donorsListEl.innerHTML = rankedDonors.length ? rankedDonors.map((item, idx) => {
    const { donor: d, elig, similarities, matchCount } = item;
    const isChecked = assignedIds.includes(d.id);
    const isLocked = elig.underOneMonth && !isChecked;

    return `
      <label class="flex items-start justify-between gap-3 p-3 rounded-xl border transition ${
        isLocked
          ? 'bg-rose-50/50 border-rose-200 opacity-85 cursor-not-allowed'
          : isChecked
            ? 'bg-crimson-50/50 border-crimson-500 cursor-pointer shadow-2xs'
            : 'bg-white border-slate-200 hover:border-crimson-300 cursor-pointer'
      }">
        <div class="flex items-start gap-2.5 min-w-0">
          <input
            type="checkbox"
            name="assigned_donor_checkbox"
            value="${d.id}"
            ${isChecked ? 'checked' : ''}
            ${isLocked ? 'disabled' : ''}
            onchange="updateSelectedDonorCountBadge()"
            class="mt-1 accent-crimson-700 shrink-0"
          />
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold">#${idx + 1}</span>
              <span class="font-bold text-slate-900 text-xs">${d.full_name}</span>
              <span class="px-2 py-0.5 rounded bg-crimson-50 text-crimson-700 border border-crimson-200 font-mono font-extrabold text-[11px]">${d.blood_group}</span>
              <span class="px-2 py-0.5 rounded-full border text-[10px] font-bold ${elig.badgeClass}">
                ${elig.label}
              </span>
              <span class="px-2 py-0.5 rounded-full bg-crimson-700 text-white font-mono text-[10px] font-bold">${matchCount} Match${matchCount > 1 ? 'es' : ''}</span>
              <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-300 text-[10px] font-bold">${item.sequenceLabel}</span>
            </div>

            ${similarities.length ? `
              <div class="flex flex-wrap items-center gap-1 pt-0.5">
                ${similarities.map(s => `
                  <span class="px-2 py-0.5 rounded-md border text-[10px] font-bold ${chipToneMap[s.tone] || chipToneMap.slate}">
                    ✓ ${s.label}
                  </span>
                `).join('')}
              </div>
            ` : ''}

            <div class="text-[11px] text-slate-600">
              📍 <strong>${d.area}</strong> • 🩸 <strong>${d.donations_count || 0}</strong> Donations • Last Donation: <strong class="font-mono">${elig.lastDateFormatted}</strong>
              ${elig.daysSince !== null ? `<span class="text-slate-500">(${elig.daysSince}d ago)</span>` : ''}
            </div>
            <div class="text-[11px] text-slate-500 font-mono truncate">📞 ${d.phone} • ✉️ ${d.email}</div>
          </div>
        </div>

        <div class="text-right shrink-0">
          ${isLocked
            ? `<span class="inline-block px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold uppercase">Blocked (&lt; 1 Mo)</span>`
            : isChecked
              ? `<span class="inline-block px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">✓ Assigned</span>`
              : elig.underTwoMonths
                ? `<span class="inline-block px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">Admin Override</span>`
                : `<span class="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[10px] font-bold">Select</span>`}
        </div>
      </label>
    `;
  }).join('') : `<div class="p-4 bg-rose-50/70 rounded-xl border border-rose-200 text-rose-900 text-center text-xs">No <strong>Exact</strong> or <strong>Compatible</strong> blood group donors (${(DONOR_COMPATIBILITY_MAP[r.blood_group] || [r.blood_group]).join(', ')}) are currently registered for <strong>${r.blood_group}</strong>.</div>`;

  updateSelectedDonorCountBadge();
  openModal('modal-request-visibility');
}

function updateSelectedDonorCountBadge() {
  const checked = document.querySelectorAll('input[name="assigned_donor_checkbox"]:checked').length;
  const badge = document.getElementById('vis-matched-count-badge');
  if (badge) badge.textContent = `${checked} Selected`;
}

function saveRequestVisibilitySettings(e) {
  e.preventDefault();
  const id = document.getElementById('vis-request-id').value;
  const r = db.blood_requests.find(x => x.id === id);
  if (!r) return;
  if (r.status === 'completed') {
    showToast(`Request ${r.request_number} is completed and locked.`, 'error');
    closeModal('modal-request-visibility');
    return;
  }

  const allowed = document.getElementById('vis-admin-allowed').checked;
  const chosenStatus = document.getElementById('vis-request-status').value;
  const rawSelected = Array.from(document.querySelectorAll('input[name="assigned_donor_checkbox"]:checked')).map(cb => cb.value);

  // Enforce < 1 month restriction (cannot be assigned even by Admin)
  const blockedUnder1Mo = [];
  const selectedDonors = rawSelected.filter(dId => {
    const donor = db.donors.find(d => d.id === dId);
    if (!donor) return false;
    const elig = getDonorDonationEligibility(donor);
    if (elig.underOneMonth) {
      blockedUnder1Mo.push(donor.full_name);
      return false;
    }
    return true;
  });

  if (blockedUnder1Mo.length) {
    showToast(`Blocked ${blockedUnder1Mo.join(', ')}: donated under 1 month ago.`, 'error');
  }

  const fields = {
    donorName: document.getElementById('vis-f-donor-name').checked,
    donorArea: document.getElementById('vis-f-donor-area').checked,
    donorPhone: document.getElementById('vis-f-donor-phone').checked,
    donorEmail: document.getElementById('vis-f-donor-email').checked,
    donorCnic: document.getElementById('vis-f-donor-cnic').checked,
    hospital: document.getElementById('vis-f-hospital').checked
  };
  const notes = document.getElementById('vis-admin-notes').value;

  executeOrQueueMutation('APPROVE_REQUEST', 'blood_requests', id, `Configure matched donors & visibility for ${r.request_number}`, () => {
    r.admin_allowed = allowed;
    r.status = chosenStatus === 'pending' && allowed ? 'approved' : chosenStatus;
    r.assigned_donor_ids = selectedDonors;
    r.donor_id = selectedDonors[0] || null;
    r.visible_fields_json = fields;
    r.admin_notes = notes;
    if (r.status === 'completed' && !r.completed_at) {
      r.completed_by = 'Marked Completed by Admin';
      r.completed_at = new Date().toISOString();
    }
    showToast(`Saved ${selectedDonors.length} donor(s) & field visibility for ${r.request_number}`, 'success');
  });

  closeModal('modal-request-visibility');
}

function markRequestCompletedByAdmin(reqId) {
  const r = db.blood_requests.find(x => x.id === reqId);
  if (!r) return;
  const todayStr = new Date().toISOString().slice(0, 10);
  executeOrQueueMutation('COMPLETE_REQUEST', 'blood_requests', reqId, `Mark request ${r.request_number} completed`, () => {
    r.status = 'completed';
    r.completed_by = 'Marked Completed by Admin';
    r.completed_at = new Date().toISOString();
    const assignedIds = Array.isArray(r.assigned_donor_ids) && r.assigned_donor_ids.length
      ? r.assigned_donor_ids
      : (r.donor_id ? [r.donor_id] : []);
    assignedIds.forEach(dId => {
      const donor = db.donors.find(d => d.id === dId);
      if (donor) {
        donor.donations_count = (donor.donations_count || 0) + 1;
        donor.last_donation_date = todayStr;
        donor.status = 'time_bound';
      }
    });
    showToast(`Request ${r.request_number} marked Completed & donor last donation date updated!`, 'success');
  });
}

// Events & Past Events Admin
function openCreateEventModal() {
  openModal('modal-create-event');
}

function handleAdminCreateEvent(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const newEv = {
    id: 'evt-' + Date.now(),
    title: fd.get('title'),
    location: fd.get('location'),
    event_date: fd.get('event_date'),
    time_slot: fd.get('time_slot'),
    total_slots: Number(fd.get('total_slots')),
    booked_slots: 0,
    status: 'upcoming',
    show_on_public: true,
    summary: '',
    units_collected: 0,
    volunteers_count: 0,
    blood_breakdown_json: {},
    photos_json: []
  };

  executeOrQueueMutation('CREATE', 'events', newEv.id, `Schedule Blood Drive: ${newEv.title}`, () => {
    db.events.unshift(newEv);
    showToast('Upcoming blood drive scheduled!', 'success');
  });

  e.target.reset();
  closeModal('modal-create-event');
}

function renderAdminEventsCards() {
  const container = document.getElementById('admin-events-cards');
  if (!db.events.length) {
    container.innerHTML = `<div class="col-span-full p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">No blood drives scheduled yet. Click <strong>+ Create Blood Drive</strong> to schedule an event.</div>`;
    return;
  }

  container.innerHTML = db.events.map(ev => {
    const vols = db.event_volunteers.filter(v => v.event_id === ev.id);
    return `
      <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
        <div>
          <div class="flex items-center justify-between">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${ev.status === 'upcoming' ? 'bg-crimson-50 text-crimson-700' : 'bg-emerald-50 text-emerald-700'}">
              ${ev.status === 'upcoming' ? 'Upcoming Drive' : 'Past / Completed'}
            </span>
            <button onclick="toggleEventPublic('${ev.id}')" class="px-2 py-0.5 rounded text-[11px] font-bold ${ev.show_on_public ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}">
              ${ev.show_on_public ? 'Public: Allowed' : 'Public: Blocked'}
            </button>
          </div>
          <h4 class="font-display font-bold text-sm text-slate-900 mt-1.5">${ev.title}</h4>
          <p class="text-xs text-slate-500">📅 ${ev.event_date} • 📍 ${ev.location}</p>
          <p class="text-xs font-mono font-bold text-slate-700 mt-1">
            Slots: ${ev.booked_slots}/${ev.total_slots} • Registered Volunteers: ${vols.length}
            ${ev.status === 'completed' ? ` • Collected: ${ev.units_collected} Units` : ''}
          </p>
        </div>

        <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-200/80 text-xs">
          <button onclick="viewEventVolunteers('${ev.id}')" class="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-800 font-bold hover:bg-slate-100">
            View Volunteers (${vols.length})
          </button>
          ${ev.status === 'upcoming'
            ? `<button onclick="openCompleteEventModal('${ev.id}')" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700">✓ Mark Done</button>`
            : ''}
          <button onclick="deleteEventRecord('${ev.id}')" class="px-3 py-1.5 rounded-xl bg-crimson-50 text-crimson-700 font-bold hover:bg-crimson-700 hover:text-white transition">Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

function toggleEventPublic(id) {
  const ev = db.events.find(x => x.id === id);
  if (!ev) return;
  executeOrQueueMutation('TOGGLE', 'events', id, `Toggle event visibility: ${ev.title}`, () => {
    ev.show_on_public = !ev.show_on_public;
  });
}

function deleteEventRecord(id) {
  executeOrQueueMutation('DELETE', 'events', id, `Delete event ${id}`, () => {
    db.events = db.events.filter(x => x.id !== id);
  });
}

function viewEventVolunteers(eventId) {
  const ev = db.events.find(x => x.id === eventId);
  const vols = db.event_volunteers.filter(v => v.event_id === eventId);
  document.getElementById('vol-modal-title').textContent = `${ev ? ev.title : 'Event'} — Volunteers (${vols.length})`;

  document.getElementById('vol-modal-list').innerHTML = vols.length ? `
    <table class="w-full text-left text-xs">
      <thead class="bg-slate-50 text-slate-500 uppercase text-[10px]">
        <tr>
          <th class="px-3 py-2">Full Name</th>
          <th class="px-3 py-2">Phone</th>
          <th class="px-3 py-2">CNIC</th>
          <th class="px-3 py-2">Email</th>
          <th class="px-3 py-2">Address</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${vols.map(v => `
          <tr>
            <td class="px-3 py-2 font-bold text-slate-900">${v.full_name}</td>
            <td class="px-3 py-2 font-mono">${v.phone}</td>
            <td class="px-3 py-2 font-mono">${v.cnic}</td>
            <td class="px-3 py-2">${v.email}</td>
            <td class="px-3 py-2 text-slate-500">${v.address}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  ` : `<div class="p-4 text-center text-xs text-slate-500">No volunteers registered for this drive yet.</div>`;

  openModal('modal-event-volunteers');
}

function openCompleteEventModal(eventId) {
  document.getElementById('complete-event-id').value = eventId;
  openModal('modal-complete-event');
}

function submitCompleteEvent(e) {
  e.preventDefault();
  const id = document.getElementById('complete-event-id').value;
  const ev = db.events.find(x => x.id === id);
  if (!ev) return;

  const fd = new FormData(e.target);
  const breakdown = {
    'A+': Number(fd.get('u_Ap') || 0),
    'A-': Number(fd.get('u_Am') || 0),
    'B+': Number(fd.get('u_Bp') || 0),
    'B-': Number(fd.get('u_Bm') || 0),
    'O+': Number(fd.get('u_Op') || 0),
    'O-': Number(fd.get('u_Om') || 0),
    'AB+': Number(fd.get('u_ABp') || 0),
    'AB-': Number(fd.get('u_ABm') || 0)
  };
  const totalUnits = Object.values(breakdown).reduce((a, b) => a + b, 0);
  const rawPhotos = (fd.get('photos') || '').split(',').map(s => s.trim()).filter(Boolean);

  executeOrQueueMutation('COMPLETE_EVENT', 'events', id, `Mark Event Done: ${ev.title} (${totalUnits} units)`, () => {
    ev.status = 'completed';
    ev.blood_breakdown_json = breakdown;
    ev.units_collected = totalUnits;
    ev.volunteers_count = Number(fd.get('volunteers_count') || ev.booked_slots);
    ev.summary = fd.get('summary');
    ev.photos_json = rawPhotos;
    showToast(`Event marked completed! ${totalUnits} units added to public blood availability.`, 'success');
  });

  e.target.reset();
  closeModal('modal-complete-event');
}

// =========================================================================
// 7B. ACHIEVEMENTS & AFFILIATIONS ADMIN CRUD + ALLOW / BLOCK
// =========================================================================
function openAchievementModal(id = '') {
  const existing = id ? db.achievements.find(a => a.id === id) : null;
  document.getElementById('ach-modal-heading').textContent = existing ? 'Edit Society Achievement' : 'Add Society Achievement';
  document.getElementById('ach-id').value = existing ? existing.id : '';
  document.getElementById('ach-title').value = existing ? existing.title : '';
  document.getElementById('ach-category').value = existing ? existing.category : 'Civic Award';
  document.getElementById('ach-year').value = existing ? existing.year : '2026';
  document.getElementById('ach-issuer').value = existing ? existing.issuer : '';
  document.getElementById('ach-desc').value = existing ? existing.description : '';
  openModal('modal-achievement');
}

function handleSaveAchievement(e) {
  e.preventDefault();
  const id = document.getElementById('ach-id').value;
  const payload = {
    title: document.getElementById('ach-title').value.trim(),
    category: document.getElementById('ach-category').value,
    year: document.getElementById('ach-year').value.trim(),
    issuer: document.getElementById('ach-issuer').value.trim(),
    description: document.getElementById('ach-desc').value.trim()
  };

  if (id) {
    const existing = db.achievements.find(a => a.id === id);
    if (!existing) return;
    executeOrQueueMutation('UPDATE', 'achievements', id, `Update achievement: ${payload.title}`, () => {
      Object.assign(existing, payload);
      showToast('Achievement updated!', 'success');
    });
  } else {
    const newItem = {
      id: 'ach-' + Date.now(),
      ...payload,
      show_on_public: true,
      created_at: new Date().toISOString()
    };
    executeOrQueueMutation('CREATE', 'achievements', newItem.id, `Add achievement: ${newItem.title}`, () => {
      db.achievements.unshift(newItem);
      showToast('Achievement stored in database & published!', 'success');
    });
  }

  closeModal('modal-achievement');
}

function renderAdminAchievementsTable() {
  const tbody = document.getElementById('admin-achievements-tbody');
  if (!db.achievements.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="px-4 py-6 text-center text-slate-400">No achievements added yet. Click <strong>+ Add Achievement</strong> to publish milestones.</td></tr>`;
    return;
  }

  tbody.innerHTML = db.achievements.map(a => `
    <tr>
      <td class="px-4 py-3">
        <div class="font-bold text-slate-900">${a.title}</div>
        <div class="text-slate-500">Issued by: ${a.issuer}</div>
      </td>
      <td class="px-4 py-3">
        <span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-bold text-[10px] uppercase">${a.category}</span>
        <div class="font-mono text-xs font-bold text-slate-700 mt-0.5">${a.year}</div>
      </td>
      <td class="px-4 py-3 text-slate-600 max-w-xs truncate">${a.description}</td>
      <td class="px-4 py-3">
        <button onclick="toggleAchievementPublic('${a.id}')" class="px-2.5 py-1 rounded-lg font-bold ${a.show_on_public ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}">
          ${a.show_on_public ? 'Allowed' : 'Blocked'}
        </button>
      </td>
      <td class="px-4 py-3 text-right space-x-2">
        <button onclick="openAchievementModal('${a.id}')" class="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold">Edit</button>
        <button onclick="deleteAchievementRecord('${a.id}')" class="px-2.5 py-1 rounded-lg bg-crimson-50 text-crimson-700 hover:bg-crimson-700 hover:text-white font-bold transition">Delete</button>
      </td>
    </tr>
  `).join('');
}

function toggleAchievementPublic(id) {
  const a = db.achievements.find(x => x.id === id);
  if (!a) return;
  executeOrQueueMutation('TOGGLE', 'achievements', id, `Toggle achievement visibility: ${a.title}`, () => {
    a.show_on_public = !a.show_on_public;
  });
}

function deleteAchievementRecord(id) {
  executeOrQueueMutation('DELETE', 'achievements', id, `Delete achievement ${id}`, () => {
    db.achievements = db.achievements.filter(x => x.id !== id); deleteRemoteRowFromSupabase('achievements', id);
    showToast('Achievement deleted.', 'info');
  });
}

function openAffiliationModal(id = '') {
  const existing = id ? db.affiliations.find(p => p.id === id) : null;
  document.getElementById('aff-modal-heading').textContent = existing ? 'Edit Partner Organization' : 'Add Affiliated Hospital / Foundation / NGO';
  document.getElementById('aff-id').value = existing ? existing.id : '';
  document.getElementById('aff-type').value = existing ? existing.organization_type : 'Hospital';
  document.getElementById('aff-role').value = existing ? existing.partnership_role : '';
  document.getElementById('aff-name').value = existing ? existing.name : '';
  document.getElementById('aff-location').value = existing ? existing.location : '';
  document.getElementById('aff-contact').value = existing ? (existing.contact_info || '') : '';
  openModal('modal-affiliation');
}

function handleSaveAffiliation(e) {
  e.preventDefault();
  const id = document.getElementById('aff-id').value;
  const payload = {
    organization_type: document.getElementById('aff-type').value,
    partnership_role: document.getElementById('aff-role').value.trim(),
    name: document.getElementById('aff-name').value.trim(),
    location: document.getElementById('aff-location').value.trim(),
    contact_info: document.getElementById('aff-contact').value.trim()
  };

  if (id) {
    const existing = db.affiliations.find(p => p.id === id);
    if (!existing) return;
    executeOrQueueMutation('UPDATE', 'affiliations', id, `Update partner: ${payload.name}`, () => {
      Object.assign(existing, payload);
      showToast('Partner organization updated!', 'success');
    });
  } else {
    const newItem = {
      id: 'aff-' + Date.now(),
      ...payload,
      show_on_public: true,
      created_at: new Date().toISOString()
    };
    executeOrQueueMutation('CREATE', 'affiliations', newItem.id, `Add partner: ${newItem.name}`, () => {
      db.affiliations.unshift(newItem);
      showToast('Partner organization stored in database & published!', 'success');
    });
  }

  closeModal('modal-affiliation');
}

function renderAdminAffiliationsTable() {
  const tbody = document.getElementById('admin-affiliations-tbody');
  if (!db.affiliations.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="px-4 py-6 text-center text-slate-400">No affiliated Hospitals, Foundations, or NGOs added yet. Click <strong>+ Add Partner Organization</strong>.</td></tr>`;
    return;
  }

  tbody.innerHTML = db.affiliations.map(p => `
    <tr>
      <td class="px-4 py-3">
        <div class="font-bold text-slate-900">${p.name}</div>
        <div class="text-slate-500">${p.partnership_role}</div>
      </td>
      <td class="px-4 py-3">
        <span class="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold uppercase">${p.organization_type}</span>
      </td>
      <td class="px-4 py-3">
        <div>${p.location}</div>
        <div class="font-mono text-[11px] text-slate-500">${p.contact_info || '—'}</div>
      </td>
      <td class="px-4 py-3">
        <button onclick="toggleAffiliationPublic('${p.id}')" class="px-2.5 py-1 rounded-lg font-bold ${p.show_on_public ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}">
          ${p.show_on_public ? 'Allowed' : 'Blocked'}
        </button>
      </td>
      <td class="px-4 py-3 text-right space-x-2">
        <button onclick="openAffiliationModal('${p.id}')" class="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold">Edit</button>
        <button onclick="deleteAffiliationRecord('${p.id}')" class="px-2.5 py-1 rounded-lg bg-crimson-50 text-crimson-700 hover:bg-crimson-700 hover:text-white font-bold transition">Delete</button>
      </td>
    </tr>
  `).join('');
}

function toggleAffiliationPublic(id) {
  const p = db.affiliations.find(x => x.id === id);
  if (!p) return;
  executeOrQueueMutation('TOGGLE', 'affiliations', id, `Toggle partner visibility: ${p.name}`, () => {
    p.show_on_public = !p.show_on_public;
  });
}

function deleteAffiliationRecord(id) {
  executeOrQueueMutation('DELETE', 'affiliations', id, `Delete partner ${id}`, () => {
    db.affiliations = db.affiliations.filter(x => x.id !== id); deleteRemoteRowFromSupabase('affiliations', id);
    showToast('Partner organization removed.', 'info');
  });
}

// =========================================================================
// 8. ADMIN GOVERNANCE (FIRST ADMIN APPROVES / REMOVES SUB-ADMINS)
// =========================================================================
function renderAdminGovernanceTables() {
  const isFirst = currentAdminSession && currentAdminSession.role === 'first_admin';

  document.getElementById('admin-users-tbody').innerHTML = db.admins.map(a => `
    <tr>
      <td class="px-4 py-3 font-mono font-bold text-slate-900">${a.admin_id_code} <span class="font-sans font-normal text-slate-500">(${a.email})</span></td>
      <td class="px-4 py-3 uppercase font-bold text-[11px] ${a.role === 'first_admin' ? 'text-crimson-700' : 'text-slate-700'}">${a.role.replace('_', ' ')}</td>
      <td class="px-4 py-3">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${a.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : a.status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-crimson-50 text-crimson-700'}">
          ${a.status}
        </span>
      </td>
      <td class="px-4 py-3 text-right space-x-2">
        ${isFirst && a.role !== 'first_admin' ? `
          ${a.status !== 'approved' ? `<button onclick="approveSubAdmin('${a.id}')" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold">Approve</button>` : ''}
          <button onclick="removeSubAdmin('${a.id}')" class="px-2.5 py-1 rounded-lg bg-crimson-50 text-crimson-700 font-bold hover:bg-crimson-700 hover:text-white transition">Remove</button>
        ` : `<span class="text-slate-400">Protected</span>`}
      </td>
    </tr>
  `).join('');

  document.getElementById('admin-changes-tbody').innerHTML = db.admin_change_requests.length ? db.admin_change_requests.map(c => `
    <tr>
      <td class="px-4 py-3 font-semibold text-slate-900">${c.sub_admin_email}</td>
      <td class="px-4 py-3 font-mono font-bold">${c.action_type} • ${c.target_table}</td>
      <td class="px-4 py-3 text-slate-600">${c.payload_json?.summary || 'Data modification'}</td>
      <td class="px-4 py-3">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${c.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : c.status === 'rejected' ? 'bg-crimson-50 text-crimson-700' : 'bg-amber-50 text-amber-700'}">${c.status}</span>
      </td>
      <td class="px-4 py-3 text-right space-x-2">
        ${isFirst && c.status === 'pending' ? `
          <button onclick="resolveChangeRequest('${c.id}', 'approved')" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold">Approve</button>
          <button onclick="resolveChangeRequest('${c.id}', 'rejected')" class="px-2.5 py-1 rounded-lg bg-crimson-700 text-white font-bold">Reject</button>
        ` : `<span class="text-slate-400">—</span>`}
      </td>
    </tr>
  `).join('') : `<tr><td colspan="5" class="px-4 py-5 text-center text-slate-400">No pending sub-admin change requests.</td></tr>`;
}

function approveSubAdmin(id) {
  if (currentAdminSession?.role !== 'first_admin') return;
  const a = db.admins.find(x => x.id === id);
  if (a) a.status = 'approved';
  persistDB();
  showToast('Sub-Admin approved!', 'success');
}

function removeSubAdmin(id) {
  if (currentAdminSession?.role !== 'first_admin') return;
  db.admins = db.admins.filter(x => x.id !== id);
  persistDB();
  showToast('Secondary admin removed.', 'info');
}

function resolveChangeRequest(id, status) {
  if (currentAdminSession?.role !== 'first_admin') return;
  const c = db.admin_change_requests.find(x => x.id === id);
  if (c) c.status = status;
  persistDB();
  showToast(`Change request marked ${status}.`, 'success');
}

// =========================================================================
// 9. PASSWORD-GATED DATABASE MANAGER, TABLE CRUD, BACKUP & CLEAN
// =========================================================================
function connectSupabaseDatabase() {
  const url = document.getElementById('db-sb-url').value.trim();
  const key = document.getElementById('db-sb-key').value.trim();
  if (!url || !key) {
    showToast('Please enter both Supabase URL and Anon Key.', 'error');
    return;
  }
  db.supabaseUrl = url;
  db.supabaseKey = key;
  db.isConnected = true;
  db.connectionMode = 'supabase';
  savePermanentCredentials({
    isConnected: true,
    mode: 'supabase',
    supabaseUrl: url,
    supabaseKey: key
  });
  persistDB();
  pullFromSupabase(false);
  showToast('Supabase URL & Anon Key saved permanently! Syncing live tables...', 'success');
}

function connectPersistentLocalDatabase() {
  db.isConnected = true;
  db.connectionMode = db.supabaseUrl && db.supabaseKey ? 'supabase' : 'local';
  persistDB();
  showToast('Persistent Local Database activated!', 'success');
}

function openSchemaModal() {
  openModal('modal-sql-schema');
}

function copyFullSchema() {
  const txt = document.getElementById('full-sql-schema-text').textContent;
  navigator.clipboard.writeText(txt);
  showToast('Complete 10-table SQL schema copied!', 'success');
}

function renderDatabaseTableInspector() {
  const tableName = document.getElementById('db-table-selector').value;
  const rows = db[tableName] || [];
  const container = document.getElementById('db-table-inspector-container');

  if (!rows.length) {
    container.innerHTML = `<div class="py-8 text-center text-xs text-slate-400">Table <strong class="font-mono text-slate-700">${tableName}</strong> currently has 0 rows.</div>`;
    return;
  }

  const keys = Object.keys(rows[0]).filter(k => k !== 'password_hash');
  container.innerHTML = `
    <table class="w-full text-left text-[11px] font-mono">
      <thead class="bg-slate-100 text-slate-600 uppercase">
        <tr>
          ${keys.map(k => `<th class="px-3 py-2">${k}</th>`).join('')}
          <th class="px-3 py-2 text-right">Row CRUD</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${rows.map((row, idx) => `
          <tr>
            ${keys.map(k => `<td class="px-3 py-2 max-w-[180px] truncate">${typeof row[k] === 'object' ? JSON.stringify(row[k]) : String(row[k])}</td>`).join('')}
            <td class="px-3 py-2 text-right space-x-2">
              <button onclick="deleteTableRow('${tableName}', ${idx})" class="text-crimson-700 font-bold hover:underline">Delete Row</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function deleteTableRow(tableName, index) {
  if (tableName === 'admins' && db.admins[index]?.role === 'first_admin') {
    showToast('Cannot delete the First Admin master account.', 'error');
    return;
  }
  db[tableName].splice(index, 1);
  persistDB();
  renderDatabaseTableInspector();
  showToast(`Row deleted from ${tableName}.`, 'info');
}

function openAddRowModal() {
  const tableName = document.getElementById('db-table-selector').value;
  if (tableName === 'blood_appeals') openCreateAppealModal();
  else if (tableName === 'donors') openDonorRegisterModal();
  else if (tableName === 'events') openCreateEventModal();
  else if (tableName === 'blood_requests') openGeneralRequestModal();
  else if (tableName === 'achievements') openAchievementModal();
  else if (tableName === 'affiliations') openAffiliationModal();
  else if (tableName === 'team_members') openTeamMemberModal();
  else showToast(`Use the dedicated form or JSON restore to insert rows into ${tableName}.`, 'info');
}

function downloadDatabaseBackup() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Kulb Foundation-Database-Backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  showToast('Full database backup JSON downloaded!', 'success');
}

function restoreDatabaseBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed.admins || !Array.isArray(parsed.blood_appeals)) {
        showToast('Invalid Kulb Foundation backup JSON structure.', 'error');
        return;
      }
      if (db.supabaseUrl && !parsed.supabaseUrl) parsed.supabaseUrl = db.supabaseUrl;
      if (db.supabaseKey && !parsed.supabaseKey) parsed.supabaseKey = db.supabaseKey;
      if (db.isConnected) parsed.isConnected = true;
      db = parsed;
      persistDB();
      showToast('Database restored successfully from JSON backup!', 'success');
    } catch {
      showToast('Failed to parse JSON backup file.', 'error');
    }
  };
  reader.readAsText(file);
}

function openCleanDbConfirmModal() {
  openModal('modal-clean-db');
}

function confirmCleanDatabase() {
  const firstAdmin = db.admins.find(a => a.role === 'first_admin') || getDefaultEmptyDB().admins[0];
  const savedUrl = db.supabaseUrl || '';
  const savedKey = db.supabaseKey || '';
  const wasConnected = Boolean(db.isConnected);

  db = getDefaultEmptyDB();
  db.admins = [firstAdmin];
  db.supabaseUrl = savedUrl;
  db.supabaseKey = savedKey;
  db.isConnected = wasConnected;
  db.connectionMode = savedUrl && savedKey ? 'supabase' : (wasConnected ? 'local' : 'disconnected');

  persistDB();
  closeModal('modal-clean-db');
  renderDatabaseTableInspector();
  showToast('All database records cleaned! Storage reset to 0.00 MB (Saved DB connection preserved).', 'success');
}

// =========================================================================
// 10. UTILITY HELPERS & INITIALIZATION
// =========================================================================
function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function toggleMobilePublicNav() {
  document.getElementById('mobile-public-drawer').classList.toggle('hidden');
}

function showToast(msg, type = 'info') {
  const stack = document.getElementById('toast-stack');
  const color = type === 'success' ? 'border-emerald-500' : type === 'error' ? 'border-crimson-600' : 'border-slate-700';
  const el = document.createElement('div');
  el.className = `pointer-events-auto bg-slate-950 text-white border-l-4 ${color} px-4 py-3 rounded-xl shadow-xl text-xs font-medium`;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 250); }, 3600);
}

document.addEventListener('DOMContentLoaded', async () => {
  syncAllUI();
  if (db.supabaseUrl && db.supabaseKey) {
    await pullFromSupabase(true);
  }
});


// =========================================================================
// 7C. KULB FOUNDATION TEAM MEMBERS (MODERN UI/UX, PC PHOTO UPLOAD & UNITS SYNC)
// =========================================================================
function handleTeamPhotoUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 360;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
      document.getElementById('team-photo-url').value = compressedDataUrl;
      const prev = document.getElementById('team-photo-preview');
      if (prev) prev.src = compressedDataUrl;
      showToast('Profile picture loaded and ready to save!', 'success');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function updateTeamMemberUnitsDirect(id, newUnitsValue) {
  const m = (db.team_members || []).find(x => String(x.id) === String(id));
  if (!m) return;
  const parsed = Math.max(0, Number(newUnitsValue || 0));
  executeOrQueueMutation('UPDATE', 'team_members', id, `Update self units donated for ${m.full_name} to ${parsed}`, () => {
    m.self_units_donated = parsed;
    showToast(`${m.full_name}: Self units updated to ${parsed} and saved to database.`, 'success');
  });
}

function renderPublicTeam() {
  const grid = document.getElementById('public-team-grid');
  if (!grid) return;
  const visible = (db.team_members || [])
    .filter(m => m.show_on_public)
    .sort((a, b) => Number(a.display_order || 99) - Number(b.display_order || 99));

  grid.innerHTML = visible.length ? visible.map((m) => {
    const initials = (m.full_name || 'KF')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(s => s[0].toUpperCase())
      .join('');

    const selfUnits = Number(m.self_units_donated || 0);
    const hasPhoto = m.photo_url && m.photo_url.trim().length > 0;

    return `
      <article class="group bg-white rounded-3xl border border-slate-200/90 hover:border-crimson-300 shadow-sm hover:shadow-2xl transition-all duration-300 overflow-hidden flex flex-col justify-between">
        <div>
          <div class="relative h-60 bg-gradient-to-br from-slate-900 via-slate-800 to-crimson-950 overflow-hidden">
            ${hasPhoto
              ? `<img src="${m.photo_url}" alt="${m.full_name}" class="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500" />`
              : `<div class="w-full h-full flex items-center justify-center font-display font-extrabold text-4xl text-white/90">${initials}</div>`
            }
            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent"></div>
            <div class="absolute bottom-3.5 left-4 right-4">
              <span class="inline-block px-2.5 py-1 rounded-lg bg-crimson-600/95 text-white font-mono text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                ${m.designation}
              </span>
              <h3 class="font-display font-extrabold text-lg text-white leading-tight mt-1.5">
                ${m.full_name}
              </h3>
            </div>
          </div>

          <div class="p-5 pb-3">
            <div class="text-[11px] font-bold uppercase tracking-wider text-crimson-700 mb-1.5">
              ${m.department || 'Executive Leadership'}
            </div>
            <p class="text-xs text-slate-600 leading-relaxed">
              ${m.bio || ''}
            </p>
          </div>
        </div>

        <div class="px-5 pb-5 pt-2">
          <div class="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-950 text-white shadow-xs">
            <div class="flex items-center gap-2">
              <span class="w-7 h-7 rounded-xl bg-crimson-600 text-white flex items-center justify-center text-xs font-bold">🩸</span>
              <div>
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">Self Donated</div>
                <div class="text-[11px] font-semibold text-slate-200 mt-0.5">Blood Contribution</div>
              </div>
            </div>
            <div class="text-right">
              <span class="font-mono font-extrabold text-lg text-amber-400">${selfUnits}</span>
              <span class="text-[10px] font-bold uppercase text-slate-300 ml-0.5">Units</span>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('') : `<div class="col-span-full bg-white p-8 rounded-3xl border border-slate-200 text-center text-xs text-slate-500">No public team members published yet.</div>`;
}

function openTeamMemberModal(id = '') {
  const modal = document.getElementById('modal-team-member');
  if (!modal) return;
  const existing = id ? (db.team_members || []).find(m => String(m.id) === String(id)) : null;

  document.getElementById('team-modal-title').textContent = existing ? `Edit Team Member — ${existing.full_name}` : 'Add Team Member';
  document.getElementById('team-edit-id').value = existing ? String(existing.id) : '';
  document.getElementById('team-full-name').value = existing ? (existing.full_name || '') : '';
  document.getElementById('team-designation').value = existing ? (existing.designation || '') : '';
  document.getElementById('team-department').value = existing ? (existing.department || '') : 'Executive Leadership';
  document.getElementById('team-self-units').value = existing ? Number(existing.self_units_donated || 0) : 0;
  document.getElementById('team-display-order').value = existing ? Number(existing.display_order || 1) : ((db.team_members || []).length + 1);
  document.getElementById('team-photo-url').value = existing ? (existing.photo_url || '') : '';
  const prev = document.getElementById('team-photo-preview');
  if (prev) prev.src = (existing && existing.photo_url) ? existing.photo_url : 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80';
  const fileInput = document.getElementById('team-photo-file');
  if (fileInput) fileInput.value = '';
  document.getElementById('team-bio').value = existing ? (existing.bio || '') : '';
  document.getElementById('team-show-public').checked = existing ? Boolean(existing.show_on_public) : true;
  openModal('modal-team-member');
}

function handleSaveTeamMember(e) {
  e.preventDefault();
  const id = document.getElementById('team-edit-id').value.trim();
  const payload = {
    full_name: document.getElementById('team-full-name').value.trim(),
    designation: document.getElementById('team-designation').value.trim(),
    department: document.getElementById('team-department').value.trim() || 'Executive Leadership',
    self_units_donated: Math.max(0, Number(document.getElementById('team-self-units').value || 0)),
    display_order: Number(document.getElementById('team-display-order').value || 1),
    photo_url: document.getElementById('team-photo-url').value.trim(),
    bio: document.getElementById('team-bio').value.trim(),
    show_on_public: document.getElementById('team-show-public').checked
  };

  if (id) {
    const existing = (db.team_members || []).find(m => String(m.id) === String(id));
    if (!existing) return;
    executeOrQueueMutation('UPDATE', 'team_members', id, `Update team member: ${payload.full_name}`, () => {
      Object.assign(existing, payload);
      showToast(`Team member ${payload.full_name} updated and saved to database!`, 'success');
    });
  } else {
    const newMember = Object.assign({
      id: 'team-' + Date.now(),
      created_at: new Date().toISOString()
    }, payload);
    executeOrQueueMutation('CREATE', 'team_members', newMember.id, `Add team member: ${newMember.full_name}`, () => {
      db.team_members.push(newMember);
      showToast(`Team member ${newMember.full_name} added and saved to database!`, 'success');
    });
  }
  closeModal('modal-team-member');
}

function renderAdminTeamTable() {
  const tbody = document.getElementById('admin-team-tbody');
  if (!tbody) return;
  const badge = document.getElementById('drawer-team-badge');
  if (badge) badge.textContent = (db.team_members || []).length;

  const sorted = [...(db.team_members || [])].sort((a, b) => Number(a.display_order || 99) - Number(b.display_order || 99));
  if (!sorted.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="px-4 py-6 text-center text-slate-400">No team members added yet. Click <strong>+ Add Team Member</strong> to add leadership profiles.</td></tr>`;
    return;
  }

  tbody.innerHTML = sorted.map(m => `
    <tr class="hover:bg-slate-50/80 align-middle">
      <td class="px-4 py-3.5 align-middle">
        <div class="flex items-center gap-3">
          <img src="${m.photo_url || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80'}" alt="${m.full_name}" class="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0" />
          <div class="font-bold text-slate-900">#${m.display_order || 1} — ${m.full_name}</div>
        </div>
      </td>
      <td class="px-4 py-3.5 align-middle">
        <span class="px-2.5 py-0.5 rounded-md bg-crimson-50 text-crimson-700 font-bold text-[11px]">${m.designation}</span>
        <div class="text-[11px] text-slate-500 mt-0.5">${m.department || 'Executive Leadership'}</div>
      </td>
      <td class="px-4 py-3.5 max-w-xs text-slate-600 align-middle">${m.bio || ''}</td>
      <td class="px-4 py-3.5 align-middle">
        <div class="inline-flex items-center gap-1.5 bg-crimson-50 border border-crimson-200 rounded-xl px-2.5 py-1">
          <span class="text-xs">🩸</span>
          <input type="number" min="0" value="${Number(m.self_units_donated || 0)}" onchange="updateTeamMemberUnitsDirect('${m.id}', this.value)" class="w-14 bg-white border border-crimson-200 rounded-lg px-2 py-0.5 font-mono font-extrabold text-xs text-crimson-700 text-center" title="Change units to auto-save to database" />
          <span class="text-[10px] font-bold text-crimson-800 uppercase">Units</span>
        </div>
      </td>
      <td class="px-4 py-3.5 align-middle">
        <button type="button" onclick="toggleTeamMemberPublic('${m.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${m.show_on_public ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}">
          ${m.show_on_public ? '✓ Allowed (Public)' : '✕ Blocked (Hidden)'}
        </button>
      </td>
      <td class="px-4 py-3.5 text-right space-x-1.5 whitespace-nowrap align-middle">
        <button type="button" onclick="openTeamMemberModal('${m.id}')" class="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-crimson-700 text-white text-[11px] font-bold transition">Edit</button>
        <button type="button" onclick="deleteTeamMemberRecord('${m.id}')" class="px-3 py-1.5 rounded-xl bg-crimson-50 text-crimson-700 hover:bg-crimson-700 hover:text-white text-[11px] font-bold transition">Delete</button>
      </td>
    </tr>
  `).join('');
}

function toggleTeamMemberPublic(id) {
  const m = (db.team_members || []).find(x => String(x.id) === String(id));
  if (!m) return;
  executeOrQueueMutation('TOGGLE', 'team_members', id, `Toggle public visibility for team member: ${m.full_name}`, () => {
    m.show_on_public = !m.show_on_public;
  });
}

function deleteTeamMemberRecord(id) {
  const m = (db.team_members || []).find(x => String(x.id) === String(id));
  executeOrQueueMutation('DELETE', 'team_members', id, `Delete team member: ${m ? m.full_name : id}`, () => {
    db.team_members = (db.team_members || []).filter(x => String(x.id) !== String(id));
    deleteRemoteRowFromSupabase('team_members', id);
  });
}


// =========================================================================
// 11. EXCEL (.XLSX) & PDF (.PDF) EXPORT ENGINE FOR ADMIN TABLES & REPORTS
// =========================================================================
function getExportDataset(tableKey) {
  switch (tableKey) {
    case 'appeals':
      return {
        title: 'Hospital, Foundation & NGO Blood Appeals',
        filename: 'Kulb-Foundation-Blood-Appeals',
        headers: ['Organization', 'Category', 'Blood Group', 'Required Units', 'Donated Units', 'Status', 'Public'],
        rows: db.blood_appeals.map(a => [a.organization_name || a.title, a.category || 'Hospital', a.blood_group, a.required_units || 0, a.donated_units || 0, a.status, a.show_on_public ? 'Yes' : 'No'])
      };
    case 'requests':
      return {
        title: 'Blood Requests Dispatch Report',
        filename: 'Kulb-Foundation-Blood-Requests',
        headers: ['Track ID', 'Requester', 'Requester Area', 'Phone', 'Patient', 'Blood Group', 'Units', 'Urgency', 'Hospital', 'Status'],
        rows: db.blood_requests.map(r => [r.request_number, r.requester_name, r.requester_area || '', r.phone, r.patient_name, r.blood_group, r.units_needed, r.urgency, r.hospital, r.status])
      };
    case 'completed_requests':
      return {
        title: 'Completed Blood Requests (Full Requester & Donor Match Report)',
        filename: 'Kulb-Foundation-Completed-Blood-Requests',
        headers: ['Track ID', 'Requester Name', 'Requester Area', 'Requester Phone', 'Patient Name', 'Blood Group', 'Units', 'Hospital', 'Matched Donor(s)', 'Donor Phone(s)', 'Completed By'],
        rows: db.blood_requests.filter(r => r.status === 'completed').map(r => {
          const ids = Array.isArray(r.assigned_donor_ids) && r.assigned_donor_ids.length ? r.assigned_donor_ids : (r.donor_id ? [r.donor_id] : []);
          const donors = ids.map(id => db.donors.find(d => d.id === id)).filter(Boolean);
          return [r.request_number, r.requester_name, r.requester_area || '', r.phone, r.patient_name, r.blood_group, r.units_needed, r.hospital, donors.map(d => `${d.full_name} (${d.area})`).join('; ') || 'Unlinked', donors.map(d => d.phone).join('; ') || '-', r.completed_by || 'Admin'];
        })
      };
    case 'donors':
      return {
        title: 'Voluntary Donors Directory',
        filename: 'Kulb-Foundation-Voluntary-Donors',
        headers: ['Full Name', 'Blood Group', 'Sector / Area', 'Phone', 'CNIC', 'Email', 'Donations', 'Status', 'Public'],
        rows: db.donors.map(d => [d.full_name, d.blood_group, d.area, d.phone, d.cnic, d.email, d.donations_count || 0, d.status, d.show_on_public ? 'Allowed' : 'Blocked'])
      };
    case 'events':
      return {
        title: 'Blood Drives & Past Events Report',
        filename: 'Kulb-Foundation-Events',
        headers: ['Event Title', 'Date', 'Location', 'Status', 'Volunteer Limit', 'Public'],
        rows: db.events.map(e => [e.title, e.event_date, e.location, e.status, e.volunteer_limit || 0, e.show_on_public ? 'Yes' : 'No'])
      };
    case 'achievements':
      return {
        title: 'Achievements & Awards Showcase',
        filename: 'Kulb-Foundation-Achievements',
        headers: ['Title', 'Category', 'Year', 'Awarding Organization', 'Public'],
        rows: db.achievements.map(a => [a.title, a.category, a.year, a.issuer, a.show_on_public ? 'Yes' : 'No'])
      };
    case 'affiliations':
      return {
        title: 'Affiliated Hospitals, Foundations & NGOs',
        filename: 'Kulb-Foundation-Affiliations',
        headers: ['Organization Name', 'Type', 'Role', 'Location', 'Contact', 'Public'],
        rows: db.affiliations.map(a => [a.name, a.type, a.role, a.location, a.contact || '', a.show_on_public ? 'Yes' : 'No'])
      };
    case 'team_members':
    default:
      return {
        title: 'Executive Leadership Team & Self-Donated Units',
        filename: 'Kulb-Foundation-Executive-Team',
        headers: ['Order', 'Full Name', 'Designation', 'Department', 'Self Units Donated', 'Public'],
        rows: (db.team_members || []).map(m => [m.display_order || 1, m.full_name, m.designation, m.department || '', Number(m.self_units_donated || 0), m.show_on_public ? 'Yes' : 'No'])
      };
  }
}

function exportTableToExcel(tableKey) {
  const ds = getExportDataset(tableKey);
  if (typeof XLSX === 'undefined') {
    showToast('Excel library is still loading. Please try again in a second.', 'error');
    return;
  }
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([ds.headers, ...ds.rows]);
  XLSX.utils.book_append_sheet(wb, ws, ds.title.slice(0, 30));
  XLSX.writeFile(wb, `${ds.filename}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  showToast(`Downloaded ${ds.filename}.xlsx!`, 'success');
}

function exportTableToPDF(tableKey) {
  const ds = getExportDataset(tableKey);
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('PDF library is still loading. Please try again in a second.', 'error');
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 297, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(`KULB FOUNDATION — ${ds.title.toUpperCase()}`, 14, 14);
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Gujranwala, Punjab, Pakistan | Helpline: 03426007235 | Exported: ${new Date().toLocaleDateString()}`, 14, 28);

  doc.autoTable({
    startY: 33,
    head: [ds.headers],
    body: ds.rows.length ? ds.rows : [['No records available']],
    theme: 'grid',
    headStyles: { fillColor: [190, 18, 60], textColor: 255, fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] }
  });

  doc.save(`${ds.filename}-${new Date().toISOString().slice(0, 10)}.pdf`);
  showToast(`Downloaded ${ds.filename}.pdf!`, 'success');
}

function exportAllDataExcel() {
  if (typeof XLSX === 'undefined') {
    showToast('Excel library is still loading. Please try again.', 'error');
    return;
  }
  const wb = XLSX.utils.book_new();
  ['appeals', 'requests', 'donors', 'events', 'achievements', 'affiliations', 'team_members'].forEach(key => {
    const ds = getExportDataset(key);
    const ws = XLSX.utils.aoa_to_sheet([ds.headers, ...ds.rows]);
    XLSX.utils.book_append_sheet(wb, ws, key.toUpperCase().slice(0, 30));
  });
  XLSX.writeFile(wb, `Kulb-Foundation-Full-Report-${new Date().toISOString().slice(0, 10)}.xlsx`);
  showToast('Full multi-sheet Excel report downloaded!', 'success');
}

function exportAllDataPDF() {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('PDF library is still loading. Please try again.', 'error');
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 297, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text('KULB FOUNDATION — COMPLETE DATABASE & OPERATIONS REPORT', 14, 14);
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Gujranwala, Punjab, Pakistan | Helpline: 03426007235 | Generated: ${new Date().toLocaleString()}`, 14, 28);

  let currentY = 34;
  ['donors', 'requests', 'appeals', 'team_members'].forEach((key, idx) => {
    const ds = getExportDataset(key);
    if (idx > 0 && currentY > 155) {
      doc.addPage();
      currentY = 20;
    }
    doc.setFontSize(10);
    doc.setTextColor(190, 18, 60);
    doc.text(ds.title, 14, currentY);
    doc.autoTable({
      startY: currentY + 3,
      head: [ds.headers],
      body: ds.rows.length ? ds.rows : [['No records available']],
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 7.5 },
      bodyStyles: { fontSize: 7.5 }
    });
    currentY = doc.lastAutoTable.finalY + 10;
  });

  doc.save(`Kulb-Foundation-Full-Report-${new Date().toISOString().slice(0, 10)}.pdf`);
  showToast('Complete PDF report downloaded!', 'success');
}


// =========================================================================
// 12. COMPLETED BLOOD REQUESTS (FULL REQUESTER + DONOR DATA) & USER CHARTS
// =========================================================================
function renderCompletedRequestsTable() {
  const tbody = document.getElementById('admin-completed-requests-tbody');
  const completed = db.blood_requests.filter(r => r.status === 'completed');
  const badge = document.getElementById('drawer-completed-requests-badge');
  if (badge) badge.textContent = completed.length;
  if (!tbody) return;

  const q = (document.getElementById('admin-completed-search')?.value || '').trim().toLowerCase();

  const filtered = completed.filter(r => {
    const assignedIds = Array.isArray(r.assigned_donor_ids) && r.assigned_donor_ids.length
      ? r.assigned_donor_ids : (r.donor_id ? [r.donor_id] : []);
    const donors = assignedIds.map(id => db.donors.find(d => d.id === id)).filter(Boolean);
    const donorText = donors.map(d => `${d.full_name} ${d.phone} ${d.cnic} ${d.area} ${d.email}`).join(' ').toLowerCase();

    return !q ||
      (r.request_number || '').toLowerCase().includes(q) ||
      (r.requester_name || '').toLowerCase().includes(q) ||
      (r.requester_area || '').toLowerCase().includes(q) ||
      (r.patient_name || '').toLowerCase().includes(q) ||
      (r.hospital || '').toLowerCase().includes(q) ||
      donorText.includes(q);
  });

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="px-6 py-10 text-center text-xs text-slate-400">No completed blood requests yet. Once a request is marked Completed, full requester and donor details appear here.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const assignedIds = Array.isArray(r.assigned_donor_ids) && r.assigned_donor_ids.length
      ? r.assigned_donor_ids : (r.donor_id ? [r.donor_id] : []);
    const donors = assignedIds.map(id => db.donors.find(d => d.id === id)).filter(Boolean);

    return `
      <tr class="align-top hover:bg-slate-50/80 transition">
        <td class="px-5 py-4 align-top">
          <div class="font-mono font-extrabold text-slate-900 text-xs">${r.request_number}</div>
          <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span class="px-2 py-0.5 rounded bg-crimson-50 text-crimson-700 border border-crimson-200 font-mono font-extrabold text-xs">${r.blood_group}</span>
            <span class="font-mono font-bold text-slate-700 text-xs">${r.units_needed} Unit(s)</span>
          </div>
          <div class="mt-1.5 text-[11px] text-slate-600 font-medium">🏥 ${r.hospital}</div>
          <div class="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Urgency: ${r.urgency || 'Critical'}</div>
        </td>
        <td class="px-5 py-4 align-top">
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-1">
            <div class="font-bold text-slate-900 text-xs">Requester: ${r.requester_name}</div>
            <div class="text-[11px] text-slate-700">Patient Name: <strong>${r.patient_name}</strong></div>
            <div class="text-[11px] text-slate-700">📍 Area: <strong>${r.requester_area || 'Not Specified'}</strong></div>
            <div class="font-mono text-[11px] text-slate-700">📞 ${r.phone}${r.email ? ` • ✉️ ${r.email}` : ''}</div>
            ${r.notes ? `<div class="text-[11px] text-slate-500 italic">Notes: ${r.notes}</div>` : ''}
          </div>
        </td>
        <td class="px-5 py-4 align-top">
          ${donors.length ? donors.map(d => `
            <div class="p-3 mb-2 last:mb-0 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-slate-900 text-xs">🩸 ${d.full_name} (${d.blood_group})</span>
                <span class="px-2 py-0.5 rounded bg-emerald-600 text-white font-mono text-[10px] font-bold">${d.donations_count || 0} Donations</span>
              </div>
              <div class="text-[11px] text-slate-700">📍 Area: <strong>${d.area}</strong> • CNIC: <span class="font-mono">${d.cnic}</span></div>
              <div class="text-[11px] text-slate-700">🗓️ Last Donation: <strong class="font-mono">${getDonorDonationEligibility(d).lastDateFormatted}</strong> • <span class="font-bold">${getDonorDonationEligibility(d).label}</span></div>
              <div class="font-mono text-[11px] text-slate-700">📞 ${d.phone} • ✉️ ${d.email}</div>
            </div>
          `).join('') : `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">Completed without an assigned donor record.</div>`}
        </td>
        <td class="px-5 py-4 text-right align-top">
          <span class="inline-block px-2.5 py-1 rounded-full bg-emerald-600 text-white font-bold text-[10px] uppercase">✓ Completed</span>
          <div class="text-[11px] text-slate-700 font-semibold mt-1.5">${r.completed_by || 'Verified Completed'}</div>
          <div class="font-mono text-[10px] text-slate-400 mt-0.5">${r.completed_at ? new Date(r.completed_at).toLocaleString() : ''}</div>
        </td>
      </tr>
    `;
  }).join('');
}

let adminTopDonorsChart = null;
let adminTopRequestersChart = null;

function renderTopUsersAnalyticsCharts() {
  // 1. Most Donating Users (with count in bar label + click redirect to donor)
  const topDonors = [...db.donors]
    .sort((a, b) => Number(b.donations_count || 0) - Number(a.donations_count || 0))
    .slice(0, 8);

  const tdCtx = document.getElementById('adminTopDonorsChart');
  if (tdCtx && typeof Chart !== 'undefined') {
    if (adminTopDonorsChart) adminTopDonorsChart.destroy();
    adminTopDonorsChart = new Chart(tdCtx, {
      type: 'bar',
      data: {
        labels: topDonors.length ? topDonors.map(d => `${d.full_name} — ${d.donations_count || 0} Donations`) : ['No Registered Donors Yet'],
        datasets: [{
          label: 'Total Donations',
          data: topDonors.length ? topDonors.map(d => Number(d.donations_count || 0)) : [0],
          backgroundColor: '#BE123C',
          hoverBackgroundColor: '#9F1239',
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        onHover: (event, chartElement) => {
          if (event?.native?.target) {
            event.native.target.style.cursor = chartElement.length ? 'pointer' : 'default';
          }
        },
        onClick: (_, elements) => {
          if (!elements.length || !topDonors.length) return;
          const donor = topDonors[elements[0].index];
          if (!donor) return;
          selectAdminTab('donors');
          const searchEl = document.getElementById('admin-donor-search');
          if (searchEl) {
            searchEl.value = donor.full_name;
            renderAdminDonorsTable();
          }
          showToast(`Opened donor profile: ${donor.full_name}`, 'info');
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.raw} Verified Donation(s) — Click to open donor`
            }
          }
        },
        scales: {
          x: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: '#f1f5f9' } },
          y: { grid: { display: false }, ticks: { font: { size: 11, weight: 'bold' } } }
        }
      }
    });
  }

  // 2. Most Requesting Users (with count in bar label + click redirect to requester)
  const reqCounts = new Map();
  db.blood_requests.forEach(r => {
    const key = (r.requester_name || 'Unknown Requester').trim();
    const entry = reqCounts.get(key) || { name: key, count: 0 };
    entry.count += 1;
    reqCounts.set(key, entry);
  });
  const topRequesters = Array.from(reqCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const trCtx = document.getElementById('adminTopRequestersChart');
  if (trCtx && typeof Chart !== 'undefined') {
    if (adminTopRequestersChart) adminTopRequestersChart.destroy();
    adminTopRequestersChart = new Chart(trCtx, {
      type: 'bar',
      data: {
        labels: topRequesters.length ? topRequesters.map(u => `${u.name} — ${u.count} Requests`) : ['No Blood Requests Yet'],
        datasets: [{
          label: 'Requests Submitted',
          data: topRequesters.length ? topRequesters.map(u => u.count) : [0],
          backgroundColor: '#0284C7',
          hoverBackgroundColor: '#0369A1',
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        onHover: (event, chartElement) => {
          if (event?.native?.target) {
            event.native.target.style.cursor = chartElement.length ? 'pointer' : 'default';
          }
        },
        onClick: (_, elements) => {
          if (!elements.length || !topRequesters.length) return;
          const user = topRequesters[elements[0].index];
          if (!user) return;
          selectAdminTab('requests');
          const searchEl = document.getElementById('admin-req-search');
          if (searchEl) {
            searchEl.value = user.name;
            renderAdminRequestsTable();
          }
          showToast(`Opened blood requests by: ${user.name}`, 'info');
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.raw} Blood Request(s) — Click to view requests`
            }
          }
        },
        scales: {
          x: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: '#f1f5f9' } },
          y: { grid: { display: false }, ticks: { font: { size: 11, weight: 'bold' } } }
        }
      }
    });
  }
}

// =========================================================================
// WIDE SPLIT-SCREEN FORM MODAL UPGRADER (v18)
// =========================================================================
(function enhanceFormModalsWithSplitSidebar() {
  const modalMeta = {
    'modal-donor-register': {
      badge: 'Save Lives in Gujranwala',
      title: 'Become a Voluntary Blood Donor',
      desc: 'One unit of donated blood can save up to three lives. Your contact details stay encrypted and are only shared when approved by the Admin.',
      points: ['Auto 2-month eligibility tracking', 'Verified donor badge & history', 'Strict privacy & admin-controlled sharing']
    },
    'modal-edit-donor': {
      badge: 'Donor Registry Control',
      title: 'Update Verified Donor Record',
      desc: 'Keep donor blood group, area, donation count, and last donation date accurate for smart similarity matching.',
      points: ['Automatic 60-day Active Donor rule', '30-day safety lock protection', 'Instant database synchronization']
    },
    'modal-donor-request': {
      badge: 'Emergency Blood Dispatch',
      title: 'Submit a Blood Request',
      desc: 'Provide accurate patient, hospital, and area details so our team can match the closest compatible donors immediately.',
      points: ['Priority matching by Blood Group & Area', 'Live request tracking ID receipt', '24/7 coordinator verification']
    },
    'modal-edit-request': {
      badge: 'Request Management',
      title: 'Modify Blood Request Details',
      desc: 'Update hospital location, required blood units, urgency level, or requester area for accurate donor ranking.',
      points: ['Recalculates area donor matches', 'Preserves tracking number', 'Audit-logged admin update']
    },
    'modal-join-volunteer': {
      badge: 'Community Blood Drives',
      title: 'Join as a Camp Volunteer',
      desc: 'Support donor registration, hospitality, and medical coordination at upcoming Kulb Foundation blood camps.',
      points: ['Official volunteer participation record', 'Direct field coordination', 'Community service recognition']
    },
    'modal-create-appeal': {
      badge: 'Institutional Blood Appeal',
      title: 'Publish Hospital / NGO Appeal',
      desc: 'Broadcast urgent multi-unit blood appeals from partner hospitals, foundations, and NGOs to public donors.',
      points: ['Live progress bar for donated units', 'One-click WhatsApp & social sharing', 'Public portal spotlight']
    },
    'modal-create-event': {
      badge: 'Blood Drive Scheduler',
      title: 'Launch Upcoming Blood Camp',
      desc: 'Schedule university, corporate, or community blood donation drives and open volunteer registration slots.',
      points: ['Automated volunteer slot counter', 'Post-event blood stock integration', 'Public events calendar listing']
    },
    'modal-achievement': {
      badge: 'Milestones & Recognition',
      title: 'Add Foundation Achievement',
      desc: 'Highlight civic awards, hospital recognitions, and major humanitarian milestones on the public portal.',
      points: ['Builds public donor trust', 'Categorized award showcase', 'Toggleable public visibility']
    },
    'modal-affiliation': {
      badge: 'Partner Network',
      title: 'Register Affiliated Partner',
      desc: 'Connect partner hospitals, blood banks, foundations, and NGOs working alongside Kulb Foundation.',
      points: ['Verified partner badge', 'Direct emergency contact display', 'Cross-organization coordination']
    },
    'modal-team-member': {
      badge: 'Leadership & Governance',
      title: 'Executive Team Profile',
      desc: 'Manage leadership profiles, designations, and personal blood donation contributions on the public portal.',
      points: ['Displays self-donated blood units', 'Custom ordering & visibility', 'Executive leadership showcase']
    }
  };

  Object.entries(modalMeta).forEach(([modalId, info]) => {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    const card = modal.querySelector('.kulb-modal-card');
    if (!card || card.dataset.splitEnhanced === '1') return;

    const header = card.querySelector('.kulb-modal-header');
    const body = card.querySelector('.kulb-modal-body');
    if (!header || !body) return;

    card.dataset.splitEnhanced = '1';
    card.classList.remove('max-w-lg', 'max-w-md', 'max-w-xl', 'max-h-[92vh]', 'overflow-y-auto');
    card.classList.add('kulb-modal-split-card');

    const leftCol = document.createElement('div');
    leftCol.className = 'kulb-modal-left-panel';
    leftCol.innerHTML = `
      <div class="relative z-10 space-y-4">
        <div class="flex items-center gap-3">
          <img src="assets/kulb-logo.svg" alt="Kulb Foundation Logo" class="w-12 h-12 rounded-2xl bg-white p-1.5 shadow-md object-contain shrink-0" />
          <div>
            <span class="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">Kulb Foundation</span>
            <div class="font-display font-extrabold text-sm text-white leading-tight">Blood Donor Society</div>
          </div>
        </div>
        <div class="pt-1">
          <span class="inline-block px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-2">${info.badge}</span>
          <h4 class="font-display font-extrabold text-lg text-white leading-snug">${info.title}</h4>
          <p class="text-xs text-rose-100/90 mt-2 leading-relaxed">${info.desc}</p>
        </div>
        <ul class="space-y-1.5 pt-2 text-[11px] text-rose-50">
          ${info.points.map(pt => `<li class="flex items-start gap-2"><span class="text-amber-300 font-bold">✓</span><span>${pt}</span></li>`).join('')}
        </ul>
      </div>
      <div class="relative z-10 pt-4 mt-4 border-t border-white/15 flex items-center justify-between text-[10px] text-rose-200 font-mono">
        <span>Gujranwala, PK</span>
        <span>Save Life, Save Family</span>
      </div>
    `;

    const rightCol = document.createElement('div');
    rightCol.className = 'kulb-modal-right-panel';
    rightCol.appendChild(header);
    rightCol.appendChild(body);

    card.innerHTML = '';
    card.appendChild(leftCol);
    card.appendChild(rightCol);
  });
})();
