/* ==========================================================================
   Divine Grace School Staff Work Attendance — School Config & Storage Seed
   Address: 1 Adoga Street, Awoyaya Bus Stop, Lekki, Lagos, Nigeria
   Developed by Donemmynaija Software Development
   ========================================================================== */

const Donemmynaija_SCHOOL_CONFIG = {
  schoolName: "Divine Grace School",
  address: "1 Adoga Street, Awoyaya Bus Stop, Lekki, Lagos, Nigeria",
  lat: 6.4718,
  lng: 3.7024,
  radiusMeters: 150,
  timeInStartMinutes: 6 * 60,       // 06:00 AM
  graceEndMinutes: 7 * 60,          // 07:00 AM
  timeInCutoffMinutes: 7 * 60 + 30, // 07:30 AM — after this is Absent & locked
  timeOutStartMinutes: 15 * 60      // 03:00 PM
};

const Donemmynaija_INITIAL_STAFF = [];