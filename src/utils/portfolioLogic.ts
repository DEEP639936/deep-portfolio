import {
  SKILL_EDGES,
  SKILL_NODES,
  SkillCategory,
  SkillNode,
  SECTIONS_META,
  SectionMeta,
} from '../data/portfolio';

export interface ContactValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    email?: string;
    message?: string;
  };
}

/**
 * Returns the set of node IDs directly connected to `activeNodeId` (including itself).
 */
export function getConnectedNodeIds(
  activeNodeId: string | null,
  edges = SKILL_EDGES
): Set<string> {
  const connected = new Set<string>();
  if (!activeNodeId) return connected;
  connected.add(activeNodeId);
  for (const edge of edges) {
    if (edge.source === activeNodeId) connected.add(edge.target);
    if (edge.target === activeNodeId) connected.add(edge.source);
  }
  return connected;
}

/**
 * Filters skill nodes by category while returning all nodes for 'All'.
 */
export function filterSkillNodes(
  category: SkillCategory,
  nodes: SkillNode[] = SKILL_NODES
): SkillNode[] {
  if (category === 'All') return nodes;
  return nodes.filter((node) => node.category === category);
}

/**
 * Validates contact form fields cleanly before constructing a mailto URI.
 */
export function validateContactForm(input: {
  name: string;
  email: string;
  message: string;
}): ContactValidationResult {
  const errors: ContactValidationResult['errors'] = {};
  const trimmedName = input.name.trim();
  const trimmedEmail = input.email.trim();
  const trimmedMessage = input.message.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (trimmedMessage.length < 10) {
    errors.message = 'Please enter a brief message (at least 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Builds an RFC-compliant mailto URI for the contact section.
 */
export function buildMailtoHref(input: {
  recipient: string;
  name: string;
  email: string;
  subject?: string;
  message: string;
}): string {
  const subject = input.subject?.trim()
    ? input.subject.trim()
    : `Portfolio Inquiry from ${input.name.trim()}`;
  const bodyLines = [
    `Name: ${input.name.trim()}`,
    `Email: ${input.email.trim()}`,
    '',
    input.message.trim(),
  ].join('\n');

  const params = new URLSearchParams({
    subject,
    body: bodyLines,
  });

  // URLSearchParams encodes spaces as '+', normalize to %20 for email clients
  return `mailto:${input.recipient}?${params.toString().replace(/\+/g, '%20')}`;
}

/**
 * Interpolates 3D camera target and lookAt coordinates across sections based on [0..1] scroll progress.
 */
export function interpolateObservatoryCamera(
  scrollProgress: number,
  sections: SectionMeta[] = SECTIONS_META
): {
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  regionIndex: number;
  accentBlend: number;
} {
  const clamped = Math.max(0, Math.min(1, scrollProgress));
  if (sections.length === 0) {
    return {
      cameraPos: [0, 0, 15],
      lookAt: [0, 0, 0],
      regionIndex: 0,
      accentBlend: 0,
    };
  }
  if (sections.length === 1) {
    return {
      cameraPos: sections[0].cameraPos,
      lookAt: sections[0].lookAt,
      regionIndex: 0,
      accentBlend: 0,
    };
  }

  const scaled = clamped * (sections.length - 1);
  const idx = Math.min(sections.length - 2, Math.floor(scaled));
  const t = scaled - idx;
  // Smoothstep easing for cinematic camera drift
  const smoothT = t * t * (3 - 2 * t);

  const a = sections[idx];
  const b = sections[idx + 1];

  const lerp = (v0: number, v1: number) => v0 + (v1 - v0) * smoothT;

  return {
    cameraPos: [
      lerp(a.cameraPos[0], b.cameraPos[0]),
      lerp(a.cameraPos[1], b.cameraPos[1]),
      lerp(a.cameraPos[2], b.cameraPos[2]),
    ],
    lookAt: [
      lerp(a.lookAt[0], b.lookAt[0]),
      lerp(a.lookAt[1], b.lookAt[1]),
      lerp(a.lookAt[2], b.lookAt[2]),
    ],
    regionIndex: Math.round(scaled),
    accentBlend: smoothT,
  };
}
