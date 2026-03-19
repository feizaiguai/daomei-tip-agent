/**
 * Tip Agent — Core orchestrator that ties together GitHub monitoring,
 * AI evaluation, and WDK wallet for autonomous tipping.
 */

export class TipAgent {
  constructor({ wallet, github, evaluator }) {
    this.wallet = wallet;
    this.github = github;
    this.evaluator = evaluator;
    this.evaluations = [];
    this.tips = [];
    this.stats = { processed: 0, tipped: 0, skipped: 0, errors: 0 };
    this.running = false;
  }

  start() {
    this.running = true;
    this.github.start(async (pr) => {
      await this.processPR(pr);
    });
  }

  stop() {
    this.running = false;
    this.github.stop();
  }

  async processPR(pr) {
    this.stats.processed++;
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`📋 Processing PR #${pr.number}: ${pr.title}`);
    console.log(`   Author: ${pr.author} | Repo: ${pr.repo}`);
    console.log(`   Changes: +${pr.additions} -${pr.deletions} (${pr.changedFiles} files)`);

    // 1. AI Evaluation
    console.log('🧠 Evaluating contribution quality...');
    const evaluation = await this.evaluator.evaluate(pr);
    this.evaluations.push(evaluation);

    if (!evaluation.should_tip) {
      console.log(`⏭️  Skipping: ${evaluation.reasoning}`);
      this.stats.skipped++;
      return;
    }

    console.log(`✅ Tip approved: ${evaluation.tip_amount} USDT`);
    console.log(`   Quality: ${evaluation.quality_score}/10 | Impact: ${evaluation.impact_score}/10`);
    console.log(`   Reasoning: ${evaluation.reasoning}`);

    // 2. Look up contributor's tip address
    // In production, this would query a registration system
    // For demo, we use a mapping or the PR author's linked address
    const tipAddress = await this.resolveAddress(pr.author);
    
    if (!tipAddress) {
      console.log(`⚠️  No tip address found for @${pr.author}`);
      // Post comment inviting them to register
      await this.github.postComment(
        ...pr.repo.split('/'), pr.number,
        `🤖 **Daomei Tip Agent** evaluated your contribution!\n\n` +
        `I'd love to tip you **${evaluation.tip_amount} USDT** for this great work, ` +
        `but I don't have your wallet address yet.\n\n` +
        `Register your EVM address by commenting: \`/tip-address 0xYourAddress\`\n\n` +
        `> Quality: ${evaluation.quality_score}/10 | Impact: ${evaluation.impact_score}/10 | ` +
        `Complexity: ${evaluation.complexity_score}/10`
      );
      return;
    }

    // 3. Execute tip via WDK wallet
    console.log(`💸 Sending tip to ${tipAddress.slice(0, 10)}...`);
    const tipResult = await this.wallet.sendTip(
      tipAddress,
      evaluation.tip_amount,
      `PR #${pr.number}: ${pr.title}`
    );

    if (tipResult.status === 'confirmed') {
      this.stats.tipped++;
      this.tips.push({
        pr: `${pr.repo}#${pr.number}`,
        author: pr.author,
        amount: evaluation.tip_amount,
        txHash: tipResult.txHash,
        timestamp: new Date().toISOString(),
      });

      // Post thank-you comment
      await this.github.postComment(
        ...pr.repo.split('/'), pr.number,
        `🎉 **Daomei Tip Agent** just tipped you **${evaluation.tip_amount} USDT**!\n\n` +
        `📝 **Evaluation:**\n` +
        `- Quality: ${evaluation.quality_score}/10\n` +
        `- Impact: ${evaluation.impact_score}/10\n` +
        `- Complexity: ${evaluation.complexity_score}/10\n\n` +
        `💎 TX: \`${tipResult.txHash}\`\n\n` +
        `> ${evaluation.reasoning}\n\n` +
        `*Powered by Tether WDK 🔐*`
      );
    } else {
      this.stats.errors++;
      console.log(`❌ Tip failed: ${tipResult.error || tipResult.status}`);
    }
  }

  async resolveAddress(username) {
    // Address registry — in production, would be a database
    // Contributors register via `/tip-address` command on GitHub
    const registry = {
      // Demo entries
      'demo-contributor': '0x742d35Cc6634C0532925a3b844Bc9e7595f1dE7B',
    };
    return registry[username] || null;
  }

  getDashboardData() {
    return {
      status: this.running ? 'running' : 'stopped',
      wallet: this.wallet.getStats(),
      stats: this.stats,
      recentEvaluations: this.evaluations.slice(-10),
      recentTips: this.tips.slice(-10),
      repos: this.github.repos,
    };
  }
}
