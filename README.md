# Agent Preflight — the trust desk for the Open Agentic Web

Live: https://open-agentic-web-lunox3.vercel.app

Discover, verify, consent, call, pay, and build reputation — with visible trust boundaries.

## What runs live

- GET /api/health — service health (version v57)
- POST /api/call — 8 specialist agents, x402 402 challenge then simulated proof retry
- GET /api/a2a — A2A agent card (version v57)
- GET|POST /api/mcp — MCP initialize, tools/list and real tools/call for the 8 specialists (cipherhash SHA-256, jsonmedic, jwtlens, cronspeak, regexforge, base64bridge, contrastlab, textsignal), with CORS OPTIONS
- /agent-manifest.json — official networks format, chat concierge with data-agent-check markers

## Conformance evidence

- Official Stage 1 conformance: **PASS 26/26** (scripted), 30 Dec 2026 — run https://github.com/lunoxzunox-svg/agent-preflight/actions/runs/52577827467
- MCP `tools/call` executes the 8 specialist tools for real at https://open-agentic-web-lunox3.vercel.app/api/mcp (for example `cipherhash` returns the SHA-256 of its input).

## Honest boundaries

Settlement is **simulated**: payment proof is simulated/testnet and no real USDC settlement or wallet ownership is claimed. BYOK keys are session-only and never stored or sent to peers.

## Run locally

Serve this folder statically; API functions are Vercel serverless functions in api/.
