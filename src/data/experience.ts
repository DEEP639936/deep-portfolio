export type EmploymentType = 'Internship' | 'Full-time' | 'Freelance' | 'Project';

export interface ExperienceEntry {
  id: string;
  monogram: string;
  role: string;
  company: string;
  employmentType: EmploymentType;
  location: string;
  startDate: string; // Display string (e.g. "Nov 2026")
  endDate: string; // Display string (e.g. "Jan 2027" or "Present")
  isoStart: string; // Semantic <time datetime="...">
  isoEnd?: string;
  duration: string; // Duration badge (e.g. "3 mos")
  isCurrent: boolean;
  summary: string;
  highlights: string[];
  techStack: {
    label: string;
    category: 'Programming' | 'AI / ML' | 'Data' | 'Databases' | 'Cloud' | 'Tools';
  }[];
  extraDetails: {
    heading: string;
    points: string[];
  };
}

export interface ExperienceSummaryStat {
  id: string;
  value: number;
  suffix: string;
  padZero?: boolean;
  label: string;
  detail: string;
}

/**
 * Editable Experience data — strictly grounded in Deep Butani's verified portfolio.
 */
export const EXPERIENCE_ENTRIES: ExperienceEntry[] = [
  {
    id: 'ten-ai-intern',
    monogram: 'TEN',
    role: 'Artificial Intelligence Intern',
    company: 'The Entrepreneurship Network (Limitless Technologies LLP)',
    employmentType: 'Internship',
    location: 'Remote',
    startDate: 'Nov 2026',
    endDate: 'Jan 2027',
    isoStart: '2026-11',
    isoEnd: '2027-01',
    duration: '3 mos',
    isCurrent: true,
    summary:
      'Executing weekly AI-domain deliverables combining Python engineering, Machine Learning pipelines, and applied Generative AI workflows.',
    highlights: [
      'Applied Python, Machine Learning, and Generative AI to complete weekly AI-domain technical tasks and deliverables.',
      'Maintained deliverable quality and on-time completion across a remote sprint cadence with the program coordinator.',
      'Collaborated and communicated technical progress clearly across team discussions to align weekly AI outputs.',
    ],
    techStack: [
      { label: 'Python', category: 'Programming' },
      { label: 'Machine Learning', category: 'AI / ML' },
      { label: 'Generative AI', category: 'AI / ML' },
    ],
    extraDetails: {
      heading: 'Workflow & Responsibilities',
      points: [
        'Structured weekly deliverables spanning applied Python scripting, ML experimentation, and generative AI task execution.',
        'Coordinated asynchronously in a remote environment with timely updates, documentation, and review readiness.',
      ],
    },
  },
];

/**
 * Summary strip counters strictly derived from real portfolio data:
 * - 10+ projects deployed (Hero & StatsBar)
 * - 27 technologies listed across TECHNICAL_SKILL_GROUPS
 * - 3 mos active internship duration (Nov 2026 - Jan 2027)
 */
export const EXPERIENCE_SUMMARY_STATS: ExperienceSummaryStat[] = [
  {
    id: 'tenure-months',
    value: 3,
    suffix: ' mos',
    padZero: true,
    label: 'Internship Tenure',
    detail: 'Nov 2026 – Jan 2027 · Remote',
  },
  {
    id: 'projects-delivered',
    value: 10,
    suffix: '+',
    label: 'Projects Deployed',
    detail: 'Incl. HazardLensAI & AttendX AI',
  },
  {
    id: 'technologies-used',
    value: 27,
    suffix: '',
    label: 'Technologies Used',
    detail: 'Python, FastAPI, ML, RAG & Cloud',
  },
];
