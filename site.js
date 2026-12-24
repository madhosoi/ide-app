const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)]
const root = document.documentElement, main = $('main')

// The theme, kept for the next page.
const hero = $('[data-hero]')
function setTheme(name) {
	root.dataset.theme = name
	try { localStorage.theme = name } catch {}
	$('[data-theme-pick]').value = name
	$$('[data-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === name))
	if (hero) hero.src = `media/hero-${name}.webp`
	$('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--panel').trim()
}
const themes = $$('[data-theme-pick] option').map(o => o.value)
setTheme(themes.includes(root.dataset.theme) ? root.dataset.theme : 'madhosoi')
$('[data-theme-pick]').onchange = e => setTheme(e.target.value)
$$('[data-set]').forEach(b => b.onclick = () => setTheme(b.dataset.set))

// The videos play while they are seen, unless stopped or motion is unwanted.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const seen = new IntersectionObserver(es => es.forEach(({target: v, isIntersecting}) => {
	v.seen = isIntersecting
	isIntersecting && !v.off ? v.play().catch(() => {}) : v.pause()
}), {threshold: .35})
$$('.shot video').forEach(v => {
	const b = document.createElement('button')
	b.type = 'button'
	v.off = still
	const show = () => { b.textContent = v.off ? 'Play' : 'Pause'; b.toggleAttribute('data-off', v.off) }
	b.onclick = () => { v.off = !v.off; v.off ? v.pause() : v.play().catch(() => {}); show() }
	show()
	v.after(b)
	seen.observe(v)
})

// Where the reader is: in the sidebar and in the status bar, magenta in
// production.
const spy = $$('[data-spy] a'), parts = $$('[data-name]')
if (parts.length) {
	const where = $('[data-where]')
	const look = () => {
		const line = innerHeight * .4
		let at = parts[0]
		for (const p of parts) if (p.getBoundingClientRect().top <= line) at = p
		const s = main.scrollHeight > main.clientHeight + 4 ? main : root
		if (s.scrollTop + s.clientHeight >= s.scrollHeight - 4) at = parts.at(-1)
		where.textContent = at.dataset.name
		root.classList.toggle('in-prod', at.id === 'production')
		spy.forEach(a => a.hash === '#' + at.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))
	}
	main.addEventListener('scroll', look, {passive: true})
	addEventListener('scroll', look, {passive: true})
	addEventListener('resize', look)
	look()
}

// The features, one shown at a time.
const player = $('.player')
if (player) {
	const tabs = $$('[data-play]', player), video = $('video', player)
	const pick = (b, focus) => {
		tabs.forEach(t => { t.setAttribute('aria-selected', t === b); t.tabIndex = t === b ? 0 : -1 })
		$('.about span', player).textContent = b.dataset.text
		$('.about a', player).href = `guide/${b.dataset.link}.html`
		if (!video.src.endsWith(`/${b.dataset.play}.mp4`)) {
			video.poster = `media/${b.dataset.play}.webp`
			video.src = `media/${b.dataset.play}.mp4`
			video.setAttribute('aria-label', b.textContent)
			if (video.seen && !video.off) video.play().catch(() => {})
		}
		if (focus) b.focus()
	}
	tabs.forEach((b, i) => {
		b.onclick = () => pick(b)
		b.onkeydown = e => {
			const step = {ArrowRight: 1, ArrowLeft: -1}[e.key]
			if (step) { e.preventDefault(); pick(tabs.at((i + step) % tabs.length), true) }
		}
	})
	pick(tabs[0])
}

// Goto Anything.
const pal = $('.palette'), field = $('input', pal), list = $('ul', pal)
let at = 0
function score(item, q) {
	const t = item.t.toLowerCase()
	if (!q) return 1
	if (t.startsWith(q)) return 4
	if (t.includes(q)) return 3
	if (item.a.toLowerCase().includes(q)) return 2
	let i = 0
	for (const c of t) if (c === q[i]) i++
	return i === q.length ? 1 : 0
}
function find() {
	const q = field.value.trim().toLowerCase()
	const found = INDEX.map(i => [score(i, q), i]).filter(([s]) => s).sort((a, b) => b[0] - a[0])
	list.replaceChildren(...found.map(([, i], n) => {
		const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('span')
		li.role = 'option'; li.id = 'found-' + n
		a.href = i.u; a.tabIndex = -1; a.textContent = i.t; s.textContent = i.a
		a.append(s); li.append(a)
		a.onclick = () => pal.close()
		return li
	}))
	if (!found.length) {
		const li = document.createElement('li')
		li.className = 'none'; li.textContent = `Nothing matches “${field.value}”`
		list.append(li)
	}
	move(0)
}
function move(n) {
	const all = $$('[role=option]', list)
	at = all.length ? (n + all.length) % all.length : 0
	all.forEach((li, i) => li.setAttribute('aria-selected', i === at))
	all[at]?.scrollIntoView({block: 'nearest'})
	all[at] ? field.setAttribute('aria-activedescendant', all[at].id) : field.removeAttribute('aria-activedescendant')
}
function open() { field.value = ''; pal.showModal(); find(); field.focus() }
$$('[data-goto]').forEach(b => b.onclick = open)
field.oninput = find
field.onkeydown = e => {
	if (e.key === 'ArrowDown') { e.preventDefault(); move(at + 1) }
	if (e.key === 'ArrowUp') { e.preventDefault(); move(at - 1) }
	if (e.key === 'Enter') { e.preventDefault(); $$('[role=option] a', list)[at]?.click() }
}
pal.onclick = e => { if (e.target === pal) pal.close() }
addEventListener('keydown', e => {
	if (pal.open || e.target.matches('input,select,textarea')) return
	if (e.key === '/' && !e.metaKey && !e.ctrlKey || e.key === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); open() }
})

// For the keys to scroll the card at once, and the page of the guide shown
// to be seen in the sidebar.
if (!location.hash) main.focus({preventScroll: true})
const here = $('.side [aria-current=page]')
if (here) { const side = $('.side'); side.scrollTop = here.offsetTop - side.clientHeight / 2 }
