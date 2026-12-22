// Resume content. Edit this file to update the /resume page; the layout reads
// everything from here. Anything in [square brackets] is a placeholder that
// still needs real content.
//
// PDF: drop the file into /public (e.g. public/trika-dance-resume.pdf) and set
// `pdfUrl` to its path ('/trika-dance-resume.pdf'). While it is null, the page
// offers "Save as PDF", which prints the page with a clean print layout.
//
// Contact: a null value renders as a muted placeholder instead of a dead link.
// The email is stored obfuscated so scrapers reading the source or bundle do
// not find a plain address: it is the address reversed, then base64-encoded.
// Encode a new one with: echo -n 'you@example.com' | rev | tr -d '\n' | base64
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

export type Education = {
  id: string
  credential: string
  school: string
  years: string
}

export type Resume = {
  name: string
  role: string
  summary: string
  pdfUrl: string | null
  contact: {
    /** Obfuscated: base64 of the reversed address. See the note above. */
    emailEncoded: string | null
    linkedin: string | null
    github: string | null
  }
  experience: Role[]
  projects: Project[]
  skills: SkillGroup[]
  education: Education[]
}

export const resume: Resume = {
  name: 'Trika Dance',
  role: 'Full-stack software engineer',
  summary:
    'Full-stack engineer with 7 years of experience, working in React, TypeScript, Node.js and PostgreSQL. Most recently led front-end work on a regulated investing platform at RBC, after building a consumer product inside an RBC Ventures startup.',
  pdfUrl: null,
  contact: {
    emailEncoded: null,
    linkedin: 'https://www.linkedin.com/in/trika-dance',
    github: 'https://github.com/TrikaMit',
  },
  experience: [
    {
      id: 'rbc-direct-investing',
      title: 'Lead Full Stack Developer',
      company: 'RBC Direct Investing',
      start: 'Mar 2023',
      summary:
        "Led front-end work on client-facing features of RBC's online brokerage, from regulatory workflows to onboarding and mobile web.",
      highlights: [
        'Co-led front-end development of a regulatory platform that tens of thousands of migrated clients used to re-submit account documents, shipping on schedule within a 4-month window.',
        "Proposed the architecture for the platform's first digital onboarding journey within weeks of joining, then led its front end across three client segments.",
        'Built a greenfield React/TypeScript mobile web app and cut its entry bundle 95%; after an executive comparison with native builds, leadership chose web for the next product.',
        "Proposed a cross-team tech-debt process after prototyping end-to-end tests and micro-frontends exposed a legacy app's outdated tooling.",
      ],
      stack: ['TypeScript', 'React', 'React Query', 'Vite', 'Playwright'],
    },
    {
      id: 'rbcx-principal-engineering',
      title: 'Senior Software Developer',
      company: 'RBCx (RBC Ventures), Principal Engineering',
      start: 'Jul 2022',
      end: 'Mar 2023',
      summary:
        "Worked between RBC Ventures and the bank's DevOps, cloud and security teams on an acquisition and on moving venture apps onto bank platforms.",
      highlights: [
        "Led the DevOps and product-operations workstream of technical due diligence for a successful acquisition, presenting findings to RBC's executive team.",
        "Moved a Ventures app onto RBC's enterprise CI/CD and security tooling, and documented the path for future teams.",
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
      summary:
        'Built across the React front end, Node.js API and AWS infrastructure of a social and events platform for adults 50+.',
      highlights: [
        'Cut event-creation time 86% (~35 to ~5 min) by rebuilding the Operations admin tool as sole engineer and removing a third-party vendor.',
        'Designed the data model and built Stripe subscription billing for a marketplace-to-subscriptions pivot, after proposing three costed webhook-ingestion designs.',
        'Led a JavaScript to TypeScript migration of 200+ files across front end and back end with zero downtime.',
        "Built the team's first production alerting after an out-of-memory outage, and paginated the feed that caused it.",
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
      group: 'Languages',
      items: [{ name: 'TypeScript' }, { name: 'JavaScript' }, { name: 'SQL' }, { name: 'HTML/Sass' }],
    },
    {
      group: 'Frontend',
      items: [
        { name: 'React' },
        { name: 'React Query' },
        { name: 'Vite' },
        { name: 'Webpack' },
        { name: 'Material UI' },
        { name: 'Accessibility (WCAG)' },
      ],
    },
    {
      group: 'Backend',
      items: [
        { name: 'Node.js' },
        { name: 'Express' },
        { name: 'PostgreSQL' },
        { name: 'Sequelize' },
        { name: 'Stripe API' },
        { name: 'AWS' },
      ],
    },
    {
      group: 'Testing and tools',
      items: [
        { name: 'Jest' },
        { name: 'React Testing Library' },
        { name: 'Playwright' },
        { name: 'Sumo Logic' },
        { name: 'GitHub Copilot' },
        { name: 'Claude' },
      ],
    },
  ],
  education: [
    {
      id: 'uoft-hbsc',
      credential: 'HBSc with Distinction, Fundamental Genetics and Applications',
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
