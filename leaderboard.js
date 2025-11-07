// --- Default leaderboard data ---
const defaultPlayers = [
  { name: "Sonal", joules: 210 },
  { name: "Prem", joules: 190 },
  { name: "Abhay", joules: 175 },
  { name: "Ankesh", joules: 160 },
  { name: "Rajan", joules: 140 },
  { name: "Parth", joules: 120 },
  { name: "Soundarya", joules: 90 },
  { name: "Samvit", joules: 0 },
];

// --- Load leaderboard from localStorage or defaults ---
function loadLeaderboard() {
  const saved = localStorage.getItem("ecostepLeaderboard");
  return saved ? JSON.parse(saved) : defaultPlayers;
}

// --- Save leaderboard ---
function saveLeaderboard(data) {
  localStorage.setItem("ecostepLeaderboard", JSON.stringify(data));
}

// --- Render leaderboard ---
function renderLeaderboard() {
  const tbody = document.querySelector("#leaderboard tbody");
  tbody.innerHTML = "";

  let data = loadLeaderboard();
  data.sort((a, b) => b.joules - a.joules);

  data.forEach((p, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${p.name}</td>
      <td>${p.joules.toFixed(1)} J</td>
    `;
    tbody.appendChild(row);
  });
}

// --- Reset leaderboard ---
document.getElementById("resetBtn").addEventListener("click", () => {
  if (confirm("Reset all scores?")) {
    localStorage.removeItem("ecostepLeaderboard");
    renderLeaderboard();
  }
});

// --- Initialize ---
renderLeaderboard();
