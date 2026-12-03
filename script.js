(() => {
  document.documentElement.classList.add('js');
  window.__drasJsReady = true;
  const header = document.querySelector('.site-header');
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');

  if (header) {
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Abrir menu');
    }));
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Progressive reveal: all content remains visible if IntersectionObserver is unavailable.
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(element => revealObserver.observe(element));
  } else {
    revealItems.forEach(element => element.classList.add('visible'));
  }

  // Statement typewriter. The complete sentence remains in the screen-reader-only text.
  const typeNode = document.querySelector('.typewriter');
  if (typeNode) {
    const sentence = typeNode.dataset.text || typeNode.textContent.trim();
    if (reducedMotion || !('IntersectionObserver' in window)) {
      typeNode.textContent = sentence;
    } else {
      let started = false;
      const startTyping = () => {
        if (started) return;
        started = true;
        typeNode.textContent = '';
        let index = 0;
        const typeNext = () => {
          if (document.hidden) {
            window.setTimeout(typeNext, 300);
            return;
          }
          typeNode.textContent = sentence.slice(0, index + 1);
          index += 1;
          if (index < sentence.length) window.setTimeout(typeNext, 32);
        };
        typeNext();
      };
      const typeObserver = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          startTyping();
          typeObserver.disconnect();
        }
      }, { threshold: 0.45 });
      typeObserver.observe(typeNode.closest('.statement-type') || typeNode);
    }
  }

  // Journey timeline: GSAP/ScrollTrigger when available; graceful observer fallback.
  const timeline = document.querySelector('.timeline');
  if (timeline) {
    const steps = [...timeline.querySelectorAll('.passo')];
    const progress = timeline.querySelector('.progresso');
    if (reducedMotion) {
      if (progress) progress.style.transform = 'scaleY(1)';
      steps.forEach(step => step.classList.add('ativo'));
    } else if (window.gsap && window.ScrollTrigger && progress) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.gsap.to(progress, {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: { trigger: timeline, start: 'top 62%', end: 'bottom 62%', scrub: 0.5 }
      });
      steps.forEach(step => {
        window.ScrollTrigger.create({
          trigger: step,
          start: 'top 64%',
          end: 'max',
          toggleClass: { targets: step, className: 'ativo' }
        });
      });
    } else if ('IntersectionObserver' in window) {
      const stepObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) entry.target.classList.add('ativo');
        });
      }, { rootMargin: '-36% 0px -40% 0px', threshold: 0 });
      steps.forEach(step => stepObserver.observe(step));
    } else {
      steps.forEach(step => step.classList.add('ativo'));
      if (progress) progress.style.transform = 'scaleY(1)';
    }
  }

  // Count-up metrics when the professional section enters the viewport.
  const counters = document.querySelectorAll('[data-count]');
  const runCounter = element => {
    if (element.dataset.counted) return;
    element.dataset.counted = 'true';
    const target = Number(element.dataset.count || 0);
    const duration = 850;
    const start = performance.now();
    const prefixZero = element.dataset.prefixZero === 'true';
    const suffix = element.dataset.suffix || '';
    const step = now => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(target * eased);
      element.textContent = (prefixZero ? String(value).padStart(2, '0') : String(value)) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const about = document.querySelector('.about');
  if (counters.length && about) {
    if (reducedMotion || !('IntersectionObserver' in window)) counters.forEach(el => {
      const target = Number(el.dataset.count || 0);
      el.textContent = (el.dataset.prefixZero === 'true' ? String(target).padStart(2, '0') : target) + (el.dataset.suffix || '');
    });
    else {
      const countObserver = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          counters.forEach(runCounter);
          countObserver.disconnect();
        }
      }, { threshold: 0.35 });
      countObserver.observe(about);
    }
  }

  // WhatsApp invitation: delayed once per tab session, dismissible and safe-area aware.
  const bubble = document.querySelector('.whatsapp-bubble');
  const closeBubble = document.querySelector('.bubble-close');
  if (bubble && closeBubble) {
    let dismissed = false;
    try { dismissed = sessionStorage.getItem('dras-wa-bubble-dismissed') === '1'; } catch (error) {}
    if (!dismissed) {
      window.setTimeout(() => {
        if (!document.hidden) bubble.classList.add('show');
      }, 2200);
    }
    const dismiss = () => {
      bubble.classList.remove('show');
      try { sessionStorage.setItem('dras-wa-bubble-dismissed', '1'); } catch (error) {}
    };
    closeBubble.addEventListener('click', dismiss);
  }


  // Pointer-follow tilt on the two service cards; no listeners on touch or reduced-motion devices.
  const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fineHover && !reducedMotion) {
    document.querySelectorAll('.service-card').forEach(card => {
      const sheen = document.createElement('span');
      sheen.className = 'brilho';
      sheen.setAttribute('aria-hidden', 'true');
      card.prepend(sheen);
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        const rx = Math.max(-6, Math.min(6, (0.5 - y) * 12));
        const ry = Math.max(-6, Math.min(6, (x - 0.5) * 12));
        card.style.transitionDuration = '0.12s';
        card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
        card.style.setProperty('--x', `${x * 100}%`);
        card.style.setProperty('--y', `${y * 100}%`);
        card.classList.add('is-tilting');
      }, { passive: true });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
        card.style.transitionDuration = '';
        card.classList.remove('is-tilting');
      });
    });
  }


  // WhatsApp CTAs carry the subject of the section where they were clicked.
  const waBase = 'https://wa.me/5561999041929?text=';
  const encodeMessage = message => waBase + encodeURIComponent(message);
  const sectionTopics = {
    top: 'Quero conhecer o Método DRAS e entender como posso começar.',
    metodo: 'Quero saber mais sobre os pilares e a metodologia DRAS.',
    sobre: 'Gostaria de conhecer a formação e a atuação do Dr. Alexandre.',
    especialidades: 'Quero conversar sobre as especialidades e estratégias do Método DRAS.',
    servicos: 'Gostaria de informações sobre as possibilidades de atendimento.',
    conteudos: 'Quero conversar sobre os conteúdos e a metodologia do Dr. Alexandre.',
    faq: 'Tenho uma dúvida sobre o Método DRAS e gostaria de conversar.'
  };
  document.querySelectorAll('.button[href="#contato"], .nav-cta[href="#contato"]').forEach(link => {
    const card = link.closest('.service-card');
    const section = link.closest('section');
    let message = sectionTopics[section?.id] || (section?.classList.contains('hero') ? 'Quero agendar uma avaliação e conhecer o Método DRAS.' : 'Quero conversar sobre o Método DRAS.');
    if (card) {
      const title = card.querySelector('h3')?.innerText.replace(/\s+/g, ' ').trim();
      message = title ? `Gostaria de informações sobre ${title}.` : sectionTopics.servicos;
    }
    link.href = encodeMessage(message);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  });
  const finalContact = document.querySelector('.final-cta .button[href*="wa.me"]');
  if (finalContact) finalContact.href = encodeMessage('Quero dar o primeiro passo e agendar uma avaliação com o Dr. Alexandre pelo Método DRAS.');

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
