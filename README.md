# Open ATS Jobs & Tech-Stack Buying-Intent Index (`tipo0407/ats-jobs-open-index`)

Automated, zero-proxy open index of **live official ATS job boards** across **Greenhouse, Ashby, Lever, and SmartRecruiters**, refreshed every 6 hours via GitHub Actions.

- **Verified Company Boards Indexed:** **303** (`301` actively hiring)
- **Active Enriched Jobs:** **5,735** (`ashby`: `2,759`, `greenhouse`: `2,262`, `lever`: `466`, `smartrecruiters`: `248`)
- **Buying-Intent Signals:** Normalized salary (`salaryMin`/`salaryMax`/`USD`), `workplaceType`, `seniority`, and **60+ auto-tagged technologies** (`Anthropic`: `516`, `AWS`: `486`, `Kubernetes`: `351`, `OpenAI`: `330`, `Snowflake`: `200`, `MCP`: `146`, `RAG`: `121`, etc.).
- **Privacy Clean:** Email addresses are scrubbed before indexing.

---

## Need Instant Filtered API, n8n, Clay, or MCP Access?

Use our hosted **ATS Jobs & Tech-Stack Buying Intent API** on Apify Store (`$0.0025` per matching job delivered — filtered-out jobs & duplicates cost `$0.00`):

- **Apify Store:** https://apify.com/tipolab/ats-jobs-buying-intent
- **Fast Indexed Search (`searchMode: "indexed_fast"`):** Queries all **303 verified boards / 5,735+ jobs** in `<2 seconds` with keyword, tech-stack, remote, seniority, location, salary, and freshness filters.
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

## Raw Files (`data/`)
- `data/meta.json` — live counts, ATS breakdown & top 25 tech signals
- `data/registry.json` — 303 verified `{ ats, slug, name, domain, category }` targets
- `data/jobs-index.json.gz` — gzipped JSON array updated automatically by `.github/workflows/refresh-index.yml`

## License
MIT
