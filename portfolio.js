const home = document.querySelector('#top')
const pages = [...document.querySelectorAll('.case-page')]
const homeTitle = document.title
const menu = document.querySelector('#links')
const toggle = document.querySelector('.toggle')
const viewer = document.querySelector('.viewer')
const dialog = document.querySelector('dialog[aria-label="Search portfolio"]')
const query = dialog.querySelector('input')
const results = document.querySelector('#results')
const compact = matchMedia('(max-width: 850px)')
const cvLink = document.querySelector('.mast .cv').cloneNode(true)
cvLink.className = 'mobile-cv'
menu.append(cvLink)

function setMenu(open) {
  menu.classList.toggle('open', open)
  toggle.setAttribute('aria-expanded', String(open))
  cvLink.hidden = !compact.matches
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
  document.title = page?.dataset.title || homeTitle
  if (target.matches('details')) target.open = true
  if (!target.matches('a, details')) target.tabIndex = -1
  if (viewer?.open) viewer.close()
  if (location.hash) target.focus({preventScroll:true})
  if (page || target === home) window.scrollTo(0, 0)
  else target.scrollIntoView()
}
window.addEventListener('hashchange', route)
route()

const entries = [...document.querySelectorAll('.project')].map(link => {
  const href = link.getAttribute('href')
  const target = href.startsWith('#') && document.querySelector(href)
  return [link.querySelector('h3').textContent, href, link.textContent + (target ? target.textContent : '')]
})
for (const project of document.querySelectorAll('#bench article')) {
  entries.push([project.querySelector('h3').textContent, '#' + project.id, project.textContent])
}
entries.push(['In progress', '#bench', 'Current projects'],
  ['About me', '#profile', document.querySelector('#profile').textContent],
  ['Curriculum vitae', '#cv', document.querySelector('#cv').textContent],
  ['Get in touch', '#contact', 'contact LinkedIn'])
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
    empty.textContent = 'No matches. Try “muscle”, “robot”, or “printing”.'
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
  if (event.key === 'Enter') results.querySelector('a')?.click()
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
  zoom.textContent = value ? 'Fit image' : 'Zoom in'
  viewport.scrollTo((viewport.scrollWidth - viewport.clientWidth) / 2, 0)
}
for (const figure of document.querySelectorAll('.case-figure, .concept figure')) {
  const source = figure.querySelector('img')
  const label = figure.querySelector('figcaption').textContent
  const frame = document.createElement('button')
  frame.className = 'frame'
  frame.setAttribute('aria-label', 'Enlarge ' + label)
  source.replaceWith(frame)
  frame.append(source)
  frame.onclick = () => {
    viewer.querySelector('#caption').textContent = label
    if (figure.dataset.panel) viewer.dataset.panel = figure.dataset.panel
    else delete viewer.dataset.panel
    image.src = source.src
    image.alt = source.alt
    viewer.showModal()
    setZoom(false)
  }
}
zoom.onclick = image.onclick = () => setZoom(!viewer.classList.contains('enlarged'))
viewer.querySelector('.close').onclick = () => viewer.close()
viewer.onclick = event => {
  if (event.target === viewer && !viewer.matches(':hover')) viewer.close()
}
