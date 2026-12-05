/** Barghchi-style header interactions */
function initSiteHeader() {
  const account = document.querySelector(".head-account");
  const btn = account?.querySelector(".head-account-btn");
  if (!account || !btn) return;

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    account.classList.toggle("open");
  });

  document.addEventListener("click", () => {
    account.classList.remove("open");
  });

  account.querySelector(".head-account-menu")?.addEventListener("click", (e) => {
    e.stopPropagation();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initSiteHeader);
} else {
  initSiteHeader();
}
