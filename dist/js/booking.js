/* Retrô 230 — pedido de agendamento. Sem envio automático ou armazenamento de dados pessoais. */
(() => {
  'use strict';

  const configuredPhone = String(window.RETRO_CONFIG?.whatsapp || '');
  const PHONE = /^\d{10,15}$/.test(configuredPhone) ? configuredPhone : '559492100230';
  const TIME_ZONE = window.RETRO_CONFIG?.timezone || 'America/Sao_Paulo';
  const FALLBACK_SERVICES = [
    { id: 'corte-social', name: 'Corte social', price: 75, description: 'O clássico com a sua personalidade.' },
    { id: 'degrade', name: 'Corte tesoura / degradê', price: 85, description: 'Precisão nos detalhes. Estilo por inteiro.' },
    { id: 'barba', name: 'Barba', price: 75, description: 'Um momento para cuidar do seu visual.' },
    { id: 'barboterapia', name: 'Barboterapia', price: 120, description: 'Seu ritual de cuidado merece uma pausa.' },
    { id: 'navalhado', name: 'Navalhado', price: 95 },
    { id: 'barba-pigmentacao', name: 'Barba + pigmentação', price: 120 },
    { id: 'selagem', name: 'Selagem', price: 180 },
    { id: 'lavagem-penteado', name: 'Lavagem + penteado', price: 60 },
    { id: 'hidratacao', name: 'Hidratação / lavagem', price: 40 },
    { id: 'sobrancelha', name: 'Sobrancelha', price: 30 },
    { id: 'ozonio', name: 'Ozônio', price: 30 },
    { id: 'acabamento', name: 'Acabamento', price: 40 },
    { id: 'luzes', name: 'Luzes', price: 180 },
    { id: 'coloracao', name: 'Coloração / tonalização', price: 75 },
  ];
  const TIME_OPTIONS = Array.from({ length: 19 }, (_, index) => {
    const minutes = 10 * 60 + index * 30;
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  });
  const TITLES = ['Qual é o seu ritual?', 'Uma pausa na sua agenda.', 'Seu próximo bom momento.'];
  const SUBTITLES = [
    'Escolha o cuidado que combina com você.',
    'Conte para a equipe quando você gostaria de vir.',
    'Confira seu pedido e converse com a Retrô 230.',
  ];
  const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const iconScissors = '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="8" cy="25" r="4"/><circle cx="24" cy="25" r="4"/><path d="M10.5 21.8 25 3M21.5 21.8 7 3M16 15.4v.1"/></svg>';
  const iconCheck = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-8"/></svg>';
  const iconWhatsApp = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.5L3 20.5l1.4-4.7A8.5 8.5 0 1 1 20.5 11.6Z"/><path d="M8.3 7.5c-.3 0-.8.7-.8 1.5 0 2 3.2 5.2 5.3 5.7.9.2 1.9-.5 2.1-1.1.1-.3-.8-1-1.2-1.2-.4-.2-.7.7-1.1.7-.8-.1-2.8-1.9-3-2.7-.1-.3.7-.7.7-1.1-.1-.5-.7-1.8-1-1.8h-1Z"/></svg>';

  let dialog;
  let form;
  let services = [];
  let returnFocus;
  let previousRootOverflow = '';
  let state = { step: 0, service: '', date: '', time: '', name: '', notes: '' };

  function localClock() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return { date: `${values.year}-${values.month}-${values.day}`, time: `${values.hour}:${values.minute}` };
  }

  function dateObject(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const date = new Date(`${iso}T12:00:00Z`);
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso ? null : date;
  }

  function addDays(iso, count) {
    const date = dateObject(iso);
    date.setUTCDate(date.getUTCDate() + count);
    return date.toISOString().slice(0, 10);
  }

  function dateProblem(value) {
    const date = dateObject(value);
    const today = localClock().date;
    if (!date) return 'Escolha o dia em que você gostaria de vir.';
    if (value < today) return 'Escolha hoje ou uma data futura.';
    if (value > addDays(today, 60)) return 'Escolha uma data nos próximos 60 dias.';
    if (date.getUTCDay() === 0) return 'O atendimento informado é de segunda a sábado. Escolha outro dia.';
    return '';
  }

  function timeIsPast(time, date = state.date) {
    const now = localClock();
    return date === now.date && time <= now.time;
  }

  function formattedDate(value, options = { weekday: 'long', day: 'numeric', month: 'long' }) {
    const date = dateObject(value);
    return date ? new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'UTC' }).format(date) : 'A escolher';
  }

  function selectedService() {
    return services.find(service => service.id === state.service);
  }

  function normalizeServices() {
    const input = Array.isArray(window.RETRO_SERVICES) && window.RETRO_SERVICES.length ? window.RETRO_SERVICES : FALLBACK_SERVICES;
    const seen = new Set();
    const normalized = input.filter(item => item && typeof item.id === 'string' && typeof item.name === 'string' && Number.isFinite(item.price) && item.price >= 0)
      .filter(item => !seen.has(item.id) && seen.add(item.id))
      .map(item => ({ id: item.id, name: item.name, price: item.price, description: item.description || '' }));
    return normalized.length ? normalized : FALLBACK_SERVICES;
  }

  function serviceMarkup(service) {
    return `<label class="rb-service">
      <input type="radio" name="rb-service" value="${escapeHTML(service.id)}" ${state.service === service.id ? 'checked' : ''}>
      <span class="rb-service-card">
        <span class="rb-service-top"><span class="rb-service-name">${escapeHTML(service.name)}</span><span class="rb-service-check">${iconCheck}</span></span>
        ${service.description ? `<span class="rb-service-description">${escapeHTML(service.description)}</span>` : ''}
        <span class="rb-service-price">${escapeHTML(money(service.price))}</span>
      </span>
    </label>`;
  }

  function renderServices() {
    const grid = dialog.querySelector('#rb-services');
    const first = ['corte-social', 'degrade', 'barba', 'barboterapia']
      .map(id => services.find(service => service.id === id))
      .filter(Boolean);
    const featuredIds = new Set(first.map(service => service.id));
    const more = services.filter(service => !featuredIds.has(service.id));
    grid.innerHTML = `<div class="rb-services-grid">${first.map(serviceMarkup).join('')}</div>${more.length ? `<details class="rb-other-services" ${more.some(service => service.id === state.service) ? 'open' : ''}><summary>Mais cuidados, mais possibilidades <span class="rb-plus" aria-hidden="true">+</span></summary><div class="rb-services-grid rb-services-grid--compact">${more.map(serviceMarkup).join('')}</div></details>` : ''}`;
  }

  function renderDates() {
    const now = localClock();
    const input = dialog.querySelector('#rb-date');
    input.min = now.date;
    input.max = addDays(now.date, 60);
    input.value = state.date;
    const dates = [];
    for (let offset = 0; dates.length < 6; offset++) {
      const iso = addDays(now.date, offset);
      if (dateObject(iso).getUTCDay() === 0 || (offset === 0 && now.time >= '19:00')) continue;
      dates.push(iso);
    }
    dialog.querySelector('#rb-quick-dates').innerHTML = dates.map(iso => {
      const weekday = iso === now.date ? 'Hoje' : formattedDate(iso, { weekday: 'short' }).replace('.', '');
      const day = formattedDate(iso, { day: '2-digit' });
      const month = formattedDate(iso, { month: 'short' }).replace('.', '');
      return `<button type="button" class="rb-day ${state.date === iso ? 'is-selected' : ''}" data-rb-date="${iso}" aria-pressed="${state.date === iso}" aria-label="${escapeHTML(formattedDate(iso))}"><span>${escapeHTML(weekday)}</span><strong>${day}</strong><span>${escapeHTML(month)}</span></button>`;
    }).join('');
  }

  function renderTimes() {
    const dateValid = state.date && !dateProblem(state.date);
    if (state.time && (!dateValid || timeIsPast(state.time))) state.time = '';
    dialog.querySelector('#rb-times').innerHTML = TIME_OPTIONS.map(time => {
      const disabled = !dateValid || timeIsPast(time);
      return `<label class="rb-time"><input type="radio" name="rb-time" value="${time}" ${disabled ? 'disabled' : ''} ${state.time === time ? 'checked' : ''}><span>${time}</span></label>`;
    }).join('');
    const hint = dialog.querySelector('#rb-time-hint');
    hint.textContent = !state.date ? 'Escolha primeiro o dia de preferência.' : dateProblem(state.date) || (TIME_OPTIONS.every(time => timeIsPast(time)) ? 'O período de hoje já terminou. Escolha outro dia.' : 'Sua preferência será confirmada pela equipe.');
  }

  function buildWhatsAppURL() {
    const service = selectedService();
    if (!service) return `https://wa.me/${PHONE}`;
    const lines = [
      'Olá, Retrô 230! Quero solicitar um agendamento.',
      '',
      `Nome: ${state.name.trim()}`,
      `Serviço: ${service.name}`,
      `Valor de referência: ${money(service.price)} (confirmar no atendimento)`,
      `Dia de preferência: ${formattedDate(state.date, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}`,
      `Horário de preferência: ${state.time}`,
    ];
    if (state.notes.trim()) lines.push(`Observação: ${state.notes.trim()}`);
    lines.push('', 'Podem confirmar a disponibilidade e o valor, por favor?');
    return `https://wa.me/${PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function renderTicket() {
    const service = selectedService();
    dialog.querySelector('#rb-ticket-service').textContent = service ? service.name : 'A escolher';
    dialog.querySelector('#rb-ticket-date').textContent = state.date ? formattedDate(state.date, { day: '2-digit', month: 'short' }).replace('.', '') : '—';
    dialog.querySelector('#rb-ticket-weekday').textContent = state.date ? formattedDate(state.date, { weekday: 'long', year: 'numeric' }) : '';
    dialog.querySelector('#rb-ticket-time').textContent = state.time || '—';
    dialog.querySelector('#rb-ticket-price').textContent = service ? money(service.price) : '—';
    dialog.querySelector('#rb-send').href = buildWhatsAppURL();
    dialog.querySelector('#rb-ticket-person').textContent = state.name.trim() ? `Para ${state.name.trim()}` : 'Um tempo só seu.';
    if (state.step === 2) dialog.querySelector('#rb-footer-note').textContent = 'Você revisa a mensagem antes de enviar.';
  }

  function setError(message = '', field) {
    const error = dialog.querySelector('#rb-error');
    error.textContent = message;
    error.hidden = !message;
    dialog.querySelectorAll('[aria-invalid="true"]').forEach(element => element.removeAttribute('aria-invalid'));
    if (field && message) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  }

  function validateStep(step) {
    if (step === 0 && !selectedService()) {
      setError('Escolha um serviço para continuar.', dialog.querySelector('input[name="rb-service"]'));
      return false;
    }
    if (step === 1) {
      const problem = dateProblem(state.date);
      if (problem) {
        setError(problem, dialog.querySelector('#rb-date'));
        return false;
      }
      if (!TIME_OPTIONS.includes(state.time) || timeIsPast(state.time)) {
        if (timeIsPast(state.time)) renderTimes();
        setError('Escolha um horário de preferência.', dialog.querySelector('input[name="rb-time"]:not(:disabled)') || dialog.querySelector('#rb-date'));
        return false;
      }
    }
    if (step === 2) {
      const name = state.name.trim();
      if (name.length < 2 || !/[\p{L}]/u.test(name)) {
        setError('Como podemos chamar você? Digite seu nome.', dialog.querySelector('#rb-name'));
        return false;
      }
    }
    setError();
    return true;
  }

  function showStep(step, focus = true) {
    state.step = Math.max(0, Math.min(2, step));
    setError();
    dialog.querySelectorAll('[data-rb-panel]').forEach(panel => { panel.hidden = Number(panel.dataset.rbPanel) !== state.step; });
    dialog.querySelectorAll('[data-rb-step]').forEach(item => {
      const index = Number(item.dataset.rbStep);
      item.classList.toggle('is-current', index === state.step);
      item.classList.toggle('is-complete', index < state.step);
      if (index === state.step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    dialog.querySelector('#rb-title').textContent = TITLES[state.step];
    dialog.querySelector('#rb-description').textContent = SUBTITLES[state.step];
    dialog.querySelector('#rb-back').hidden = state.step === 0;
    dialog.querySelector('#rb-next').hidden = state.step === 2;
    dialog.querySelector('#rb-send').hidden = state.step !== 2;
    dialog.querySelector('#rb-next').textContent = state.step === 0 ? 'Escolher dia e horário' : 'Revisar meu pedido';
    dialog.querySelector('#rb-footer-note').textContent = state.step === 2 ? 'Você revisa a mensagem antes de enviar.' : 'A equipe confirma disponibilidade e valor pelo WhatsApp.';
    if (state.step === 1) { renderDates(); renderTimes(); }
    if (state.step === 2) renderTicket();
    dialog.querySelector('.rb-content').scrollTop = 0;
    if (focus) dialog.querySelector('#rb-title').focus({ preventScroll: true });
  }

  function advance() {
    if (validateStep(state.step)) showStep(state.step + 1);
  }

  function ensureDialog() {
    if (dialog) return;
    services = normalizeServices();
    dialog = document.createElement('dialog');
    dialog.id = 'retro-booking';
    dialog.className = 'booking-dialog';
    dialog.setAttribute('aria-labelledby', 'rb-title');
    dialog.setAttribute('aria-describedby', 'rb-description');
    dialog.innerHTML = `<div class="rb-shell">
      <aside class="rb-aside">
        <div class="rb-wordmark"><span class="rb-mark">${iconScissors}</span><span>RETRÔ <b>230</b><small>BARBEARIA · MARABÁ</small></span></div>
        <div class="rb-aside-heading">Bons tempos.<br><span>Bom cuidado.</span></div>
        <p class="rb-aside-copy">O clássico está nos detalhes.<br>O próximo momento é seu.</p>
        <ol class="rb-steps" aria-label="Etapas do pedido">
          <li data-rb-step="0" class="is-current" aria-current="step"><span class="rb-step-number">1</span><span>Seu ritual<small>Escolha o serviço</small></span></li>
          <li data-rb-step="1"><span class="rb-step-number">2</span><span>Seu tempo<small>Dia e horário preferidos</small></span></li>
          <li data-rb-step="2"><span class="rb-step-number">3</span><span>Seu pedido<small>Converse com a equipe</small></span></li>
        </ol>
        <div class="rb-aside-footer"><span class="rb-pole" aria-hidden="true"></span><span>TRADIÇÃO NO GESTO.<br>PERSONALIDADE NO CORTE.</span></div>
      </aside>
      <div class="rb-main">
        <button type="button" class="rb-close" aria-label="Fechar agendamento"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
        <header class="rb-panel-header"><p class="rb-eyebrow">O SEU LUGAR NA RETRÔ</p><h2 id="rb-title" tabindex="-1">${TITLES[0]}</h2><p id="rb-description">${SUBTITLES[0]}</p></header>
        <form id="rb-form" novalidate>
          <div class="rb-content">
            <section data-rb-panel="0" aria-label="Escolha do serviço">
              <div id="rb-services" role="group" aria-label="Serviços"></div>
              <p class="rb-small-note">Valores de referência do site da barbearia. Confirme o valor atual com a equipe.</p>
            </section>
            <section data-rb-panel="1" aria-label="Preferência de dia e horário" hidden>
              <div class="rb-field-heading"><span class="rb-field-label">Dia de preferência</span><span class="rb-muted">Segunda a sábado</span></div>
              <div id="rb-quick-dates" class="rb-quick-dates" role="group" aria-label="Próximos dias"></div>
              <label class="rb-date-label" for="rb-date">Escolher outra data <input id="rb-date" name="preferredDate" type="date" aria-describedby="rb-date-note rb-error" required></label>
              <p id="rb-date-note" class="rb-small-note">Você pode solicitar um dia nos próximos 60 dias.</p>
              <div class="rb-time-heading"><span id="rb-times-label" class="rb-field-label">Horário de preferência</span><span class="rb-muted">Horário de Marabá</span></div>
              <div id="rb-times" class="rb-times" role="group" aria-labelledby="rb-times-label" aria-describedby="rb-time-hint rb-error"></div>
              <p id="rb-time-hint" class="rb-small-note">Escolha primeiro o dia de preferência.</p>
              <div class="rb-availability-note"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><p>A seleção indica quando você gostaria de vir. <strong>A reserva só é confirmada após o retorno da equipe.</strong></p></div>
            </section>
            <section data-rb-panel="2" aria-label="Revisão do pedido" hidden>
              <div class="rb-final-grid">
                <div class="rb-details-form"><label class="rb-field-label" for="rb-name">Como podemos chamar você?</label><input id="rb-name" class="rb-text-input" name="customerName" autocomplete="name" type="text" maxlength="70" placeholder="Seu nome" aria-describedby="rb-error" required><label class="rb-field-label rb-note-label" for="rb-notes">Algum detalhe? <span class="rb-muted">Opcional</span></label><textarea id="rb-notes" class="rb-text-input" name="notes" maxlength="240" rows="4" placeholder="Uma preferência de corte, por exemplo."></textarea><p class="rb-privacy-note">Seu pedido será aberto no WhatsApp da barbearia. Os dados deste formulário não são salvos no site.</p></div>
                <div class="rb-ticket"><div class="rb-ticket-header"><span>RETRÔ 230</span>${iconScissors}</div><p id="rb-ticket-person" class="rb-ticket-person">Um tempo só seu.</p><div class="rb-ticket-date"><strong id="rb-ticket-date">—</strong><span id="rb-ticket-weekday"></span></div><div class="rb-ticket-divider" aria-hidden="true"></div><dl><div><dt>Seu ritual</dt><dd id="rb-ticket-service">A escolher</dd></div><div><dt>Horário de preferência</dt><dd id="rb-ticket-time">—</dd></div><div class="rb-ticket-total"><dt>Valor de referência</dt><dd id="rb-ticket-price">—</dd></div></dl><p class="rb-ticket-status">PEDIDO SUJEITO À CONFIRMAÇÃO</p></div>
              </div>
            </section>
          </div>
          <footer class="rb-form-footer"><p id="rb-error" class="rb-error" role="alert" aria-live="assertive" hidden></p><div class="rb-actions"><button id="rb-back" type="button" class="rb-back" hidden>Voltar</button><button id="rb-next" type="submit" class="rb-primary">Escolher dia e horário</button><a id="rb-send" class="rb-primary rb-send" href="https://wa.me/${PHONE}" target="_blank" rel="noopener noreferrer" hidden>${iconWhatsApp}<span>Enviar pedido no WhatsApp</span></a></div><p id="rb-footer-note" class="rb-footer-note">A equipe confirma disponibilidade e valor pelo WhatsApp.</p></footer>
        </form>
      </div>
    </div>`;
    document.body.appendChild(dialog);
    form = dialog.querySelector('#rb-form');
    renderServices();
    renderDates();
    renderTimes();

    dialog.querySelector('.rb-close').addEventListener('click', () => dialog.close());
    dialog.querySelector('#rb-back').addEventListener('click', () => showStep(state.step - 1));
    form.addEventListener('submit', event => { event.preventDefault(); if (state.step < 2) advance(); });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
      }
      const dateButton = event.target.closest('[data-rb-date]');
      if (dateButton) {
        state.date = dateButton.dataset.rbDate;
        setError(); renderDates(); renderTimes();
        dialog.querySelector(`[data-rb-date="${state.date}"]`)?.focus({ preventScroll: true });
      }
    });
    form.addEventListener('change', event => {
      if (event.target.name === 'rb-service') { state.service = event.target.value; setError(); }
      if (event.target.name === 'rb-time') { state.time = event.target.value; setError(); }
      if (event.target.id === 'rb-date') {
        state.date = event.target.value;
        renderDates(); renderTimes();
        setError(dateProblem(state.date));
      }
    });
    form.addEventListener('input', event => {
      if (event.target.id === 'rb-name') { state.name = event.target.value; setError(); renderTicket(); }
      if (event.target.id === 'rb-notes') { state.notes = event.target.value; renderTicket(); }
    });
    dialog.querySelector('#rb-send').addEventListener('click', event => {
      if (!validateStep(0)) { event.preventDefault(); showStep(0); validateStep(0); return; }
      if (!validateStep(1)) { event.preventDefault(); showStep(1); validateStep(1); return; }
      if (!validateStep(2)) { event.preventDefault(); return; }
      renderTicket();
      dialog.querySelector('#rb-footer-note').textContent = 'Envie a mensagem no WhatsApp e aguarde o retorno da equipe para confirmar.';
    });
    dialog.addEventListener('close', () => {
      document.documentElement.style.overflow = previousRootOverflow;
      document.documentElement.classList.remove('rb-modal-open');
      if (returnFocus && returnFocus.isConnected && typeof returnFocus.focus === 'function') returnFocus.focus({ preventScroll: true });
    });
  }

  function open(serviceId) {
    ensureDialog();
    if (typeof serviceId === 'string' && services.some(service => service.id === serviceId)) state.service = serviceId;
    renderServices();
    showStep(0, false);
    if (!dialog.open) {
      returnFocus = document.activeElement;
      previousRootOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      document.documentElement.classList.add('rb-modal-open');
      dialog.showModal();
    }
    dialog.querySelector('#rb-title').focus({ preventScroll: true });
  }

  window.RetroBooking = Object.freeze({ open, close: () => { if (dialog?.open) dialog.close(); } });
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-book]');
    if (!trigger || trigger.disabled) return;
    event.preventDefault();
    open(trigger.dataset.book);
  });
})();
