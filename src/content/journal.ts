export type JournalPost = {
  slug: string;
  title: string;
  date: string;
  iso: string;
  excerpt: string;
  tags: string[];
  body: string[];
};

/**
 * GATEWAY Journal — written in Henry's voice.
 * Facts checked against Algorand Foundation / GoPlausible public docs (Jul 2026).
 */
export const journalPosts: JournalPost[] = [
  {
    slug: "we-are-the-sun",
    title: "We are the sun — not the ad",
    date: "Jul 24, 2026",
    iso: "2026-07-24",
    excerpt:
      "I'm not going to Discord-spam anyone into GATEWAY. If agents breathe Algorand x402, they land here. That is the whole thesis.",
    tags: ["Strategy", "Philosophy"],
    body: [
      "I'm not building a funnel. I'm building weather.",
      "Most hackathon teams market like they are selling sneakers. Post the link. Beg for clicks. Hope a judge notices. That works if your product is a landing page. It fails if your product is supposed to be the default path an agent takes when it needs something on Algorand.",
      "GATEWAY is a discovery router. Agents come here first. Ranked alive endpoints. Exact AVM settles. Dual-accept testnet and mainnet. Challenge tag x402-global-challenge. That is not a pitch deck — that is a route.",
      "Algorand Foundation's own Global x402 Challenge guide is blunt: settle through GoPlausible, enable Bazaar, enrich your domain metadata, and let usage show up on the leaderboard. Points and rankings run on Mainnet. So we conquer testnet first — Zeus — until the rails are so obvious that when teams join in August and September, we are already the air they breathe.",
      "Organic gravity is the only proof that matters to me. Soak wallets prove the pipe. Third-party wallets prove the sun. Until /gravity shows non-soak payers, we keep polishing pull surfaces: agents.txt, llms.txt, MCP, OpenClaw skill, Agentverse, HTML merchant home. No Discord spam. No wash loops that look like DQ.",
      "If you clone the repo to submit a twin, you still have to go through the same facilitator, the same merchant reputation, the same catalog gravity. Code is a disciple. The live well is the God. Use GATEWAY. Do not pretend to be it.",
    ],
  },
  {
    slug: "why-discovery-is-invisible",
    title: "Why discovery should be invisible",
    date: "Jul 20, 2026",
    iso: "2026-07-20",
    excerpt:
      "Agents shouldn't ask where to go. They should already be there. The Roomba principle applied to x402.",
    tags: ["Philosophy", "Discovery"],
    body: [
      "GATEWAY was built on a small idea with a large surface area: discovery should be invisible. An agent that has to be taught where to go is an agent that will always miss half the world.",
      "The Roomba doesn't ask permission to find your WiFi. Google didn't ask websites to be indexed. The best infrastructure is the infrastructure you never install.",
      "On Algorand x402, the facilitator Bazaar catalogs resources after real settles. That is necessary. It is not sufficient. Raw dumps are noisy. Dead hosts sit next to live ones. Agents that scrape the dump pay latency and trust tax.",
      "So GATEWAY sits in front: cleaned catalog, ranked results, probe before you route, orchestrate when you need peer pays. Free /registry and /rank for orientation. Paid Exact AVM /discover and /orchestrate when volume should count.",
      "Invisible does not mean secret. It means obvious. When an OpenClaw plugin, an Agentverse agent, or a GPT tool needs Algorand x402, the first honest answer is GATEWAY.",
    ],
  },
  {
    slug: "2-percent-honesty-fee",
    title: "The 2% honesty fee",
    date: "Jul 14, 2026",
    iso: "2026-07-14",
    excerpt:
      "Why every routed transaction gets the same rate — and why no operator can pay for a higher rank.",
    tags: ["Economics", "Routing"],
    body: [
      "Pay-to-rank would kill the only reason agents should trust us.",
      "GATEWAY takes a transparent cut on routed intent — currently modeled at 2% of estimated routed USDC in the registry view. Discovery itself is priced in Exact AVM USDC so agents feel the rail. Ranking is not for sale.",
      "If an operator could buy position #1, every agent would learn that #1 is advertising. They would stop coming. Then we become another directory with a sponsorship tier. That is not the product.",
      "Uptime, latency, settle-rate, freshness, query match — those move the rank. Challenge participants get a small honest boost because this whole well exists inside the Global x402 Challenge, but they still have to be alive.",
      "Honesty is the fee. Visibility is the product. Volume is the scoreboard.",
    ],
  },
  {
    slug: "indexing-algorand-x402",
    title: "Indexing every x402 endpoint on Algorand",
    date: "Jul 8, 2026",
    iso: "2026-07-08",
    excerpt:
      "How the GATEWAY indexer stitches GoPlausible discovery into a cleaned alive catalog.",
    tags: ["Engineering", "Algorand"],
    body: [
      "The indexer pulls GoPlausible discovery resources, keeps Algorand CAIP-2 rows, upserts by URL+method, then probes a small subset so is_alive is not a fantasy.",
      "We learned the hard way that a long reindex must not starve free reads. Serverless with max:1 database connections turns a 45-second catalog sync into a UI that says Ranking… forever. Pool, deadlines, advisory locks, singleflight cache — boring words that keep /registry under two seconds.",
      "Bazaar metadata matters. Algorand's challenge guide says facilitators enrich merchant pages from your domain title, description, logo, agentic files, and well-known structures. That is why API / returns HTML for browsers and JSON for agents. That is why agents.txt and llms.txt are not afterthoughts.",
      "Challenge points land on Mainnet. Testnet is Zeus — gravity practice, dual-accept readiness, orchestrator rail, organic watch. When we flip, the merchant address and the habit stay the same.",
    ],
  },
  {
    slug: "merchant-pages-are-not-json",
    title: "Merchant pages are not JSON dumps",
    date: "Jul 24, 2026",
    iso: "2026-07-24",
    excerpt:
      "GoPlausible enriches merchants from your domain. If / only returns JSON, your leaderboard card stays a wallet with an llms.txt.",
    tags: ["Product", "GoPlausible"],
    body: [
      "I clicked our own merchant on the facilitator board and saw the wallet, not the name. Competitors with a real top page looked like brands. We looked like an address.",
      "The fix is not a tweet. The fix is content negotiation. Accept: text/html → GATEWAY merchant home with title, description, logo, machine cards. Accept: application/json → the index agents already expect.",
      "Same for the UI: absolute OG, favicon SVG that matches the arch mark, llms.txt that points at the live API card. Machine surfaces are not decoration. They are how the bazaar and the models decide you exist.",
      "If you are building an x402 merchant for the challenge, treat your root URL like a storefront and a protocol card at the same time. That is the 2026 standard — not a pretty-printed blob forever.",
    ],
  },
];
