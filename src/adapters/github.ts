export type PrInfo = {
  number: number
  url: string
  title: string
}

export function buildPrUrl(owner: string, repo: string, branch: string): string {
  return `https://api.github.com/repos/${owner}/${repo}/pulls?head=${owner}:${branch}&state=open`
}

export async function fetchOpenPr(owner: string, repo: string, branch: string): Promise<PrInfo | null> {
  const url = buildPrUrl(owner, repo, branch)
  try {
    const response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "opencode-statusline-plugin",
      },
    })
    if (!response.ok) return null
    const prs = await response.json()
    if (!Array.isArray(prs) || prs.length === 0) return null
    const pr = prs[0]
    return {
      number: pr.number,
      url: pr.html_url,
      title: pr.title,
    }
  } catch {
    return null
  }
}
