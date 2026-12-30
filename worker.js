// Cloudflare : sert le site et garde l'adresse de paiement utilisée par index.html.
import paiement from "./netlify/functions/paiement.mjs";

export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname === "/.netlify/functions/paiement") return paiement(req);
    return env.ASSETS.fetch(req);
  },
};
