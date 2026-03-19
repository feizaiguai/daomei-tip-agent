/**
 * GitHub Monitor — Watches repositories for merged PRs
 */

export class GitHubMonitor {
  constructor({ token, repos, pollInterval = 60000 }) {
    this.token = token;
    this.repos = repos;
    this.pollInterval = pollInterval;
    this.processedPRs = new Set();
    this.onMergedPR = null;
    this._timer = null;
  }

  async fetchMergedPRs(owner, repo) {
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls?state=closed&sort=updated&per_page=10`;
    try {
      const resp = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'DaomeiTipAgent/1.0',
        },
      });
      if (!resp.ok) return [];
      const prs = await resp.json();
      return prs.filter(pr => pr.merged_at && !this.processedPRs.has(pr.id));
    } catch (e) {
      console.error(`❌ GitHub API error for ${owner}/${repo}: ${e.message}`);
      return [];
    }
  }

  async fetchPRDiff(owner, repo, prNumber) {
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`;
    try {
      const resp = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Accept': 'application/vnd.github.v3.diff',
          'User-Agent': 'DaomeiTipAgent/1.0',
        },
      });
      if (!resp.ok) return '';
      const diff = await resp.text();
      // Limit diff size to ~4000 chars for AI evaluation
      return diff.length > 4000 ? diff.slice(0, 4000) + '\n... [truncated]' : diff;
    } catch (e) {
      return '';
    }
  }

  async postComment(owner, repo, prNumber, body) {
    const url = `https://api.github.com/repos/${owner}/${repo}/issues/${prNumber}/comments`;
    try {
      await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'DaomeiTipAgent/1.0',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ body }),
      });
    } catch (e) {
      console.error(`❌ Comment failed on PR #${prNumber}: ${e.message}`);
    }
  }

  async poll() {
    for (const repoStr of this.repos) {
      const [owner, repo] = repoStr.split('/');
      if (!owner || !repo) continue;

      const prs = await this.fetchMergedPRs(owner, repo);
      for (const pr of prs) {
        this.processedPRs.add(pr.id);
        const diff = await this.fetchPRDiff(owner, repo, pr.number);
        if (this.onMergedPR) {
          await this.onMergedPR({
            id: pr.id,
            number: pr.number,
            title: pr.title,
            body: pr.body || '',
            author: pr.user?.login || 'unknown',
            repo: repoStr,
            mergedAt: pr.merged_at,
            additions: pr.additions || 0,
            deletions: pr.deletions || 0,
            changedFiles: pr.changed_files || 0,
            diff,
            htmlUrl: pr.html_url,
          });
        }
      }
    }
  }

  start(callback) {
    this.onMergedPR = callback;
    // Immediate first poll
    this.poll();
    // Then periodic
    this._timer = setInterval(() => this.poll(), this.pollInterval);
    console.log(`📡 Monitoring ${this.repos.length} repos (interval: ${this.pollInterval / 1000}s)`);
  }

  stop() {
    if (this._timer) clearInterval(this._timer);
  }
}
