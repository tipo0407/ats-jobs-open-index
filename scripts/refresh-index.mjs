#!/usr/bin/env node
/**
 * Self-contained Node 22 zero-dependency ATS index refresher.
 * Fetches official public JSON job boards from Greenhouse, Ashby, and Lever
 * with polite host-isolated pacing (Lever Crawl-delay: 1; SmartRecruiters excluded per robots.txt),
 * tags 60+ tech-stack buying signals, scrubs emails, and emits gzipped NDJSON + meta summary.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
const UA = 'TipoLab-ATS-IndexRefresher/2.1';
const MAX_JOBS_PER_BOARD = 35;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TECH_SIGNAL_RULES = [
  { name: 'PyTorch', category: 'ai_infrastructure', regex: /\bpytorch\b/i },
  { name: 'TensorFlow', category: 'ai_infrastructure', regex: /\btensorflow\b/i },
  { name: 'JAX', category: 'ai_infrastructure', regex: /\bjax\b/i },
  { name: 'CUDA', category: 'ai_infrastructure', regex: /\bcuda\b/i },
  { name: 'OpenAI', category: 'ai_infrastructure', regex: /\bopenai\b/i },
  { name: 'Anthropic', category: 'ai_infrastructure', regex: /\banthropic\b|\bclaude\b/i },
  { name: 'LangChain', category: 'ai_infrastructure', regex: /\blangchain\b|\blanggraph\b/i },
  { name: 'LlamaIndex', category: 'ai_infrastructure', regex: /\bllamaindex\b/i },
  { name: 'MCP', category: 'ai_infrastructure', regex: /\bmodel context protocol\b|\bmcp\b/i },
  { name: 'RAG', category: 'ai_infrastructure', regex: /\brag\b|\bretrieval[- ]augmented\b/i },
  { name: 'vLLM', category: 'ai_infrastructure', regex: /\bvllm\b/i },
  { name: 'Hugging Face', category: 'ai_infrastructure', regex: /\bhugging\s?face\b|\btransformers\b/i },
  { name: 'Pinecone', category: 'ai_infrastructure', regex: /\bpinecone\b/i },
  { name: 'Weaviate', category: 'ai_infrastructure', regex: /\bweaviate\b/i },
  { name: 'pgvector', category: 'ai_infrastructure', regex: /\bpgvector\b/i },
  { name: 'Snowflake', category: 'data_warehouse', regex: /\bsnowflake\b/i },
  { name: 'Databricks', category: 'data_warehouse', regex: /\bdatabricks\b/i },
  { name: 'BigQuery', category: 'data_warehouse', regex: /\bbigquery\b/i },
  { name: 'Redshift', category: 'data_warehouse', regex: /\bredshift\b/i },
  { name: 'dbt', category: 'data_warehouse', regex: /\bdbt\b/i },
  { name: 'Airflow', category: 'data_warehouse', regex: /\bairflow\b/i },
  { name: 'Kafka', category: 'data_warehouse', regex: /\bkafka\b/i },
  { name: 'Spark', category: 'data_warehouse', regex: /\bspark\b|\bpyspark\b/i },
  { name: 'ClickHouse', category: 'data_warehouse', regex: /\bclickhouse\b/i },
  { name: 'Fivetran', category: 'data_warehouse', regex: /\bfivetran\b/i },
  { name: 'AWS', category: 'cloud_devops', regex: /\baws\b|\bamazon web services\b/i },
  { name: 'GCP', category: 'cloud_devops', regex: /\bgcp\b|\bgoogle cloud\b/i },
  { name: 'Azure', category: 'cloud_devops', regex: /\bazure\b/i },
  { name: 'Kubernetes', category: 'cloud_devops', regex: /\bkubernetes\b|\bk8s\b/i },
  { name: 'Terraform', category: 'cloud_devops', regex: /\bterraform\b/i },
  { name: 'Docker', category: 'cloud_devops', regex: /\bdocker\b/i },
  { name: 'Cloudflare', category: 'cloud_devops', regex: /\bcloudflare\b/i },
  { name: 'Vercel', category: 'cloud_devops', regex: /\bvercel\b/i },
  { name: 'Datadog', category: 'cloud_devops', regex: /\bdatadog\b/i },
  { name: 'Sentry', category: 'cloud_devops', regex: /\bsentry\b/i },
  { name: 'OpenTelemetry', category: 'cloud_devops', regex: /\bopentelemetry\b|\botel\b/i },
  { name: 'GitHub Actions', category: 'cloud_devops', regex: /\bgithub actions\b/i },
  { name: 'TypeScript', category: 'engineering_stack', regex: /\btypescript\b/i },
  { name: 'JavaScript', category: 'engineering_stack', regex: /\bjavascript\b/i },
  { name: 'React', category: 'engineering_stack', regex: /\breact(?:\.js)?\b/i },
  { name: 'Next.js', category: 'engineering_stack', regex: /\bnext\.?js\b/i },
  { name: 'Node.js', category: 'engineering_stack', regex: /\bnode\.?js\b/i },
  { name: 'Python', category: 'engineering_stack', regex: /\bpython\b/i },
  { name: 'Go', category: 'engineering_stack', regex: /\bgolang\b|\bgo\s+(?:services|backend|programming|engineer)/i },
  { name: 'Rust', category: 'engineering_stack', regex: /\brust\b/i },
  { name: 'Java', category: 'engineering_stack', regex: /\bjava\b(?!script)/i },
  { name: 'C++', category: 'engineering_stack', regex: /(?:^|[\s,(/])c\+\+(?:$|[\s,)/])/i },
  { name: 'GraphQL', category: 'engineering_stack', regex: /\bgraphql\b/i },
  { name: 'Playwright', category: 'engineering_stack', regex: /\bplaywright\b/i },
  { name: 'PostgreSQL', category: 'databases', regex: /\bpostgres(?:ql)?\b/i },
  { name: 'Redis', category: 'databases', regex: /\bredis\b/i },
  { name: 'MongoDB', category: 'databases', regex: /\bmongodb\b/i },
  { name: 'Supabase', category: 'databases', regex: /\bsupabase\b/i },
  { name: 'MySQL', category: 'databases', regex: /\bmysql\b/i },
  { name: 'Stripe', category: 'payments_billing', regex: /\bstripe\b/i },
  { name: 'Shopify', category: 'payments_billing', regex: /\bshopify\b/i },
  { name: 'Salesforce', category: 'gtm_revops', regex: /\bsalesforce\b/i },
  { name: 'HubSpot', category: 'gtm_revops', regex: /\bhubspot\b/i },
  { name: 'Marketo', category: 'gtm_revops', regex: /\bmarketo\b/i },
  { name: 'Zendesk', category: 'gtm_revops', regex: /\bzendesk\b/i },
  { name: 'Segment', category: 'gtm_revops', regex: /\bsegment\b/i },
  { name: 'Amplitude', category: 'gtm_revops', regex: /\bamplitude\b/i },
  { name: 'PostHog', category: 'gtm_revops', regex: /\bposthog\b/i },
  { name: 'Mixpanel', category: 'gtm_revops', regex: /\bmixpanel\b/i },
  { name: 'Clay', category: 'gtm_revops', regex: /\bclay\.com\b|\bclay\s+(?:workflows|enrichment)\b/i },
];

function stripHtml(html) {
  return String(html || '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function scrubEmails(text) {
  return String(text || '').replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[redacted]');
}

function classifySeniority(title = '') {
  const t = title.toLowerCase();
  if (/\b(chief|ceo|cto|cfo|coo|ciso|cro|cmo|cpo|vp|vice president)\b/.test(t)) return 'executive';
  if (/\b(director|head of)\b/.test(t)) return 'director_vp';
  if (/\b(engineering manager|product manager|manager|lead)\b/.test(t) && !/\btech lead\b/.test(t)) return 'manager';
  if (/\b(staff|principal|distinguished|fellow|architect)\b/.test(t)) return 'staff_principal';
  if (/\b(senior|sr\.?|iii|iv)\b/.test(t)) return 'senior';
  if (/\b(intern|internship|co-op|new grad|apprentice)\b/.test(t)) return 'intern';
  if (/\b(junior|jr\.?|entry[- ]level|associate)\b/.test(t)) return 'junior';
  return 'mid';
}

function classifyWorkplace(rawWorkplace, location = '', title = '', desc = '') {
  const combined = `${rawWorkplace || ''} ${location} ${title}`.toLowerCase();
  if (/\bremote\b|\banywhere\b|\bdistributed\b|\bwfh\b/.test(combined)) {
    return /\bhybrid\b/.test(combined) ? 'hybrid' : 'remote';
  }
  if (/\bhybrid\b/.test(combined)) return 'hybrid';
  if (/\bonsite\b|\bon-site\b|\bin[- ]office\b|\bin[- ]person\b/.test(combined)) return 'onsite';
  const sample = desc.slice(0, 1200).toLowerCase();
  if (/\bhybrid\b/.test(sample)) return 'hybrid';
  if (/\bfully remote\b|\b100% remote\b/.test(sample)) return 'remote';
  return 'unspecified';
}

function normalizeAnnualAmount(numStr, hasK) {
  const clean = Number(String(numStr).replace(/,/g, ''));
  if (!Number.isFinite(clean) || clean <= 0) return null;
  const val = hasK || clean < 1000 ? clean * 1000 : clean;
  if (val < 25000 || val > 2000000) return null;
  return Math.round(val);
}

function parseSalaryFromText(text, equityMentioned, source) {
  if (!text) return null;
  const currencyMap = { '$': 'USD', USD: 'USD', '€': 'EUR', EUR: 'EUR', '£': 'GBP', GBP: 'GBP' };
  const rangeRegex = /(\$|USD\s*|€|EUR\s*|£|GBP\s*)(\d{2,3}(?:,\d{3})+|\d{2,3}(?:\.\d+)?)\s*([kK])?\s*(?:-|–|—|to)\s*(?:\$|USD\s*|€|EUR\s*|£|GBP\s*)?(\d{2,3}(?:,\d{3})+|\d{2,3}(?:\.\d+)?)\s*([kK])?/g;
  for (const m of text.matchAll(rangeRegex)) {
    const min = normalizeAnnualAmount(m[2], Boolean(m[3]));
    const max = normalizeAnnualAmount(m[4], Boolean(m[5]));
    if (min && max && max >= min) {
      return { salaryMin: min, salaryMax: max, salaryCurrency: currencyMap[m[1].trim().toUpperCase()] || 'USD', salaryInterval: 'yearly', equityMentioned, salarySource: source };
    }
  }
  return null;
}

function extractComp(rawComp, desc = '') {
  const equityMentioned = /\bequity\b|\bstock options?\b|\brsus?\b/i.test(desc);
  if (rawComp && typeof rawComp === 'object') {
    const tiers = Array.isArray(rawComp.summaryComponents) ? rawComp.summaryComponents : (Array.isArray(rawComp.compensationTiers) ? rawComp.compensationTiers : []);
    for (const t of tiers) {
      const ct = String(t?.compensationType || '').toLowerCase();
      if (ct && !ct.includes('salary') && !ct.includes('base')) continue;
      const minV = Number(t?.minValue);
      const maxV = Number(t?.maxValue);
      if (Number.isFinite(minV) && minV >= 20000) {
        return { salaryMin: Math.round(minV), salaryMax: Number.isFinite(maxV) && maxV >= minV ? Math.round(maxV) : Math.round(minV), salaryCurrency: t?.currencyCode || 'USD', salaryInterval: 'yearly', equityMentioned, salarySource: 'ats_structured' };
      }
    }
    if (Number.isFinite(Number(rawComp.min)) && Number(rawComp.min) >= 20000) {
      const minV = Math.round(Number(rawComp.min));
      const maxV = Number.isFinite(Number(rawComp.max)) ? Math.round(Number(rawComp.max)) : minV;
      return { salaryMin: minV, salaryMax: Math.max(minV, maxV), salaryCurrency: rawComp.currency || 'USD', salaryInterval: 'yearly', equityMentioned, salarySource: 'ats_structured' };
    }
  }
  return parseSalaryFromText(desc, equityMentioned, 'description_regex') || { salaryMin: null, salaryMax: null, salaryCurrency: null, salaryInterval: null, equityMentioned, salarySource: null };
}

async function fetchJson(url, timeoutMs = 20000) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(timeoutMs) });
      if (res.status === 429 || res.status >= 500) {
        if (attempt === 0) {
          await sleep(res.status === 429 ? 2000 : 1000);
          continue;
        }
        return null;
      }
      if (!res.ok) return null;
      return await res.json();
    } catch {
      if (attempt === 0) await sleep(800);
    }
  }
  return null;
}

function sortAndSliceBoardJobs(jobs) {
  return jobs
    .sort((a, b) => String(b.publishedAt || b.updatedAt || '').localeCompare(String(a.publishedAt || a.updatedAt || '')))
    .slice(0, MAX_JOBS_PER_BOARD);
}

async function fetchBoard(company) {
  if (company.ats === 'greenhouse') {
    const withContent = !(Number(company.estJobs) > 250);
    const data = await fetchJson(
      `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(company.slug)}/jobs?content=${withContent}`,
      20000
    );
    const mapped = (data?.jobs || []).map((j) => ({
      sourceId: `greenhouse:${company.slug}:${j.id}`, ats: 'greenhouse', companySlug: company.slug, companyName: company.name || company.slug, companyDomain: company.domain || null, companyCategory: company.category || null,
      jobId: String(j.id), title: j.title || '', department: j.departments?.[0]?.name || null, team: j.departments?.[1]?.name || null, location: j.location?.name || 'Unspecified',
      rawWorkplaceType: null, employmentType: null, publishedAt: j.first_published || j.updated_at || null, updatedAt: j.updated_at || null,
      applyUrl: j.absolute_url || `https://boards.greenhouse.io/${company.slug}/jobs/${j.id}`, rawCompensation: null, descriptionText: withContent ? stripHtml(j.content || '') : '',
    }));
    return sortAndSliceBoardJobs(mapped);
  }
  if (company.ats === 'ashby') {
    const data = await fetchJson(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(company.slug)}?includeCompensation=true`, 25000);
    const mapped = (data?.jobs || []).map((j) => ({
      sourceId: `ashby:${company.slug}:${j.id}`, ats: 'ashby', companySlug: company.slug, companyName: company.name || company.slug, companyDomain: company.domain || null, companyCategory: company.category || null,
      jobId: String(j.id), title: j.title || '', department: j.department || null, team: j.team || null, location: j.location || (j.isRemote ? 'Remote' : 'Unspecified'),
      rawWorkplaceType: j.workplaceType || (j.isRemote ? 'Remote' : null), employmentType: j.employmentType || null, publishedAt: j.publishedAt || null, updatedAt: j.publishedAt || null,
      applyUrl: j.applyUrl || j.jobUrl || `https://jobs.ashbyhq.com/${company.slug}/${j.id}`, rawCompensation: j.compensation || null, descriptionText: j.descriptionPlain || stripHtml(j.descriptionHtml || ''),
    }));
    return sortAndSliceBoardJobs(mapped);
  }
  if (company.ats === 'lever') {
    const data = await fetchJson(`https://api.lever.co/v0/postings/${encodeURIComponent(company.slug)}?mode=json`, 25000);
    const mapped = (Array.isArray(data) ? data : []).map((j) => ({
      sourceId: `lever:${company.slug}:${j.id}`, ats: 'lever', companySlug: company.slug, companyName: company.name || company.slug, companyDomain: company.domain || null, companyCategory: company.category || null,
      jobId: String(j.id), title: j.text || '', department: j.categories?.department || null, team: j.categories?.team || null, location: j.categories?.location || 'Unspecified',
      rawWorkplaceType: j.workplaceType || null, employmentType: j.categories?.commitment || null, publishedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null, updatedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null,
      applyUrl: j.hostedUrl || j.applyUrl || `https://jobs.lever.co/${company.slug}/${j.id}`, rawCompensation: j.salaryRange || null, descriptionText: j.descriptionPlain || stripHtml(j.description || ''),
    }));
    return sortAndSliceBoardJobs(mapped);
  }
  return [];
}

async function runHostPool(companies, { concurrency, minGapMs }, onBoardJobs) {
  let idx = 0;
  let lastReqAt = 0;
  async function worker() {
    while (idx < companies.length) {
      const c = companies[idx++];
      if (concurrency === 1 && minGapMs > 0) {
        const waitMs = minGapMs - (Date.now() - lastReqAt);
        if (waitMs > 0) await sleep(waitMs);
        lastReqAt = Date.now();
      }
      const rawJobs = await fetchBoard(c);
      onBoardJobs(c, rawJobs);
      if (concurrency > 1 && minGapMs > 0) await sleep(minGapMs);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
}

async function main() {
  const registry = JSON.parse(readFileSync(join(DATA_DIR, 'registry.json'), 'utf8'))
    .filter((c) => ['greenhouse', 'ashby', 'lever'].includes(c.ats));
  const allJobs = [];
  const byAts = {};
  const techCounts = {};
  let activeBoards = 0;
  const nowIso = new Date().toISOString();

  function ingestBoard(c, rawJobs) {
    if (!rawJobs.length) return;
    activeBoards++;
    byAts[c.ats] = (byAts[c.ats] || 0) + rawJobs.length;
    for (const r of rawJobs) {
      const comp = extractComp(r.rawCompensation, r.descriptionText);
      const hay = `${r.title}\n${r.descriptionText}`;
      const techStack = [];
      const cats = new Set();
      for (const rule of TECH_SIGNAL_RULES) {
        if (rule.regex.test(hay)) {
          techStack.push(rule.name);
          cats.add(rule.category);
        }
      }
      for (const t of techStack) techCounts[t] = (techCounts[t] || 0) + 1;
      allJobs.push({
        sourceId: r.sourceId,
        ats: r.ats,
        companySlug: r.companySlug,
        companyName: r.companyName,
        companyDomain: r.companyDomain,
        companyCategory: r.companyCategory,
        jobId: r.jobId,
        title: r.title,
        department: r.department,
        team: r.team,
        seniority: classifySeniority(r.title),
        workplaceType: classifyWorkplace(r.rawWorkplaceType, r.location, r.title, r.descriptionText),
        location: r.location,
        employmentType: r.employmentType,
        ...comp,
        techStack,
        buyingIntentCategories: Array.from(cats),
        publishedAt: r.publishedAt,
        updatedAt: r.updatedAt,
        applyUrl: r.applyUrl,
        descriptionExcerpt: scrubEmails(r.descriptionText).slice(0, 360),
        scrapedAt: nowIso,
      });
    }
  }

  const gh = registry.filter((c) => c.ats === 'greenhouse');
  const ashby = registry.filter((c) => c.ats === 'ashby');
  const lever = registry.filter((c) => c.ats === 'lever');

  await Promise.all([
    runHostPool(gh, { concurrency: 8, minGapMs: 100 }, ingestBoard),
    runHostPool(ashby, { concurrency: 4, minGapMs: 250 }, ingestBoard),
    runHostPool(lever, { concurrency: 1, minGapMs: 1050 }, ingestBoard),
  ]);

  allJobs.sort((a, b) => String(b.publishedAt || b.updatedAt || '').localeCompare(String(a.publishedAt || a.updatedAt || '')));

  const ndjsonStr = allJobs.map((j) => JSON.stringify(j)).join('\n') + '\n';
  const gz = gzipSync(Buffer.from(ndjsonStr, 'utf8'), { level: 9 });
  writeFileSync(join(DATA_DIR, 'jobs-index.ndjson.gz'), gz);

  const meta = {
    generatedAt: new Date().toISOString(),
    format: 'ndjson.gz',
    downloadUrl: 'https://github.com/tipo0407/ats-jobs-open-index/releases/download/latest-index/jobs-index.ndjson.gz',
    companiesCount: registry.length,
    activeBoardsWithJobs: activeBoards,
    totalJobsCount: allJobs.length,
    gzipBytes: gz.length,
    byAts,
    topTechStack: Object.entries(techCounts).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([tech, count]) => ({ tech, count })),
  };
  writeFileSync(join(DATA_DIR, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
  console.log('Refreshed:', JSON.stringify(meta));
}

main().catch((err) => { console.error(err); process.exit(1); });
