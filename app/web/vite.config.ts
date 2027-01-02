import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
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
  experienceSummary: source.experienceSummary,
  experience: source.experience,
  // Owner requested the team links with explicit access labels.
  projects: source.projects.map(({ title, slug, url, repository }) =>
    ({ title, slug, url, repository, privateRepo:slug!=='anytimellm' })),
  email: source.links.email,
  github: source.links.github,
  linkedin: source.links.linkedin,
}
const policy = [
  "default-src 'self'", "base-uri 'none'", "object-src 'none'", "form-action 'self'",
  "script-src 'self' https://open.spotify.com/embed/iframe-api/ https://embed-cdn.spotifycdn.com/_next/static/",
  "frame-src https://open.spotify.com", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "font-src 'self' data:", "media-src 'self' blob:",
  "worker-src 'self' blob:", "connect-src 'self' blob: data:"
].join('; ')
const headers = {
  'Content-Security-Policy': policy + "; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
}
function localAsset(asset:string){
  return /^[a-z0-9_./-]+$/i.test(asset) && !asset.includes('..') &&
    !asset.startsWith('/') && existsSync(resolve('public',asset))
}
export default defineConfig({
  base: './',
  plugins: [react(),{
    name:'static-room-entries',
    transformIndexHtml(html,ctx){
      if(ctx.server)return html
      return html.replace('<meta charset="UTF-8" />', '<meta charset="UTF-8" /><meta http-equiv="Content-Security-Policy" content="'+policy+'">')
    },
    buildStart(){
      const ids=new Set<string>(['log'])
      for(const key of ['books','posts','archive']){
        const file=resolve('src/knowledge',key+'.json')
        this.addWatchFile(file)
        for(const r of JSON.parse(readFileSync(file,'utf8'))){
          if(r.approved!==true||r.verified!==true||!r.source?.trim()||!/^([a-z0-9-]+)$/.test(r.id)||ids.has(r.id))
            this.error('Review approval, evidence and unique IDs in '+file)
          ids.add(r.id)
          for(const link of [r.post,key==='posts'?r.source:null]){
            if(link&&!/^https:\/\//.test(link))this.error('Use HTTPS sources in '+file)
          }
          for(const asset of [r.cover,r.media]){
            if(asset&&!localAsset(asset))
              this.error('Use public, local media in '+file)
          }
        }
      }
    },
    // The music catalogue is hand-edited. Catch a bad link or a missing source at build time.
    transform(code,id){
      if(!id.replaceAll('\\','/').endsWith('/knowledge/music.json'))return
      const {artists,playlists}=JSON.parse(readFileSync(resolve('src/knowledge/music.json'),'utf8'))
      const hosts=/^https:\/\/(open\.spotify\.com|www\.youtube\.com|music\.youtube\.com)\//
      const seen=new Set<string>()
      for(const a of artists){
        if(!/^[a-z0-9-]+$/.test(a.id)||seen.has(a.id))this.error('Use unique lowercase artist IDs in music.json')
        seen.add(a.id)
      }
      for(const r of [...artists,...artists.flatMap((a:{tracks:object[]})=>a.tracks),...playlists]){
        const name=r.name??r.title
        if(r.verified&&!r.source?.trim())this.error('Add a source for '+name+' in music.json')
        for(const link of [r.spotify,r.youtube])if(link&&!hosts.test(link))this.error('Use an official Spotify or YouTube link for '+name)
        if(r.website&&!/^https:\/\//.test(r.website))this.error('Use HTTPS for '+name)
        if(r.artwork&&!localAsset(r.artwork))this.error('Use approved local artwork for '+name)
      }
      return undefined
    },
    writeBundle(options,bundle){
      const dir=options.dir!
      // Only Vite's content-hashed bundles can be cached across releases.
      const rules = [
        '/*',
        ...Object.entries(headers).map(([name,value]) => '  '+name+': '+value),
        '/assets/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        ...['gallery','personal','rooms','interiors','works'].flatMap(folder => [
          '/'+folder+'/*',
          '  Cache-Control: public, max-age=3600, must-revalidate',
        ]),
      ]
      writeFileSync(resolve(dir,'_headers'),rules.join('\n')+'\n')
      writeFileSync(resolve(dir,'memories-redirect.js'),"const target=new URL('../achievements/',document.currentScript.src);target.search=location.search;target.hash=location.hash;location.replace(target.href)")
      // Only the homepage uses the portrait. Start downloads while React boots.
      const entry=resolve(dir,'index.html')
      const home=readFileSync(entry,'utf8')
      const hints=Object.keys(bundle)
        .filter(file=>/^assets\/(App|Scene|geometry|webgl|optics|BufferGeometryUtils|paint|Orbit|Works|architecture|Sleeve)-[\w-]+\.js$/.test(file))
        .map(file=>'<link rel="modulepreload" crossorigin href="./'+file+'">')
      writeFileSync(entry,home.replace('</head>',hints.join('\n')+'</head>'))
      const page=home
        .replace(/<link rel="preload" as="image".*?\/>/g,'')
        .replaceAll('="./','="../')
      for(const name of ['work','library','cafe','achievements','on-repeat','review']){
        mkdirSync(resolve(dir,name),{recursive:true})
        writeFileSync(resolve(dir,name,'index.html'),page)
      }
      // The photo page moved. A real file works on any static host, at any depth, with
      // or without the trailing slash, and _redirects upgrades it to a 301 where supported.
      mkdirSync(resolve(dir,'memories'),{recursive:true})
      writeFileSync(resolve(dir,'memories/index.html'),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex">
<title>Moved to the Memory Wall — Gaurav Pawar</title>
<script src="../memories-redirect.js"></script>
<noscript><meta http-equiv="refresh" content="0;url=../achievements/"></noscript></head>
<body><p>The photographs now live on the <a href="../achievements/">Memory Wall</a>.</p></body></html>`)
      writeFileSync(resolve(dir,'_redirects'),'/memories /achievements/ 301\n/memories/* /achievements/ 301\n')
      writeFileSync(resolve(dir,'404.html'),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found — Gaurav Pawar</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;padding:8vw;box-sizing:border-box;background:#faf2dc;color:#183ab9;font:18px/1.5 system-ui,sans-serif}h1{font-size:clamp(44px,8vw,96px);line-height:.95;letter-spacing:-.06em;margin:0 0 20px}a{color:inherit;font-weight:650;margin-right:24px;text-underline-offset:5px}</style></head>
<body><h1>Nothing on this wall.</h1><p>That page doesn’t exist. These do.</p><p><a href="/">Home</a><a href="/work/">Workshop</a><a href="/achievements/">Memory Wall</a><a href="/review/">Professional review</a></p></body></html>`)
    }
  }],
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
  preview: { headers, host: '127.0.0.1' },
})
