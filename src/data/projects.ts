export type ProjectCategory =
  | 'All'
  | 'Machine Learning'
  | 'Computer Vision'
  | 'Deep Learning'
  | 'NLP'
  | 'RAG'
  | 'Web';

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectEntry {
  id: 'hazardlens' | 'attendx' | (string & {});
  title: string;
  subtitle: string;
  featured: boolean;
  categories: Exclude<ProjectCategory, 'All'>[];
  image?: string;
  imageAlt: string;
  problem: string;
  oneLiner: string;
  description: string;
  techStack: string[];
  liveDemo: string;
  github: string;
  highlights: string[];
  useCase: string;
  pipeline: string[];
  keyResults: string[];
  metrics: ProjectMetric[];
  approach: string;
  whatILearned?: string;
}

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'All',
  'Machine Learning',
  'Computer Vision',
  'Deep Learning',
  'NLP',
  'RAG',
  'Web',
];

/**
 * Editable Projects showcase data — strictly grounded in Deep Butani's verified portfolio.
 * Add any new non-featured project with `featured: false` and it automatically appears
 * in the secondary project grid below the Featured showcase.
 */
export const PROJECT_ENTRIES: ProjectEntry[] = [
  {
    id: 'hazardlens',
    title: 'HazardLensAI',
    subtitle: 'AI Road Hazard Intelligence',
    featured: true,
    categories: ['Machine Learning', 'Computer Vision', 'Web'],
    image: '/src/assets/images/hazardlens_road_vision_1797438059349.jpg',
    imageAlt:
      'Nighttime urban asphalt road with wet specular reflections illustrating computer vision road hazard detection',
    problem:
      'Road hazards often go unverified, duplicated, or unprioritized, slowing municipal response.',
    oneLiner:
      'Computer vision platform for detecting, scoring, deduplicating, and tracking road hazards end to end.',
    description:
      'Full-stack road hazard detection and operational triage platform connecting citizens and authorities through Python FastAPI services, geospatial mapping, and work-order tracking.',
    techStack: ['Python', 'FastAPI', 'Machine Learning', 'Computer Vision', 'REST APIs'],
    liveDemo: 'https://road-guard-alearts.space-z.ai',
    github: 'https://github.com/DEEP639936/HazardLens-AI',
    highlights: [
      'Built an AI road hazard detection platform using Python, FastAPI, REST APIs, and computer vision.',
      'Generated confidence, risk, and severity assessments for every detected hazard.',
      'Developed duplicate-report detection, geolocation, and interactive geospatial mapping.',
      'Designed an end-to-end workflow: verification, prioritization, work orders, and repair tracking.',
    ],
    useCase:
      'Helps citizens and authorities detect, prioritize, track, and resolve road hazards.',
    pipeline: ['Detect', 'Verify', 'Prioritize', 'Work Order', 'Repair Tracking'],
    keyResults: [
      'Live deployed web application with public source code on GitHub.',
      'Unified 5-stage triage workflow from detection through repair tracking.',
    ],
    metrics: [
      { label: 'Workflow', value: '5 Stages' },
      { label: 'Status', value: 'Live Demo' },
    ],
    approach:
      'Paired computer vision hazard detection with FastAPI REST endpoints to score confidence, risk, and severity, filter duplicate geolocation reports, and drive structured municipal repair workflows.',
  },
  {
    id: 'attendx',
    title: 'AttendX AI',
    subtitle: 'AI Attendance Management System',
    featured: true,
    categories: ['Machine Learning', 'Deep Learning', 'NLP', 'RAG', 'Web'],
    image: '/src/assets/images/attendx_biometric_campus_1797438060857.jpg',
    imageAlt:
      'Modern dark glass university atrium with a biometric facial attendance check-in terminal',
    problem:
      'Manual institutional attendance tracking is slow and gives no early warning for dropout risk.',
    oneLiner:
      'Full-stack attendance platform with face recognition, dropout-risk neural scoring, and a RAG assistant.',
    description:
      'Production-minded academic attendance system backed by 14 FastAPI routers, an 11-table MySQL schema, JWT/RBAC security, cosine-similarity biometric check-ins, and an institutional AI chat assistant.',
    techStack: ['Python', 'FastAPI', 'MySQL', 'MLPClassifier', 'NLP', 'RAG', 'LLM'],
    liveDemo: 'https://attend--x.space-z.ai',
    github: 'https://github.com/DEEP639936/AttendX-AI',
    highlights: [
      'Built a Python FastAPI backend with 14 REST routers and an 11-table SQLAlchemy schema on MySQL.',
      'Secured the platform with JWT and bcrypt authentication, role-based access control, and rate limiting.',
      'Implemented face-recognition attendance using cosine-similarity matching with on-device face-api.js.',
      'Trained an MLPClassifier neural network to score each student’s attendance-dropout risk.',
      'Developed an AI assistant using NLP intent detection, TF-IDF RAG retrieval, and pluggable LLMs.',
    ],
    useCase:
      'Automates attendance tracking and gives institutions AI-driven insights through chat.',
    pipeline: [
      'FastAPI (14 routers)',
      'MySQL (11 tables)',
      'JWT/bcrypt auth',
      'ML dropout risk',
      'RAG assistant',
    ],
    keyResults: [
      '14 modular FastAPI REST routers backed by an 11-table MySQL SQLAlchemy schema.',
      'Live deployed platform with RBAC, JWT/bcrypt auth, and rate-limited endpoints.',
    ],
    metrics: [
      { label: 'REST Routers', value: '14' },
      { label: 'MySQL Tables', value: '11' },
    ],
    approach:
      'Designed a modular FastAPI + MySQL architecture integrating on-device face-api.js embeddings for privacy-conscious matching, an MLPClassifier for risk scoring, and TF-IDF RAG retrieval feeding pluggable LLMs.',
  },
];

export const ADDITIONAL_PROJECTS_NOTE = {
  totalDeployedLabel: '10+ Deployed Projects',
  githubUrl: 'https://github.com/DEEP639936',
  summary:
    'Alongside the two flagship case studies above, Deep has deployed additional Python, ML, and web applications available on GitHub.',
};
