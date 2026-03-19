/**
 * AI Evaluator — Uses LLM to evaluate PR contribution quality and determine tip amount
 */

export class AIEvaluator {
  constructor({ apiKey, baseUrl, model, tipMin = 0.5, tipMax = 50 }) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
    this.model = model;
    this.tipMin = tipMin;
    this.tipMax = tipMax;
  }

  async evaluate(pr) {
    const prompt = `You are an AI agent that evaluates open-source contributions.

Analyze this merged Pull Request and determine if it deserves a USDT tip.

## PR Details
- **Title**: ${pr.title}
- **Author**: ${pr.author}
- **Repository**: ${pr.repo}
- **Files Changed**: ${pr.changedFiles}
- **Additions**: ${pr.additions}, **Deletions**: ${pr.deletions}
- **Description**: ${pr.body?.slice(0, 500) || 'No description'}

## Code Diff (excerpt):
\`\`\`
${pr.diff?.slice(0, 3000) || 'No diff available'}
\`\`\`

## Evaluate on these criteria:
1. **Code Quality** (0-10): Is the code well-written, clean, documented?
2. **Impact** (0-10): How significant is this contribution to the project?
3. **Complexity** (0-10): How technically complex is the work?
4. **Effort** (0-10): How much work was clearly involved?

## Respond in EXACTLY this JSON format:
{
  "should_tip": true/false,
  "quality_score": 0-10,
  "impact_score": 0-10,
  "complexity_score": 0-10,
  "effort_score": 0-10,
  "tip_amount": ${this.tipMin}-${this.tipMax},
  "reasoning": "1-2 sentence explanation of your decision"
}

IMPORTANT: Only respond with the JSON object, no other text.`;

    try {
      const resp = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: 'You are a precise code review assistant. Respond only with valid JSON.' },
            { role: 'user', content: prompt },
          ],
          temperature: 0.3,
          max_tokens: 500,
        }),
      });

      if (!resp.ok) {
        throw new Error(`AI API error: ${resp.status}`);
      }

      const data = await resp.json();
      const content = data.choices?.[0]?.message?.content || '';
      
      // Extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in AI response');
      
      const evaluation = JSON.parse(jsonMatch[0]);
      
      // Clamp tip amount to bounds
      if (evaluation.tip_amount) {
        evaluation.tip_amount = Math.max(this.tipMin, Math.min(this.tipMax, evaluation.tip_amount));
      }
      
      return {
        ...evaluation,
        pr_title: pr.title,
        pr_author: pr.author,
        pr_repo: pr.repo,
        pr_number: pr.number,
        evaluated_at: new Date().toISOString(),
      };
    } catch (err) {
      console.error(`🧠 AI evaluation failed: ${err.message}`);
      return {
        should_tip: false,
        reasoning: `Evaluation failed: ${err.message}`,
        pr_title: pr.title,
        pr_author: pr.author,
        error: err.message,
      };
    }
  }
}
