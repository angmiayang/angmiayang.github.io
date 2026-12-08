  const sections = document.querySelectorAll('main section[id]');

  // Fade each section in as it scrolls into view.
  const reveal = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
    }
  }, { threshold: 0.05 });
  sections.forEach(s => reveal.observe(s));

  // Highlight the section currently in view in the navigation.
  const nav = document.querySelector('.toc');
  const links = [...nav.querySelectorAll('a')];
  const byId = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  // The current section is the last one whose heading has reached the top part
  // of the window (160 px, or 40% on short screens), so a short section such as
  // About stays current when it sits at the top. At the very bottom of the page
  // it is always the last section, which is too short to reach that line. After a
  // menu click, the clicked item stays highlighted while the page scrolls there.
  const sectionList = [...sections];
  let lockUntil = 0;
  const setActive = link => {
    if (link.classList.contains('active')) return;
    links.forEach(a => a.classList.toggle('active', a === link));
    if (nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({ left: link.offsetLeft - nav.clientWidth / 2 + link.offsetWidth / 2, behavior: 'smooth' });
    }
  };
  const updateActive = () => {
    if (Date.now() < lockUntil) return;
    const line = Math.min(innerHeight * 0.4, 160);
    let current = sectionList[0];
    for (const s of sectionList) if (s.getBoundingClientRect().top <= line) current = s;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = sectionList[sectionList.length - 1];
    setActive(byId.get(current.id));
  };
  links.forEach(a => a.addEventListener('click', () => { setActive(a); lockUntil = Date.now() + 1000; }));
  addEventListener('scroll', updateActive, { passive: true });
  addEventListener('resize', updateActive);
  updateActive();

  // Research topics: show the hovered or tapped topic's description in the panel,
  // and go back to the default hint when the pointer moves away. All descriptions
  // share one spot in the panel (only one visible at a time), so the panel always
  // has the height of the longest one and the page below never jumps.
  const panel = document.querySelector('.topic-panel');
  const topics = document.querySelectorAll('.topic');
  const states = new Map([[null, panel.querySelector('.topic-state')]]);
  topics.forEach(t => {
    const d = document.createElement('div');
    d.className = 'topic-state';
    d.innerHTML = '<span class="icon"><i aria-hidden="true"></i></span><div><b></b><p></p></div>';
    d.querySelector('i').className = 'fa-solid ' + t.dataset.icon;
    d.querySelector('b').textContent = t.textContent;
    d.querySelector('p').textContent = t.dataset.desc;
    panel.append(d); states.set(t, d);
  });
  let current = null, timer;
  const setPanel = t => {
    if (current === t) return;
    current = t;
    topics.forEach(x => x.classList.toggle('active', x === t));
    states.forEach((el, key) => el.classList.toggle('active', key === t));
  };
  const show = t => { clearTimeout(timer); setPanel(t); };
  const resetSoon = () => { clearTimeout(timer); timer = setTimeout(() => setPanel(null), 150); };
  topics.forEach(t => {
    ['mouseenter', 'focus', 'click'].forEach(ev => t.addEventListener(ev, () => show(t)));
    ['mouseleave', 'blur'].forEach(ev => t.addEventListener(ev, resetSoon));
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.topic')) resetSoon(); });

  // When jumping to a section from the menu, show it straight away.
  links.forEach(a => a.addEventListener('click', () => {
    document.getElementById(a.getAttribute('href').slice(1))?.classList.add('in');
  }));

  // Back-to-top button: appears after scrolling down a little.
  const toTop = document.querySelector('.to-top');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  addEventListener('scroll', () => toTop.classList.toggle('show', scrollY > 600), { passive: true });
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

  // Contact: the addresses are stored back-to-front and without the "@", so spam
  // bots reading the page can't pick them up. "Show email" puts them together.
  const rev = s => [...s].reverse().join('');
  const contact = document.querySelector('.contact');
  const revealEmails = () => {
    if (contact.dataset.shown) return;
    contact.querySelectorAll('.email-list li').forEach(li => {
      const addr = rev(li.dataset.u) + '@' + rev(li.dataset.d);
      const a = li.querySelector('a');
      a.href = 'mailto:' + addr; a.textContent = addr;
      li.querySelector('.copy').dataset.copy = addr;
    });
    contact.querySelector('.reveal').remove();
    contact.querySelector('.email-list').hidden = false;
    contact.dataset.shown = '1';
  };
  contact.querySelector('.reveal').addEventListener('click', revealEmails);
  document.querySelector('.email-link').addEventListener('click', () => {
    revealEmails();
    document.getElementById('contact').classList.add('in');
  });

  // Contact: copy an email address to the clipboard.
  document.querySelectorAll('.copy').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); }
    catch (e) {
      const t = Object.assign(document.createElement('textarea'), { value: b.dataset.copy });
      document.body.append(t); t.select();
      const ok = document.execCommand('copy'); t.remove();
      if (!ok) return;
    }
    const i = b.querySelector('i'), old = i.className;
    b.classList.add('done'); i.className = 'fa-solid fa-check';
    setTimeout(() => { b.classList.remove('done'); i.className = old; }, 1500);
  }));

  // Print / Save as PDF: show everything.
  window.addEventListener('beforeprint', () => {
    document.querySelectorAll('details').forEach(d => d.open = true);
    sections.forEach(s => s.classList.add('in'));
    revealEmails();
  });
