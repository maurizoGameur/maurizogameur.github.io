// site.js — MaurizoGameur (LIVE auto + partenaires)

const CHANNEL = "maurizogameur";

function uptimeUrl(channel){
  return "https://api.allorigins.win/raw?url=" +
    encodeURIComponent("https://decapi.me/twitch/uptime/" + channel);
}

async function isChannelLive(channel){
  const url = uptimeUrl(channel) + "&_=" + Date.now(); // anti-cache
  const res = await fetch(url, { cache: "no-store" });
  const txt = (await res.text()).trim().toLowerCase();
  return !txt.includes("offline");
}

/* ===== MON STREAM ===== */

function setMode(isLive){
  document.documentElement.classList.toggle("is-live", isLive);
  document.documentElement.classList.toggle("is-off", !isLive);

  const dot = document.querySelector("[data-live-dot]");
  const label = document.querySelector("[data-live-label]");
  const liveBtn = document.querySelector("[data-live-btn]");
  const twitchBtn = document.querySelector("[data-twitch-btn]");
  const offlineArea = document.querySelector("[data-offline-area]");
  const liveArea = document.querySelector("[data-live-area]");

  if(dot){
    dot.classList.toggle("live", isLive);
    dot.classList.toggle("off", !isLive);
  }
  if(label){
    label.textContent = isLive ? "EN DIRECT" : "OFFLINE";
  }
  if(liveBtn) liveBtn.style.display = isLive ? "inline-flex" : "none";
  if(twitchBtn) twitchBtn.style.display = isLive ? "none" : "inline-flex";

  if(offlineArea) offlineArea.style.display = isLive ? "none" : "block";
  if(liveArea) liveArea.style.display = isLive ? "block" : "none";

  updateNowPlaying(isLive);
}

async function checkMyLive(){
  try{
    const live = await isChannelLive(CHANNEL);
    setMode(live);
  }catch(e){
    console.log("MyLive error:", e);
    setMode(false);
  }
}

/* ===== PARTENAIRES ===== */

function setSuggestedCard(el, live){
  el.classList.toggle("is-live", live);

  const dot = el.querySelector(".pDot");
  const text = el.querySelector(".pText");

  if(dot){
    dot.classList.toggle("live", live);
    dot.classList.toggle("off", !live);
  }
  if(text){
    text.textContent = live ? "LIVE" : "OFF";
  }

  // mini lecteur vidéo : chargé seulement quand le streamer est en live
  const box = el.querySelector("[data-mini]");
  if(box){
    if(live){
      if(!box.firstChild){
        const ch = el.getAttribute("data-channel");
        box.innerHTML = '<iframe title="Live de ' + ch + '" loading="lazy" allowfullscreen ' +
          'src="https://player.twitch.tv/?channel=' + ch + '&parent=maurizogameur.github.io&autoplay=false&muted=true"></iframe>';
      }
      box.hidden = false;
    }else{
      box.hidden = true;
      box.innerHTML = "";
    }
  }
}

async function checkSuggested(){
  const cards = document.querySelectorAll("[data-suggest][data-channel]");

  for(const el of cards){
    const ch = el.getAttribute("data-channel");
    try{
      const live = await isChannelLive(ch);
      setSuggestedCard(el, live);
    }catch(e){
      setSuggestedCard(el, false);
    }
  }
}

/* ===== GO ===== */

checkMyLive();
checkSuggested();
setInterval(checkMyLive, 60000);
setInterval(checkSuggested, 60000);

/* ===== V3 : Discord en ligne + étincelles ===== */
async function checkDiscord(){
  const el = document.querySelector("[data-discord-count]");
  if(!el) return;
  try{
    const r = await fetch("https://discord.com/api/v9/invites/7ARVD5hzR9?with_counts=true");
    const d = await r.json();
    if(d.approximate_presence_count != null){
      el.textContent = "🟢 " + d.approximate_presence_count + " en ligne • " + d.approximate_member_count + " membres";
    }
  }catch(e){ /* on garde le texte par défaut */ }
}
function makeSparks(){
  const box = document.querySelector(".sparks");
  if(!box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for(let i = 0; i < 16; i++){
    const s = document.createElement("i");
    const size = 3 + Math.random() * 4;
    s.style.cssText = "left:" + (Math.random() * 100) + "%;width:" + size + "px;height:" + size +
      "px;animation-duration:" + (5 + Math.random() * 6) + "s;animation-delay:" + (Math.random() * 8) + "s";
    box.appendChild(s);
  }
}
checkDiscord();
makeSparks();

/* ===== Jeu en cours (Twitch) ou dernier jeu joué (jeu.txt) ===== */
async function getTwitchGame(channel){
  const url = "https://api.allorigins.win/raw?url=" +
    encodeURIComponent("https://decapi.me/twitch/game/" + channel) + "&_=" + Date.now();
  const res = await fetch(url, { cache: "no-store" });
  const txt = (await res.text()).trim();
  const low = txt.toLowerCase();
  if(!txt || low.includes("error") || low.includes("not found")) return "";
  return txt;
}

async function getLastGame(){
  const res = await fetch("./jeu.txt?_=" + Date.now(), { cache: "no-store" });
  if(!res.ok) return "";
  return (await res.text()).trim().split("\n")[0].trim();
}

async function updateNowPlaying(isLive){
  const el = document.querySelector("[data-now]");
  if(!el) return;
  let label = "", game = "";
  try{
    if(isLive){
      game = await getTwitchGame(CHANNEL);
      label = "🔴 En direct : ";
    }
    if(!game){
      game = await getLastGame();
      label = "🎮 Dernier jeu joué : ";
    }
  }catch(e){ /* on garde ce qu'on a */ }

  if(!game){ el.hidden = true; return; }
  el.textContent = label;
  const b = document.createElement("b");
  b.textContent = game;
  el.appendChild(b);
  el.hidden = false;
}
