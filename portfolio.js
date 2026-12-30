const home = document.querySelector('#top')
const pages = [...document.querySelectorAll('.case-page')]
const menu = document.querySelector('#links')
const toggle = document.querySelector('.toggle')
const viewer = document.querySelector('.viewer')
const dialog = document.querySelector('#site-search')
const query = dialog.querySelector('input')
const results = document.querySelector('#results')
const compact = matchMedia('(max-width: 920px)')

function setMenu(open) {
  menu.classList.toggle('open', open)
  toggle.setAttribute('aria-expanded', String(open))
}
setMenu(false)
compact.addEventListener('change', () => setMenu(false))
toggle.onclick = () => {
  const open = !menu.classList.contains('open')
  setMenu(open)
  if (open) menu.querySelector('a').focus()
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false)
    toggle.focus()
  }
})
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false)
  const link = event.target.closest('a')
  if (!link) return
  if (dialog.open) dialog.close()
  if (link.hash && link.hash === location.hash && link.href === location.href) {
    event.preventDefault()
    route()
  }
})

function route() {
  const target = document.getElementById(location.hash.slice(1)) || home
  const page = target.closest('.case-page')
  for (const item of pages) item.hidden = item !== page
  home.hidden = Boolean(page)
  document.title = page?.dataset.title || siteLanguage.homeTitle
  if (target.matches('details')) target.open = true
  if (!target.matches('a, details')) target.tabIndex = -1
  if (viewer?.open) viewer.close()
  if (location.hash) target.focus({preventScroll:true})
  if (page || target === home) window.scrollTo(0, 0)
  else target.scrollIntoView()
}
window.addEventListener('hashchange', route)
route()

function searchEntries() {
  const t = siteLanguage.text
  const profile = document.querySelector('#profile')
  const title = profile.querySelector('h2').textContent + ' · ' + profile.querySelector('.solo-photo strong').textContent
  const entries = [[title, '#profile', t('About me') + ' ' + profile.textContent]]
  for (const project of document.querySelectorAll('#bench article')) {
    entries.push([project.querySelector('h3').textContent, '#' + project.id, project.textContent])
  }
  entries.push([t('In progress'), '#bench', t('Current projects')])
  for (const link of document.querySelectorAll('.project')) {
    const href = link.getAttribute('href')
    const target = href.startsWith('#') && document.querySelector(href)
    entries.push([link.querySelector('h3').textContent, href, link.textContent + (target ? target.textContent : '')])
  }
  entries.push(
    [t('Curriculum vitae'), '#cv', document.querySelector('#cv').textContent],
    [t('Get in touch'), '#contact', 'contact LinkedIn'])
  return entries
}
let entries = searchEntries()
document.addEventListener('portfolio-language', () => { entries=searchEntries() })
function search() {
  const words = query.value.trim().toLowerCase().split(/\s+/)
  results.replaceChildren()
  for (const [name, href, text] of entries) {
    if (!words.every(word => (name + ' ' + text).toLowerCase().includes(word))) continue
    const a = document.createElement('a')
    a.href = href
    a.textContent = name
    results.append(a)
  }
  if (!results.childElementCount) {
    const empty = document.createElement('p')
    empty.textContent = siteLanguage.text('No matches. Try “muscle”, “robot”, or “printing”.')
    results.append(empty)
  }
  results.scrollTop = 0
}
document.querySelector('.search').onclick = () => {
  query.value = ''
  search()
  dialog.showModal()
  query.focus()
}
query.oninput = search
query.onkeydown = event => {
  if (event.key === 'Enter' && !event.isComposing) results.querySelector('a')?.click()
}
dialog.querySelector('button').onclick = () => dialog.close()
dialog.onclick = event => {
  if (event.target === dialog && !dialog.matches(':hover')) dialog.close()
}

const image = viewer.querySelector('img')
const viewport = viewer.querySelector('.viewport')
const zoom = viewer.querySelector('.zoom')
function setZoom(value) {
  viewer.classList.toggle('enlarged', value)
  zoom.textContent = siteLanguage.text(value ? 'Fit image' : 'Zoom in')
  viewport.scrollTo((viewport.scrollWidth - viewport.clientWidth) / 2, 0)
}
const options = viewer.querySelector('.view-options')
const optionsForFigure = new Map()
function showFigure(figure) {
  const source = figure.querySelector('img')
  viewer.querySelector('#caption').textContent = figure.querySelector('figcaption').textContent
  if (figure.dataset.panel) viewer.dataset.panel = figure.dataset.panel
  else delete viewer.dataset.panel
  options.hidden = !optionsForFigure.has(figure)
  for (const [item, button] of optionsForFigure) {
    button.setAttribute('aria-pressed', String(item === figure))
  }
  image.alt = source.alt
  image.src = source.src
  if (!viewer.open) viewer.showModal()
  setZoom(false)
}
for (const figure of document.querySelectorAll('#chandra [data-view]')) {
  const button = document.createElement('button')
  button.type = 'button'
  const label = () => { button.textContent = siteLanguage.text(figure.dataset.view) }
  label()
  document.addEventListener('portfolio-language', label)
  button.onclick = () => showFigure(figure)
  options.append(button)
  optionsForFigure.set(figure, button)
}
viewer.addEventListener('keydown', event => {
  if (options.hidden || viewer.classList.contains('enlarged')) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  const current = options.querySelector('[aria-pressed=true]')
  const next = event.key === 'ArrowLeft'
    ? current.previousElementSibling || options.lastElementChild
    : current.nextElementSibling || options.firstElementChild
  next.click()
  next.focus()
})
for (const figure of document.querySelectorAll('.case-figure, .concept figure:not([hidden])')) {
  const source = figure.querySelector('img')
  const caption = figure.querySelector('figcaption')
  const frame = document.createElement('button')
  frame.className = 'frame'
  const updateLabel = () => frame.setAttribute('aria-label', siteLanguage.text('Enlarge') + ' ' + caption.textContent)
  updateLabel()
  document.addEventListener('portfolio-language', updateLabel)
  source.replaceWith(frame)
  frame.append(source)
  frame.onclick = () => showFigure(figure)
}
zoom.onclick = image.onclick = () => setZoom(!viewer.classList.contains('enlarged'))
viewer.querySelector('.close').onclick = () => viewer.close()
viewer.onclick = event => {
  if (event.target === viewer && !viewer.matches(':hover')) viewer.close()
}
