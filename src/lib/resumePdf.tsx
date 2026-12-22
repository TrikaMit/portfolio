// Builds the downloadable résumé from `resume` data. The layout follows the
// résumé Trika sent out: Lato, a quiet contact line, tracked section labels
// with a rule under each, and round bullets. Nothing here is stored as a file.

import { Document, Font, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import { resume, type Education, type Role } from '@/data/resume'

const ink = '#111111'
const body = '#222222'
const muted = '#666666'
const label = '#444444'
const rule = '#888888'

const latoRegular = fontSrc('../assets/fonts/Lato-Regular.ttf')
const latoBold = fontSrc('../assets/fonts/Lato-Bold.ttf')

function fontSrc(relative: string) {
  const url = new URL(relative, import.meta.url)
  return url.protocol === 'file:' ? decodeURIComponent(url.pathname) : url.href
}

let fontsReady = false
function ensureFonts() {
  if (fontsReady) return
  Font.register({
    family: 'Lato',
    fonts: [
      { src: latoRegular, fontWeight: 400 },
      { src: latoBold, fontWeight: 700 },
    ],
  })
  // Keep words whole. The résumé does not hyphenate.
  Font.registerHyphenationCallback((word) => [word])
  fontsReady = true
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 52,
    paddingBottom: 48,
    paddingHorizontal: 58,
    fontFamily: 'Lato',
    fontSize: 10.5,
    lineHeight: 1.5,
    color: body,
  },
  name: {
    fontWeight: 700,
    fontSize: 24,
    lineHeight: 1.05,
    color: ink,
  },
  contact: {
    marginTop: 7,
    fontSize: 8.5,
    lineHeight: 1.35,
    color: muted,
  },
  section: {
    marginTop: 13,
  },
  sectionLabel: {
    fontWeight: 700,
    fontSize: 7.5,
    lineHeight: 1.2,
    letterSpacing: 1.85,
    color: label,
    textTransform: 'uppercase',
  },
  rule: {
    marginTop: 3,
    borderBottomWidth: 0.75,
    borderBottomColor: rule,
  },
  block: {
    marginTop: 8,
  },
  summary: {
    marginTop: 8,
  },
  role: {
    marginTop: 10,
  },
  roleFirst: {
    marginTop: 0,
  },
  roleLine: {
    lineHeight: 1.45,
  },
  bold: {
    fontWeight: 700,
    color: ink,
  },
  bulletRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  bulletCol: {
    width: 16,
    paddingTop: 4.6,
  },
  dot: {
    width: 3.5,
    height: 3.5,
    borderRadius: 1.75,
    backgroundColor: body,
  },
  bulletText: {
    flex: 1,
  },
})

function dates(start: string, end?: string) {
  return `${start} – ${end ?? 'Present'}`
}

function roleTitle(role: Role) {
  if (role.positions && role.positions.length > 1) {
    return [...role.positions].reverse().map((position) => position.title).join(' → ')
  }
  return role.title
}

function displayUrl(url: string) {
  return url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')
}

function educationLine(item: Education) {
  const [head, detail] = item.credential.split(' — ')
  if (detail) return `${head}, ${item.school}, ${item.years} — ${detail}`
  return `${item.credential}, ${item.school}, ${item.years}`
}

function Bullet({ children }: { children: ReactNode }) {
  return (
    <View style={styles.bulletRow} wrap={false}>
      <View style={styles.bulletCol}>
        <View style={styles.dot} />
      </View>
      <Text style={styles.bulletText}>{children}</Text>
    </View>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View minPresenceAhead={72}>
        <Text style={styles.sectionLabel}>{title}</Text>
        <View style={styles.rule} />
      </View>
      {children}
    </View>
  )
}

function ContactLine() {
  const parts: { text: string; href?: string }[] = []
  if (resume.role) parts.push({ text: resume.role })
  if (resume.location) parts.push({ text: resume.location })
  if (resume.contact.linkedin) {
    parts.push({ text: displayUrl(resume.contact.linkedin), href: resume.contact.linkedin })
  }
  if (resume.contact.github) {
    parts.push({ text: displayUrl(resume.contact.github), href: resume.contact.github })
  }
  return (
    <Text style={styles.contact}>
      {parts.map((part, index) => (
        <Text key={part.text}>
          {index > 0 ? ' · ' : ''}
          {part.href ? (
            <Link src={part.href} style={{ color: muted, textDecoration: 'none' }}>
              {part.text}
            </Link>
          ) : (
            part.text
          )}
        </Text>
      ))}
    </Text>
  )
}

function RoleBlock({ role, first = false }: { role: Role; first?: boolean }) {
  const bullets = role.highlights.length > 0 ? role.highlights : role.summary ? [role.summary] : []
  // Keep a date range on one line, so "2020 – Jul 2022" does not split.
  const when = dates(role.start, role.end).replaceAll(' ', '\u00A0')
  return (
    <View style={first ? styles.roleFirst : styles.role}>
      <Text style={styles.roleLine}>
        <Text style={styles.bold}>{roleTitle(role)}</Text>
        <Text>{` — ${role.company}`}</Text>
        <Text>{`\u00A0·\u00A0${when}`}</Text>
      </Text>
      {role.highlights.length > 0 && role.summary ? (
        <Text style={{ marginTop: 2 }}>{role.summary}</Text>
      ) : null}
      {bullets.map((item) => (
        <Bullet key={item}>{item}</Bullet>
      ))}
    </View>
  )
}

export function ResumeDocument() {
  return (
    <Document title={`${resume.name} résumé`} author={resume.name}>
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.name}>{resume.name}</Text>
        <ContactLine />

        {resume.summary ? (
          <Section title="Summary">
            <Text style={styles.summary}>{resume.summary}</Text>
          </Section>
        ) : null}

        {resume.experience.length > 0 && (
          <Section title="Experience">
            <View style={styles.block}>
              {resume.experience.map((role, index) => (
                <RoleBlock key={role.id} role={role} first={index === 0} />
              ))}
            </View>
          </Section>
        )}

        {resume.projects.length > 0 && (
          <Section title="Projects">
            <View style={styles.block}>
              {resume.projects.map((project, index) => (
                <View key={project.id} style={index === 0 ? styles.roleFirst : styles.role}>
                  <Text style={styles.roleLine}>
                    <Text style={styles.bold}>{project.name}</Text>
                  </Text>
                  {project.summary ? <Bullet>{project.summary}</Bullet> : null}
                </View>
              ))}
            </View>
          </Section>
        )}

        {resume.skills.length > 0 && (
          <Section title="Skills">
            <View style={styles.block}>
              {resume.skills.map((group) => (
                <Bullet key={group.group}>
                  <Text style={styles.bold}>{group.group}: </Text>
                  {group.items.map((item) => item.name).join(', ')}
                </Bullet>
              ))}
            </View>
          </Section>
        )}

        {resume.awards.length > 0 && (
          <Section title="Awards">
            <View style={styles.block}>
              <Bullet>{resume.awards.map((award) => award.name).join(' · ')}</Bullet>
            </View>
          </Section>
        )}

        {resume.education.length > 0 && (
          <Section title="Education">
            <View style={styles.block}>
              {resume.education.map((item) => (
                <Bullet key={item.id}>{educationLine(item)}</Bullet>
              ))}
            </View>
          </Section>
        )}
      </Page>
    </Document>
  )
}

ensureFonts()
