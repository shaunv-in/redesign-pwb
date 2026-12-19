// Password gate for /WAA, run by middleware.js. The page is the shop's bay door; the right password rolls it up.
// Pictures live in public/bay-door, outside the gate. The password is kept only as a salted hash and is not case sensitive.
const SALT = "hexlight", HASH = "4be426c9f8c32ae1088ddfcb0745db6d3c6f524efedf9fa35f70f8f3454f4892", COOKIE = "waa_auth", HOME = "/WAA/";
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
const NO = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" };

const PAGE = `<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Winnipeg Auto Aesthetics</title><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#34435f"><link rel="icon" href="/bay-door/icon.png">
<meta property="og:title" content="Winnipeg Auto Aesthetics"><meta property="og:description" content="Private preview"><meta property="og:image" content="https://shaunvincent.net/bay-door/og.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" as="image" href="/bay-door/shut.webp" type="image/webp">
<style>
@font-face{font-family:"Radio Canada";src:url(/bay-door/radio.woff2) format("woff2");font-weight:300 700;font-display:swap}
*{box-sizing:border-box}html{background:#111316;color-scheme:dark}body{margin:0;height:100svh;overflow:hidden;background:#34435f;font:600 1rem/1.3 "Radio Canada",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
h1{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0}
.zoom{position:fixed;inset:0;transform-origin:50% 54.2%}.scene{position:absolute;left:50%;top:50%;width:max(100vw,calc(100svh*1.42857));aspect-ratio:2400/1680;transform:translate(-50%,-50%)}
.scene>img{position:absolute;inset:0;width:100%;height:100%;display:block}
.shut{pointer-events:none;clip-path:polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,34.5% 37%,65.5% 37%,65.5% 71.75%,34.5% 71.75%,34.5% 37%)}
.way{position:absolute;left:34.5%;top:37%;width:31%;height:34.75%;overflow:hidden;container-type:size;background:#0b0c0e}.way img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:30% 50%}.way::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 5cqw 1.5cqw rgba(0,0,0,.7);pointer-events:none}
.door{position:absolute;inset:0;background:url(/bay-door/shut.webp) 50% 56.7%/322.58% 287.77%;display:grid;place-items:center;z-index:1}
form{display:grid;gap:.6rem;width:min(88cqw,21.5rem);padding:1rem 1.1rem .7rem;background:#14171b;color:#eef4fa;box-shadow:0 1rem 2.2rem -.6rem rgba(6,10,20,.75)}label{font-size:1rem}
.row{display:flex}input{flex:1;min-width:0;height:3rem;padding:0 1rem;border:0;border-radius:0;background:#262b31;color:#eef4fa;font:inherit;font-size:1.05rem;letter-spacing:.06em;caret-color:#5ce1e6}input:focus{outline:2px solid #5ce1e6;outline-offset:2px}
button{flex:none;position:relative;isolation:isolate;height:3rem;margin-left:-.1rem;padding:0 1.7rem 0 1.5rem;border:0;background:none;color:#042022;font:inherit;cursor:pointer}button::before{content:"";position:absolute;inset:0;z-index:-1;background:#5ce1e6;clip-path:polygon(0 0,calc(100% - .8rem) 0,100% 50%,calc(100% - .8rem) 100%,0 100%)}button:hover::before{background:#eef4fa}button:focus-visible{outline:2px solid #eef4fa;outline-offset:3px}button:disabled{cursor:default}
#bad{margin:0;min-height:1.3em;font-size:.92rem;font-weight:400;color:#a7b1bb}
canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}.veil{position:fixed;inset:0;background:#111316;opacity:0;pointer-events:none}
@media (prefers-reduced-motion:no-preference){
 .no .door{animation:rattle .42s}@keyframes rattle{20%{transform:translateY(-2.2%)}45%{transform:none}65%{transform:translateY(-1%)}}
 .go .door{transform:translateY(-101%);transition:transform 1.55s cubic-bezier(.55,.03,.25,1)}.go .shut{opacity:0;transition:opacity 1.1s .2s}.go .zoom{transform:scale(3.3);transition:transform 1.5s 1.05s cubic-bezier(.65,0,.3,1)}.go canvas{opacity:0;transition:opacity .9s 1s}
}
.go .veil{opacity:1;transition:opacity .55s 2.05s}@media (prefers-reduced-motion:reduce){.go .veil{transition:opacity .3s}}
</style></head><body><h1>Winnipeg Auto Aesthetics, private preview</h1>
<div class="zoom"><div class="scene"><img class="open" src="/bay-door/open.webp" alt="" fetchpriority="low"><div class="way"><img src="/bay-door/inside.webp" alt="" fetchpriority="low"><div class="door"><form method="post" action="/WAA/login"><label for="pw">Private preview. Password?</label><div class="row"><input id="pw" name="password" type="password" required autofocus autocomplete="current-password" autocapitalize="characters" spellcheck="false" aria-describedby="bad"><button type="submit">Open</button></div><input type="hidden" name="next" value="%NEXT%"><p id="bad" role="alert">%BAD%</p></form></div></div><img class="shut" src="/bay-door/shut.webp" alt=""></div></div>
<canvas id="snow" aria-hidden="true"></canvas><div class="veil"></div>
<script>
(function(){var f=document.forms[0],b=f.querySelector("button"),bad=document.getElementById("bad"),R=document.documentElement,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
f.addEventListener("submit",function(e){if(!window.fetch)return;e.preventDefault();b.disabled=true;bad.textContent="";R.classList.remove("no");
 fetch(f.action,{method:"POST",body:new FormData(f),headers:{"x-gate":"1"}}).then(function(r){if(r.status===204){var to=f.elements.next.value||"/WAA/";document.activeElement.blur();R.classList.add("go");
  fetch(to).then(function(r){return r.text()}).then(function(h){(h.match(/\\/WAA\\/(?:app|anybody|radio|car|shadow|logo)[\\w.-]*\\.[0-9a-f]{8}\\.\\w+/g)||[]).forEach(function(u){fetch(u).catch(function(){})})}).catch(function(){});
  setTimeout(function(){location.replace(to)},still?350:2650)}else{void f.offsetWidth;R.classList.add("no");bad.textContent=r.status===401?"That's not it. Try again.":"Something stuck. Try again.";b.disabled=false;f.elements.password.select()}}).catch(function(){b.disabled=false;bad.textContent="No connection. Try again."})});
if(still)return;var c=document.getElementById("snow"),g=c.getContext("2d"),W,H,s=[],d=Math.min(2,devicePixelRatio||1);function size(){W=c.width=innerWidth*d;H=c.height=innerHeight*d}size();addEventListener("resize",size);
for(var i=0;i<130;i++)s.push({x:Math.random(),y:Math.random(),z:.25+Math.pow(Math.random(),2.2)*.9,p:Math.random()*6.3});var l=0;
(function t(n){requestAnimationFrame(t);var k=Math.min(.05,(n-l)/1000||0);l=n;g.clearRect(0,0,W,H);g.fillStyle="#e6eefb";s.forEach(function(q){q.y+=k*(.035+.085*q.z);q.x+=k*(.012+.02*Math.sin(n/1900+q.p))*q.z;if(q.y>1.02){q.y=-.02;q.x=Math.random()}if(q.x>1.02)q.x=-.02;g.globalAlpha=.22+.5*q.z*.8;g.beginPath();g.arc(q.x*W,q.y*H,(.7+1.9*q.z)*d,0,6.3);g.fill()})})(0)})();
</script></body></html>`;

const page = (next, bad) => new Response(PAGE.replace("%NEXT%", next.replace(/[^\w\-./?=&%#]/g, "")).replace("%BAD%", bad ? "That's not it. Try again." : ""), { status: bad ? 401 : 200, headers: { ...NO, "content-type": "text/html; charset=utf-8" } });
const local = (n) => (typeof n === "string" && n.startsWith(HOME) && !n.startsWith(HOME + "login") ? n : HOME);

// returns a Response to send, or undefined to let the request through
export async function waaGate(req, url) {
  const rest = url.pathname.slice(4);
  if (url.pathname.slice(0, 4) !== "/WAA" || rest === "") return Response.redirect(new URL("/WAA" + (rest || "/") + url.search, url.origin), 308);
  const token = await sha(SALT + HASH + "cookie"), cookie = req.headers.get("cookie") || "", authed = cookie.split(";").some((c) => c.trim() === `${COOKIE}=${token}`);
  if (rest.replace(/\/$/, "") === "/login") {
    if (req.method !== "POST") return Response.redirect(new URL(HOME, url.origin), 302);
    let form; try { form = await req.formData(); } catch { return page(HOME, true); }
    const next = local(form.get("next")), quiet = req.headers.get("x-gate") === "1", ok = (await sha(SALT + String(form.get("password") || "").trim().toUpperCase())) === HASH;
    if (!ok) return quiet ? new Response(null, { status: 401, headers: NO }) : page(next, true);
    const set = { ...NO, "set-cookie": `${COOKIE}=${token}; Path=/WAA; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000` };
    return quiet ? new Response(null, { status: 204, headers: set }) : new Response(null, { status: 303, headers: { ...set, location: next } });
  }
  if (authed) return;
  // files get a plain refusal: a web page answered in place of a picture is how caches go wrong
  return rest === "/" || (req.headers.get("accept") || "").includes("text/html") ? page(local(url.pathname + url.search), false) : new Response("Locked", { status: 401, headers: NO });
}
