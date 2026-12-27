/** Resolves once the browser has painted, so names and links show before heavy scene work starts. */
export const painted = () => new Promise<void>(done => {
  const late = setTimeout(done,250) // hidden tabs never paint
  requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); done() }))
})
