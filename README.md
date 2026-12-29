# Agent Preflight — the trust desk for the Open Agentic Web

Live: https://open-agentic-web-lunox3.vercel.app

Discover, verify, consent, call, pay, and build reputation — with visible trust boundaries.

## What runs live

- GET /api/health — service health
- POST /api/call — 8 specialist agents, x402 402 challenge then simulated proof retry
- GET /api/a2a — A2A agent card
- GET|POST /api/mcp — MCP tools/list + initialize
- /agent-manifest.json — official networks format, chat concierge with data-agent-check markers

## Honest boundaries

Payment proof is simulated/testnet; no real USDC settlement or wallet ownership is claimed. BYOK keys are session-only and never stored or sent to peers.

## Run locally

Serve this folder statically; API functions are Vercel serverless functions in api/.
