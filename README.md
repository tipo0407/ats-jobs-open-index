# Open ATS Jobs & Tech-Stack Buying-Intent Index (`tipo0407/ats-jobs-open-index`)

Automated, zero-proxy open index of **live official ATS job boards** across **Greenhouse, Ashby, and Lever**, refreshed every 6 hours via GitHub Actions.

- **Verified Company Boards Registry:** **2,547** (`2,212` actively hiring in latest pass)
- **Active Enriched Jobs (`MAX 35 / board`):** **43,498** (`greenhouse`: `34,061`, `ashby`: `5,613`, `lever`: `3,824`)
- **Stream Size:** `8.94 MB` (`9,373,830` bytes gzipped NDJSON via GitHub Release [`latest-index`](https://github.com/tipo0407/ats-jobs-open-index/releases/download/latest-index/jobs-index.ndjson.gz))
- **Buying-Intent Signals:** Normalized salary (`salaryMin`/`salaryMax`/`USD`), `workplaceType`, `seniority`, and **60+ auto-tagged technologies** (`Python`: `5,486`, `Salesforce`: `3,682`, `AWS`: `3,412`, `Anthropic`: `2,184`, `Kubernetes`: `2,046`, `GCP`: `1,951`, `Azure`: `1,880`, `TypeScript`: `1,394`, `Terraform`: `1,249`, `Snowflake`: `983`, `MCP`: `924`, `OpenAI`: `731`, etc.).
- **Compliance & Privacy Clean:**
  - Respects host `robots.txt` (`Lever Crawl-delay: 1` sequential 1 req/s; `SmartRecruiters` excluded per `api.smartrecruiters.com/robots.txt` `Disallow: /`).
  - Email addresses are scrubbed (`[redacted]`) before indexing.
  - Seeded from verified official ATS feeds + MIT-licensed public board lists (`boards-2026-12-16.jsonl`).

---

## Need Instant Filtered API, n8n, Clay, or MCP Access?

Use our hosted **ATS Jobs & Tech-Stack Buying Intent API** on Apify Store (`$0.0025` per matching job delivered — filtered-out jobs & duplicates cost `$0.00`):

- **Apify Store:** https://apify.com/tipolab/ats-jobs-buying-intent
- **Fast Streaming Search (`searchMode: "indexed_fast"`):** Streams all **2,547 verified boards / 43,498+ jobs** in `~2 seconds` inside `256 MB` RAM with keyword, tech-stack, remote, seniority, location, salary, and freshness filters.
- **Live Board Mode (`searchMode: "live_boards"`):** Pass custom `companyDomains` or `companies` (`greenhouse:stripe`, `ashby:linear`) for real-time board polling + `onlyNew: true` deduplication.

```json
{
  "mcpServers": {
    "apify": {
      "command": "npx",
      "args": ["-y", "@apify/actors-mcp-server", "--actors", "tipolab/ats-jobs-buying-intent"],
      "env": { "APIFY_TOKEN": "<YOUR_APIFY_TOKEN>" }
    }
  }
}
```

---

## Data Endpoints

- **Metadata (`data/meta.json`):** live counts, ATS breakdown & top 25 tech signals
- **Registry (`data/registry.json`):** `2,547` verified `{ ats, slug, name, domain, category }` targets (`Greenhouse`, `Ashby`, `Lever`)
- **Latest Index Stream (`latest-index` Release):** https://github.com/tipo0407/ats-jobs-open-index/releases/download/latest-index/jobs-index.ndjson.gz (updated automatically by `.github/workflows/refresh-index.yml` every 6 hours)

## License
MIT
