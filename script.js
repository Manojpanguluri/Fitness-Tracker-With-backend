// This code runs when the goal form is submitted.
const goalForm = document.getElementById("goalForm");
const goalMessage = document.getElementById("goalMessage");
const goalValue = document.getElementById("goalValue");
const goalStatus = document.getElementById("goalStatus");
const goalList = document.getElementById("goalList");
// Draw every saved goal for the logged-in user.
function showGoals(userGoals) {
  goalList.replaceChildren();
  const targets = userGoals.map(goal => goal.target);
  document.getElementById("planned").textContent = targets.reduce((sum, value) => sum + value, 0);
  document.getElementById("types").textContent = new Set(userGoals.map(goal => goal.activity)).size;
  document.getElementById("longest").textContent = targets.reduce((max, value) => Math.max(max, value), 0);

  userGoals.forEach(function (goal) {
    const savedGoal = document.createElement("p");
    savedGoal.textContent = `${goal.target} min ${goal.activity}`;
    savedGoal.className = "saved-goal";
    goalList.appendChild(savedGoal);
  });

  const goalCount = userGoals.length;
  goalValue.textContent = goalCount === 0 ? "No goals yet" : `${goalCount} goal${goalCount === 1 ? "" : "s"} saved`;
  goalStatus.textContent = goalCount === 0 ? "Add goals below to begin." : "Goals added for today:";
  goalStatus.className = goalCount === 0 ? "small text-secondary mt-3 mb-2" : "small text-success mt-3 mb-2";
}

async function showWeek() {
  const {week, today} = await api("summary");
  const date = new Date(today + "T12:00:00Z");
  const format = options => date.toLocaleDateString(undefined, {...options, timeZone: "UTC"});
  document.getElementById("todayDate").textContent = format({weekday:"long", month:"long", day:"numeric"});
  document.getElementById("weekTotal").textContent = Object.values(week).reduce((a,b) => a+b, 0) + " min";
  const chart = document.getElementById("weekChart");
  chart.replaceChildren();
  const peak = Math.max(1, ...Object.values(week));
  date.setUTCDate(date.getUTCDate() - 6);
  for (let i = 0; i < 7; i++) {
    const minutes = week[date.toISOString().slice(0,10)] || 0;
    const group = document.createElement("div");
    group.className = "bar-group";
    const value = document.createElement("span");
    value.textContent = minutes;
    const bar = document.createElement("div");
    bar.className = i === 6 ? "bar today" : "bar";
    bar.style.height = (minutes / peak * 72) + "%";
    const label = document.createElement("span");
    label.textContent = format({weekday:"short"});
    group.append(value, bar, label);
    chart.append(group);
    date.setUTCDate(date.getUTCDate() + 1);
  }
}

const saveButton = goalForm.querySelector("button");
saveButton.disabled = true;
Promise.all([api("goals").then(showGoals), showWeek()])
  .catch(error => { goalMessage.textContent = error.message; })
  .finally(() => { saveButton.disabled = false; });

goalForm.addEventListener("submit", async event => {
  event.preventDefault();
  const button = goalForm.querySelector("button");
  button.disabled = true;
  try {
    const activity = goalForm.elements.activity.value;
    const target = Number(goalForm.elements.target.value);
    showGoals(await api("goals", {activity, target}));
    await showWeek().catch(() => { document.getElementById("weekTotal").textContent = "Refresh to update"; });
    goalMessage.textContent = `Your ${target}-minute ${activity.toLowerCase()} goal is saved.`;
  } catch (error) {
    goalMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
