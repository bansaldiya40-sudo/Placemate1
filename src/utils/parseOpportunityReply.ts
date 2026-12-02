/**
 * Parses plain-text Dialogflow / Apps Script opportunity list replies into
 * structured card items (company, role, type, package, location, deadline).
 *
 * Strictly conservative: returns `null` unless the text clearly contains
 * structured opportunity entries, so non-opportunity replies (FAQs, policies,
 * schedules, greetings, or unexpected formats) always fall back safely to the
 * original bot text.
 */

export interface ParsedOpportunityCard {
  company: string;
  role: string;
  type?: string;
  package?: string;
  location?: string;
  deadline?: string;
}

export interface ParsedOpportunityReply {
  intro?: string;
  outro?: string;
  opportunities: ParsedOpportunityCard[];
}

const LIST_PREFIX_RE = /^(?:[-•*▪▸]\s+|\d{1,2}[.)]\s+)/;
const PACKAGE_INLINE_RE =
  /\b(?:₹|Rs\.?\s*|INR\s*)?\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?\s*(?:LPA|lpa|Lakhs?(?:\s*p\.?a\.?)?|k\s*\/\s*mo(?:nth)?|\/month|per\s+month)\b/i;
const TYPE_INLINE_RE = /\b(Full[- ]?Time|Internship|Intern|Part[- ]?Time|Contract|PPO)\b/i;
const DEADLINE_DATE_RE =
  /\b(?:\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*(?:\s+\d{2,4})?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{2,4})?|\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/i;

function cleanValue(value: string): string {
  return value
    .replace(/^[\s:|–—-]+/, '')
    .replace(/[\s.;,]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeJobType(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('intern')) return 'Internship';
  if (lower.includes('full')) return 'Full-time';
  if (lower.includes('part')) return 'Part-time';
  return cleanValue(raw);
}

function extractLabeledField(text: string, labels: string[]): string | undefined {
  const pattern = new RegExp(
    `(?:^|[|,;•·\\n])\\s*(?:${labels.join('|')})\\s*[:\\-–]\\s*([^|,;•·\\n]+)`,
    'i'
  );
  const match = text.match(pattern);
  return match?.[1] ? cleanValue(match[1]) : undefined;
}

function stripLabeledSegments(text: string): string {
  return text.replace(
    /(?:^|[|,;•·])\s*(?:role|position|job\s*title|type|job\s*type|employment|package|ctc|salary|stipend|compensation|location|city|work\s*mode|deadline|apply\s*by|last\s*date|closes?(?:\s*on)?|min(?:imum)?\s*cgpa|cgpa|eligible\s*programs?|eligibility|status)\s*[:\-–]\s*[^|,;•·]+/gi,
    ''
  );
}

function parseSingleLineOpportunity(rawLine: string): ParsedOpportunityCard | null {
  const stripped = rawLine.trim().replace(LIST_PREFIX_RE, '').trim();
  if (!stripped || stripped.length < 10) return null;

  // Reject lines that look like policy/schedule/FAQ bullets rather than job listings
  if (/\b(?:AM|PM)\s*[-–]\s*\d{1,2}:\d{2}/i.test(stripped)) {
    return null;
  }

  let company = extractLabeledField(stripped, ['company(?:\\s*name)?', 'organization', 'employer']);
  let role = extractLabeledField(stripped, ['role', 'position', 'job\\s*title', 'profile']);
  let type = extractLabeledField(stripped, ['job\\s*type', 'type', 'employment']);
  let pkg = extractLabeledField(stripped, ['package(?:\\s*lpa)?', 'ctc', 'salary', 'stipend', 'compensation']);
  let location = extractLabeledField(stripped, ['location', 'city', 'place']);
  let deadline = extractLabeledField(stripped, [
    'application\\s*deadline',
    'deadline',
    'apply\\s*by',
    'last\\s*date',
    'closes?(?:\\s*on)?',
    'due(?:\\s*date)?',
  ]);

  // Split remaining segments for compact formats like:
  // "TechNova – Business Analyst (Full-time) | 8.0 LPA | Jaipur / Hybrid | Deadline: 14 Dec 2026"
  const segments = stripped
    .split(/\s*[|•·;]\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  const firstSegment = segments[0] || stripped;

  // Extract inline parenthetical job type from first segment if not labeled
  let headerSegment = firstSegment;
  const parenTypeMatch = headerSegment.match(/\(([^)]*)\)/);
  if (parenTypeMatch && TYPE_INLINE_RE.test(parenTypeMatch[1])) {
    if (!type) type = normalizeJobType(parenTypeMatch[1]);
    headerSegment = headerSegment.replace(parenTypeMatch[0], '').trim();
  }

  // Extract company & role from header if not explicitly labeled
  if (!company || !role) {
    const headerCore = stripLabeledSegments(headerSegment).trim() || headerSegment;
    const sepMatch = headerCore.match(/^(.+?)\s+(?:[-–—:]|is\s+hiring\s+for|for)\s+(.+)$/i)
      || headerCore.match(/^([^:–—-]+?)\s*[:–—-]\s*(.+)$/);

    if (sepMatch) {
      if (!company) company = cleanValue(sepMatch[1]);
      if (!role) {
        // Trim trailing comma-separated metadata from role if single-line comma format
        const rolePart = sepMatch[2].split(/\s*,\s*(?=(?:package|ctc|location|deadline|apply|min|cgpa|\d+(?:\.\d+)?\s*LPA))/i)[0];
        role = cleanValue(rolePart);
      }
    }
  }

  // Fallback extraction for unlabeled inline package, type, deadline, and location across segments
  const allParts = stripped.split(/\s*[|•·;,]\s*/).map((s) => s.trim()).filter(Boolean);

  if (!pkg) {
    const pkgMatch = stripped.match(PACKAGE_INLINE_RE);
    if (pkgMatch) pkg = cleanValue(pkgMatch[0]);
  }

  if (!type) {
    const typeMatch = stripped.match(TYPE_INLINE_RE);
    if (typeMatch) type = normalizeJobType(typeMatch[1]);
  } else {
    type = normalizeJobType(type);
  }

  if (!deadline) {
    for (const part of allParts) {
      if (/(?:deadline|apply|last\s*date|close|due|by\s+\d)/i.test(part)) {
        const dMatch = part.match(DEADLINE_DATE_RE);
        if (dMatch) {
          deadline = cleanValue(dMatch[0]);
          break;
        }
      }
    }
  }

  if (!location && segments.length >= 3) {
    for (const seg of segments.slice(1)) {
      if (
        /^(?:package|ctc|stipend|salary|type|job\s*type|deadline|apply|last\s*date|min|cgpa|status|eligible)/i.test(
          seg
        )
      ) {
        continue;
      }
      if (PACKAGE_INLINE_RE.test(seg) || TYPE_INLINE_RE.test(seg) || DEADLINE_DATE_RE.test(seg)) {
        continue;
      }
      if (/\bcgpa\b/i.test(seg) || /\b(?:open|closed)\b/i.test(seg)) {
        continue;
      }
      if (seg.length >= 2 && seg.length <= 42) {
        location = cleanValue(seg);
        break;
      }
    }
  }

  if (!company || !role) return null;
  if (company.length > 60 || role.length > 80) return null;

  const metaCount = [type, pkg, location, deadline].filter(Boolean).length;
  if (metaCount === 0) return null;

  return {
    company,
    role,
    type,
    package: pkg,
    location,
    deadline,
  };
}

function parseBlockOpportunity(block: string): ParsedOpportunityCard | null {
  const lines = block
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;

  const joined = lines.join('\n');
  let company = extractLabeledField(joined, ['company(?:\\s*name)?', 'organization', 'employer']);
  let role = extractLabeledField(joined, ['role', 'position', 'job\\s*title', 'profile']);
  let type = extractLabeledField(joined, ['job\\s*type', 'type', 'employment']);
  let pkg = extractLabeledField(joined, ['package(?:\\s*lpa)?', 'ctc', 'salary', 'stipend', 'compensation']);
  let location = extractLabeledField(joined, ['location', 'city', 'place']);
  let deadline = extractLabeledField(joined, [
    'application\\s*deadline',
    'deadline',
    'apply\\s*by',
    'last\\s*date',
    'closes?(?:\\s*on)?',
    'due(?:\\s*date)?',
  ]);

  // Handle header first line like "1. TechNova" or "1. TechNova - Business Analyst"
  const firstLine = lines[0].replace(LIST_PREFIX_RE, '').trim();
  if (!company) {
    const sepMatch = firstLine.match(/^([^:–—-]+?)\s*[:–—-]\s*(.+)$/);
    if (sepMatch && !/^(?:role|type|package|location|deadline|cgpa|status)$/i.test(sepMatch[1].trim())) {
      company = cleanValue(sepMatch[1]);
      if (!role) role = cleanValue(sepMatch[2]);
    } else if (!/:/.test(firstLine) && firstLine.length <= 60) {
      company = cleanValue(firstLine);
    }
  }

  if (!pkg) {
    const pkgMatch = joined.match(PACKAGE_INLINE_RE);
    if (pkgMatch) pkg = cleanValue(pkgMatch[0]);
  }

  if (type) {
    type = normalizeJobType(type);
  } else {
    const typeMatch = joined.match(TYPE_INLINE_RE);
    if (typeMatch) type = normalizeJobType(typeMatch[1]);
  }

  if (!company || !role) return null;
  if (company.length > 60 || role.length > 80) return null;

  const metaCount = [type, pkg, location, deadline].filter(Boolean).length;
  if (metaCount === 0) return null;

  return {
    company,
    role,
    type,
    package: pkg,
    location,
    deadline,
  };
}

export function parseOpportunityReply(rawText: string): ParsedOpportunityReply | null {
  const text = rawText.replace(/\r\n/g, '\n').trim();
  if (!text || text.length < 24) return null;

  // Strategy 1: Multi-line blocks separated by blank lines
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length >= 1) {
    const blockCards: ParsedOpportunityCard[] = [];
    const nonCardPrefix: string[] = [];
    const nonCardSuffix: string[] = [];

    for (const block of blocks) {
      let candidateBlock = block;

      // Handle live webhook format where an intro sentence precedes the first company with a single newline:
      // "Here are the matching open opportunities:\nTechNova\nRole: Business Analyst\n..."
      if (blockCards.length === 0) {
        const blockLines = block
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        if (
          blockLines.length >= 3 &&
          blockLines[0].endsWith(':') &&
          !/^(?:company|role|type|job\s*type|package|ctc|location|deadline)/i.test(blockLines[0])
        ) {
          nonCardPrefix.push(blockLines[0]);
          candidateBlock = blockLines.slice(1).join('\n');
        }
      }

      const parsed = parseBlockOpportunity(candidateBlock);
      if (parsed) {
        blockCards.push(parsed);
      } else if (blockCards.length === 0) {
        nonCardPrefix.push(block);
      } else {
        nonCardSuffix.push(block);
      }
    }

    const totalMeta = blockCards.reduce(
      (sum, c) => sum + [c.type, c.package, c.location, c.deadline].filter(Boolean).length,
      0
    );

    if (blockCards.length >= 2 || (blockCards.length === 1 && totalMeta >= 2)) {
      return {
        intro: nonCardPrefix.join(' ').trim() || undefined,
        outro: nonCardSuffix.join(' ').trim() || undefined,
        opportunities: blockCards,
      };
    }
  }

  // Strategy 2: Line-by-line opportunity items (numbered, bulleted, or pipe-separated)
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length >= 1) {
    const lineCards: ParsedOpportunityCard[] = [];
    const introLines: string[] = [];
    const outroLines: string[] = [];

    for (const line of lines) {
      const parsed = parseSingleLineOpportunity(line);
      if (parsed) {
        lineCards.push(parsed);
      } else if (lineCards.length === 0) {
        introLines.push(line);
      } else {
        outroLines.push(line);
      }
    }

    const totalMeta = lineCards.reduce(
      (sum, c) => sum + [c.type, c.package, c.location, c.deadline].filter(Boolean).length,
      0
    );

    if (lineCards.length >= 2 || (lineCards.length === 1 && totalMeta >= 2)) {
      return {
        intro: introLines.join(' ').trim() || undefined,
        outro: outroLines.join(' ').trim() || undefined,
        opportunities: lineCards,
      };
    }
  }

  // Strategy 3: Single paragraph with inline numbered items ("... 1. TechNova - ... 2. FinEdge - ...")
  const inlineChunks = text.split(/(?=\b\d{1,2}[.)]\s+[A-Z])/).map((c) => c.trim()).filter(Boolean);
  if (inlineChunks.length >= 2) {
    const inlineCards: ParsedOpportunityCard[] = [];
    let intro: string | undefined;

    for (const chunk of inlineChunks) {
      const parsed = parseSingleLineOpportunity(chunk);
      if (parsed) {
        inlineCards.push(parsed);
      } else if (inlineCards.length === 0) {
        intro = chunk;
      }
    }

    if (inlineCards.length >= 2) {
      return {
        intro,
        opportunities: inlineCards,
      };
    }
  }

  return null;
}
