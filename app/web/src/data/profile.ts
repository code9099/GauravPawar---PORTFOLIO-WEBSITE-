export interface Project {
  title: string
  slug: string
  url?: string
  repository:string
  privateRepo:boolean
}
export interface Experience {
  id: string
  organization: string
  group: 'professional' | 'open-source'
  role: string
  period?: string
  summary: string
  href?: string
  linkLabel?: string
}
interface Profile {
  name: string
  headline: string
  intro: string
  school: string
  degree: string
  organization: string
  experienceSummary: string
  experience: Experience[]
  email: string
  github: string
  linkedin: string
  projects: Project[]
}
declare const __PROFILE__: Profile
export const profile = __PROFILE__
