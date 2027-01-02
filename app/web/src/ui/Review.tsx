import { useEffect } from 'react'
import { profile } from '../data/profile'
import { caseURL } from '../knowledge/catalog'
import { experienceGroups, leadership, recognition, resume, work } from '../knowledge/resume'
import { site } from '../verse/routes'
import './review.css'

// Every name here appears in the stack of a published case study.
const skills = [
  ['AI', 'Retrieval, LangGraph orchestration, AWS Bedrock, Gemini, Pinecone, speech with Transcribe and Polly'],
  ['Backend', 'Python, FastAPI, Node.js, PostgreSQL, Supabase, Docker'],
  ['Frontend', 'TypeScript, React, Next.js, TanStack Query'],
]
const status = [
  'Live, with paying customers',
  'Team build for an AWS hackathon',
  'Working team platform. No adoption figures published',
]

export default function Review() {
  useEffect(() => {
    if (location.hash === '#r-experience') document.getElementById('r-experience')?.scrollIntoView({ block: 'start' })
  }, [])
  return <main className="review">
    <header>
      <h1>{profile.name}</h1>
      <p className="role">{profile.headline}</p>
      <p className="lead">{profile.intro}</p>
      <ul className="reach">
        <li><a href={'mailto:' + profile.email}>{profile.email}</a></li>
        <li><a href={profile.github}>GitHub</a></li>
        <li><a href={profile.linkedin}>LinkedIn</a></li>
        <li><a {...resume}>Résumé (text)</a></li>
        <li><button type="button" onClick={() => print()}>Print this page</button></li>
      </ul>
    </header>
    <section aria-labelledby="r-experience"><h2 id="r-experience">Experience</h2>
      <div className="career">
        <p className="experience-lead">{profile.experienceSummary}</p>
        {experienceGroups.map(group => <section className="career-group" key={group.title} aria-label={group.title}>
          <h3 className="career-group-title">{group.title}</h3>
          {group.entries.map(e => <article key={e.id} className="career-entry">
            <h4>{e.organization}</h4>
            <p className="meta">{e.role}{e.period && <span> · {e.period}</span>}</p>
            <p>{e.summary}</p>
            {e.href && <p className="go"><a href={e.href}>{e.linkLabel ?? 'Evidence'}</a></p>}
          </article>)}
        </section>)}
      </div>
    </section>
    <section aria-labelledby="r-work"><h2 id="r-work">Selected work</h2>
      <div>{work.map((p, i) => <article key={p.slug}>
        <h3>{p.title}</h3>
        <p className="meta">{p.role}. {status[i]}.</p>
        <p>{p.part}</p>
        <p className="stack">{p.stack}</p>
        <p className="go"><a href={caseURL(p.slug)}>Case study</a><a href={site('work/#bench/' + i + '/Trace')}>How it works</a>
          <a href={p.repository}>{p.privateRepo ? 'GitHub (private)' : 'Source'}</a>{p.url && <a href={p.url}>{i ? 'Marketplace' : 'Live product'}</a>}</p>
      </article>)}</div>
    </section>
    <section aria-labelledby="r-skill"><h2 id="r-skill">Capabilities</h2>
      <dl>{skills.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
    <section aria-labelledby="r-path"><h2 id="r-path">Background</h2>
      <dl>
        <div><dt>Education</dt><dd>{profile.degree}, {profile.school}</dd></div>
        <div><dt>Recognition</dt><dd>{recognition.map(m => <span key={m.id}>{m.title}, {m.event}{m.classification === 'Team' && ' (team result)'}</span>)}</dd></div>
        <div><dt>Leadership</dt><dd>{leadership}</dd></div>
      </dl>
    </section>
    <nav aria-label="Continue"><a href={site('work/')}>Visit the Workshop</a><a href={site('cafe/')}>Ask me something</a><a href={site()}>Meet me on the homepage</a></nav>
  </main>
}
