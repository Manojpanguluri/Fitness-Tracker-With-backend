api("logout", {}).then(() => {
  document.querySelector("h1").textContent = "You are logged out";
}).catch(() => {
  document.querySelector("h1").textContent = "Logout failed. Refresh to retry.";
});
