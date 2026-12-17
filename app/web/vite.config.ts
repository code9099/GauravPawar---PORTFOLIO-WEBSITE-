import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import source from '../../specs/PROFILE.json'

// Select only displayable fields at build time. Verification notes stay in the kit.
const profile = {
  name: source.name,
  headline: source.headline,
  intro: source.introDraft,
  school: source.education.institution,
  degree: source.education.degree,
  organization: source.experience[0].organization,
  // Owner requested the team links with explicit access labels.
  projects: source.projects.map(({ title, slug, url, repository }) =>
    ({ title, slug, url, repository, privateRepo:slug!=='anytimellm' })),
  email: source.links.email,
  github: source.links.github,
  linkedin: source.links.linkedin,
}
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          if (id.includes('/three/build/three.core.js')) return 'geometry'
          if (id.includes('/three/build/three.module.js')) return 'webgl'
          if (id.includes('/postprocessing/build/')) return 'optics'
        },
      },
    },
  },
  define: { __PROFILE__: JSON.stringify(profile) },
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1' },
})
