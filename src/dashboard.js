/**
 * Dashboard — Simple web UI for monitoring the Tip Agent
 */

import express from 'express';

export function createServer(agent, port = 3080) {
  const app = express();

  app.get('/', (req, res) => {
    const data = agent.getDashboardData();
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Daomei Tip Agent Dashboard</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', sans-serif; background: #0f0f23; color: #e0e0e0; padding: 40px; }
    h1 { color: #4ade80; margin-bottom: 20px; font-size: 2em; }
    .status { display: inline-block; padding: 4px 16px; border-radius: 20px; font-size: 14px;
      background: ${data.status === 'running' ? 'rgba(74,222,128,0.15)' : 'rgba(239,68,68,0.15)'};
      color: ${data.status === 'running' ? '#4ade80' : '#ef4444'}; margin-left: 12px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; margin: 20px 0; }
    .card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
      border-radius: 12px; padding: 20px; }
    .card h3 { color: #22d3ee; margin-bottom: 12px; font-size: 14px; text-transform: uppercase; letter-spacing: 1px; }
    .metric { font-size: 2.5em; font-weight: bold; color: #f0f0f0; }
    .label { font-size: 12px; color: #888; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid rgba(255,255,255,0.06); font-size: 13px; }
    th { color: #22d3ee; font-weight: 600; }
    .tip-amount { color: #4ade80; font-weight: bold; }
    .mono { font-family: 'Courier New', monospace; font-size: 12px; color: #94a3b8; }
    footer { margin-top: 40px; text-align: center; color: #555; font-size: 12px; }
  </style>
  <meta http-equiv="refresh" content="30">
</head>
<body>
  <h1>🤖 Daomei Tip Agent <span class="status">${data.status}</span></h1>

  <div class="grid">
    <div class="card">
      <h3>💰 Wallet</h3>
      <div class="mono">${data.wallet.address.slice(0, 20)}...</div>
      <div class="label">Network: ${data.wallet.network}</div>
    </div>
    <div class="card">
      <h3>📊 PRs Processed</h3>
      <div class="metric">${data.stats.processed}</div>
    </div>
    <div class="card">
      <h3>💸 Tips Sent</h3>
      <div class="metric">${data.stats.tipped}</div>
      <div class="label">Total: ${data.wallet.totalAmount.toFixed(2)} USDT</div>
    </div>
    <div class="card">
      <h3>⏭️ Skipped</h3>
      <div class="metric">${data.stats.skipped}</div>
    </div>
  </div>

  <div class="card" style="margin-top: 20px">
    <h3>🧠 Recent Evaluations</h3>
    <table>
      <tr><th>PR</th><th>Author</th><th>Quality</th><th>Tip?</th><th>Amount</th><th>Reasoning</th></tr>
      ${data.recentEvaluations.map(e => `
        <tr>
          <td>${e.pr_repo || ''}#${e.pr_number || ''}</td>
          <td>@${e.pr_author || ''}</td>
          <td>${e.quality_score || 0}/10</td>
          <td>${e.should_tip ? '✅' : '❌'}</td>
          <td class="tip-amount">${e.should_tip ? e.tip_amount + ' USDT' : '-'}</td>
          <td>${e.reasoning || ''}</td>
        </tr>
      `).join('')}
    </table>
  </div>

  <div class="card" style="margin-top: 20px">
    <h3>📡 Monitored Repos</h3>
    <p>${data.repos.join(', ') || 'None configured'}</p>
  </div>

  <footer>Powered by Tether WDK • Daomei AI Team • Hackathon Galactica 2026</footer>
</body>
</html>`);
  });

  app.get('/api/status', (req, res) => {
    res.json(agent.getDashboardData());
  });

  return app.listen(port, () => {
    console.log(`📊 Dashboard running on http://localhost:${port}`);
  });
}
