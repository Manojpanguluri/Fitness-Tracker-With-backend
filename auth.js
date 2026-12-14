api("me").then(({email}) => {
  const name = email.split("@")[0];
  const values = {welcomeName: "Welcome, " + name, profileName: name,
    profileEmail: email, profileAvatar: name[0].toUpperCase()};
  for (const [id, value] of Object.entries(values)) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  }
}).catch(error => {
  const element = document.querySelector("#profileEmail, #welcomeName");
  if (element) element.textContent = error.message;
});

if (document.getElementById("totalGoals")) {
  api("summary").then(summary => {
    document.getElementById("totalGoals").textContent = summary.goals;
    document.getElementById("totalDays").textContent = summary.days;
    document.getElementById("totalMinutes").textContent = summary.minutes;
  }).catch(error => { document.getElementById("profileEmail").textContent = error.message; });
}
