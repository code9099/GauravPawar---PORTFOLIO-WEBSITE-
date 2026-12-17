export interface Project {
  title: string
  slug: string
  url?: string
  repository:string
  privateRepo:boolean
}
interface Profile {
  name: string
  headline: string
  intro: string
  school: string
  degree: string
  organization: string
  email: string
  github: string
  linkedin: string
  projects: Project[]
}
declare const __PROFILE__: Profile
export const profile = __PROFILE__
