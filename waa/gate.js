// Password gate for /WAA, run by middleware.js. A plain login page; its font, icon and link image live in public/bay-door, outside the gate. The password is kept only as a salted hash and is not case sensitive.
const SALT = "hexlight", HASH = "4be426c9f8c32ae1088ddfcb0745db6d3c6f524efedf9fa35f70f8f3454f4892", COOKIE = "waa_auth", HOME = "/WAA/";
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
const NO = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" };

const PAGE = `<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Winnipeg Auto Aesthetics</title><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#131415"><link rel="icon" href="/bay-door/icon.png">
<meta property="og:title" content="Winnipeg Auto Aesthetics"><meta property="og:description" content="Private preview"><meta property="og:image" content="https://shaunvincent.net/bay-door/og.jpg"><meta name="twitter:card" content="summary_large_image">
<style>
@font-face{font-family:Barlow;src:url(/bay-door/barlow-400.woff2) format("woff2");font-weight:400;font-display:swap}@font-face{font-family:Barlow;src:url(/bay-door/barlow-600.woff2) format("woff2");font-weight:600;font-display:swap}
*{box-sizing:border-box}html{background:#131415;color-scheme:dark}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px;background:#131415;color:#f4f4f2;font:400 1.0625rem/1.5 Barlow,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
form{width:min(100%,380px);display:grid;gap:22px}svg{width:84px;display:block}.leaf{fill:#5ce1e6}
h1{margin:0;font-size:1.5rem;font-weight:600;line-height:1.2}p{margin:8px 0 0;color:#b6b9bb}label{display:block;font-weight:600}
input{width:100%;height:52px;margin-top:6px;padding:0 14px;border:1.5px solid #4a4e52;border-radius:6px;background:#1b1c1e;color:#f4f4f2;font:inherit;font-size:1.125rem;letter-spacing:.04em}input:focus{outline:2px solid #5ce1e6;outline-offset:2px;border-color:#5ce1e6}
button{height:52px;border:0;border-radius:6px;background:#f4f4f2;color:#131415;font:600 1.0625rem Barlow,"Helvetica Neue",Arial,sans-serif;cursor:pointer}button:hover{background:#fff}button:focus-visible{outline:2px solid #5ce1e6;outline-offset:3px}button:disabled{opacity:.6;cursor:default}
#bad{margin:0;min-height:1.5em;color:#f2a9a9;font-size:.95rem}.bad input{border-color:#e07a7a}
</style></head><body><form method="post" action="/WAA/login">
<svg viewBox="0 0 200 83.8" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M0 0L12.3 1.3L27.7 46.1L42.3 1.3L62.3 54L55.8 69.4L42.9 34L27.5 76ZM87.3 0L102.5 .2L140.2 82.7L124.2 79.4L94.6 13.4L67 77.4L50.4 83.8ZM153.2 0L163.9 .2L200 83.8L181.3 77.4L173.5 56.7L142.6 56.7L135.1 70.4L129.5 55ZM158.3 15.4L170.6 47.1L145.8 47.1Z"/><path class="leaf" d="M95.4 41.1L92.8 46.7L90.7 46.2L91.8 53L88.8 50.9L87.8 52.8L83.6 51.6L85.1 55.4L83.3 57.1L89.4 61.9L88.8 64.3L94.8 63.3L94.7 68L96.1 68L96 63.3L102 64.3L101.4 61.9L107.5 57.1L105.7 55.4L107.2 51.6L103 52.8L102 50.9L99 53L100.1 46.2L98 46.7Z"/></svg>
<div><h1>Winnipeg Auto Aesthetics</h1><p>A private preview of a concept site. It needs a password.</p></div>
<div><label for="pw">Password</label><input id="pw" name="password" type="password" required autofocus autocomplete="current-password" autocapitalize="characters" spellcheck="false" aria-describedby="bad"></div>
<input type="hidden" name="next" value="%NEXT%"><p id="bad" role="alert">%BAD%</p>
<button type="submit">Open</button></form>
<script>
(function(){var f=document.forms[0],b=f.querySelector("button"),bad=document.getElementById("bad");
f.addEventListener("submit",function(e){if(!window.fetch)return;e.preventDefault();b.disabled=true;bad.textContent="";f.classList.remove("bad");
 fetch(f.action,{method:"POST",body:new FormData(f),headers:{"x-gate":"1"}}).then(function(r){if(r.status===204){var to=f.elements.next.value||"/WAA/";
  fetch(to).then(function(r){return r.text()}).then(function(h){(h.match(/\\/WAA\\/(?:app2?|barlow|archivo|hero)[\\w.-]*\\.[0-9a-f]{8}\\.\\w+/g)||[]).forEach(function(u){fetch(u).catch(function(){})})}).catch(function(){}).then(function(){location.replace(to)})}
  else{f.classList.add("bad");bad.textContent=r.status===401?"That's not it. Try again.":"Something stuck. Try again.";b.disabled=false;f.elements.password.select()}}).catch(function(){b.disabled=false;bad.textContent="No connection. Try again."})})})();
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
