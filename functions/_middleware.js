// Only the production Pages alias moves. Branch and deployment URLs stay independent.
const legacy = "bible-study-tutor.pages.dev";
const canonical = "https://biblestudytutor.org";

export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  if (url.origin === canonical && url.pathname === "/api/visitor-country") {
    // Never forward IPs, coordinates, city names or other Cloudflare metadata.
    const code = request.cf?.country;
    const country = typeof code === "string" && /^[A-Z]{2}$/.test(code) && code !== "XX" ? code : null;
    return Response.json({ country }, {
      headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" }
    });
  }
  if (url.hostname !== legacy) return next();

  // The browser can only read the original guest's local storage on this origin.
  if (url.pathname === "/guest-recovery") return next();
  if (url.pathname === "/guest-recovery/original" && request.method === "GET") {
    // If both domains already have a guest, let the visitor access the original
    // without replacing either. Expo Router expects the homepage path at startup.
    const home = await env.ASSETS.fetch(new URL("/", url).href);
    const response = new Response(home.body, home);
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store");
    return new HTMLRewriter().on("head", {
      element(head) {
        head.prepend(`<script>try{if(localStorage.getItem("bible-study-tutor-client-key"))history.replaceState(null,"","/");else location.replace("https://biblestudytutor.org/")}catch{location.replace("/guest-recovery")}</script>`, { html: true });
      }
    }).transform(response);
  }

  // Use a fixed origin even for paths starting with a double slash.
  return Response.redirect(canonical + url.pathname + url.search, 301);
}
