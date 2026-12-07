/* ==========================================================================
   Divine Grace School Staff Work Attendance — Auth, GPS Geofence & Time Engine
   Developed by Donemmynaija Software Development
   ========================================================================== */

const Donemmynaija_STAFF_KEY = "Donemmynaija_DGS_LiveStaff_v1";
const Donemmynaija_SESSION_KEY = "Donemmynaija_DGS_LiveSession_v1";

let Donemmynaija_staffList = Donemmynaija_loadStaff();
let Donemmynaija_currentUser = Donemmynaija_loadSession();
let Donemmynaija_geoState = {
  inside: false,
  distanceMeters: null,
  label: "Awaiting GPS",
  coords: null
};

let Donemmynaija_map = null;
let Donemmynaija_staffMarker = null;

function Donemmynaija_loadStaff() {
  try {
    const raw = localStorage.getItem(Donemmynaija_STAFF_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return [...Donemmynaija_INITIAL_STAFF];
}

function Donemmynaija_saveStaff() {
  try {
    localStorage.setItem(Donemmynaija_STAFF_KEY, JSON.stringify(Donemmynaija_staffList));
  } catch (e) {}
}

function Donemmynaija_loadSession() {
  try {
    const id = localStorage.getItem(Donemmynaija_SESSION_KEY);
    if (!id) return null;
    return Donemmynaija_loadStaff().find((s) => s.id === id) || null;
  } catch (e) {}
  return null;
}

function Donemmynaija_setSession(staff) {
  Donemmynaija_currentUser = staff ? staff.id : null;
  try {
    if (staff) localStorage.setItem(Donemmynaija_SESSION_KEY, staff.id);
    else localStorage.removeItem(Donemmynaija_SESSION_KEY);
  } catch (e) {}
}

function Donemmynaija_getActiveStaffRecord() {
  return Donemmynaija_staffList.find((s) => s.id === Donemmynaija_currentUser) || null;
}

// REAL CLOCK HELPERS
function Donemmynaija_getNowMinutes() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function Donemmynaija_formatCurrentTime12h() {
  return new Date().toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

function Donemmynaija_updateClockPill() {
  const pill = document.getElementById("Donemmynaija_liveClockPill");
  if (!pill) return;
  pill.textContent = new Date().toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  }) + " WAT";
}

// HAVERSINE GEOFENCE FOR 1 ADOGA STREET, AWOYAYA BUS STOP, LEKKI, LAGOS
function Donemmynaija_haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function Donemmynaija_initMap() {
  const mapEl = document.getElementById("Donemmynaija_mapCanvas");
  if (!mapEl || Donemmynaija_map || typeof L === "undefined") return;

  Donemmynaija_map = L.map("Donemmynaija_mapCanvas").setView(
    [Donemmynaija_SCHOOL_CONFIG.lat, Donemmynaija_SCHOOL_CONFIG.lng],
    17
  );

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap"
  }).addTo(Donemmynaija_map);

  L.circle([Donemmynaija_SCHOOL_CONFIG.lat, Donemmynaija_SCHOOL_CONFIG.lng], {
    radius: Donemmynaija_SCHOOL_CONFIG.radiusMeters,
    color: "#0f3d3e",
    fillColor: "#059669",
    fillOpacity: 0.18
  }).addTo(Donemmynaija_map).bindPopup("<strong>Divine Grace School</strong><br/>1 Adoga Street, Awoyaya Bus Stop, Lekki, Lagos");

  Donemmynaija_staffMarker = L.marker([Donemmynaija_SCHOOL_CONFIG.lat, Donemmynaija_SCHOOL_CONFIG.lng]).addTo(Donemmynaija_map);
  Donemmynaija_renderGeoStatus();
}

function Donemmynaija_renderGeoStatus() {
  const badge = document.getElementById("Donemmynaija_geoStatusBadge");
  const distText = document.getElementById("Donemmynaija_geoDistanceText");
  if (!badge || !distText) return;

  if (Donemmynaija_geoState.distanceMeters === null) {
    badge.className = "Donemmynaija_badge Donemmynaija_badge_neutral";
    badge.textContent = "Checking GPS";
    distText.textContent = "Requesting device GPS at 1 Adoga Street, Awoyaya Bus Stop, Lekki, Lagos...";
    return;
  }

  if (Donemmynaija_geoState.inside) {
    badge.className = "Donemmynaija_badge Donemmynaija_badge_ok";
    badge.textContent = "Inside Compound";
    distText.textContent = `Verified inside compound • ${Donemmynaija_geoState.distanceMeters}m from center (Max ${Donemmynaija_SCHOOL_CONFIG.radiusMeters}m)`;
  } else {
    badge.className = "Donemmynaija_badge Donemmynaija_badge_err";
    badge.textContent = "Outside Compound";
    distText.textContent = `Outside perimeter • ${Donemmynaija_geoState.distanceMeters}m from 1 Adoga Street, Awoyaya Bus Stop, Lekki, Lagos`;
  }

  if (Donemmynaija_staffMarker && Donemmynaija_map && Donemmynaija_geoState.coords) {
    Donemmynaija_staffMarker.setLatLng(Donemmynaija_geoState.coords);
    Donemmynaija_map.panTo(Donemmynaija_geoState.coords);
  }
}

function Donemmynaija_detectRealGps() {
  if (!navigator.geolocation) {
    Donemmynaija_geoState = {
      inside: false,
      distanceMeters: null,
      label: "GPS Unavailable",
      coords: null
    };
    Donemmynaija_renderGeoStatus();
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const dist = Donemmynaija_haversineMeters(
        lat,
        lng,
        Donemmynaija_SCHOOL_CONFIG.lat,
        Donemmynaija_SCHOOL_CONFIG.lng
      );
      const inside = dist <= Donemmynaija_SCHOOL_CONFIG.radiusMeters;
      Donemmynaija_geoState = {
        inside,
        distanceMeters: dist,
        label: inside
          ? `Inside Compound (${dist}m)`
          : `Outside Compound (${dist}m)`,
        coords: [lat, lng]
      };
      Donemmynaija_renderGeoStatus();
    },
    (err) => {
      Donemmynaija_geoState = {
        inside: false,
        distanceMeters: null,
        label: "Location Permission Required",
        coords: null
      };
      Donemmynaija_renderGeoStatus();
      const punchEl = document.getElementById("Donemmynaija_punchFeedback");
      if (punchEl) {
        Donemmynaija_showFeedback(
          "Donemmynaija_punchFeedback",
          `Location access error (${err.message}). Enable GPS/Location on your phone or browser to verify you are at 1 Adoga Street, Awoyaya Bus Stop, Lekki, Lagos.`,
          "warn"
        );
      }
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

// FEEDBACK HELPER
function Donemmynaija_showFeedback(elId, message, type) {
  const el = document.getElementById(elId);
  el.hidden = false;
  el.className = `Donemmynaija_alert Donemmynaija_alert_${type}`;
  el.textContent = message;
}

// TIME IN & TIME OUT ENGINE
function Donemmynaija_handleTimeIn() {
  const staff = Donemmynaija_getActiveStaffRecord();
  if (!staff) return;

  if (!Donemmynaija_geoState.inside) {
    Donemmynaija_showFeedback(
      "Donemmynaija_punchFeedback",
      "Time In blocked: You must be inside the school compound at 1 Adoga Street, Awoyaya Bus Stop, Lekki, Lagos, Nigeria.",
      "err"
    );
    return;
  }

  if (staff.lockedAbsent) {
    Donemmynaija_showFeedback(
      "Donemmynaija_punchFeedback",
      "You are marked Absent for missing the 7:30 AM Time In window and cannot time in again today.",
      "err"
    );
    return;
  }

  if (staff.timeIn) {
    Donemmynaija_showFeedback("Donemmynaija_punchFeedback", `Time In already recorded today at ${staff.timeIn}.`, "warn");
    return;
  }

  const mins = Donemmynaija_getNowMinutes();
  const formatted = Donemmynaija_formatCurrentTime12h();

  // After 7:30 AM -> Absent & locked from timing in again
  if (mins > Donemmynaija_SCHOOL_CONFIG.timeInCutoffMinutes) {
    staff.status = "Absent";
    staff.lockedAbsent = true;
    staff.locationLabel = Donemmynaija_geoState.label;
    staff.excuse = `Past 7:30 AM cutoff (${formatted}) — marked Absent and locked`;
    Donemmynaija_saveStaff();
    Donemmynaija_renderWorkspace();
    Donemmynaija_showFeedback(
      "Donemmynaija_punchFeedback",
      `Time In is after 7:30 AM (${formatted}). You are recorded as Absent and cannot time in again today.`,
      "err"
    );
    return;
  }

  // Before 6:00 AM
  if (mins < Donemmynaija_SCHOOL_CONFIG.timeInStartMinutes) {
    Donemmynaija_showFeedback(
      "Donemmynaija_punchFeedback",
      `Time In opens at 6:00 AM. Current time is ${formatted}.`,
      "warn"
    );
    return;
  }

  // Valid Time In between 6:00 AM and 7:30 AM
  staff.timeIn = formatted;
  staff.locationLabel = Donemmynaija_geoState.label;
  staff.status = mins <= Donemmynaija_SCHOOL_CONFIG.graceEndMinutes ? "On Time" : "Grace Window";
  Donemmynaija_saveStaff();
  Donemmynaija_renderWorkspace();
  Donemmynaija_showFeedback(
    "Donemmynaija_punchFeedback",
    `Time In recorded at ${formatted} (${staff.status}). Time Out opens at 3:00 PM.`,
    "ok"
  );
}

function Donemmynaija_handleTimeOut() {
  const staff = Donemmynaija_getActiveStaffRecord();
  if (!staff) return;

  if (!Donemmynaija_geoState.inside) {
    Donemmynaija_showFeedback(
      "Donemmynaija_punchFeedback",
      "Time Out blocked: You must be inside the school compound at 1 Adoga Street, Awoyaya Bus Stop, Lekki, Lagos, Nigeria.",
      "err"
    );
    return;
  }

  if (staff.lockedAbsent || !staff.timeIn) {
    Donemmynaija_showFeedback(
      "Donemmynaija_punchFeedback",
      "Cannot Time Out without a valid 6:00 AM – 7:30 AM Time In record.",
      "err"
    );
    return;
  }

  const mins = Donemmynaija_getNowMinutes();
  const formatted = Donemmynaija_formatCurrentTime12h();

  if (mins < Donemmynaija_SCHOOL_CONFIG.timeOutStartMinutes) {
    Donemmynaija_showFeedback(
      "Donemmynaija_punchFeedback",
      `Time Out begins at 3:00 PM. Current time is ${formatted}.`,
      "warn"
    );
    return;
  }

  staff.timeOut = formatted;
  staff.locationLabel = Donemmynaija_geoState.label;
  staff.status = "Timed Out";
  Donemmynaija_saveStaff();
  Donemmynaija_renderWorkspace();
  Donemmynaija_showFeedback("Donemmynaija_punchFeedback", `Time Out recorded at ${formatted}.`, "ok");
}

// RENDER REGISTER & KPIS
function Donemmynaija_getBadgeClass(status) {
  if (status === "On Time" || status === "Timed Out") return "Donemmynaija_badge_ok";
  if (status === "Grace Window" || status === "Excused") return "Donemmynaija_badge_warn";
  if (status === "Absent") return "Donemmynaija_badge_err";
  return "Donemmynaija_badge_neutral";
}

function Donemmynaija_renderWorkspace() {
  const authSec = document.getElementById("Donemmynaija_authSection");
  const workSec = document.getElementById("Donemmynaija_workspaceSection");
  const logoutBtn = document.getElementById("Donemmynaija_logoutBtn");
  const activeStaff = Donemmynaija_getActiveStaffRecord();

  if (!activeStaff) {
    authSec.hidden = false;
    workSec.hidden = true;
    logoutBtn.hidden = true;
    return;
  }

  authSec.hidden = true;
  workSec.hidden = false;
  logoutBtn.hidden = false;

  document.getElementById("Donemmynaija_activeStaffName").textContent = `${activeStaff.name} (${activeStaff.id})`;
  document.getElementById("Donemmynaija_activeStaffMeta").textContent = `${activeStaff.role} • ${activeStaff.phone} • ${activeStaff.email}`;

  const statusBadge = document.getElementById("Donemmynaija_shiftStatusBadge");
  statusBadge.className = `Donemmynaija_badge ${Donemmynaija_getBadgeClass(activeStaff.status)}`;
  statusBadge.textContent = activeStaff.status;

  document.getElementById("Donemmynaija_timeInBtn").disabled = Boolean(activeStaff.lockedAbsent || activeStaff.timeIn);
  document.getElementById("Donemmynaija_timeOutBtn").disabled = Boolean(activeStaff.lockedAbsent || !activeStaff.timeIn || activeStaff.timeOut);

  document.getElementById("Donemmynaija_kpiTotalStaff").textContent = Donemmynaija_staffList.length;
  document.getElementById("Donemmynaija_kpiPresent").textContent = Donemmynaija_staffList.filter((s) => ["On Time", "Grace Window", "Timed Out"].includes(s.status)).length;
  document.getElementById("Donemmynaija_kpiAbsent").textContent = Donemmynaija_staffList.filter((s) => s.status === "Absent" || s.lockedAbsent).length;
  document.getElementById("Donemmynaija_kpiTimedOut").textContent = Donemmynaija_staffList.filter((s) => Boolean(s.timeOut)).length;

  const roleVal = document.getElementById("Donemmynaija_roleFilter").value;
  const statusVal = document.getElementById("Donemmynaija_statusFilter").value;
  const qVal = document.getElementById("Donemmynaija_searchStaffInput").value.trim().toLowerCase();

  const rows = Donemmynaija_staffList.filter((s) => {
    if (roleVal !== "ALL" && s.role !== roleVal) return false;
    if (statusVal !== "ALL" && s.status !== statusVal) return false;
    if (qVal) {
      const hay = `${s.name} ${s.phone} ${s.email} ${s.role}`.toLowerCase();
      if (!hay.includes(qVal)) return false;
    }
    return true;
  });

  const tbody = document.getElementById("Donemmynaija_attendanceTableBody");
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:20px; color:#64748b;">No staff attendance records yet.</td></tr>`;
  } else {
    tbody.innerHTML = rows.map((s) => `
      <tr>
        <td><strong>${s.name}</strong></td>
        <td>${s.role}</td>
        <td>${s.phone}</td>
        <td>${s.email}</td>
        <td>${s.timeIn || "—"}</td>
        <td>${s.timeOut || "—"}</td>
        <td>${s.locationLabel}</td>
        <td><span class="Donemmynaija_badge ${Donemmynaija_getBadgeClass(s.status)}">${s.status}${s.lockedAbsent ? " (Locked)" : ""}</span></td>
      </tr>
    `).join("");
  }

  setTimeout(() => {
    Donemmynaija_initMap();
    if (Donemmynaija_map) Donemmynaija_map.invalidateSize();
  }, 60);
}

// CSV EXPORT
function Donemmynaija_exportAttendanceCsv() {
  const headers = ["Staff_ID", "Full_Name", "Role", "Phone", "Email", "Time_In", "Time_Out", "Location", "Status", "Locked_Absent"];
  const lines = Donemmynaija_staffList.map((s) => [
    s.id, `"${s.name}"`, `"${s.role}"`, s.phone, s.email,
    s.timeIn || "", s.timeOut || "", `"${s.locationLabel}"`, s.status, s.lockedAbsent
  ].join(","));

  const blob = new Blob([[headers.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Divine_Grace_School_Staff_Attendance_Donemmynaija.csv";
  a.click();
  URL.revokeObjectURL(url);
}

// DOM INIT
document.addEventListener("DOMContentLoaded", () => {
  Donemmynaija_updateClockPill();
  setInterval(Donemmynaija_updateClockPill, 1000);

  const loginTab = document.getElementById("Donemmynaija_tabLogin");
  const signupTab = document.getElementById("Donemmynaija_tabSignup");
  const loginForm = document.getElementById("Donemmynaija_loginForm");
  const signupForm = document.getElementById("Donemmynaija_signupForm");

  loginTab.addEventListener("click", () => {
    loginTab.classList.add("Donemmynaija_tab_active");
    signupTab.classList.remove("Donemmynaija_tab_active");
    loginForm.hidden = false;
    signupForm.hidden = true;
  });

  signupTab.addEventListener("click", () => {
    signupTab.classList.add("Donemmynaija_tab_active");
    loginTab.classList.remove("Donemmynaija_tab_active");
    signupForm.hidden = false;
    loginForm.hidden = true;
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const idInput = document.getElementById("Donemmynaija_loginIdentifier").value.trim().toLowerCase();
    const passInput = document.getElementById("Donemmynaija_loginPassword").value;

    const match = Donemmynaija_staffList.find(
      (s) => (s.phone.toLowerCase() === idInput || s.email.toLowerCase() === idInput) && s.password === passInput
    );

    if (!match) {
      Donemmynaija_showFeedback("Donemmynaija_authFeedback", "Invalid phone number, email, or password.", "err");
      return;
    }

    Donemmynaija_setSession(match);
    Donemmynaija_detectRealGps();
    Donemmynaija_renderWorkspace();
  });

  signupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("Donemmynaija_signupName").value.trim();
    const phone = document.getElementById("Donemmynaija_signupPhone").value.trim();
    const email = document.getElementById("Donemmynaija_signupEmail").value.trim().toLowerCase();
    const role = document.getElementById("Donemmynaija_signupRole").value;
    const pass = document.getElementById("Donemmynaija_signupPassword").value;
    const confirm = document.getElementById("Donemmynaija_signupConfirm").value;

    if (pass !== confirm) {
      Donemmynaija_showFeedback("Donemmynaija_authFeedback", "Passwords do not match.", "err");
      return;
    }

    const exists = Donemmynaija_staffList.some((s) => s.phone === phone || s.email.toLowerCase() === email);
    if (exists) {
      Donemmynaija_showFeedback("Donemmynaija_authFeedback", "An account with this phone number or email already exists.", "warn");
      return;
    }

    const newStaff = {
      id: `DGS-STF-${String(Donemmynaija_staffList.length + 1).padStart(3, "0")}`,
      name,
      phone,
      email,
      password: pass,
      role,
      timeIn: null,
      timeOut: null,
      locationLabel: "Awaiting GPS Check",
      status: "Pending",
      lockedAbsent: false,
      excuse: ""
    };

    Donemmynaija_staffList.push(newStaff);
    Donemmynaija_saveStaff();
    Donemmynaija_setSession(newStaff);
    signupForm.reset();
    Donemmynaija_detectRealGps();
    Donemmynaija_renderWorkspace();
  });

  document.getElementById("Donemmynaija_logoutBtn").addEventListener("click", () => {
    Donemmynaija_setSession(null);
    Donemmynaija_renderWorkspace();
  });

  document.getElementById("Donemmynaija_timeInBtn").addEventListener("click", Donemmynaija_handleTimeIn);
  document.getElementById("Donemmynaija_timeOutBtn").addEventListener("click", Donemmynaija_handleTimeOut);
  document.getElementById("Donemmynaija_detectGpsBtn").addEventListener("click", Donemmynaija_detectRealGps);

  const excuseModal = document.getElementById("Donemmynaija_excuseModal");
  document.getElementById("Donemmynaija_openExcuseBtn").addEventListener("click", () => { excuseModal.hidden = false; });
  document.getElementById("Donemmynaija_closeExcuseBtn").addEventListener("click", () => { excuseModal.hidden = true; });
  document.getElementById("Donemmynaija_excuseForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const staff = Donemmynaija_getActiveStaffRecord();
    if (staff) {
      staff.status = "Excused";
      staff.excuse = document.getElementById("Donemmynaija_excuseReason").value.trim();
      Donemmynaija_saveStaff();
      Donemmynaija_renderWorkspace();
    }
    e.target.reset();
    excuseModal.hidden = true;
  });

  ["Donemmynaija_roleFilter", "Donemmynaija_statusFilter"].forEach((id) => {
    document.getElementById(id).addEventListener("change", Donemmynaija_renderWorkspace);
  });
  document.getElementById("Donemmynaija_searchStaffInput").addEventListener("input", Donemmynaija_renderWorkspace);
  document.getElementById("Donemmynaija_exportBtn").addEventListener("click", Donemmynaija_exportAttendanceCsv);

  Donemmynaija_renderWorkspace();
});