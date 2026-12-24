export interface EducationEntry {
  id: string;
  monogram: string;
  degree: string;
  fieldOfStudy: string;
  institution: string;
  location: string;
  period: string;
  isoStart: string;
  isoEnd?: string;
  isCurrent: boolean;
  grade?: string;
  highlights: {
    label: string;
    detail: string;
  }[];
}

export interface CertificationEntry {
  id: string;
  title: string;
  issuer: string;
  domain: string;
  year?: string;
  verifyUrl?: string;
}

/**
 * Editable Education & Certifications data — strictly verified from Deep Butani's portfolio.
 */
export const EDUCATION_ENTRIES: EducationEntry[] = [
  {
    id: 'kes-shroff-bsc-aiml',
    monogram: 'KS',
    degree: 'Bachelor of Science (B.Sc.)',
    fieldOfStudy: 'Artificial Intelligence & Machine Learning',
    institution: 'KES Shroff College',
    location: 'Mumbai, India',
    period: 'May 2024 – Present',
    isoStart: '2024-05',
    isCurrent: true,
    highlights: [
      {
        label: 'Relevant Coursework',
        detail: 'Machine Learning, Deep Learning, NLP, Data Analytics, SQL & Databases.',
      },
      {
        label: 'Applied Academic Builds',
        detail:
          'Independently architected and deployed HazardLensAI and AttendX AI alongside 10+ total deployed projects.',
      },
      {
        label: 'Honors & Societies',
        detail: 'Participated in NEOFuture Hackathon 2026.',
      },
    ],
  },
];

export const CERTIFICATION_ENTRIES: CertificationEntry[] = [
  {
    id: 'cert-bedrock',
    title: 'Claude with Amazon Bedrock (AWS)',
    issuer: 'Amazon Web Services',
    domain: 'Cloud LLM Architecture',
  },
  {
    id: 'cert-vertex',
    title: 'Claude with Google Cloud Vertex AI',
    issuer: 'Google Cloud',
    domain: 'Enterprise AI Platform',
  },
  {
    id: 'cert-genai',
    title: 'Generative AI Certificate',
    issuer: 'AI & GenAI Program',
    domain: 'Generative AI',
  },
  {
    id: 'cert-prompt',
    title: 'Prompt Engineering Certificate',
    issuer: 'LLM Specialization',
    domain: 'Prompt Engineering',
  },
  {
    id: 'cert-fluency',
    title: 'AI Fluency Certificate',
    issuer: 'Foundational AI',
    domain: 'AI Strategy & Fluency',
  },
  {
    id: 'cert-web-cms',
    title: 'Web Development & CMS Certificate',
    issuer: 'Full-Stack Web',
    domain: 'Web Architecture',
  },
];

export const EDUCATION_ACHIEVEMENTS: string[] = [
  'Collaborated on AI-driven automation and analytics solutions at NEOFuture Hackathon 2026.',
  'Built multiple ML applications under time constraints and independently deployed two flagship full-stack AI apps.',
];
