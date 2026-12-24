export type SectionId =
  | 'hero'
  | 'about'
  | 'experience'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'education'
  | 'ask-deep'
  | 'contact';

export interface SectionMeta {
  id: SectionId;
  label: string;
  regionName: string;
  accentHex: string;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
}

export type SkillCategory =
  | 'All'
  | 'Programming'
  | 'AI / ML'
  | 'Data'
  | 'Databases'
  | 'Cloud'
  | 'Tools';

export interface SkillNode {
  id: string;
  label: string;
  category: Exclude<SkillCategory, 'All'>;
  categoryLabel: string;
  x: number; // Percentage 0-100 in SVG graph viewBox
  y: number;
  tier: 'core' | 'primary' | 'ecosystem';
  summary: string;
}

export interface SkillEdge {
  source: string;
  target: string;
}

export interface ExperienceItem {
  role: string;
  organization: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface ProjectItem {
  id: 'hazardlens' | 'attendx';
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  techStack: string[];
  liveDemo: string;
  github: string;
  highlights: string[];
  useCase: string;
  pipeline: string[];
}

export interface CertificationItem {
  title: string;
  issuer: string;
  domain: string;
}

export const PORTFOLIO_PROFILE = {
  name: 'Deep Butani',
  initials: 'DB',
  title: 'AI/ML Developer | Python Developer',
  cyclingRoles: [
    'AI/ML Developer',
    'Python Developer',
    'GenAI & RAG Builder',
  ],
  location: 'Mumbai, India',
  email: 'deepbutani18@gmail.com',
  phone: '+91 8369928795',
  linkedin: 'https://linkedin.com/in/deep-butani-015842307',
  github: 'https://github.com/DEEP639936',
  profileImage: '/assets/aistudio/Deep_Profile_d4014151.jpeg',
  // Place your PDF resume at /public/Deep_Resume.pdf so /Deep_Resume.pdf serves directly in production.
  resumePath: '/Deep_Resume.pdf',
  objective:
    'Final-year B.Sc. AI & ML student skilled in Python, FastAPI, REST APIs, SQL, GenAI, LLMs, RAG and NLP. Experienced in building scalable backend systems and AI-powered apps for real-world business problems.',
} as const;

export const SECTIONS_META: SectionMeta[] = [
  {
    id: 'hero',
    label: 'Observatory',
    regionName: 'Origin Constellation',
    accentHex: '#9CAF88',
    cameraPos: [0, 0.4, 15.5],
    lookAt: [0, 0, 0],
  },
  {
    id: 'about',
    label: 'About',
    regionName: 'Narrative Core',
    accentHex: '#6F855C',
    cameraPos: [-2.8, 1.2, 12.2],
    lookAt: [0.6, 0.2, -1],
  },
  {
    id: 'experience',
    label: 'Experience',
    regionName: 'Trajectory Orbit',
    accentHex: '#4E6140',
    cameraPos: [3.2, -0.8, 11.4],
    lookAt: [-0.5, 0, -2],
  },
  {
    id: 'education',
    label: 'Education',
    regionName: 'Academic Anchor',
    accentHex: '#7C9268',
    cameraPos: [-1.4, -1.4, 13.0],
    lookAt: [0, 0, -1],
  },
  {
    id: 'skills',
    label: 'Skills',
    regionName: 'Synaptic Graph',
    accentHex: '#9CAF88',
    cameraPos: [0, 2.2, 10.6],
    lookAt: [0, -0.4, -3],
  },
  {
    id: 'projects',
    label: 'Projects',
    regionName: 'Flagship Systems',
    accentHex: '#5E734E',
    cameraPos: [-3.6, -1.1, 9.8],
    lookAt: [0.8, 0.2, -3.5],
  },
  {
    id: 'ask-deep',
    label: 'Ask Deep',
    regionName: 'Portfolio Assistant',
    accentHex: '#6F855C',
    cameraPos: [1.8, 0.3, 12.6],
    lookAt: [0, 0, -0.5],
  },
  {
    id: 'contact',
    label: 'Contact',
    regionName: 'Transmission Node',
    accentHex: '#4E6140',
    cameraPos: [0, 0, 14.2],
    lookAt: [0, 0, 0],
  },
];

export const SOFT_SKILLS: string[] = [
  'Analytical Thinking and Problem Solving',
  'Business and Requirement Analysis',
  'Logical Reasoning',
  'Effective Communication',
  'Team Collaboration and Coordination',
];

export const EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    role: 'Artificial Intelligence Intern',
    organization: 'The Entrepreneurship Network (Limitless Technologies LLP)',
    location: 'Remote',
    period: 'Nov 2026 - Jan 2027',
    highlights: [
      'Apply Python, Machine Learning and Generative AI skills to weekly AI-domain tasks and deliverables.',
      'Maintain quality, timely delivery and clear communication with the coordinator and team.',
    ],
  },
];

export const TECHNICAL_SKILL_GROUPS: {
  category: Exclude<SkillCategory, 'All'>;
  title: string;
  items: string[];
}[] = [
  {
    category: 'Programming',
    title: 'Programming Languages',
    items: ['Python', 'SQL'],
  },
  {
    category: 'AI / ML',
    title: 'AI / Machine Learning',
    items: [
      'Machine Learning',
      'Deep Learning',
      'NLP',
      'RAG',
      'Generative AI',
      'Prompt Engineering',
    ],
  },
  {
    category: 'Data',
    title: 'Data Analytics',
    items: ['Pandas', 'NumPy', 'Scikit-learn', 'Seaborn', 'Excel'],
  },
  {
    category: 'Databases',
    title: 'Databases',
    items: ['SQLite', 'MySQL'],
  },
  {
    category: 'Cloud',
    title: 'Cloud & Deployment',
    items: ['AWS', 'Render', 'Streamlit', 'Railway', 'Vercel', 'Hugging Face'],
  },
  {
    category: 'Tools',
    title: 'Developer Tools',
    items: [
      'Git',
      'GitHub',
      'Jupyter Notebook',
      'VS Code',
      'Google Colab',
      'Docker (Basic)',
    ],
  },
];

export const SKILL_NODES: SkillNode[] = [
  // Core Backend & Programming spine
  {
    id: 'python',
    label: 'Python',
    category: 'Programming',
    categoryLabel: 'Programming Languages',
    x: 24,
    y: 44,
    tier: 'core',
    summary: 'Primary engineering language across FastAPI services, ML pipelines, and computer vision workflows.',
  },
  {
    id: 'sql',
    label: 'SQL',
    category: 'Programming',
    categoryLabel: 'Programming Languages',
    x: 21,
    y: 72,
    tier: 'primary',
    summary: 'Relational querying and schema modeling backing SQLite and MySQL production tables.',
  },
  {
    id: 'fastapi',
    label: 'FastAPI',
    category: 'AI / ML',
    categoryLabel: 'Backend & AI Serving',
    x: 43,
    y: 32,
    tier: 'core',
    summary: 'High-throughput Python REST API framework powering 14 routers in AttendX AI and HazardLensAI.',
  },
  {
    id: 'rest-apis',
    label: 'REST APIs',
    category: 'AI / ML',
    categoryLabel: 'Backend & AI Serving',
    x: 58,
    y: 25,
    tier: 'primary',
    summary: 'Structured endpoint architecture with JWT auth, RBAC, and rate limiting.',
  },
  // AI / ML Constellation
  {
    id: 'ml',
    label: 'Machine Learning',
    category: 'AI / ML',
    categoryLabel: 'AI / Machine Learning',
    x: 44,
    y: 57,
    tier: 'core',
    summary: 'Supervised modeling including MLPClassifier neural risk scoring and duplicate hazard detection.',
  },
  {
    id: 'dl',
    label: 'Deep Learning',
    category: 'AI / ML',
    categoryLabel: 'AI / Machine Learning',
    x: 58,
    y: 72,
    tier: 'primary',
    summary: 'Neural network architectures and computer vision embeddings.',
  },
  {
    id: 'nlp',
    label: 'NLP',
    category: 'AI / ML',
    categoryLabel: 'AI / Machine Learning',
    x: 62,
    y: 44,
    tier: 'primary',
    summary: 'Intent classification and TF-IDF semantic retrieval pipelines.',
  },
  {
    id: 'rag',
    label: 'RAG',
    category: 'AI / ML',
    categoryLabel: 'AI / Machine Learning',
    x: 75,
    y: 31,
    tier: 'core',
    summary: 'Retrieval-Augmented Generation grounding pluggable LLMs in institutional data.',
  },
  {
    id: 'genai',
    label: 'Generative AI',
    category: 'AI / ML',
    categoryLabel: 'AI / Machine Learning',
    x: 84,
    y: 49,
    tier: 'core',
    summary: 'Pluggable LLM orchestration, Bedrock, Vertex AI, and assistant workflows.',
  },
  {
    id: 'prompt-eng',
    label: 'Prompt Engineering',
    category: 'AI / ML',
    categoryLabel: 'AI / Machine Learning',
    x: 87,
    y: 66,
    tier: 'ecosystem',
    summary: 'Structured prompting for deterministic assistant output and intent routing.',
  },
  // Data Analytics
  {
    id: 'pandas',
    label: 'Pandas',
    category: 'Data',
    categoryLabel: 'Data Analytics',
    x: 11,
    y: 25,
    tier: 'primary',
    summary: 'Tabular data wrangling, feature engineering, and attendance trend preparation.',
  },
  {
    id: 'numpy',
    label: 'NumPy',
    category: 'Data',
    categoryLabel: 'Data Analytics',
    x: 24,
    y: 13,
    tier: 'ecosystem',
    summary: 'Vectorized cosine-similarity matching and numerical matrix computation.',
  },
  {
    id: 'scikit',
    label: 'Scikit-learn',
    category: 'Data',
    categoryLabel: 'Data Analytics',
    x: 42,
    y: 80,
    tier: 'primary',
    summary: 'MLPClassifier training, TF-IDF vectorization, and classical ML evaluation.',
  },
  {
    id: 'seaborn',
    label: 'Seaborn',
    category: 'Data',
    categoryLabel: 'Data Analytics',
    x: 9,
    y: 55,
    tier: 'ecosystem',
    summary: 'Statistical data visualization and exploratory distribution analysis.',
  },
  {
    id: 'excel',
    label: 'Excel',
    category: 'Data',
    categoryLabel: 'Data Analytics',
    x: 9,
    y: 84,
    tier: 'ecosystem',
    summary: 'Structured reporting, cohort spreadsheets, and requirement verification.',
  },
  // Databases
  {
    id: 'mysql',
    label: 'MySQL',
    category: 'Databases',
    categoryLabel: 'Databases',
    x: 34,
    y: 92,
    tier: 'primary',
    summary: '11-table SQLAlchemy relational schema storing attendance, users, and risk records.',
  },
  {
    id: 'sqlite',
    label: 'SQLite',
    category: 'Databases',
    categoryLabel: 'Databases',
    x: 19,
    y: 92,
    tier: 'ecosystem',
    summary: 'Lightweight embedded persistence for rapid prototyping and local ML state.',
  },
  // Cloud & Deployment
  {
    id: 'aws',
    label: 'AWS',
    category: 'Cloud',
    categoryLabel: 'Cloud & Deployment',
    x: 74,
    y: 12,
    tier: 'primary',
    summary: 'Cloud deployment and Claude with Amazon Bedrock integration.',
  },
  {
    id: 'vercel',
    label: 'Vercel',
    category: 'Cloud',
    categoryLabel: 'Cloud & Deployment',
    x: 90,
    y: 16,
    tier: 'ecosystem',
    summary: 'Production frontend edge deployment and preview pipelines.',
  },
  {
    id: 'huggingface',
    label: 'Hugging Face',
    category: 'Cloud',
    categoryLabel: 'Cloud & Deployment',
    x: 90,
    y: 34,
    tier: 'ecosystem',
    summary: 'Hosting AI models, spaces, and open-source NLP checkpoints.',
  },
  {
    id: 'render',
    label: 'Render',
    category: 'Cloud',
    categoryLabel: 'Cloud & Deployment',
    x: 61,
    y: 10,
    tier: 'ecosystem',
    summary: 'Managed Python FastAPI backend hosting.',
  },
  {
    id: 'railway',
    label: 'Railway',
    category: 'Cloud',
    categoryLabel: 'Cloud & Deployment',
    x: 47,
    y: 10,
    tier: 'ecosystem',
    summary: 'Containerized service and database deployment.',
  },
  {
    id: 'streamlit',
    label: 'Streamlit',
    category: 'Cloud',
    categoryLabel: 'Cloud & Deployment',
    x: 74,
    y: 89,
    tier: 'ecosystem',
    summary: 'Interactive ML web prototypes and data dashboards.',
  },
  // Developer Tools
  {
    id: 'git',
    label: 'Git & GitHub',
    category: 'Tools',
    categoryLabel: 'Developer Tools',
    x: 57,
    y: 92,
    tier: 'primary',
    summary: 'Version control, collaborative branching, and open-source repositories.',
  },
  {
    id: 'docker',
    label: 'Docker (Basic)',
    category: 'Tools',
    categoryLabel: 'Developer Tools',
    x: 73,
    y: 74,
    tier: 'ecosystem',
    summary: 'Containerized packaging for reproducible Python & FastAPI services.',
  },
  {
    id: 'jupyter',
    label: 'Jupyter & Colab',
    category: 'Tools',
    categoryLabel: 'Developer Tools',
    x: 34,
    y: 23,
    tier: 'ecosystem',
    summary: 'Interactive model experimentation in Jupyter Notebook, VS Code, and Google Colab.',
  },
];

export const SKILL_EDGES: SkillEdge[] = [
  { source: 'python', target: 'fastapi' },
  { source: 'fastapi', target: 'rest-apis' },
  { source: 'rest-apis', target: 'rag' },
  { source: 'rag', target: 'genai' },
  { source: 'python', target: 'ml' },
  { source: 'python', target: 'pandas' },
  { source: 'python', target: 'numpy' },
  { source: 'python', target: 'sql' },
  { source: 'python', target: 'jupyter' },
  { source: 'sql', target: 'mysql' },
  { source: 'sql', target: 'sqlite' },
  { source: 'fastapi', target: 'mysql' },
  { source: 'fastapi', target: 'docker' },
  { source: 'rest-apis', target: 'render' },
  { source: 'rest-apis', target: 'railway' },
  { source: 'ml', target: 'dl' },
  { source: 'ml', target: 'scikit' },
  { source: 'ml', target: 'nlp' },
  { source: 'nlp', target: 'rag' },
  { source: 'nlp', target: 'genai' },
  { source: 'genai', target: 'prompt-eng' },
  { source: 'genai', target: 'aws' },
  { source: 'genai', target: 'huggingface' },
  { source: 'pandas', target: 'numpy' },
  { source: 'pandas', target: 'seaborn' },
  { source: 'pandas', target: 'excel' },
  { source: 'scikit', target: 'dl' },
  { source: 'scikit', target: 'streamlit' },
  { source: 'aws', target: 'vercel' },
  { source: 'git', target: 'docker' },
  { source: 'git', target: 'vercel' },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'hazardlens',
    title: 'HazardLensAI',
    subtitle: 'AI Road Hazard Intelligence',
    image: '/src/assets/images/hazardlens_road_vision_1797438059349.jpg',
    imageAlt:
      'Nighttime urban asphalt road with wet specular reflections illustrating computer vision road hazard detection',
    techStack: ['Python', 'Machine Learning', 'Computer Vision', 'REST APIs'],
    liveDemo: 'https://road-guard-alearts.space-z.ai',
    github: 'https://github.com/DEEP639936/HazardLens-AI',
    highlights: [
      'Built an AI road hazard detection platform using Python, FastAPI, REST APIs and computer vision.',
      'Generated confidence, risk and severity assessments for every detected hazard.',
      'Developed duplicate-report detection, geolocation and interactive geospatial mapping.',
      'Designed an end-to-end workflow: verification, prioritization, work orders and repair tracking.',
    ],
    useCase:
      'Helps citizens and authorities detect, prioritize, track and resolve road hazards.',
    pipeline: [
      'Detect',
      'Verify',
      'Prioritize',
      'Work Order',
      'Repair Tracking',
    ],
  },
  {
    id: 'attendx',
    title: 'AttendX AI',
    subtitle: 'AI Attendance Management System',
    image: '/src/assets/images/attendx_biometric_campus_1797438060857.jpg',
    imageAlt:
      'Modern dark glass university atrium with a biometric facial attendance check-in terminal',
    techStack: ['Python', 'FastAPI', 'ML', 'DL', 'NLP', 'RAG', 'LLM'],
    liveDemo: 'https://attend--x.space-z.ai',
    github: 'https://github.com/DEEP639936/AttendX-AI',
    highlights: [
      'Built a Python FastAPI backend with 14 REST routers and an 11-table SQLAlchemy schema on MySQL.',
      'Secured the platform with JWT and bcrypt authentication, role-based access control and rate limiting.',
      'Implemented face-recognition attendance using cosine-similarity matching with on-device face-api.js.',
      'Trained an MLPClassifier neural network to score each student’s attendance-dropout risk.',
      'Developed an AI assistant using NLP intent detection, TF-IDF RAG retrieval and pluggable LLMs.',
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
  },
];

export const CERTIFICATIONS: CertificationItem[] = [
  {
    title: 'Generative AI Certificate',
    issuer: 'AI & GenAI Program',
    domain: 'Generative AI',
  },
  {
    title: 'Prompt Engineering Certificate',
    issuer: 'LLM Specialization',
    domain: 'Prompt Engineering',
  },
  {
    title: 'AI Fluency Certificate',
    issuer: 'Foundational AI',
    domain: 'AI Strategy & Fluency',
  },
  {
    title: 'Claude with Amazon Bedrock (AWS)',
    issuer: 'Amazon Web Services',
    domain: 'Cloud LLM Architecture',
  },
  {
    title: 'Claude with Google Cloud Vertex AI',
    issuer: 'Google Cloud',
    domain: 'Enterprise AI Platform',
  },
  {
    title: 'Web Development & CMS Certificate',
    issuer: 'Full-Stack Web',
    domain: 'Web Architecture',
  },
];

export const ACHIEVEMENTS: string[] = [
  'Collaborated on AI-driven automation and analytics solutions at NEOFuture Hackathon 2026.',
  'Built multiple ML applications under time constraints and independently deployed two full-stack AI apps.',
];

export const EDUCATION = {
  degree: 'BSc Artificial Intelligence & Machine Learning',
  institution: 'KES Shroff College',
  location: 'Mumbai, India',
  period: 'May 2024 - Present',
};
