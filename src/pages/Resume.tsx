import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { resume, type Role } from '@/data/resume'
import Stone from '@/components/resume/Stone'
import { seedFrom } from '@/lib/seed'
import RiverPath from '@/components/resume/RiverPath'
import ContactLinks from '@/components/ContactLinks'
import DeskScene from '@/components/DeskScene'
import SelfDrawingSignature from '@/components/SelfDrawingSignature'
import StillSignature from '@/components/StillSignature'
import { ArrowIcon, MobileMenu, PageLinks, PdfAction } from '@/components/SiteNav'
import { cn } from '@/lib/cn'
import styles from './Resume.module.css'
import { useMetaDescription } from '@/lib/useMetaDescription'
import meta from '@/data/meta.json'

type Group = 'about' | 'experience' | 'projects' | 'skills' | 'awards' | 'education' | 'contact'

const GROUP_LABELS: Record<Group, string> = {
  about: 'About',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  awards: 'Awards',
  education: 'Education',
  contact: 'Contact',
}

// Stones wander on both sides of one fixed reading column, irregularly.
const SIDES = ['right', 'left', 'left', 'right', 'left', 'right', 'right', 'left', 'right', 'left', 'left', 'right']

function Stop({
  id,
  index,
  lead = false,
  active,
  register,
  children,
  labelledBy,
}: {
  id: string
  index: number
  /** First stone of a group: larger, with more room above it. */
  lead?: boolean
  active: boolean
  register: (id: string) => (el: HTMLElement | null) => void
  children: ReactNode
  labelledBy?: string
}) {
  const seed = seedFrom(id)
  const side = SIDES[index % SIDES.length]
  const nudge = ((seed % 9) - 4) * 14
  const w = lead ? 200 + (seed % 3) * 12 : 128 + (seed % 5) * 10
  const h = Math.round(w * (0.6 + ((seed >> 5) % 4) * 0.05))
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(styles.stop, side === 'right' ? styles.right : styles.left, lead && styles.lead)}
      data-active={active || undefined}
    >
      <div
        className={styles.stoneCell}
        ref={register(id)}
        style={{ ['--nudge' as string]: `${nudge}px` }}
      >
        <Stone seed={seed} width={w} height={h} style={{ ['--w' as string]: `${w}px` }} />
      </div>
      <div className={styles.text} data-text>
        {children}
      </div>
    </section>
  )
}

function RoleBody({ role, heading }: { role: Role; heading?: string }) {
  const titleId = `role-${role.id}-title`
  return (
    <>
      {heading && <h2 className={styles.groupHeading}>{heading}</h2>}
      <h3 id={titleId} className={styles.title}>
        {role.title}
        <span className={styles.at}>, {role.company}</span>
      </h3>
      <p className={styles.meta}>
        <span className={styles.dates}>
          {role.start} – {role.end ?? 'Present'}
        </span>
        {role.location && <span> · {role.location}</span>}
      </p>
      {role.positions && role.positions.length > 1 && (
        <ol className={styles.climb} aria-label={`Titles held at ${role.company}, newest first`}>
          {role.positions.map((p, i) => (
            <li key={`${p.title}-${p.start}`} className={i === 0 ? styles.climbNow : undefined}>
              <span className={styles.climbTitle}>{p.title}</span>
              <span className={styles.climbDates}>
                {p.start} – {p.end ?? 'Present'}
              </span>
              {i < role.positions!.length - 1 && (
                <span className={styles.promoted}>
                  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" focusable="false">
                    <path
                      d="M6 10V2.5M2.75 5.5 6 2.25 9.25 5.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Promoted
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
      {role.summary && <p className={styles.body}>{role.summary}</p>}
      {role.highlights.length > 0 && (
        <ul className={styles.highlights}>
          {role.highlights.map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>
      )}
      {role.stack.length > 0 && (
        <p className={styles.stack}>
          <span className={styles.srOnly}>Tools: </span>
          {role.stack.join(' · ')}
        </p>
      )}
    </>
  )
}

export default function Resume() {
  const riverRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const startRef = useRef<HTMLSpanElement>(null)
  const stones = useRef(new Map<string, HTMLElement>())
  const [active, setActive] = useState('about')
  const [barVisible, setBarVisible] = useState(false)
  useMetaDescription(meta.pages.home.description)

  const register = useCallback(
    (id: string) => (el: HTMLElement | null) => {
      if (el) stones.current.set(id, el)
      else stones.current.delete(id)
    },
    [],
  )

  const groupOf = (id: string): Group => {
    const prefix = id.split('-')[0]
    if (prefix === 'role') return 'experience'
    if (prefix === 'project') return 'projects'
    return prefix as Group
  }

  const groups: Group[] = [
    'about',
    ...(resume.experience.length ? (['experience'] as const) : []),
    ...(resume.projects.length ? (['projects'] as const) : []),
    ...(resume.skills.length ? (['skills'] as const) : []),
    ...(resume.awards.length ? (['awards'] as const) : []),
    ...(resume.education.length ? (['education'] as const) : []),
    'contact',
  ]

  // Rendered once and never again: the signature animates by adding classes
  // and styles to its own DOM, which a re-render of this page would undo.
  const signature = useMemo(() => <SelfDrawingSignature className={styles.signature} />, [])

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }

  // The compact bar appears once the name has scrolled away upward.
  useEffect(() => {
    const hero = heroRef.current
    if (!hero) return
    const io = new IntersectionObserver(([entry]) => setBarVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0), {
      rootMargin: '-120px 0px 0px 0px',
    })
    io.observe(hero)
    return () => io.disconnect()
  }, [])

  let index = 0
  const activeGroup = groupOf(active)

  const jumpLinks = (
    <ul className={styles.jumpList}>
      {groups.map((g) => (
        <li key={g}>
          <a
            href={`#${g}`}
            className={styles.jumpLink}
            aria-current={activeGroup === g ? 'location' : undefined}
          >
            {GROUP_LABELS[g]}
          </a>
        </li>
      ))}
    </ul>
  )
  const menuSections = groups.map((g) => ({ id: g, label: GROUP_LABELS[g] }))

  return (
    // data-scroll-center: a shared link opens with its stone centred (ScrollManager).
    <div className={styles.page} data-scroll-center>
      <Helmet>
        <title>{meta.pages.home.title}</title>
        <body className="resume-body" />
      </Helmet>

      <a href="#about" className={styles.skip}>
        Skip to resume
      </a>

      <div className={cn(styles.bar, barVisible && styles.barOn)} inert={!barVisible}>
        <div className={styles.barInner}>
          <a
            href="#top"
            className={styles.barName}
            onClick={(e) => {
              e.preventDefault()
              toTop()
            }}
          >
            <span className={styles.srOnly}>{resume.name}</span>
            <StillSignature className={styles.barSignature} />
          </a>
          <div className={styles.barNav}>
            <nav aria-label="Resume sections">{jumpLinks}</nav>
            <nav aria-label="Site" className={styles.jumpAway}>
              <PageLinks page="resume" />
            </nav>
          </div>
          <MobileMenu
            id="resume-bar-menu"
            sections={menuSections}
            activeId={activeGroup}
            sectionsLabel="Resume sections"
            page="resume"
          />
        </div>
      </div>

      <div ref={riverRef} className={styles.river}>
        <RiverPath
          containerRef={riverRef}
          startRef={startRef}
          stones={stones}
          onActive={setActive}
        />

        <header ref={heroRef} id="top" className={styles.hero}>
          <div className={styles.heroNav} data-text>
            <nav aria-label="Site">
              <PageLinks page="resume" />
            </nav>
          </div>
          <div className={styles.heroMenu}>
            <MobileMenu id="resume-top-menu" sections={[]} activeId={null} sectionsLabel="Resume sections" page="resume" />
          </div>
          <div className={styles.heroText}>
            <div>
              <h1 className={styles.name} data-text>
                <span className={styles.srOnly}>{resume.name}</span>
                {signature}
              </h1>
              <p className={styles.role} data-text>
                {resume.role}
                {resume.location && <span> · {resume.location}</span>}
              </p>
              <ul className={styles.heroLinks} data-text>
                <li>
                  <PdfAction />
                </li>
                <ContactLinks />
              </ul>
            </div>
            <DeskScene className={styles.desk} />
            <span ref={startRef} className={styles.start} aria-hidden="true" />
          </div>
        </header>

        <main className={styles.stops}>
          <div id="about" className={styles.group}>
            <Stop id="about-summary" index={index++} lead active={active === 'about-summary'} register={register} labelledBy="about-heading">
              <h2 id="about-heading" className={styles.srOnly}>
                About
              </h2>
              <p className={styles.lede}>{resume.summary}</p>
            </Stop>
          </div>

          {resume.experience.length > 0 && (
            <div id="experience" className={styles.group}>
              {resume.experience.map((role, i) => {
                const id = `role-${role.id}`
                return (
                  <Stop key={id} id={id} index={index++} lead={i === 0} active={active === id} register={register} labelledBy={`${id}-title`}>
                    <RoleBody role={role} heading={i === 0 ? 'Experience' : undefined} />
                  </Stop>
                )
              })}
            </div>
          )}

          {resume.projects.length > 0 && (
            <div id="projects" className={styles.group}>
              {resume.projects.map((project, i) => {
                const id = `project-${project.id}`
                return (
                  <Stop key={id} id={id} index={index++} lead={i === 0} active={active === id} register={register} labelledBy={`${id}-title`}>
                    {i === 0 && <h2 className={styles.groupHeading}>Projects</h2>}
                    <div className={project.caseStudy ? styles.projectWithShot : undefined}>
                      <div>
                        <h3 id={`${id}-title`} className={styles.title}>
                          {project.caseStudy ? (
                            <Link className={styles.link} to={project.caseStudy.href}>
                              {project.name}
                            </Link>
                          ) : project.href ? (
                            <a className={styles.link} href={project.href}>
                              {project.name}
                            </a>
                          ) : (
                            project.name
                          )}
                        </h3>
                        <p className={styles.body}>{project.summary}</p>
                        {project.stack.length > 0 && (
                          <p className={styles.stack}>
                            <span className={styles.srOnly}>Tools: </span>
                            {project.stack.join(' · ')}
                          </p>
                        )}
                        {project.caseStudy && (
                          <Link to={project.caseStudy.href} className={styles.caseLink}>
                            Read the case study <ArrowIcon />
                          </Link>
                        )}
                      </div>
                      {project.caseStudy && (
                        <Link to={project.caseStudy.href} className={styles.shot} tabIndex={-1} aria-hidden="true">
                          <img src={project.caseStudy.image} alt="" width={690} height={1500} loading="lazy" decoding="async" />
                        </Link>
                      )}
                    </div>
                  </Stop>
                )
              })}
            </div>
          )}

          {resume.skills.length > 0 && (
            <div id="skills" className={styles.group}>
              <Stop id="skills-all" index={index++} lead active={active === 'skills-all'} register={register} labelledBy="skills-heading">
                <h2 id="skills-heading" className={styles.groupHeading}>
                  Skills
                </h2>
                <dl className={styles.skills}>
                  {resume.skills.map((g) => (
                    <div key={g.group}>
                      <dt>{g.group}</dt>
                      <dd>
                        <ul>
                          {g.items.map((s) => (
                            <li key={s.name}>
                              {s.name}
                              {s.years != null && (
                                <span className={styles.years}>
                                  {' '}
                                  {s.years} {s.years === 1 ? 'yr' : 'yrs'}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  ))}
                </dl>
              </Stop>
            </div>
          )}

          {resume.awards.length > 0 && (
            <div id="awards" className={styles.group}>
              <Stop id="awards-all" index={index++} lead active={active === 'awards-all'} register={register} labelledBy="awards-heading">
                <h2 id="awards-heading" className={styles.groupHeading}>
                  Awards
                </h2>
                <ul className={styles.highlights}>
                  {resume.awards.map((award) => (
                    <li key={award.id}>{award.name}</li>
                  ))}
                </ul>
              </Stop>
            </div>
          )}

          {resume.education.length > 0 && (
            <div id="education" className={styles.group}>
              <Stop id="education-all" index={index++} lead active={active === 'education-all'} register={register} labelledBy="education-heading">
                <h2 id="education-heading" className={styles.groupHeading}>
                  Education
                </h2>
                {resume.education.map((e) => (
                  <div key={e.id} className={styles.edu}>
                    <h3 className={styles.title}>{e.credential}</h3>
                    <p className={styles.meta}>
                      {e.school} · <span className={styles.dates}>{e.years}</span>
                    </p>
                  </div>
                ))}
              </Stop>
            </div>
          )}

          <div id="contact" className={styles.group}>
            <Stop id="contact-end" index={index++} lead active={active === 'contact-end'} register={register} labelledBy="contact-heading">
              <h2 id="contact-heading" className={styles.closing}>
                Get in touch
              </h2>
              <ul className={styles.closingLinks}>
                <li>
                  <PdfAction />
                </li>
                <ContactLinks />
              </ul>
            </Stop>
          </div>
        </main>
      </div>

      <footer className={styles.footer}>
        <Link to="/projects" className={styles.link}>
          Case study: Workout
        </Link>
        <a href="#top" className={styles.link} onClick={(e) => { e.preventDefault(); toTop() }}>
          Back to top
        </a>
      </footer>
    </div>
  )
}
