const main = document.querySelector('main')
const sections = [...main.querySelectorAll('section')]
const dialog = document.querySelector('dialog')
const names = sections.map(section => section.getAttribute('aria-label'))
dialog.querySelector('button').onclick = () => dialog.close()

function hit(i, label, x, y, w, h, action, cls = '') {
    const link = typeof action === 'string', el = document.createElement(link ? 'a' : 'button')
    el.title = label; el.setAttribute('aria-label', label)
    if (cls) el.className = cls
    el.style.cssText = 'left:' + x / 14.4 + '%;top:' + y / 10.24 + '%;width:' + w / 14.4 + '%;height:' + h / 10.24 + '%'
    if (link) el.href = '#' + action; else el.onclick = action
    sections[i].append(el); return el
}

const nav = document.createElement('nav')
nav.id = 'site-nav'
nav.className = 'site-nav'
nav.setAttribute('aria-label', 'Main navigation')
const navTargets = ['home', 'timeline', 'game', 'how-to-play', 'gallery', 'credits']
const navLinks = ['Home', 'Timeline', '2d game!', 'How to play', 'Picture Gallery', 'Credits'].map((label, i) => {
    const link = document.createElement('a')
    link.href = '#' + navTargets[i]
    link.className = 'nav-link title-hover'
    link.textContent = label
    nav.append(link)
    return link
})
document.body.append(nav)
let activeNavTarget
function setActiveNav(sectionId) {
    const target = ['gift', 'collection', 'poster', 'cels'].includes(sectionId) ? 'gallery' : sectionId
    if (activeNavTarget === target) return
    activeNavTarget = target
    nav.classList.toggle('is-home', target === 'home')
    navLinks.forEach(link => {
        const active = link.hash === '#' + target
        link.classList.toggle('is-current', active)
        if (active) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
    })
}
window.addEventListener('hashchange', () => setActiveNav(location.hash.slice(1) || 'home'))
setActiveNav(location.hash.slice(1) || 'home')
function updateNavFromViewport() {
    const viewportCenter = window.innerHeight / 2
    const currentSection = sections.reduce((closest, section) => {
        const bounds = section.getBoundingClientRect()
        const distance = Math.abs(bounds.top + bounds.height / 2 - viewportCenter)
        return distance < closest.distance ? { section, distance } : closest
    }, { section: null, distance: Infinity }).section
    if (currentSection) setActiveNav(currentSection.id)
}
window.addEventListener('scroll', updateNavFromViewport, { passive: true })
window.addEventListener('resize', updateNavFromViewport)
requestAnimationFrame(updateNavFromViewport)

const timeline = document.querySelector('#timeline')
const slides = [...timeline.querySelectorAll('[data-slide]')]
let current = 0

function show(index) {
    current = (index + slides.length) % slides.length
    slides.forEach((slide, i) => slide.toggleAttribute('hidden', i !== current))
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === current)))
}

const timelineIndex = sections.findIndex(section => section.id === 'timeline')
const gameIndex = sections.findIndex(section => section.id === 'game')
const galleryStart = sections.findIndex(section => section.id === 'gallery')

const dots = [282, 475, 720, 901, 1045].map((x, i) =>
    hit(timelineIndex, 'Timeline ' + (i + 1) + ' of 5', x - 33, 218, 66, 66, () => show(i))
)
show(0)
hit(timelineIndex, 'Next entry', 1085, 210, 72, 82, () => show(current + 1))
timeline.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    show(current + (event.key === 'ArrowLeft' ? -1 : 1))
    dots[current].focus()
})

// Keep the original title shortcuts on the actual lettering.
function bindTitle(element, action, label) {
    element.setAttribute('role', 'button')
    element.setAttribute('tabindex', '0')
    element.setAttribute('aria-label', label)
    element.addEventListener('click', action)
    element.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        action()
    })
}
slides.forEach(slide => {
    const titles = [...slide.querySelectorAll('text[font-family="Micro 5"]')]
    titles.forEach((text, i) => bindTitle(text.parentNode, () => {
        show(i === 0 ? 0 : current + 1)
        dots[current].focus()
    }, text.textContent.trim()))
})
for (const id of ['home', 'how-to-play', 'game', 'gallery', 'conclusion']) {
    const section = document.getElementById(id)
    const titles = section.querySelectorAll('.merged-text, .text-component')
    titles.forEach(title => {
        if (title.parentElement.closest('.merged-text') || title.closest('[data-layer^="Text /"]')) return
        bindTitle(title, () => { location.hash = id }, title.textContent.trim())
    })
}
const galleryHotspots = [[794, 127, 558, 769], [118, 112, 558, 736], [551, 67, 818, 599], [28, 67, 1046, 588], [411, 74, 978, 550]]
const artworkDialogImage = dialog.querySelector('img')
const gameArtworkCache = new Map()
function loadGameArtwork(index) {
    const src = 'artworks/gal-' + index + '.jpg'
    if (!gameArtworkCache.has(src)) {
        gameArtworkCache.set(src, new Promise((resolve, reject) => {
            const image = new Image()
            image.addEventListener('load', () => resolve(image), { once: true })
            image.addEventListener('error', () => reject(new Error('Unable to load ' + src)), { once: true })
            image.src = src
        }))
    }
    return gameArtworkCache.get(src)
}
function draw(c, i) {
    return loadGameArtwork(i).then(image => {
        c.width = image.naturalWidth
        c.height = image.naturalHeight
        c.getContext('2d').drawImage(image, 0, 0)
    })
}
galleryHotspots.forEach((r, i) => {
    const hotspot = hit(i + galleryStart, 'Enlarge ' + names[i + galleryStart], ...r, () => {
        artworkDialogImage.src = 'artworks/gal-' + i + '.jpg'
        artworkDialogImage.alt = names[i + galleryStart]
        dialog.querySelector('span').textContent = names[i + galleryStart]
        dialog.showModal()
    }, 'gallery-hit')

    const art = hotspot.parentElement.querySelector('.art-component')
    const highlight = () => art.classList.toggle('is-lifted', hotspot.matches(':hover, :focus-visible'))
    for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
        hotspot.addEventListener(event, highlight)
    }
})
dialog.onclick = event => { if (event.target === dialog) dialog.close() }
const start = hit(gameIndex, 'Play Match the frames', 168, 166, 1104, 692, play)
start.id = 'start'
// The exported SVG supplies the frame. Only its centered label lifts.
const startLabel = document.createElement('span')
startLabel.className = 'start-label'
startLabel.textContent = 'Match the frames'
start.append(startLabel)
function play() {
    start.hidden = true
    const board = document.createElement('div'); board.id = 'board'; board.className = 'board-entering'
    board.innerHTML = '<span aria-live="polite">Find five matching pairs</span><button>Restart</button><button>Exit</button><div id="cards"></div>'
    sections[gameIndex].append(board)
    board.children[1].onclick = () => { board.remove(); play() }
    board.children[2].onclick = () => { board.remove(); start.hidden = false; start.focus() }
    let first, locked = false, total = 0, moves = 0
    const deck = [0, 1, 2, 3, 4, 0, 1, 2, 3, 4]
    for (let i = 9; i; i--) { let j = Math.floor(Math.random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
    deck.forEach((id, i) => {
        const b = document.createElement('button')
        b.className = 'card-entering'; b.style.setProperty('--card-delay', 100 + i * 42 + 'ms')
        b.addEventListener('animationend', () => b.classList.remove('card-entering'), { once: true })
        function hide() { b.textContent = '?'; b.setAttribute('aria-label', 'Card ' + (i + 1)) }
        hide(); board.lastChild.append(b)
        b.onclick = async () => {
            if (locked || first?.b === b) return
            locked = true
            const c = document.createElement('canvas')
            try {
                await draw(c, id)
            } catch (error) {
                board.firstChild.textContent = 'Could not load a game image. Select a card to retry.'
                console.error(error)
                locked = false
                return
            }
            b.replaceChildren(c); b.setAttribute('aria-label', names[id + galleryStart])
            c.animate([
                { opacity: 0, transform: 'rotateY(14deg) scale(.95)' },
                { opacity: 1, transform: 'rotateY(0) scale(1)' }
            ], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' })
            if (!first) { first = { b, id, hide }; locked = false; return }
            moves++
            if (first.id === id) { first.b.disabled = b.disabled = true; total++; first = null; locked = false }
            else { locked = true; setTimeout(() => { hide(); first.hide(); first = null; locked = false }, 950) }
            board.firstChild.textContent = (total === 5 ? 'All matched!' : total + ' / 5 pairs') + ' · ' + moves + ' moves'
        }
    })
    board.lastChild.firstChild.focus()
}


if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('motion-ready')
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            entry.target.classList.toggle('is-visible', entry.isIntersecting)
        }
    }, { threshold: 0 })
    sections.forEach(section => observer.observe(section))
}
