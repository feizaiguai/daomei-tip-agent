# Daomei Tip Agent 🤖💸

> **Autonomous AI Tipping Agent** — Powered by Tether WDK

An AI-driven autonomous tipping bot that monitors GitHub repositories, evaluates contribution quality using LLM reasoning, and automatically tips contributors with USDT via Tether WDK self-custodial wallets.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│              Daomei Tip Agent               │
├─────────────┬───────────────┬───────────────┤
│  GitHub     │  AI Reasoning │  Tether WDK   │
│  Monitor    │  Engine       │  Wallet       │
│             │               │               │
│ • Watch PRs │ • Evaluate    │ • Self-custody│
│ • Detect    │   quality     │ • USDT tips   │
│   merges    │ • Decide tip  │ • On-chain    │
│ • Get diff  │   amount      │ • Multi-chain │
└─────────────┴───────────────┴───────────────┘
```

## 🔑 Key Features

- **🤖 AI-Powered Evaluation**: Uses GPT to analyze PR quality, complexity, and impact
- **💸 Autonomous USDT Tipping**: Self-custodial wallet via Tether WDK — no intermediary
- **🔐 Non-Custodial**: Agent controls its own wallet with BIP-39 seed phrase
- **📊 Smart Tip Calculation**: Tips scale with contribution quality (0.5 - 50 USDT)
- **🔄 Real-time Monitoring**: Watches GitHub repos for merged PRs
- **📝 Full Audit Trail**: Every tip decision is logged with reasoning

## 🚀 Quick Start

```bash
# 1. Clone and install
git clone https://github.com/YOUR_REPO/daomei-tip-agent.git
cd daomei-tip-agent
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your API keys

# 3. Run setup wizard
npm run setup

# 4. Start the agent
npm start
```

## ⚙️ Configuration

Create a `.env` file:

```env
# Tether WDK
WDK_SEED=your-12-word-mnemonic-phrase-here
WDK_NETWORK=sepolia

# GitHub
GITHUB_TOKEN=ghp_xxxxxxxxxxxx
GITHUB_REPOS=owner/repo1,owner/repo2

# AI (OpenAI compatible)
AI_API_KEY=your-api-key
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini

# Agent Settings
TIP_MIN=0.5
TIP_MAX=50
POLL_INTERVAL=60
```

## 📋 How It Works

1. **Monitor**: Agent polls GitHub API for newly merged PRs
2. **Analyze**: AI evaluates each PR's code quality, complexity, and impact
3. **Decide**: AI determines appropriate tip amount based on contribution value
4. **Execute**: Tether WDK wallet sends USDT to contributor's registered address
5. **Report**: Posts a thank-you comment on the PR with transaction details

## 🏆 Hackathon Track

**Tether Hackathon Galactica: WDK Edition 1**
- Track: 💸 Tipping Bot
- Prize: 3,000 USDT (1st) / 2,000 USDT (2nd)

## 📜 License

MIT © 2026 Daomei AI Team
