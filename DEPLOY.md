# Deploying Euchre'd to euchred.willconraddesign.com

The whole game is one static file: `site/index.html`. It needs no server. Online games connect players directly to each other over WebRTC, using PeerJS's free public broker to match game codes.

## 1. Host it (Netlify, free)
1. Go to https://app.netlify.com/drop and sign in or sign up.
2. Drag the `site` folder onto the page. You get a URL like `random-name-123.netlify.app`. Open it and check the game loads.
3. Optional: in **Site configuration → Change site name**, rename it to something like `willconrad-euchre`.

## 2. Point the subdomain at it
1. In Netlify, go to **Domain management → Add a domain** and enter `euchred.willconraddesign.com`. Confirm the prompt that you own the domain.
2. At your DNS provider (GoDaddy: My Products → DNS; Namecheap: Domain List → Manage → Advanced DNS), add one record:

   | Type  | Host / Name | Value / Points to             | TTL     |
   |-------|-------------|-------------------------------|---------|
   | CNAME | `euchred`   | `<your-site>.netlify.app`     | default |

3. Wait about 5–30 minutes for DNS to update. Netlify then sets up HTTPS automatically through Let's Encrypt. HTTPS is required for online play.

## 3. Play
- **Host online:** shows a 5-letter code and a **Copy link** button (`https://euchred.willconraddesign.com/?room=CODE`).
- **Joining:** your partner opens the link, or types the code and presses Join.
- Both humans sit as partners. The two AI opponents use the difficulty set in the host's Settings.

## Updating
After any code change, run `node build.mjs`, then `cp web/index.html site/index.html`, and drag `site` onto the site's **Deploys** tab in Netlify.

## Caveats
- PeerJS's public broker is shared and free, which is fine for casual games. If it ever becomes unreliable, the fix is to run your own PeerServer (one small Node app) or switch to Cloudflare Durable Objects. The game logic stays the same.
- A few strict corporate or school networks block WebRTC. Home Wi-Fi and phone networks work.

## "Not secure" warning
The browser shows this when the page loads over `http://` or when Netlify has not issued the certificate yet.
1. Open `https://euchred.willconraddesign.com` (with the **s**). Type it in; a bookmark or old link may point at `http://`.
2. In Netlify: **Domain management → HTTPS → Verify DNS configuration**, then **Provision certificate**. This works only after the CNAME record resolves, and can take up to an hour.
3. Once the certificate shows as active, turn on **Force HTTPS** in the same panel so `http://` redirects.
4. Until step 2 finishes, use the `https://<your-site>.netlify.app` address. It is secure from the first minute.
Online play needs HTTPS, so wait for the certificate before inviting your partner.
