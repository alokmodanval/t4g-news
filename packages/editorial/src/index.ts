import type { WorkflowStatus } from '@t4g/shared';

export const SENSITIVE_PATTERNS: Array<{ reason: string; regex: RegExp }> = [
  { reason: 'Election or political allegation requires human editorial review', regex: /\b(election fraud|vote rigging|bribery allegation|corruption scandal|defamation|impeachment)\b/i },
  { reason: 'Medical or clinical claim requires editorial verification', regex: /\b(miracle cure|guaranteed cure|stop taking medication|vaccine causes|unproven treatment)\b/i },
  { reason: 'Financial investment advice claim requires editorial review', regex: /\b(guaranteed returns|multibagger stock tip|insider trading|ponzi|crypto scam)\b/i },
  { reason: 'Criminal allegation requires legal & editorial verification', regex: /\b(accused of murder|sexual assault allegation|arrested for fraud|terrorist attack|rape case)\b/i },
  { reason: 'Communal or religious dispute requires senior editor review', regex: /\b(communal clash|religious riot|blasphemy|hate speech clash)\b/i },
  { reason: 'Death report requires multi-source official confirmation', regex: /\b(passed away|found dead|killed in|death toll|fatalities confirmed)\b/i },
];

export interface EditorialGateInput {
  headline: string;
  summary: string;
  bodyText: string;
  sourceRequiresManualReview: boolean;
  sourceReliabilityTier: 'official' | 'high' | 'standard';
  clusterSourceCount: number;
  aiSuggestedReviewReasons?: string[];
  minWordCount?: number;
}

export interface EditorialGateResult {
  decision: 'published' | 'pending_review' | 'rejected';
  verificationStatus: 'verified_primary' | 'multi_source' | 'needs_review';
  reasons: string[];
}

export function evaluateEditorialGate(input: EditorialGateInput): EditorialGateResult {
  const reasons: string[] =
    input.sourceReliabilityTier === 'standard' ? [...(input.aiSuggestedReviewReasons ?? [])] : [];
  const combined = `${input.headline} ${input.summary} ${input.bodyText}`;
  const wordCount = input.bodyText.replace(/<[^>]*>/g, ' ').trim().split(/\s+/).filter(Boolean).length;

  if (wordCount < (input.minWordCount ?? 55)) {
    return {
      decision: 'rejected',
      verificationStatus: 'needs_review',
      reasons: [`Article body too thin (${wordCount} words)`],
    };
  }

  for (const rule of SENSITIVE_PATTERNS) {
    if (rule.regex.test(combined)) {
      reasons.push(rule.reason);
    }
  }

  if (input.sourceRequiresManualReview) {
    reasons.push('Source policy requires manual editorial approval before publication');
  }

  if (reasons.length > 0) {
    return {
      decision: 'pending_review',
      verificationStatus: 'needs_review',
      reasons: Array.from(new Set(reasons)),
    };
  }

  const verificationStatus =
    input.sourceReliabilityTier === 'official'
      ? 'verified_primary'
      : input.clusterSourceCount >= 2
      ? 'multi_source'
      : 'verified_primary';

  return {
    decision: 'published',
    verificationStatus,
    reasons: [],
  };
}

export function calculateTrendingScore(params: {
  views: number;
  publishedAtIso: string;
  sourceCoverageCount?: number;
  nowMs?: number;
}): number {
  const now = params.nowMs ?? Date.now();
  const pubMs = new Date(params.publishedAtIso).getTime();
  const ageHours = Math.max(0, (now - (Number.isNaN(pubMs) ? now : pubMs)) / 3600000);
  const gravity = 1.5;
  const coverageBoost = 1 + Math.min(3, Math.max(0, (params.sourceCoverageCount ?? 1) - 1)) * 0.25;
  const base = Math.max(1, params.views + 1);
  return Number(((base * coverageBoost) / Math.pow(ageHours + 2, gravity)).toFixed(4));
}

export const ALLOWED_TRANSITIONS: Record<WorkflowStatus, WorkflowStatus[]> = {
  discovered: ['validated', 'rejected'],
  validated: ['processing', 'rejected'],
  processing: ['verification', 'rejected'],
  verification: ['pending_review', 'approved', 'published', 'rejected'],
  pending_review: ['approved', 'published', 'rejected', 'draft'],
  approved: ['published', 'draft'],
  draft: ['pending_review', 'approved', 'published', 'archived'],
  published: ['updated', 'corrected', 'archived'],
  updated: ['updated', 'corrected', 'archived'],
  corrected: ['updated', 'corrected', 'archived'],
  archived: ['draft', 'published'],
  rejected: ['draft', 'pending_review'],
};

export function canTransition(from: WorkflowStatus, to: WorkflowStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}
