import crypto from 'crypto';

const toolDefs = [
  ['cipherhash', 'SHA-256 hash of input text. Argument: input.'],
  ['jsonmedic', 'Validate and pretty-print JSON. Argument: input (JSON text).'],
  ['jwtlens', 'Decode a JWT header and claims without verifying the signature. Argument: input (token).'],
  ['cronspeak', 'Explain a 5-field cron expression. Argument: input, e.g. "0 9 * * 1-5".'],
  ['regexforge', 'Count regex matches. Arguments: pattern and text, or input as "pattern ||| text". A bare input is validated as a pattern; email/url/uuid/date/number return a ready pattern.'],
  ['base64bridge', 'Base64 encode input, or decode with mode "decode" or a "dec:" prefix. Argument: input.'],
  ['contrastlab', 'WCAG contrast ratio for two hex colours. Arguments: foreground and background, or input like "#111111 #ffffff".'],
  ['textsignal', 'Text statistics: words, characters, sentences, reading time and top words. Argument: input.']
];
const tools = toolDefs.map(([name, description]) => ({
  name,
  description: 'Agent Preflight specialist: ' + description,
  inputSchema: {
    type: 'object',
    properties: {
      input: { type: 'string' },
      text: { type: 'string' },
      pattern: { type: 'string' },
      flags: { type: 'string' },
      mode: { type: 'string', enum: ['encode', 'decode'] },
      foreground: { type: 'string' },
      background: { type: 'string' }
    }
  }
}));
const toolNames = new Set(toolDefs.map(([name]) => name));

function inputOf(args) {
  const value = args.input ?? args.text ?? args.value ?? '';
  return typeof value === 'string' ? value : JSON.stringify(value);
}
function need(input, name) {
  if (!String(input).trim()) throw new Error(name + ' needs a non-empty input');
  return String(input);
}
function b64urlJson(part) {
  return JSON.parse(Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
}
const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const weekdays = ['sun','mon','tue','wed','thu','fri','sat'];
function cronField(value, unit, min, max, names) {
  const label = (token) => {
    const lower = token.toLowerCase();
    if (names && names.includes(lower)) return lower;
    const n = Number(token);
    if (!Number.isInteger(n) || n < min || n > max) throw new Error('invalid cron ' + unit + ': ' + token);
    return names ? names[n - min] || String(n) : String(n);
  };
  if (value === '*') return 'every ' + unit;
  return value.split(',').map((part) => {
    const [range, step] = part.split('/');
    let text;
    if (range === '*') text = 'every ' + unit;
    else if (range.includes('-')) { const [a, b] = range.split('-'); text = label(a) + ' to ' + label(b); }
    else text = unit + ' ' + label(range);
    if (step !== undefined) {
      if (!/^\d+$/.test(step) || Number(step) < 1) throw new Error('invalid cron step: ' + part);
      text += ', every ' + step;
    }
    return text;
  }).join('; ');
}
function explainCron(input) {
  const fields = need(input, 'cronspeak').trim().split(/\s+/);
  if (fields.length !== 5) throw new Error('cronspeak needs a 5-field cron expression: minute hour day-of-month month day-of-week');
  const [minute, hour, dom, month, dow] = fields;
  const parts = [
    cronField(minute, 'minute', 0, 59),
    cronField(hour, 'hour', 0, 23),
    cronField(dom, 'day-of-month', 1, 31),
    cronField(month, 'month', 1, 12, months),
    cronField(dow, 'day-of-week', 0, 7, weekdays)
  ];
  let when = '';
  if (/^\d+$/.test(minute) && /^\d+$/.test(hour)) when = 'At ' + hour.padStart(2, '0') + ':' + minute.padStart(2, '0') + '. ';
  return when + 'Schedule: ' + parts.join(', ') + ' (minute=' + minute + ', hour=' + hour + ', day-of-month=' + dom + ', month=' + month + ', day-of-week=' + dow + ').';
}
function runRegex(args, input) {
  const known = {
    email: '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}',
    url: 'https?://[^\\s]+',
    uuid: '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}',
    date: '\\d{4}-\\d{2}-\\d{2}',
    number: '-?\\d+(?:\\.\\d+)?'
  };
  let pattern = args.pattern;
  let text = args.text;
  if (!pattern && input.includes('|||')) { const bits = input.split('|||'); pattern = bits[0].trim(); text = bits.slice(1).join('|||').trim(); }
  if (!pattern && known[input.trim().toLowerCase()]) return 'Pattern for ' + input.trim().toLowerCase() + ': /' + known[input.trim().toLowerCase()] + '/';
  if (!pattern) pattern = need(input, 'regexforge').trim();
  let flags = String(args.flags || 'g');
  if (!flags.includes('g')) flags += 'g';
  const re = new RegExp(pattern, flags);
  if (text === undefined || text === null || text === '') return 'Valid regex: /' + re.source + '/' + re.flags + '. Pass text (or "pattern ||| text") to count matches.';
  const matches = [...String(text).matchAll(re)].map((m) => m[0]);
  return matches.length + ' match(es) for /' + re.source + '/' + re.flags + (matches.length ? ': ' + matches.slice(0, 20).join(', ') : '');
}
function luminance(hex) {
  let h = hex.replace('#', '');
  if (/^[0-9a-fA-F]{3}$/.test(h)) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error('contrastlab needs hex colours like #111111');
  const channel = (i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}
function runContrast(args, input) {
  const found = String(input).match(/#?[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) || [];
  const fg = args.foreground || args.fg || found[0];
  const bg = args.background || args.bg || found[1];
  if (!fg || !bg) throw new Error('contrastlab needs two hex colours, e.g. "#111111 #ffffff"');
  const l1 = luminance(String(fg));
  const l2 = luminance(String(bg));
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const verdict = (limit) => ratio >= limit ? 'pass' : 'fail';
  return 'Contrast ' + fg + ' on ' + bg + ': ' + ratio.toFixed(2) + ':1. WCAG AA normal text ' + verdict(4.5) + ', AA large text ' + verdict(3) + ', AAA normal text ' + verdict(7) + '.';
}
function runText(input) {
  const text = need(input, 'textsignal');
  const words = text.trim().split(/\s+/).filter(Boolean);
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).length;
  const freq = {};
  for (const w of words) { const key = w.toLowerCase().replace(/[^a-z0-9'-]/g, ''); if (key.length > 2) freq[key] = (freq[key] || 0) + 1; }
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w, n]) => w + ' (' + n + ')').join(', ');
  return words.length + ' words, ' + text.length + ' characters, ' + sentences + ' sentence(s), average word length ' + (words.length ? (words.join('').length / words.length).toFixed(1) : '0') + ', reading time about ' + Math.max(1, Math.round(words.length / 200)) + ' min' + (top ? ', top words: ' + top : '') + '.';
}
function runTool(name, args) {
  const input = inputOf(args);
  if (name === 'cipherhash') return 'sha256:' + crypto.createHash('sha256').update(need(input, name)).digest('hex');
  if (name === 'jsonmedic') return JSON.stringify(JSON.parse(need(input, name)), null, 2);
  if (name === 'base64bridge') {
    const decode = args.mode === 'decode' || input.startsWith('dec:');
    const body = input.startsWith('dec:') ? input.slice(4) : need(input, name);
    return decode ? Buffer.from(body.trim(), 'base64').toString('utf8') : Buffer.from(body, 'utf8').toString('base64');
  }
  if (name === 'jwtlens') {
    const parts = need(input, name).trim().split('.');
    if (parts.length !== 3) throw new Error('jwtlens needs a three-part JWT');
    const claims = b64urlJson(parts[1]);
    const expiry = claims.exp ? (claims.exp * 1000 > Date.now() ? 'not expired, expires ' : 'expired ') + new Date(claims.exp * 1000).toISOString() : 'no exp claim';
    return JSON.stringify({ header: b64urlJson(parts[0]), claims, expiry, signature_verified: false }, null, 2);
  }
  if (name === 'cronspeak') return explainCron(input);
  if (name === 'regexforge') return runRegex(args, input);
  if (name === 'contrastlab') return runContrast(args, input);
  if (name === 'textsignal') return runText(input);
  throw new Error('unknown tool: ' + name);
}

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET') return res.status(200).json({ jsonrpc: '2.0', id: null, result: { name: 'agent-preflight', version: 'v57', protocol: 'nsdeploy-agent-mcp/v1', network: 'agent_preflight', front_man: 'preflight_concierge', tools } });
  if (req.method !== 'POST') return res.status(405).json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'POST only' } });
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return res.status(400).json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); }
  }
  body = body || {};
  const id = body.id ?? null;
  const reply = (result) => res.status(200).json({ jsonrpc: '2.0', id, result });
  const fail = (code, message) => res.status(200).json({ jsonrpc: '2.0', id, error: { code, message } });
  if (body.method === 'initialize') return reply({ protocolVersion: (body.params && body.params.protocolVersion) || '2025-03-26', capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'agent-preflight', version: 'v57' } });
  if (body.method === 'ping') return reply({});
  if (typeof body.method === 'string' && body.method.startsWith('notifications/')) return res.status(202).end();
  if (body.method === 'tools/list') return reply({ tools });
  if (body.method === 'tools/call') {
    const params = body.params || {};
    if (!toolNames.has(params.name)) return fail(-32602, 'Unknown tool: ' + params.name);
    try {
      const result = runTool(params.name, params.arguments || {});
      return reply({ content: [{ type: 'text', text: result }], structuredContent: { tool: params.name, result, settlement: 'simulated' }, isError: false });
    } catch (e) {
      return reply({ content: [{ type: 'text', text: 'Error: ' + e.message }], isError: true });
    }
  }
  return fail(-32601, 'Method not found: ' + body.method);
}
