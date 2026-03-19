/**
 * Daomei Tip Agent — Autonomous AI Tipping Bot
 * 
 * Monitors GitHub repos for merged PRs, evaluates contribution quality
 * via AI reasoning, and tips contributors with USDT using Tether WDK.
 * 
 * Track: 💸 Tipping Bot — Tether Hackathon Galactica
 */

import dotenv from 'dotenv';
import { TipAgent } from './agent.js';
import { WDKWallet } from './wallet.js';
import { GitHubMonitor } from './github.js';
import { AIEvaluator } from './evaluator.js';
import { createServer } from './dashboard.js';

dotenv.config();

async function main() {
  console.log(`
  ╔═══════════════════════════════════════╗
  ║     🤖 Daomei Tip Agent v1.0.0       ║
  ║     Powered by Tether WDK            ║
  ╚═══════════════════════════════════════╝
  `);

  // 1. Initialize Tether WDK Wallet
  console.log('🔐 Initializing WDK wallet...');
  const wallet = new WDKWallet({
    seed: process.env.WDK_SEED,
    network: process.env.WDK_NETWORK || 'sepolia',
    provider: process.env.WDK_PROVIDER || 'https://sepolia.drpc.org',
  });
  await wallet.initialize();
  console.log(`✅ Wallet ready | Address: ${wallet.getAddress()}`);
  console.log(`💰 Balance: ${await wallet.getBalance()} USDT`);

  // 2. Initialize GitHub Monitor
  console.log('\n📡 Setting up GitHub monitor...');
  const repos = (process.env.GITHUB_REPOS || '').split(',').filter(Boolean);
  const github = new GitHubMonitor({
    token: process.env.GITHUB_TOKEN,
    repos,
    pollInterval: parseInt(process.env.POLL_INTERVAL || '60') * 1000,
  });

  // 3. Initialize AI Evaluator
  console.log('🧠 Initializing AI evaluator...');
  const evaluator = new AIEvaluator({
    apiKey: process.env.AI_API_KEY,
    baseUrl: process.env.AI_BASE_URL || 'https://api.openai.com/v1',
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    tipMin: parseFloat(process.env.TIP_MIN || '0.5'),
    tipMax: parseFloat(process.env.TIP_MAX || '50'),
  });

  // 4. Create the Tip Agent
  const agent = new TipAgent({ wallet, github, evaluator });

  // 5. Start dashboard server
  const port = parseInt(process.env.PORT || '3080');
  const server = createServer(agent, port);
  console.log(`\n📊 Dashboard: http://localhost:${port}`);

  // 6. Start monitoring
  console.log('\n🚀 Agent started! Monitoring for merged PRs...\n');
  agent.start();

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down...');
    agent.stop();
    server.close();
    process.exit(0);
  });
}

main().catch(err => {
  console.error('❌ Fatal error:', err.message);
  process.exit(1);
});
