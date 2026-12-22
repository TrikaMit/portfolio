// Resume content. Edit this file to update the home page; the layout reads
// everything from here. Anything in [square brackets] is a placeholder that
// still needs real content.
//
// Download PDF builds a file from this data. It is not a stored PDF.
//
// Contact: a null value renders as a muted placeholder instead of a dead link.
//
// Promotions: give a role `positions`, newest first, one entry per title held
// there. The page then shows the climb from title to title under the company,
// and `title` should match the newest position.

export type Position = {
  title: string
  /** Free text such as "May 2022". */
  start: string
  /** Leave undefined for the title held now. */
  end?: string
}

export type Role = {
  id: string
  title: string
  company: string
  location?: string
  /** Free text such as "Mar 2023". */
  start: string
  /** Leave undefined for a current role. */
  end?: string
  /** Titles held within this role, newest first. Use for promotions. */
  positions?: Position[]
  summary: string
  highlights: string[]
  stack: string[]
}

export type Project = {
  id: string
  name: string
  summary: string
  stack: string[]
  href?: string
  /** A case study on this site. The resume features it in the header and
   *  shows a screen beside the project. */
  caseStudy?: { href: string; tagline: string; image: string; imageAlt: string }
}

export type SkillGroup = {
  group: string
  items: { name: string; years?: number }[]
}

export type Award = {
  id: string
  name: string
}

export type Education = {
  id: string
  credential: string
  school: string
  years: string
}

export type Resume = {
  name: string
  role: string
  location?: string
  summary: string
  contact: {
    linkedin: string | null
    github: string | null
  }
  experience: Role[]
  projects: Project[]
  skills: SkillGroup[]
  awards: Award[]
  education: Education[]
}

export const resume: Resume = {
  name: 'Trika Dance',
  role: 'Lead Full Stack Developer',
  location: 'Ontario, Canada',
  summary:
    "Full-stack engineer with 7 years of experience in React, TypeScript, Node.js and PostgreSQL, currently leading front-end work on RBC's online investing platform. Built product end to end in a small RBC venture team, from Stripe subscription billing to the team's first production alerting, and uses AI tools daily for coding, debugging and architecture planning. Outside work, planned and built an iOS and Android workout app with Claude, including LLM-generated workout programs checked against a typed schema.",
  contact: {
    linkedin: 'https://www.linkedin.com/in/trika-dance',
    github: 'https://github.com/TrikaMit',
  },
  experience: [
    {
      id: 'rbc-direct-investing',
      title: 'Lead Full Stack Developer',
      company: 'RBC Direct Investing',
      start: 'Mar 2023',
      summary: '',
      highlights: [
        'Co-led front-end development of a regulatory platform that tens of thousands of migrated clients used to re-submit account documents, shipping on schedule within a 4-month window.',
        'Built a greenfield React/TypeScript mobile web app and cut its initial bundle 95%; after an executive comparison with native builds, leadership chose web for the next product.',
        "Led front end for the platform's first digital onboarding journey within weeks of joining, shipping flows for three client segments on an architecture I proposed.",
        'Designed a configuration-driven pattern for six planned transfer flows and built its working MVP with GitHub Copilot generating most of the code.',
        'Introduced Playwright end-to-end testing to a front-end codebase with no automated coverage, starting with the core stock-buy flow.',
        'Informally led 3 engineers new to the team, including a new grad, through onboarding, code review and coding standards.',
      ],
      stack: ['TypeScript', 'React', 'React Query', 'Vite', 'Playwright'],
    },
    {
      id: 'rbcx-principal-engineering',
      title: 'Senior Software Developer',
      company: 'RBCx (RBC Ventures), Principal Engineering',
      start: 'Jul 2022',
      end: 'Mar 2023',
      summary: '',
      highlights: [
        "Led the DevOps and product-operations workstream of technical due diligence for a successful acquisition, presenting findings to RBC's executive team.",
        "Migrated a venture application onto the bank's enterprise cloud platform and CI/CD pipeline, documenting the path for future teams.",
      ],
      stack: ['Jenkins', 'CI/CD'],
    },
    {
      id: 'rbcx-boomerang',
      title: 'Senior Software Developer',
      company: 'RBCx (RBC Ventures), Boomerang',
      start: 'Jan 2020',
      end: 'Jul 2022',
      positions: [
        { title: 'Senior Software Developer', start: 'May 2022', end: 'Jul 2022' },
        { title: 'Full Stack Software Developer', start: 'Jan 2020', end: 'May 2022' },
      ],
      summary: '',
      highlights: [
        'Designed and built Stripe subscription billing for a marketplace-to-subscriptions pivot, choosing the webhook architecture from three costed options I proposed.',
        'Cut event-creation time 86% (~35 → ~5 min) by rebuilding the Operations admin tool as sole engineer and removing a third-party vendor.',
        "Built the team's first production alerting after an out-of-memory outage, and paginated the feed that caused it.",
        'Ran the production cutover to a new AWS ECS platform, with a parallel environment, a tested rollback and a cross-team bug bash.',
        'Led a JavaScript → TypeScript migration of 200+ files across front end and back end with zero downtime.',
      ],
      stack: ['TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'AWS'],
    },
    {
      id: 'touch-cat-digital',
      title: 'Full Stack Developer',
      company: 'Touch Cat Digital',
      start: 'Jan 2019',
      end: 'Jan 2020',
      summary:
        'Built client web applications in PHP, JavaScript and MySQL, including a custom WYSIWYG editor, learning PHP on the job.',
      highlights: [],
      stack: ['PHP', 'JavaScript', 'MySQL'],
    },
  ],
  projects: [
    {
      id: 'workout',
      name: 'Workout',
      summary:
        'A local-first iPhone and Android training and food log, used by two people and installed by hand rather than released. On-device SQLite, block progression by reps-in-reserve with a computed deload, a timestamp-based workout player, and an optional program generator that runs on a dev server at home, keeping the API key off the phone and schema-checking every draft before it can be saved.',
      stack: ['Expo', 'React Native', 'TypeScript', 'SQLite', 'Zod'],
      caseStudy: {
        href: '/projects',
        tagline: 'a private iPhone and Android training app',
        image: '/media/workout/07-player.jpg',
        imageAlt: 'The Workout app’s player screen, paused on a set of bench press.',
      },
    },
    {
      id: 'trikadance-com',
      name: 'trikadance.com',
      summary: 'This site, designed and built end to end and deployed to GitHub Pages.',
      stack: ['React', 'TypeScript', 'Tailwind CSS', 'Vite'],
    },
  ],
  skills: [
    {
      group: 'Languages and frameworks',
      items: [
        { name: 'TypeScript' },
        { name: 'JavaScript' },
        { name: 'React' },
        { name: 'Node.js' },
        { name: 'Express' },
        { name: 'PostgreSQL' },
        { name: 'SQL' },
        { name: 'Material UI' },
        { name: 'React Query' },
        { name: 'Vite' },
      ],
    },
    {
      group: 'Testing',
      items: [{ name: 'Jest' }, { name: 'React Testing Library' }, { name: 'Playwright' }],
    },
    {
      group: 'Cloud and CI/CD',
      items: [
        { name: 'AWS (ECS, Batch, API Gateway, SNS, SQS, Cognito)' },
        { name: 'GitHub Actions' },
        { name: 'Jenkins' },
        { name: 'CircleCI' },
      ],
    },
    {
      group: 'Observability',
      items: [{ name: 'Datadog' }, { name: 'Splunk' }, { name: 'SumoLogic' }, { name: 'New Relic' }],
    },
    {
      group: 'AI tools',
      items: [{ name: 'GitHub Copilot' }, { name: 'Claude' }, { name: 'Claude Code' }, { name: 'Ollama' }],
    },
    {
      group: 'Also',
      items: [{ name: 'Stripe API' }, { name: 'WCAG accessibility' }, { name: 'English/French i18n' }],
    },
  ],
  awards: [
    { id: 'rbc-individual-2024-q2', name: 'Individual Digital RBC Performance Award (2024 Q2)' },
    { id: 'rbc-team-repapering-2024-q3', name: 'Team Performance Award, regulatory repapering (2024 Q3)' },
    { id: 'rbc-ventures-2020', name: 'RBC Ventures Award (2020)' },
  ],
  education: [
    {
      id: 'uoft-hbsc',
      credential:
        'HBSc with Distinction — Major: Fundamental Genetics & Applications; Minors: Mathematics, Biology',
      school: 'University of Toronto',
      years: '2017',
    },
    {
      id: 'uoft-scs-certificate',
      credential: 'Full-Stack Web Developer Certificate',
      school: 'University of Toronto School of Continuing Studies',
      years: '2018',
    },
  ],
}
