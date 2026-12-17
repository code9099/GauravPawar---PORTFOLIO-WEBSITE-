import {site} from '../verse/routes'
import { profile } from './profile'
import { getWorkDoc } from './workDocs'

export const projects = profile.projects.map(project => {
  const doc = getWorkDoc(project.slug)
  if (!doc?.body || !doc.tags || !doc.banner) throw new Error('Missing case study ' + project.slug)
  return { ...project, question:doc.question, role:doc.role, tags:doc.tags, body:doc.body, cover: site(doc.banner) }
})
export type Work = typeof projects[number]
