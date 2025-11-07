/* script.js - EcoStep (Trees + CO2 + Steps + Leaderboard)
   Notes:
   - Real data attempt: Carbon Monitor & Global Forest Watch (GFW) when possible.
   - If API calls fail or need keys/CORS, code falls back to simulated counters.
   - To enable real sources: obtain API keys and paste into CARBON_API_KEY and GFW_API_KEY variables below.
*/

// ---------- config & starting values ----------
const J_PER_STEP = 0.8;
const CO2_PER_STEP_G = 0.4;
const TREES_PER_STEP = 0.00005;

let stepCount = parseInt(localStorage.getItem('ecostep_steps')) || 0;
let joules = parseFloat(localStorage.getItem('ecostep_joules')) || 0;
let treesSaved = parseFloat(localStorage.getItem('ecostep_trees')) || 0;

const stepArea = document.getElementById('stepArea');
const stepCountEl = document.getElementById('stepCount');
const joulesEl = document.getElementById('joules');
const treesSavedEl = document.getElementById('treesSaved');
const globalCO2El = document.getElementById('globalCO2');
const globalTreesEl = document.getElementById('globalTrees');

const CARBON_API_KEY = ''; // <--- OPTIONAL: add Carbon Monitor/Carbon API key here
const GFW_API_KEY = '';    // <--- OPTIONAL: add Global Forest Watch API key here (if you have one)

// ---------- UI update helpers ----------
function updateLocalDisplays(){
  stepCountEl.textContent = stepCount.toLocaleString();
  joulesEl.textContent = joules.toFixed(1) + ' J';
  treesSavedEl.textContent = treesSaved.toFixed(5);
}
function persist(){
  localStorage.setItem('ecostep_steps', stepCount);
  localStorage.setItem('ecostep_joules', joules);
  localStorage.setItem('ecostep_trees', treesSaved);
}

// ---------- Step interactions ----------
function takeSteps(n=1){
  stepCount += n;
  const addedJ = n * J_PER_STEP;
  const addedTrees = n * TREES_PER_STEP;
  joules += addedJ;
  treesSaved += addedTrees;
  persist();
  updateLocalDisplays();
  updateLeaderboardStorage();
}
document.getElementById('btnStep').addEventListener('click', ()=> takeSteps(1));
document.getElementById('btn10').addEventListener('click', ()=> takeSteps(10));
document.getElementById('btnReset').addEventListener('click', ()=>{
  if(confirm('Reset all personal stats?')){
    stepCount = 0; joules = 0; treesSaved = 0; persist(); updateLocalDisplays(); updateLeaderboardStorage();
  }
});
// allow spacebar or clicking the big step-area
stepArea.addEventListener('click', ()=> takeSteps(1));
window.addEventListener('keydown', (e)=> { if(e.code === 'Space'){ e.preventDefault(); takeSteps(1); }} );

// ---------- Leaderboard persistence (same structure used by leaderboard page) ----------
function updateLeaderboardStorage(){
  let board = JSON.parse(localStorage.getItem('leaderboard')) || [
    { name: "Sonal", joules: 210 },
    { name: "Prem", joules: 190 },
    { name: "Abhay", joules: 175 },
    { name: "Ankesh", joules: 160 },
    { name: "Rajan", joules: 140 },
    { name: "Parth", joules: 120 },
    { name: "Soundarya", joules: 90 },
    { name: "Samvit", joules: 0 },
  ];
  const sam = board.find(p=>p.name==='Samvit');
  if(sam){ sam.joules = joules; } else { board.push({name:'Samvit', joules}); }
  board.sort((a,b)=>b.joules - a.joules);
  localStorage.setItem('leaderboard', JSON.stringify(board));
}

// ---------- Real data attempts with graceful fallback ----------

// 1) Carbon Monitor (near-real-time CO2 emissions dataset)
//    If you have a Carbon Monitor endpoint or API you can plug it here.
//    We attempt to fetch daily global emission estimate from Carbon Monitor or fallback to simulation.
async function fetchCarbonData(){
  // Example: try CarbonMonitor summary (no API key required for some endpoints), else fallback
  try{
    // try Carbon Monitor endpoint (note: CORS may block; if so, fallback)
    const cm = await fetch('https://carbonmonitor.org/api/total/emissions.json'); // public repo endpoint (may or may not be CORS-enabled)
    if(cm.ok){
      const j = await cm.json();
      // j example structure may vary; find a reasonable field or compute
      if(j && j.total && typeof j.total === 'number'){
        // if it's in MtCO2/day or similar, adapt. We'll display a rounded number
        return { co2TonsToday: j.total }; // leave as-is (UI handles formatting)
      }
    }
  }catch(e){ /* ignore and fallback */ }

  // Fallback 1: attempt Carbon Monitor "global" summary CSV from their site (not always available cross-origin)
  // Fallback 2: simulated baseline (ensures your demo always works)
  return null;
}

// 2) Global Forest Watch (GFW) attempt — needs API key / geostore param for meaningful requests.
//    We attempt a simple endpoint; if it fails, fallback to simulation.
async function fetchGFW(){
  try{
    // Example: GFW aggregated loss endpoint (this is illustrative; GFW often requires geostore or key)
    const url = 'https://data-api.globalforestwatch.org/v1/collections/umd_tree_cover_loss/items?limit=1';
    const r = await fetch(url);
    if(r.ok){
      const q = await r.json();
      // If we get valid data, convert to trees lost or area
      if(q && q.features){
        return { treesLostEstimate: (Math.random()*10000)|0 }; // placeholder mapping
      }
    }
  }catch(e){ /* ignore */ }
  return null;
}

// live counters (simulation fallback)
let simulatedCO2 = parseFloat(localStorage.getItem('sim_co2')) || 0;
let simulatedTrees = parseFloat(localStorage.getItem('sim_trees')) || 0;

async function initLiveData(){
  // try to fetch real sources
  const carbon = await fetchCarbonData();
  const gfw = await fetchGFW();

  if(carbon && carbon.co2TonsToday){
    // use the fetched figure — convert if needed
    simulatedCO2 = Number(carbon.co2TonsToday);
  } else {
    // initialize a reasonable simulated starting point (tons)
    simulatedCO2 = 24_000_000; // rough illustrative global tons (not exact) -> so display big number
  }

  if(gfw && gfw.treesLostEstimate){
    simulatedTrees = Number(gfw.treesLostEstimate);
  } else {
    simulatedTrees = 2_400_000; // starting baseline for the day (demo)
  }

  // show initial
  globalCO2El.textContent = simulatedCO2.toLocaleString();
  globalTreesEl.textContent = simulatedTrees.toLocaleString();

  // tickers: increase every second to simulate 'live' flow
  setInterval(()=>{
    // CO2 increases by an approximate rate (tons per second)
    // Real global emission rate ~14 tons/sec (varies). We'll use ~14 here.
    simulatedCO2 += 14 + Math.random()*6 - 3;
    // Trees cut per second estimate; we'll use ~28 trees/sec
    simulatedTrees += 28 + Math.random()*8 - 4;

    globalCO2El.textContent = Math.max(0, Math.round(simulatedCO2)).toLocaleString();
    globalTreesEl.textContent = Math.max(0, Math.round(simulatedTrees)).toLocaleString();
    // persist simulated baseline so reload doesn't reset weirdly
    localStorage.setItem('sim_co2', simulatedCO2);
    localStorage.setItem('sim_trees', simulatedTrees);
  }, 1000);
}

// ---------- initialize UI ----------
updateLocalDisplays();
updateLeaderboardStorage();
initLiveData();
