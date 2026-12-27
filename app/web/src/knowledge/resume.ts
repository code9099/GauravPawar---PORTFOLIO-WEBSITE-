import { profile } from '../data/profile'
import { architecture } from '../data/architecture'
import { desks } from '../verse/traces'
import { milestones } from './catalog'

// One generated text résumé for every page that offers a download. It is built
// from the same verified records the site shows, so it cannot drift from them.
// Replace `resume` in specs/PROFILE.json with an official PDF when one exists.
export const work = profile.projects.map((project, i) => ({ ...project, ...desks[i], stack: architecture[project.slug].stack }))
export const recognition = milestones.filter(m => m.category === 'Hackathons')
export const leadership = 'Captained Lafzon Ke Legend to victory in the Literature Premier League with Kavyarang.'
const text = [
  profile.name, profile.headline, profile.email, profile.github, profile.linkedin,
  '', profile.intro,
  '', 'EDUCATION', profile.degree, profile.school,
  '', 'EXPERIENCE', 'AI transformation internship, ' + profile.organization,
  '', 'PROJECTS', ...work.flatMap(p => [p.title + ' | ' + p.role, p.part, 'Built with ' + p.stack, p.url ?? p.repository, '']),
  'RECOGNITION', ...recognition.map(m => [m.event, m.title, m.classification === 'Team' && 'team result'].filter(Boolean).join(', ')),
  '', 'LEADERSHIP', leadership, '',
].join('\n')
export const resume = { download: 'Gaurav-Pawar.txt', href: 'data:text/plain;charset=utf-8,' + encodeURIComponent(text) }
