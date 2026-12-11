/* =========================================================
   BOOT – dijalankan terakhir setelah semua file dimuat
   ========================================================= */
if (!location.hash) location.hash = state.user ? "home" : "login";
route();
