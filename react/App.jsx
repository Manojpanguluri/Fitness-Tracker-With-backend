import { useState } from "react";
import "./style.css";

// Small reusable card component.
function ProgressCard({ icon, title, value, goal, percent, color }) {
  return (
    <div className="card progress-card">
      <div className="icon">{icon}</div>
      <p>{title}</p>
      <h3>{value} <small>/ {goal}</small></h3>
      <div className="progress-line">
        <div className={color} style={{ width: percent + "%" }}></div>
      </div>
      <span>{percent}% complete</span>
    </div>
  );
}

export default function App() {
  // These values change when the user saves a goal.
  const [activity, setActivity] = useState("Walking");
  const [minutes, setMinutes] = useState(30);
  const [message, setMessage] = useState("");

  function saveGoal(event) {
    event.preventDefault(); // Keeps the page from refreshing.
    setMessage(`Preview: ${minutes} minutes of ${activity.toLowerCase()}.`);
  }

  return (
    <>
      <header className="top-bar">
        <strong>MoveDaily</strong>
        <nav>
          <a href="#dashboard">Dashboard</a>
          <a href="#goal">Goal</a>
          <a href="#tips">Tips</a>
        </nav>
      </header>

      <main id="dashboard" className="container">
        <section className="welcome">
          <p>Design preview · Sample data</p>
          <h1>Good morning, Alex!</h1>
          <span>Small steps today create a stronger tomorrow.</span>
        </section>

        <h2>Today's progress</h2>
        <section className="card-grid">
          <ProgressCard icon="👟" title="Steps" value="7,240" goal="10,000" percent={72} color="green" />
          <ProgressCard icon="🔥" title="Calories" value="420" goal="600 kcal" percent={70} color="orange" />
          <ProgressCard icon="💧" title="Water" value="5" goal="8 glasses" percent={62} color="blue" />
        </section>

        <section id="goal" className="goal-section">
          <div>
            <h2>Add a daily goal</h2>
            <p>Choose one activity for today.</p>
            <form onSubmit={saveGoal}>
              <label>Activity</label>
              <select value={activity} onChange={(event) => setActivity(event.target.value)}>
                <option>Walking</option>
                <option>Running</option>
                <option>Cycling</option>
                <option>Yoga</option>
              </select>

              <label>Target in minutes</label>
              <input
                type="number"
                min="1"
                value={minutes}
                onChange={(event) => setMinutes(event.target.value)}
              />

              <button type="submit">Preview goal</button>
              <strong className="message">{message}</strong>
            </form>
          </div>

          <div className="weekly-card">
            <h2>Weekly activity</h2>
            <p>210 active minutes this week</p>
            <div className="chart">
              <i style={{ height: "45%" }}></i>
              <i style={{ height: "70%" }}></i>
              <i style={{ height: "55%" }}></i>
              <i style={{ height: "85%" }}></i>
              <i style={{ height: "64%" }}></i>
              <i style={{ height: "40%" }}></i>
              <i style={{ height: "78%" }}></i>
            </div>
            <div className="days"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
          </div>
        </section>

        <section id="tips" className="tips">
          <h2>Quick wellness tips</h2>
          <div className="tip-grid">
            <article>🧘<h3>Take a stretch break</h3><p>Stretch for two minutes every hour.</p></article>
            <article>🥤<h3>Carry water</h3><p>Keep a bottle nearby to stay hydrated.</p></article>
            <article>🌙<h3>Rest well</h3><p>A regular bedtime helps your body recover.</p></article>
          </div>
        </section>
      </main>

      <footer>© 2026 MoveDaily Fitness Tracker</footer>
    </>
  );
}
