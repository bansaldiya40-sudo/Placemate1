import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ApplicationStatus,
  CompanyOpportunity,
  JobType,
} from './src/data/placementData';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_AGENT_ID = '8fe0237d-0fd9-412f-98f2-11a91c01052e';
const SESSION_ID_RE = /^[a-zA-Z0-9._-]{1,128}$/;
const UPSTREAM_BASE =
  'https://dialogflow.cloud.google.com/v1/integrations/messenger/webhook';

const COMPANIES_CACHE_TTL_MS = 45_000;
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

interface CompaniesCacheEntry {
  companies: CompanyOpportunity[];
  updatedAt: string;
  expiresAt: number;
}

let companiesCache: CompaniesCacheEntry | null = null;

function toCleanString(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function parseNumericField(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const raw = toCleanString(value);
  if (!raw) return null;
  const match = raw.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number.parseFloat(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeJobType(value: unknown): JobType {
  const raw = toCleanString(value).toLowerCase();
  if (raw.includes('intern')) return 'Internship';
  return 'Full-time';
}

function normalizeStatus(value: unknown): ApplicationStatus {
  const raw = toCleanString(value).toLowerCase();
  if (
    raw === 'closed' ||
    raw === 'close' ||
    raw === 'inactive' ||
    raw === 'expired' ||
    raw === 'filled'
  ) {
    return 'Closed';
  }
  return 'Open';
}

function splitListField(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => toCleanString(item)).filter(Boolean);
  }
  const raw = toCleanString(value);
  if (!raw) return [];
  return raw
    .split(/\s*(?:\||->|>|;|•|\n|,)\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function formatDeadlineFields(value: unknown): {
  deadline: string;
  deadlineIso: string;
} {
  const raw = toCleanString(value);
  if (!raw) return { deadline: '', deadlineIso: '' };

  let year: number | null = null;
  let month: number | null = null; // 1-12
  let day: number | null = null;

  // YYYY-MM-DD or ISO timestamp
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else {
    // DD/MM/YYYY or DD-MM-YYYY
    const dmyMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (dmyMatch) {
      day = Number(dmyMatch[1]);
      month = Number(dmyMatch[2]);
      year = Number(dmyMatch[3]);
    } else {
      const parsed = new Date(raw);
      if (!Number.isNaN(parsed.getTime())) {
        year = parsed.getFullYear();
        month = parsed.getMonth() + 1;
        day = parsed.getDate();
      }
    }
  }

  if (
    year !== null &&
    month !== null &&
    day !== null &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= 31
  ) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      deadlineIso: `${year}-${pad(month)}-${pad(day)}`,
      deadline: `${pad(day)} ${MONTH_NAMES[month - 1]} ${year}`,
    };
  }

  return { deadline: raw, deadlineIso: '' };
}

function getRowField(row: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (key in row && row[key] !== undefined && row[key] !== null) {
      return row[key];
    }
  }
  const normalizedTargetKeys = new Set(
    keys.map((k) => k.toLowerCase().replace(/[\s_-]+/g, ''))
  );
  for (const [k, v] of Object.entries(row)) {
    const normalized = k.toLowerCase().replace(/[\s_-]+/g, '');
    if (normalizedTargetKeys.has(normalized) && v !== undefined && v !== null) {
      return v;
    }
  }
  return undefined;
}

/**
 * Maps a raw row from the Google Sheets "Companies" tab (13 columns):
 * Company_ID, Company_Name, Role, Job_Type, Package_LPA, Minimum_CGPA,
 * Eligible_Programs, Location, Application_Deadline, Selection_Rounds,
 * Required_Skills, Status, Description
 * into the website's CompanyOpportunity interface.
 */
function mapSheetRowToCompany(
  row: Record<string, unknown>,
  index: number
): CompanyOpportunity | null {
  const company = toCleanString(
    getRowField(row, ['Company_Name', 'Company', 'company'])
  );
  const role = toCleanString(getRowField(row, ['Role', 'role']));

  // Skip completely blank spreadsheet rows
  if (!company && !role) return null;

  const rawId = toCleanString(getRowField(row, ['Company_ID', 'id']));
  const fallbackSlug = `${company}-${role}-${index + 1}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const id = rawId || fallbackSlug || `company-${index + 1}`;

  const rawPackage = getRowField(row, ['Package_LPA', 'Package', 'packageLpa']);
  const parsedPackage = parseNumericField(rawPackage);
  const rawPackageText = toCleanString(rawPackage);
  const packageLpa = parsedPackage ?? 0;
  const packageDisplay =
    parsedPackage !== null
      ? `${parsedPackage.toFixed(1)} LPA`
      : rawPackageText;

  const parsedCgpa = parseNumericField(
    getRowField(row, ['Minimum_CGPA', 'Min_CGPA', 'minCgpa'])
  );
  const minCgpa =
    parsedCgpa !== null ? Math.max(0, Math.min(10, parsedCgpa)) : 0;

  const eligiblePrograms = toCleanString(
    getRowField(row, ['Eligible_Programs', 'Department', 'department'])
  );
  const location = toCleanString(getRowField(row, ['Location', 'location']));
  const { deadline, deadlineIso } = formatDeadlineFields(
    getRowField(row, ['Application_Deadline', 'Deadline', 'deadline'])
  );

  const selectionProcess = splitListField(
    getRowField(row, ['Selection_Rounds', 'Selection_Process', 'selectionProcess'])
  );

  const rawSkills = getRowField(row, ['Required_Skills', 'Prep_Focus', 'prepFocus']);
  const requiredSkills = splitListField(rawSkills);
  const prepFocus = toCleanString(rawSkills);

  const status = normalizeStatus(getRowField(row, ['Status', 'status']));
  const jobType = normalizeJobType(getRowField(row, ['Job_Type', 'Type', 'jobType']));

  const description = toCleanString(
    getRowField(row, ['Description', 'Additional_Notes', 'additionalNotes'])
  );

  return {
    id,
    company: company || 'Campus Recruiter',
    role,
    jobType,
    packageLpa,
    packageDisplay,
    minCgpa,
    location,
    deadline,
    deadlineIso,
    status,
    department: eligiblePrograms,
    eligiblePrograms: eligiblePrograms || undefined,
    selectionProcess,
    prepFocus,
    requiredSkills: requiredSkills.length > 0 ? requiredSkills : undefined,
    additionalNotes: description,
    description: description || undefined,
  };
}

function validateAppsScriptUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname !== 'script.google.com') return null;
    if (!parsed.pathname.startsWith('/macros/s/')) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  /**
   * Same-origin proxy for live Google Sheets company listings via Google Apps Script.
   * Keeps APPS_SCRIPT_COMPANIES_URL strictly server-side, avoids browser CORS issues,
   * validates and normalizes all 13 sheet columns, and caches briefly for fast loads.
   */
  app.get('/api/companies', async (req, res) => {
    const configuredUrl = process.env.APPS_SCRIPT_COMPANIES_URL?.trim() || '';
    if (!configuredUrl) {
      res.status(503).set('Cache-Control', 'no-store').json({
        error:
          'Live company listings are not configured yet. Please set APPS_SCRIPT_COMPANIES_URL in your server secrets.',
        code: 'NOT_CONFIGURED',
      });
      return;
    }

    const validatedUrl = validateAppsScriptUrl(configuredUrl);
    if (!validatedUrl) {
      res.status(500).set('Cache-Control', 'no-store').json({
        error:
          'The configured APPS_SCRIPT_COMPANIES_URL is not a valid Google Apps Script Web App URL.',
        code: 'INVALID_CONFIG',
      });
      return;
    }

    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const now = Date.now();
    if (!forceRefresh && companiesCache && now < companiesCache.expiresAt) {
      res.status(200).set('Cache-Control', 'no-store').json({
        companies: companiesCache.companies,
        updatedAt: companiesCache.updatedAt,
        count: companiesCache.companies.length,
        cached: true,
      });
      return;
    }

    validatedUrl.searchParams.set('action', 'companies');

    try {
      const upstream = await fetch(validatedUrl.toString(), {
        method: 'GET',
        redirect: 'follow',
        headers: {
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(15000),
      });

      const rawText = await upstream.text();
      if (!upstream.ok) {
        res.status(502).set('Cache-Control', 'no-store').json({
          error:
            'Could not retrieve live company data from Google Sheets right now. Please try again shortly.',
          code: 'UPSTREAM_ERROR',
        });
        return;
      }

      let payload: unknown;
      try {
        payload = JSON.parse(rawText);
      } catch {
        res.status(502).set('Cache-Control', 'no-store').json({
          error:
            'The Google Apps Script endpoint did not return JSON. Make sure your Apps Script doGet(e) function is updated and deployed as a new Web App version.',
          code: 'NON_JSON_UPSTREAM',
        });
        return;
      }

      const rawRows: unknown[] | null = Array.isArray(payload)
        ? payload
        : payload &&
            typeof payload === 'object' &&
            Array.isArray((payload as { companies?: unknown }).companies)
          ? (payload as { companies: unknown[] }).companies
          : payload &&
              typeof payload === 'object' &&
              Array.isArray((payload as { data?: unknown }).data)
            ? (payload as { data: unknown[] }).data
            : null;

      if (!rawRows) {
        res.status(502).set('Cache-Control', 'no-store').json({
          error:
            'The Google Apps Script response did not contain a companies list. Expected JSON with a "companies" array.',
          code: 'INVALID_PAYLOAD',
        });
        return;
      }

      const seenIds = new Set<string>();
      const companies: CompanyOpportunity[] = [];

      rawRows.forEach((entry, idx) => {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return;
        const mapped = mapSheetRowToCompany(entry as Record<string, unknown>, idx);
        if (!mapped) return;

        // Guarantee unique React keys even if duplicate Company_IDs exist in the sheet
        let uniqueId = mapped.id;
        let suffix = 2;
        while (seenIds.has(uniqueId)) {
          uniqueId = `${mapped.id}-${suffix++}`;
        }
        seenIds.add(uniqueId);
        companies.push({ ...mapped, id: uniqueId });
      });

      const updatedAt = new Date().toISOString();
      companiesCache = {
        companies,
        updatedAt,
        expiresAt: Date.now() + COMPANIES_CACHE_TTL_MS,
      };

      res.status(200).set('Cache-Control', 'no-store').json({
        companies,
        updatedAt,
        count: companies.length,
        cached: false,
      });
    } catch (err) {
      const isTimeout =
        err instanceof Error &&
        (err.name === 'TimeoutError' || err.name === 'AbortError');

      res.status(isTimeout ? 504 : 502).set('Cache-Control', 'no-store').json({
        error: isTimeout
          ? 'Fetching live company listings timed out. Please try refreshing in a moment.'
          : 'Unable to reach the live Google Sheets service right now. Please try again shortly.',
        code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
      });
    }
  });

  /**
   * Same-origin proxy for Google Dialogflow ES Messenger (`<df-messenger>`).
   * Eliminates browser cross-origin XHR blocks / status-0 failures and CORS
   * preflight delays while transparently forwarding requests to Google's
   * official Dialogflow Messenger webhook untouched.
   */
  app.post(
    '/api/dialogflow-messenger/:agentId/sessions/:sessionId',
    async (req, res) => {
      const { agentId, sessionId } = req.params;

      if (agentId !== ALLOWED_AGENT_ID) {
        res.status(403).json({
          error: {
            code: 403,
            message: 'Unsupported Dialogflow agent ID.',
            status: 'PERMISSION_DENIED',
          },
        });
        return;
      }

      if (!SESSION_ID_RE.test(sessionId)) {
        res.status(400).json({
          error: {
            code: 400,
            message: 'Invalid Dialogflow session ID.',
            status: 'INVALID_ARGUMENT',
          },
        });
        return;
      }

      if (!req.body || typeof req.body !== 'object' || !('queryInput' in req.body)) {
        res.status(400).json({
          error: {
            code: 400,
            message: 'Missing Dialogflow queryInput payload.',
            status: 'INVALID_ARGUMENT',
          },
        });
        return;
      }

      const upstreamUrl = `${UPSTREAM_BASE}/${encodeURIComponent(agentId)}/sessions/${encodeURIComponent(sessionId)}`;

      try {
        const upstream = await fetch(upstreamUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(req.body),
          signal: AbortSignal.timeout(25000),
        });

        const rawBody = await upstream.text();
        res
          .status(upstream.status)
          .set('Content-Type', 'application/json; charset=utf-8')
          .set('Cache-Control', 'no-store')
          .send(rawBody);
      } catch (err) {
        const isTimeout =
          err instanceof Error &&
          (err.name === 'TimeoutError' || err.name === 'AbortError');

        res.status(isTimeout ? 504 : 502).json({
          error: {
            code: isTimeout ? 504 : 502,
            message: isTimeout
              ? 'PlaceMate took too long to respond. Please try sending your question again.'
              : 'Unable to reach PlaceMate right now. Please try again in a moment.',
            status: isTimeout ? 'DEADLINE_EXCEEDED' : 'UNAVAILABLE',
          },
        });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PlaceMate server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
