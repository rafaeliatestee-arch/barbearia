/* Retrô 230 — progressive interactions and motion. No network requests. */
(() => {
  'use strict';

  function initialize() {
    const root = document.documentElement;
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopQuery = window.matchMedia('(min-width: 901px)');
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
    const motionToggle = document.getElementById('motion-toggle');
    let motionChoice = null;
    let motionEnabled = !reduceQuery.matches;
    let motionContext = null;
    let heroHasPlayed = false;
    let refreshFrame = 0;
    let refreshTimer = 0;
    let refreshPending = false;
    let lastScrollAt = -Infinity;
    let refreshBlockedUntil = 0;

    if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    // Refreshing ScrollTrigger during native smooth scrolling can stop an anchor
    // journey halfway. Lazy images/fonts therefore share one idle-only refresh.
    function refresh() {
      refreshPending = true;
      window.clearTimeout(refreshTimer);
      const now = performance.now();
      const wait = Math.max(100, 240 - (now - lastScrollAt), refreshBlockedUntil - now);
      refreshTimer = window.setTimeout(flushRefresh, wait);
    }

    function flushRefresh() {
      refreshTimer = 0;
      if (!refreshPending || refreshFrame) return;
      const now = performance.now();
      if (now - lastScrollAt < 240 || now < refreshBlockedUntil) {
        refresh();
        return;
      }
      refreshFrame = window.requestAnimationFrame(() => {
        refreshFrame = 0;
        const frameTime = performance.now();
        if (frameTime - lastScrollAt < 240 || frameTime < refreshBlockedUntil) {
          refresh();
          return;
        }
        refreshPending = false;
        if (ScrollTrigger) ScrollTrigger.refresh();
        updateHeader();
      });
    }

    document.addEventListener('click', (event) => {
      const anchor = event.target.closest('a[href^="#"]');
      if (!anchor || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!target) return;
      // Native smooth scroll remains in charge; no scroll-jacking or extra tween.
      refreshBlockedUntil = performance.now() + (motionEnabled ? 1400 : 100);
      if (refreshPending) refresh();
    }, { capture: true });

    function buildMotion() {
      if (motionContext) {
        motionContext.revert();
        motionContext = null;
      }

      root.classList.toggle('motion-paused', !motionEnabled);
      if (motionToggle) {
        motionToggle.setAttribute('aria-pressed', String(!motionEnabled));
        motionToggle.setAttribute('aria-label', motionEnabled ? 'Pausar animações da página' : 'Ativar animações da página');
        const label = motionToggle.querySelector('[data-motion-label], .motion-label');
        if (label) label.textContent = motionEnabled ? 'Pausar movimento' : 'Ativar movimento';
        else motionToggle.textContent = motionEnabled ? 'Pausar movimento' : 'Ativar movimento';
      }

      if (!motionEnabled || !gsap || !ScrollTrigger) {
        if (gsap) {
          const rows = document.querySelectorAll('.service-row');
          gsap.killTweensOf(rows);
          gsap.set(rows, { clearProps: 'transform,opacity,visibility' });
        }
        refresh();
        return;
      }

      motionContext = gsap.matchMedia();
      motionContext.add({
        desktop: '(min-width: 901px)',
        mobile: '(max-width: 900px)',
        reduced: '(prefers-reduced-motion: reduce)'
      }, (context) => {
        const desktop = context.conditions.desktop;
        if (context.conditions.reduced && motionChoice !== true) return;

        if (!heroHasPlayed) {
          let lines = gsap.utils.toArray('.hero-line > span');
          if (!lines.length) lines = gsap.utils.toArray('.hero-line');
          if (lines.length) {
            gsap.from(lines, {
              yPercent: 105,
              rotation: 2,
              opacity: 0,
              duration: 1.05,
              stagger: 0.11,
              ease: 'power3.out',
              delay: 0.12,
              clearProps: 'transform,opacity,visibility'
            });
          }
          heroHasPlayed = true;
        }

        const hero = document.querySelector('.hero');
        const heroPhoto = document.querySelector('.hero-photo');
        if (hero && heroPhoto) {
          gsap.fromTo(heroPhoto, { yPercent: 0, scale: 1.035 }, {
            yPercent: desktop ? 14 : 6,
            scale: desktop ? 1.12 : 1.07,
            ease: 'none',
            scrollTrigger: {
              trigger: hero,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.7,
              invalidateOnRefresh: true
            }
          });
        }

        gsap.utils.toArray('.reveal').forEach((element) => {
          gsap.from(element, {
            y: desktop ? 32 : 18,
            autoAlpha: 0,
            duration: 0.82,
            ease: 'power2.out',
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: element,
              start: 'top 92%',
              once: true
            }
          });
        });

        gsap.utils.toArray('.parallax-frame').forEach((frame) => {
          const photo = frame.querySelector('.parallax-image');
          if (!photo) return;
          gsap.fromTo(photo, { yPercent: desktop ? -7 : -3 }, {
            yPercent: desktop ? 7 : 3,
            ease: 'none',
            scrollTrigger: {
              trigger: frame,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
              invalidateOnRefresh: true
            }
          });
        });

        gsap.utils.toArray('.marquee-track').forEach((track, index) => {
          gsap.fromTo(track, { xPercent: index % 2 ? -10 : 0 }, {
            xPercent: index % 2 ? 0 : -10,
            ease: 'none',
            scrollTrigger: {
              trigger: track.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8
            }
          });
        });

        gsap.utils.toArray('.experience-title').forEach((title) => {
          gsap.to(title, {
            y: desktop ? -22 : -10,
            ease: 'none',
            scrollTrigger: {
              trigger: title.closest('section') || title,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.9
            }
          });
        });
      });
      refresh();
    }

    motionToggle?.addEventListener('click', () => {
      motionChoice = !motionEnabled;
      motionEnabled = motionChoice;
      buildMotion();
    });
    reduceQuery.addEventListener('change', () => {
      if (motionChoice === null) motionEnabled = !reduceQuery.matches;
      buildMotion();
    });

    // The navigation remains a normal, keyboard-accessible navigation landmark.
    const menuToggle = document.getElementById('menu-toggle');
    const nav = document.getElementById('site-nav');
    function syncNavAccessibility() {
      if (!nav || !menuToggle) return;
      const hidden = !desktopQuery.matches && menuToggle.getAttribute('aria-expanded') !== 'true';
      // Move focus before making a focused descendant inert/hidden.
      if (hidden && nav.contains(document.activeElement)) menuToggle.focus({ preventScroll: true });
      nav.inert = hidden;
      if (hidden) nav.setAttribute('aria-hidden', 'true');
      else nav.removeAttribute('aria-hidden');
    }
    function closeMenu(restoreFocus = false) {
      if (!nav || !menuToggle) return;
      const wasOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      const focusWasInside = nav.contains(document.activeElement);
      nav.classList.remove('is-open');
      menuToggle.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Abrir menu');
      document.body.classList.remove('menu-open');
      if (restoreFocus && (wasOpen || focusWasInside)) menuToggle.focus({ preventScroll: true });
      syncNavAccessibility();
    }
    menuToggle?.addEventListener('click', () => {
      if (!nav) return;
      const open = menuToggle.getAttribute('aria-expanded') !== 'true';
      nav.classList.toggle('is-open', open);
      menuToggle.classList.toggle('is-open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      document.body.classList.toggle('menu-open', open);
      syncNavAccessibility();
      if (open) nav.querySelector('a, button')?.focus({ preventScroll: true });
    });
    nav?.addEventListener('click', (event) => {
      if (event.target.closest('a, [data-book]')) closeMenu();
    });
    document.addEventListener('click', (event) => {
      if (!nav || !menuToggle || menuToggle.getAttribute('aria-expanded') !== 'true') return;
      if (!nav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu(true);
    });
    desktopQuery.addEventListener('change', (event) => { closeMenu(!event.matches); });
    syncNavAccessibility();

    const header = document.getElementById('site-header');
    const progress = document.getElementById('scroll-progress');
    let scrollFrame = 0;
    function updateHeader() {
      const scroll = window.scrollY || 0;
      header?.classList.toggle('is-scrolled', scroll > 40);
      if (progress) {
        const distance = root.scrollHeight - window.innerHeight;
        const fraction = distance > 0 ? Math.max(0, Math.min(1, scroll / distance)) : 0;
        progress.style.transform = `scaleX(${fraction})`;
      }
    }
    window.addEventListener('scroll', () => {
      lastScrollAt = performance.now();
      if (refreshPending) refresh();
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        updateHeader();
      });
    }, { passive: true });
    window.addEventListener('resize', updateHeader, { passive: true });
    updateHeader();

    const services = Array.isArray(window.RETRO_SERVICES) ? window.RETRO_SERVICES : [];
    const categoryTabs = Array.from(document.querySelectorAll('[data-category]'));
    const serviceList = document.getElementById('service-list');
    const serviceImage = document.getElementById('service-image');
    const serviceCaption = document.getElementById('service-caption');
    const categoryImages = {
      cortes: { src: 'assets/retro230-cut-editorial.webp', alt: 'Detalhe de um corte de cabelo com tesoura', caption: 'O detalhe faz o estilo.' },
      barba: { src: 'assets/retro230-tools-editorial.webp', alt: 'Ferramentas tradicionais de barbearia', caption: 'O cuidado é parte do ritual.' },
      cuidados: { src: 'assets/retro230-interior-vertical.webp', alt: 'Interior da Retrô 230 Barbearia em Marabá', caption: 'Um tempo para cuidar de você.' }
    };
    let activeCategory = categoryTabs.find((tab) => tab.classList.contains('is-active'))?.dataset.category || 'cortes';

    function renderCategory(category, animate = true) {
      if (!serviceList || !Object.prototype.hasOwnProperty.call(categoryImages, category)) return;
      const matching = services.filter((service) => service.category === category);
      // Preserve server-authored rows if the optional data file is unavailable.
      if (!matching.length) return;
      activeCategory = category;
      if (gsap) gsap.killTweensOf(serviceList.children);
      const fragment = document.createDocumentFragment();
      matching.forEach((service) => {
        const row = document.createElement('button');
        row.className = 'service-row';
        row.type = 'button';
        row.dataset.book = service.id;
        const cost = Number(service.price);
        const price = Number.isFinite(cost) ? currency.format(cost) : 'Consultar';
        row.setAttribute('aria-label', `Agendar ${service.name}. Valor de referência: ${price}.`);

        const copy = document.createElement('span');
        copy.className = 'service-copy';
        const title = document.createElement('span');
        title.className = 'service-name';
        title.textContent = service.name;
        copy.append(title);
        if (service.description) {
          const description = document.createElement('span');
          description.className = 'service-description';
          description.textContent = service.description;
          copy.append(description);
        }
        const amount = document.createElement('span');
        amount.className = 'service-price';
        amount.textContent = price;
        const plus = document.createElement('span');
        plus.className = 'service-plus';
        plus.setAttribute('aria-hidden', 'true');
        plus.textContent = '+';
        row.append(copy, amount, plus);
        fragment.append(row);
      });
      serviceList.replaceChildren(fragment);
      serviceList.setAttribute('role', 'tabpanel');
      serviceList.setAttribute('tabindex', '0');

      categoryTabs.forEach((tab) => {
        const selected = tab.dataset.category === category;
        if (!tab.id) tab.id = `ritual-tab-${tab.dataset.category}`;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', serviceList.id);
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        tab.classList.toggle('is-active', selected);
        if (selected) serviceList.setAttribute('aria-labelledby', tab.id);
      });

      const image = categoryImages[category];
      if (serviceImage) {
        serviceImage.src = image.src;
        serviceImage.alt = image.alt;
      }
      if (serviceCaption) serviceCaption.textContent = image.caption;
      if (animate && motionEnabled && gsap) {
        gsap.from(serviceList.children, {
          autoAlpha: 0,
          y: 12,
          duration: 0.4,
          stagger: 0.045,
          ease: 'power2.out',
          clearProps: 'transform,opacity,visibility'
        });
      }
      refresh();
    }

    categoryTabs.forEach((tab, index) => {
      tab.addEventListener('click', () => renderCategory(tab.dataset.category));
      tab.addEventListener('keydown', (event) => {
        let nextIndex;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % categoryTabs.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + categoryTabs.length) % categoryTabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = categoryTabs.length - 1;
        else return;
        event.preventDefault();
        categoryTabs[nextIndex].focus();
        renderCategory(categoryTabs[nextIndex].dataset.category);
      });
    });
    renderCategory(activeCategory, false);

    // A native dialog provides focus isolation and Escape-to-close behavior.
    let lightbox;
    let lightboxImage;
    let lightboxCaption;
    let lightboxOpener;
    let previousBodyOverflow = '';

    function createLightbox() {
      if (lightbox) return;
      lightbox = document.createElement('dialog');
      lightbox.className = 'lightbox';
      lightbox.setAttribute('aria-label', 'Fotografia em destaque');
      const close = document.createElement('button');
      close.className = 'lightbox-close';
      close.type = 'button';
      close.setAttribute('aria-label', 'Fechar fotografia');
      close.textContent = '×';
      close.addEventListener('click', () => lightbox.close());
      const figure = document.createElement('figure');
      figure.className = 'lightbox-figure';
      lightboxImage = document.createElement('img');
      lightboxImage.className = 'lightbox-image';
      lightboxImage.decoding = 'async';
      lightboxCaption = document.createElement('figcaption');
      lightboxCaption.className = 'lightbox-caption';
      figure.append(lightboxImage, lightboxCaption);
      lightbox.append(close, figure);
      document.body.append(lightbox);
      lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox) lightbox.close();
      });
      lightbox.addEventListener('close', () => {
        document.body.style.overflow = previousBodyOverflow;
        document.body.classList.remove('lightbox-open');
        lightboxOpener?.focus({ preventScroll: true });
      });
    }

    document.addEventListener('click', (event) => {
      const opener = event.target.closest('[data-lightbox]');
      if (!opener) return;
      const src = opener.dataset.lightbox;
      if (!src) return;
      event.preventDefault();
      createLightbox();
      lightboxOpener = opener;
      lightboxImage.src = src;
      lightboxImage.alt = opener.querySelector('img')?.alt || opener.dataset.caption || 'Retrô 230 Barbearia';
      lightboxCaption.textContent = opener.dataset.caption || '';
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      document.body.classList.add('lightbox-open');
      lightbox.showModal();
    });

    const year = document.getElementById('current-year');
    if (year) year.textContent = new Intl.DateTimeFormat('pt-BR', { year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date());

    document.querySelectorAll('img').forEach((img) => {
      if (!img.complete) img.addEventListener('load', refresh, { once: true });
    });
    if (document.fonts?.ready) document.fonts.ready.then(refresh);
    window.addEventListener('pageshow', refresh);
    buildMotion();

    window.RetroMotion = Object.freeze({
      pause() { motionChoice = false; motionEnabled = false; buildMotion(); },
      resume() { motionChoice = true; motionEnabled = true; buildMotion(); },
      isEnabled() { return motionEnabled; },
      refresh
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})();
