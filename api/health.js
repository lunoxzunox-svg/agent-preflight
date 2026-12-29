export default function handler(req,res){res.setHeader('Access-Control-Allow-Origin','*');res.status(200).json({ok:true,service:'agent-preflight',version:'v46',profile:'worldwide-agentic-web-mvp/0.3',agents:8,ts:new Date().toISOString()})}

