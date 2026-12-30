// A stiffness-only comparison derived from the 2025 challenge report.
// The archived load curves include other terms and are shown separately.
;(() => {
  const model = document.querySelector('.knee-model')
  const get = id => model.querySelector('#' + id)
  const bend = get('knee-angle')
  const arm = get('knee-arm')
  const length = 448 // mm
  const stiffness = 0.5 // N·m per degree
  const force = (angle, distance) => stiffness * angle / (distance / 1000)
  const plotY = load => 200 * (1 - load / 240)
  const line = (id, d) => get(id).setAttribute('d', d)
  function point(id, x, y) {
    get(id).setAttribute('transform', 'translate(' + x + ' ' + y + ')')
  }
  function update() {
    const angle = bend.valueAsNumber
    const distance = arm.valueAsNumber
    const radians = angle * Math.PI / 180
    const load = force(angle, distance)
    const reference = force(angle, length)
    const x = 245 * Math.cos(radians)
    const y = 245 * Math.sin(radians)
    get('shank').setAttribute('transform', 'rotate(' + angle + ')')
    point('contact-point', 245 * distance / length, 0)
    point('ankle-label', x - 16, y + 21)
    line('ankle-path', 'M245 0 A245 245 0 0 1 ' + x + ' ' + y)

    const cursor = 368 * angle / 50
    const trace = 'M0 200 L368 ' + plotY(force(50, distance))
    line('load-trace', trace)
    line('load-area', trace + ' V200 H0 Z')
    line('load-guide', 'M' + cursor + ' 0 V200')
    point('load-marker', cursor, plotY(load))
    point('reference-marker', cursor, plotY(reference))

    get('bend-value').textContent = angle + '°'
    get('arm-value').textContent = distance + ' mm'
    get('moment-value').textContent = (angle * stiffness).toFixed(1) + ' N·m'
    get('force-value').textContent = load.toFixed(1) + ' N'
    get('reference-value').textContent = reference.toFixed(1) + ' N'
    bend.setAttribute('aria-valuetext', angle + ' ' + siteLanguage.text('degrees'))
    arm.setAttribute('aria-valuetext', distance + ' ' + siteLanguage.text('millimetres'))
  }
  line('reference-trace', 'M0 200 L368 ' + plotY(force(50, length)))
  model.addEventListener('input', update)
  document.addEventListener('portfolio-language', update)
  update()
  model.hidden = false
})()
