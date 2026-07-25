const base = process.env.GATEWAY_SMOKE_URL || "http://localhost:8787";

async function main() {
  const health = await fetch(`${base}/health`);
  console.log("health", health.status, await health.json());

  const unpaid = await fetch(`${base}/discover?q=algorand+yield`);
  console.log("discover unpaid status", unpaid.status);
  const body = await unpaid.text();
  console.log("discover unpaid body (first 400):", body.slice(0, 400));
  if (unpaid.status !== 402) {
    throw new Error(`Expected 402, got ${unpaid.status}`);
  }
  console.log("SMOKE OK — unpaid discover returns 402");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
