// Each cell samples the star or crescent and a pair of travelling waves.
// Cache the glyphs at the current device scale instead of typesetting every frame.
;(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const controls = document.querySelector('#motion-control')
  const players = []
  let paused = reduced.matches

  // A visitor who pauses either starfield pauses both.
  function setPaused(value) {
    paused = value
    for (const sync of players) sync()
  }
  reduced.addEventListener('change',() => setPaused(reduced.matches))
  document.querySelectorAll('.cover, .contact-art').forEach(mount)
  function mount(cover) {
    const canvas = cover.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const control = controls.content.firstElementChild.cloneNode(true)
    cover.append(control)
    const isMoon = cover.matches('.contact-art')
    const disciplines = cover.querySelector('#disciplines')
    const dotsPerSecond = 18
    let lettering, runWidth, dotStep
    const glyphs = '·+/*'
    const atlas = document.createElement('canvas')
    const ink = atlas.getContext('2d')
    const tau = Math.PI * 2
    const clamp = n => Math.max(0, Math.min(1,n))
    const ramp = [[23,26,34],[45,52,68],[33,69,139],[44,106,223],[80,149,255],[161,200,255],[248,251,255]]
    const shades = 48
    const centerY = disciplines ? .35 : .5
    const scale = disciplines ? .78 : 1
    const textY = .83
    const waveEnd = disciplines ? textY - .075 : 1
    let cols, rows, cellW, cellH, cells, aspect
    let inView = false, time = 0, last = 0, frame
    let pointer = null

    // Position the small stars relative to the crescent, independent of banner width.
    const stars = [
      [.155, -.10, .073],
      [.308, -.22, .038],
      [.465, .09, .049],
      [-.406, -.17, .051],
      [-.345, .27, .036]
    ]
    const smallStar = new Path2D('M0 -7 Q.4 -.6 5 0 Q.4 .6 0 7 Q-.4 .6 -5 0 Q-.4 -.6 0 -7Z')
    const sparkle = new Path2D()
    if (isMoon) {
      for (let y=-7; y<=7; y++) {
        for (let x=-5; x<=5; x++) {
          if (Math.abs(x)/5 + Math.abs(y)/7 + Math.abs(x*y)/9 > 1) continue
          sparkle.moveTo(x+.44,y)
          sparkle.arc(x,y,.44,0,tau)
        }
      }
    }

    function drawStars(t) {
      ctx.save()
      const h = canvas.height
      stars.forEach(([x,y,r],i) => {
        const pulse = .5+.5*Math.sin(t*(2+i*.5)+i*2.7)
        const size = h*r*(.9+.1*pulse)/7
        ctx.setTransform(size,0,0,size,canvas.width/2+x*h,(.5+y)*h)
        ctx.globalAlpha = i ? .43+.57*pulse : .8+.2*pulse
        ctx.fillStyle = i%2 ? '#9ac0ff' : '#f0f6ff'
        ctx.fill(i ? smallStar : sparkle)
      })
      ctx.restore()
    }

    // Cache each skill separately so longer lists don't require an oversized canvas.
    function buildPhrase(phrase, step) {
      const tile = document.createElement('canvas')
      const mask = document.createElement('canvas')
      const type = mask.getContext('2d')
      const font = siteLanguage.chinese ? '500 18px "PingFang SC", "Microsoft YaHei", sans-serif' : '620 16px Instrument, Arial, sans-serif'
      type.font = font
      mask.width = Math.ceil(type.measureText(phrase).width) + 37
      mask.height = siteLanguage.chinese ? 24 : 20
      type.font = font
      type.fillText(phrase,32,siteLanguage.chinese ? 18 : 15)
      const alpha = type.getImageData(0,0,mask.width,mask.height).data
      tile.width = mask.width*step
      tile.height = mask.height*step
      const dots = tile.getContext('2d')
      const colors = dots.createLinearGradient(0,step*3,0,step*17)
      colors.addColorStop(0,'#ffffff')
      colors.addColorStop(.6,'#d5e7ff')
      colors.addColorStop(1,'#7fb2ff')
      dots.fillStyle = colors
      const shift = step === 2 ? -.5 : 0
      for (let y=0; y<mask.height; y++) {
        for (let x=0; x<mask.width; x++) {
          const coverage = alpha[4*(y*mask.width+x)+3]/255
          if (coverage < .12) continue
          dots.globalAlpha = Math.min(1,coverage*1.5)
          dots.beginPath()
          dots.arc((x+.5)*step+shift,(y+.5)*step+shift,step*.39,0,tau)
          dots.fill()
        }
      }
      // Echo the four-point star between phrases.
      dots.globalAlpha = 1
      dots.fillStyle = '#609fff'
      for (let y=-5; y<=5; y++) {
        for (let x=-4; x<=4; x++) {
          if (Math.abs(x)/4 + Math.abs(y)/5 + Math.abs(x*y)/6 > 1) continue
          dots.beginPath()
          dots.arc((13.5+x)*step,(mask.height/2-.5+y)*step,step*.42,0,tau)
          dots.fill()
        }
      }
      return tile
    }

    function buildAtlas() {
      atlas.width = cellW * glyphs.length
      atlas.height = cellH * (shades + 1)
      ink.font = '550 ' + Math.min(cellH * 1.12, cellW * 1.56) + 'px Menlo, Consolas, monospace'
      ink.textBaseline = 'middle'
      ink.textAlign = 'center'
      for (let level = 0; level <= shades; level++) {
        const v = level / shades * (ramp.length - 1)
        const j = Math.min(Math.floor(v), ramp.length - 2)
        const color = ramp[j].map((val,k) => Math.round(val + (ramp[j+1][k]-val)*(v-j)))
        ink.fillStyle = 'rgb(' + color.join(',') + ')'
        for (let k = 0; k < glyphs.length; k++) {
          ink.fillText(glyphs[k], (k+.5)*cellW, (level+.51)*cellH)
        }
      }
    }

    function resize() {
      const {width,height} = canvas.getBoundingClientRect()
      if (!width || !height) return
      const dpr = Math.min(2, devicePixelRatio || 1)
      aspect = width/height
      // Subdivide the page's dot grid for the finer detail in the artwork.
      const pitch = parseFloat(getComputedStyle(cover).getPropertyValue('--pitch')) || 18
      const step = pitch / (width < 540 ? 6 : width < 960 ? 4 : 3)
      cellW = Math.round(step*dpr)
      cellH = Math.round(step*1.5*dpr)
      cols = Math.round(width/step) | 1
      rows = Math.round(height/(step*1.5)) | 1
      canvas.width = Math.round(width*dpr)
      canvas.height = Math.round(height*dpr)
      buildAtlas()
      if (disciplines) {
        dotStep = Math.round(Math.max(2,Math.min(4,width/420))*dpr)
        lettering = disciplines.textContent.split(', ').map(phrase => buildPhrase(phrase,dotStep))
        runWidth = lettering.reduce((total,tile) => total + tile.width,0)
      }
      cells = []
      const tilt = -.55
      for (let j=0; j<rows; j++) {
        for (let i=0; i<cols; i++) {
          const x = ((i+.5)/cols-.5)*aspect/scale
          const y = ((j+.5)/rows-centerY)/scale
          const u = x*Math.cos(tilt)+y*Math.sin(tilt)
          const v = y*Math.cos(tilt)-x*Math.sin(tilt)
          let shape, orbit = 0
          if (isMoon) {
            // Cut an offset disc from the moon, softening both edges by one grid cell.
            const rim = .354 - Math.hypot(x-.034,y+.007)
            const cut = Math.hypot(x-.184,y+.106) - .329
            const coverage = clamp(.5 + Math.min(rim,cut)*rows)
            shape = coverage * (1.1 - .43*clamp(rim/.18))
          } else {
            // Curved four-point star and tilted elliptical track in height units.
            const a = Math.abs(x)/.313
            const b = Math.abs(y)/.387
            shape = clamp(.5 + (1-a-b-5*a*b)*13 / Math.hypot(1+5*a,1+5*b))
            const dist = Math.abs(Math.hypot(u/.409,v/.143)-1)
            orbit = clamp((.16-dist)*11)
          }
          const seed = Math.sin(i*12.9898+j*78.233)*43758.5453
          const fade = clamp(((j+.5)/rows)*9) * clamp((waveEnd-(j+.5)/rows)*5)
          cells.push({x,y,u,v,shape,orbit,seed:seed-Math.floor(seed),speed:.45+Math.abs(Math.cos(seed*75))*.42,fade})
        }
      }
      draw()
      cover.classList.add('ready')
    }

    function draw() {
      const t = time*tau/14
      const satelliteU = .409*Math.cos(t-.47)
      const satelliteV = .143*Math.sin(t-.47)
      ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.save()
      ctx.scale(canvas.width/(cols*cellW),canvas.height/(rows*cellH))
      for (let i=0; i<cols; i++) {
        const x = cells[i].x
        const phase = x*4.4-t*2
        const center = .095+.21*Math.sin(phase)+.081*Math.cos(phase*1.5+x)
        const spread = .07+.088*Math.sin(x*2.7+t)
        const falloff = .21+.79*clamp((Math.abs(x)-.27)*3.6)
        for (let j=0; j<rows; j++) {
          const {y,u,v,shape,orbit,seed,speed,fade} = cells[j*cols+i]
          const drift = Math.floor(time*speed+seed*13)
          const noise = (seed*671+drift*.381966)%1
          const wave = (y-center)/(.038+Math.abs(spread))
          const crest = Math.abs(y-center-spread)
          const light = falloff*(.43/(1+wave*wave)+.39/(1+crest*crest*800))
          const glow = isMoon ? 0 : Math.max(0,1-((u-satelliteU)**2+(v-satelliteV)**2)/.006)
          // Leave the rest of the canvas clear so the same dots run through the wave.
          const signal = fade*light
          let brightness = signal*clamp((signal-seed*.21)*6)*(1+noise*.42)
          // Thin alternate cells towards the wave edges, retaining the crest.
          if ((i+j)%2) brightness *= .3 + .7*clamp(signal)
          let glyph = noise < .26 && signal > .32 ? 1 : 0
          if (shape || orbit || glow) {
            const pulse = .5+.5*Math.sin(12*x-7*y-t*3)
            brightness = Math.max(brightness,shape*(.88+.12*pulse),orbit*(.74+.15*pulse),glow*1.6)
            glyph = noise<.44 ? 1 : noise<.78 ? 3 : 2
          }
          if (pointer) {
            const d = (pointer.x-x)**2+(pointer.y-y)**2
            brightness += .48*Math.max(0,1-d/.03)**2
          }
          const shade = Math.round(clamp(brightness)*shades)
          if (shade) ctx.drawImage(atlas,glyph*cellW,shade*cellH,cellW,cellH,i*cellW,j*cellH,cellW,cellH)
        }
      }
      ctx.restore()
      if (isMoon) drawStars(t)
      if (!disciplines) return
      // Keep reading speed independent of the number of skills.
      const offset = Math.round(time * dotsPerSecond * dotStep) % runWidth
      const top = Math.round(textY*canvas.height-lettering[0].height/2)
      let x = -offset
      for (let i=0; x<canvas.width; i++) {
        const tile = lettering[i % lettering.length]
        if (x + tile.width > 0) ctx.drawImage(tile,x,top)
        x += tile.width
      }
    }

    function tick(now) {
      if (!last) last = now
      if (now-last >= 1000/24) {
        time += Math.min(.1,(now-last)/1000)
        last = now
        draw()
      }
      frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      last = 0
      pointer = null
      control.classList.toggle('paused',paused)
      control.setAttribute('aria-label',siteLanguage.text(paused ? 'Play animation' : 'Pause animation'))
      const playing = inView && !paused && !document.hidden
      if (playing) frame = requestAnimationFrame(tick)
    }
    canvas.addEventListener('pointermove',e => {
      if (paused) return
      const rect = canvas.getBoundingClientRect()
      pointer = {x:(e.clientX-rect.left-rect.width/2)/rect.height/scale,y:((e.clientY-rect.top)/rect.height-centerY)/scale}
    })
    for (const event of ['pointerleave','pointercancel','pointerup']) {
      canvas.addEventListener(event,()=>{ pointer = null })
    }
    control.onclick = () => setPaused(!paused)
    players.push(sync)
    document.addEventListener('visibilitychange',sync)
    document.addEventListener('portfolio-language',()=>{ if (disciplines) resize(); sync() })
    new ResizeObserver(resize).observe(cover)
    document.fonts.ready.then(resize)
    new IntersectionObserver(([entry])=>{ inView = entry.isIntersecting; sync() }).observe(cover)
    resize()
    sync()
  }
})()
