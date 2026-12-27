'use strict';

(() => {
  const STORAGE_KEY = 'at-pendlerpauschale.state.v1';
  const LANG_KEY = 'at-pendlerpauschale.language';
  const SCHEMA_VERSION = 1;

  const PRESETS = {
    klein: { taxYear: 2026, distanceKm: 34, mode: 'klein', daysPerMonth: 11, activeMonths: 12, employerTicketCents: 0, werkverkehr: false, marginalTaxPct: 30 },
    gross: { taxYear: 2026, distanceKm: 28, mode: 'gross', daysPerMonth: 11, activeMonths: 12, employerTicketCents: 0, werkverkehr: false, marginalTaxPct: 30 },
    part: { taxYear: 2026, distanceKm: 52, mode: 'klein', daysPerMonth: 8, activeMonths: 12, employerTicketCents: 0, werkverkehr: false, marginalTaxPct: 30 }
  };

  const el = id => document.getElementById(id);
  const calc = window.PendlerCalc;
  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');

  let toastTimer = 0;
  let undoAction = null;
  let state = loadState();
  let lastResult = null;
  let activeTab = 'input';

  function defaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      ...PRESETS.klein
    };
  }

  function sanitizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    return {
      schemaVersion: SCHEMA_VERSION,
      taxYear: Number(raw.taxYear) === 2025 ? 2025 : 2026,
      distanceKm: Number.isFinite(Number(raw.distanceKm)) ? Math.max(0, Math.min(500, Number(raw.distanceKm))) : base.distanceKm,
      mode: raw.mode === 'gross' ? 'gross' : 'klein',
      daysPerMonth: [0, 4, 8, 11].includes(Number(raw.daysPerMonth)) ? Number(raw.daysPerMonth) : 11,
      activeMonths: Math.max(1, Math.min(12, Math.round(Number(raw.activeMonths) || 12))),
      employerTicketCents: Math.max(0, Math.round(Number(raw.employerTicketCents) || 0)),
      werkverkehr: Boolean(raw.werkverkehr),
      marginalTaxPct: calc.MARGINAL_TAX_RATES.includes(Number(raw.marginalTaxPct)) ? Number(raw.marginalTaxPct) : 30
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? sanitizeState(JSON.parse(raw)) : defaultState();
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  window.__isIdle = () => {
    const d = defaultState();
    return state.distanceKm === d.distanceKm &&
      state.mode === d.mode &&
      state.taxYear === d.taxYear &&
      state.daysPerMonth === d.daysPerMonth &&
      state.activeMonths === d.activeMonths &&
      state.employerTicketCents === d.employerTicketCents &&
      state.werkverkehr === d.werkverkehr;
  };

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function fmtTemplate(str, vars) {
    return String(str || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
  }

  function showToast(message, undoFn = null, durationMs = 2400) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    toastText.textContent = String(message ?? '');
    undoAction = typeof undoFn === 'function' ? undoFn : null;
    if (toastUndo) {
      toastUndo.hidden = !undoAction;
    }
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
      undoAction = null;
      if (toastUndo) toastUndo.hidden = true;
    }, undoAction ? 4200 : durationMs);
  }

  if (toastUndo) {
    toastUndo.onclick = () => {
      if (typeof undoAction === 'function') {
        const fn = undoAction;
        undoAction = null;
        clearTimeout(toastTimer);
        toast.classList.remove('show');
        if (typeof toast.hidePopover === 'function') {
          try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
        }
        fn();
      }
    };
  }

  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}
  el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

  function populateMonthsSelect() {
    const sel = el('activeMonths');
    const lang = currentLang();
    const t = messages[lang];
    const current = state.activeMonths;
    sel.innerHTML = '';
    for (let m = 12; m >= 1; m--) {
      const label = m === 1 ? t.monthSingle : `${m} ${t.monthSuffix}`;
      sel.add(new Option(label, String(m)));
    }
    sel.value = String(current);
  }

  function translate() {
    const code = currentLang();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) {
      if (el(id)) el(id).setAttribute('aria-label', t[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (t[key] !== undefined) node.textContent = t[key];
    }
    const moreApps = el('moreApps');
    if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'at-pendlerpauschale', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    populateMonthsSelect();
    render();
  }

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(LANG_KEY, choice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  el('help').onclick = () => dialog.showModal();

  function setTab(tab) {
    activeTab = tab === 'result' ? 'result' : 'input';
    const isInput = activeTab === 'input';
    el('tabInput').setAttribute('aria-selected', String(isInput));
    el('tabResult').setAttribute('aria-selected', String(!isInput));
    el('panelInput').classList.toggle('is-active', isInput);
    el('panelResult').classList.toggle('is-active', !isInput);
  }
  el('tabInput').onclick = () => setTab('input');
  el('tabResult').onclick = () => setTab('result');
  el('mobileLiveBar').onclick = () => setTab('result');

  function syncControlsFromState() {
    el('year2026').classList.toggle('is-selected', state.taxYear === 2026);
    el('year2025').classList.toggle('is-selected', state.taxYear === 2025);
    el('modeKlein').classList.toggle('is-selected', state.mode === 'klein');
    el('modeGross').classList.toggle('is-selected', state.mode === 'gross');

    el('daysFull').classList.toggle('is-selected', state.daysPerMonth === 11);
    el('daysTwoThirds').classList.toggle('is-selected', state.daysPerMonth === 8);
    el('daysOneThird').classList.toggle('is-selected', state.daysPerMonth === 4);
    el('daysNone').classList.toggle('is-selected', state.daysPerMonth === 0);

    el('activeMonths').value = String(state.activeMonths);
    el('marginalRate').value = String(state.marginalTaxPct);
    el('werkverkehr').checked = state.werkverkehr;

    if (document.activeElement !== el('distanceKm')) {
      el('distanceKm').value = state.distanceKm > 0 ? String(state.distanceKm).replace('.', ',') : '';
    }
    el('distanceSlider').value = String(Math.min(100, Math.round(state.distanceKm)));

    if (document.activeElement !== el('employerTicket')) {
      el('employerTicket').value = state.employerTicketCents > 0 ? (state.employerTicketCents / 100).toFixed(0) : '';
    }
  }

  function statusMessage(res, t) {
    const modeName = res.mode === 'gross' ? t.modeGrossTitle : t.modeKleinTitle;
    switch (res.statusCode) {
      case 'ok': return { text: fmtTemplate(t.statusOk, { mode: modeName, frac: res.fraction.label }), cls: 'is-ok' };
      case 'partial': return { text: fmtTemplate(t.statusPartial, { mode: modeName, frac: res.fraction.label }), cls: 'is-warn' };
      case 'empty': return { text: t.statusEmpty, cls: 'is-none' };
      case 'tooShortKlein': return { text: t.statusTooShortKlein, cls: 'is-none' };
      case 'tooShortGross': return { text: t.statusTooShortGross, cls: 'is-none' };
      case 'tooFewDays': return { text: t.statusTooFewDays, cls: 'is-none' };
      case 'werkverkehr': return { text: t.statusWerkverkehr, cls: 'is-none' };
      case 'offsetFull': return { text: t.statusOffsetFull, cls: 'is-warn' };
      default: return { text: '', cls: 'is-none' };
    }
  }

  function formatWholeEuro(eur, lang = 'de') {
    try {
      return new Intl.NumberFormat(lang === 'de' ? 'de-AT' : 'en-IE', {
        maximumFractionDigits: 0
      }).format(eur) + ' €';
    } catch {
      return String(eur) + ' €';
    }
  }

  function renderBracketHighlight(res, lang = 'de') {
    const bracketPairs = {
      g2_20: [31, 372],
      k20_40: [58, 696],
      g21_40: [123, 1476],
      k41_60: [113, 1356],
      g41_60: [214, 2568],
      k60plus: [168, 2016],
      g60plus: [306, 3672]
    };
    const rowByBracket = {
      g2_20: 'r2_20',
      k20_40: 'r20_40',
      g21_40: 'r20_40',
      k41_60: 'r40_60',
      g41_60: 'r40_60',
      k60plus: 'r60plus',
      g60plus: 'r60plus'
    };
    const activeRow = res.entitled ? rowByBracket[res.bracketId] : null;
    for (const tr of document.querySelectorAll('.bracket-table tbody tr')) {
      tr.classList.toggle('is-row-active', tr.dataset.row === activeRow);
    }
    for (const td of document.querySelectorAll('.bracket-table td[data-cell]')) {
      const id = td.dataset.cell;
      const pair = bracketPairs[id];
      if (pair) {
        td.textContent = `${formatWholeEuro(pair[0], lang)} / ${formatWholeEuro(pair[1], lang)}`;
      }
      td.classList.toggle('is-cell-active', res.entitled && id === res.bracketId);
    }
  }

  function formatPeFormula(res, t, fmt) {
    if (!res.entitled) return t.peFormulaZero;
    const parts = [];
    if (res.fraction.num < 3) parts.push(res.fraction.label);
    if (res.activeMonths < 12) parts.push(`${res.activeMonths}/12`);
    if (parts.length > 0) {
      return fmtTemplate(t.peFormulaPartial, {
        km: res.effectiveKm,
        rate: fmt(res.peRatePerKmCents),
        factor: parts.join(' × ')
      });
    }
    return fmtTemplate(t.peFormulaNote, {
      km: res.effectiveKm,
      rate: fmt(res.peRatePerKmCents)
    });
  }

  function renderPrintSheet(res, t, lang) {
    const fmt = c => calc.formatEuroCents(c, lang);
    const modeName = res.mode === 'gross' ? t.modeGrossTitle : t.modeKleinTitle;
    el('printDate').textContent = `${res.taxYear} · AT`;
    const rows = [
      [t.yearLabel, String(res.taxYear)],
      [t.modeLabel, modeName],
      [t.distanceLabel, `${res.effectiveKm} km`],
      [t.daysLabel, `${res.daysPerMonth} (${res.fraction.label})`],
      [t.monthsLabel, String(res.activeMonths)],
      ...(res.offsetAppliedCents > 0 ? [[t.csvOffset, `−${fmt(res.offsetAppliedCents)}`]] : []),
      ...(res.werkverkehr ? [[t.werkverkehrLabel, '✓']] : []),
      [t.ppAnnualLabel, fmt(res.netAnnualPpCents), true],
      [t.peAnnualLabel, `${fmt(res.pendlereuroAnnualCents)} (${formatPeFormula(res, t, fmt)})`, true],
      [t.taxReliefLabel, `${fmt(res.estimatedTotalTaxReliefCents)} (${res.marginalTaxPct}%)`, true]
    ];
    const tbody = el('printRows');
    tbody.innerHTML = '';
    for (const [k, v, strong] of rows) {
      const tr = document.createElement('tr');
      if (strong) tr.className = 'print-strong';
      const td1 = document.createElement('td');
      td1.textContent = k;
      const td2 = document.createElement('td');
      td2.className = 'num';
      td2.dir = 'ltr';
      td2.textContent = v;
      tr.append(td1, td2);
      tbody.append(tr);
    }
  }

  function render() {
    const lang = currentLang();
    const t = messages[lang];
    syncControlsFromState();

    // R130: Check LAW_META.reviewDue and show subtle yellow notice without blocking calculation.
    const reviewDueExceeded = calc.isLawReviewDue(calc.LAW_META, new Date());
    el('lawReviewBanner').hidden = !reviewDueExceeded;

    const res = calc.calculatePendler(state);
    lastResult = res;
    const fmt = c => calc.formatEuroCents(c, lang);

    const roundedPill = el('roundedKmNote');
    if (res.wasRoundedUp) {
      roundedPill.textContent = fmtTemplate(t.roundedNote, { km: res.effectiveKm });
      roundedPill.hidden = false;
    } else {
      roundedPill.hidden = true;
    }

    const badgeInfo = statusMessage(res, t);
    const badge = el('entitlementBadge');
    badge.textContent = badgeInfo.text;
    badge.className = 'status-badge ' + badgeInfo.cls;

    el('resultVerdict').textContent = `${res.taxYear} · ${res.effectiveKm} km · ${res.fraction.label} · ${res.activeMonths}/12`;
    el('outPpAnnual').textContent = fmt(res.netAnnualPpCents);
    el('outPpMonthly').textContent = fmtTemplate(t.ppMonthlyNote, { val: fmt(res.netMonthlyPpCents) });
    el('outPeAnnual').textContent = fmt(res.pendlereuroAnnualCents);
    el('outPeFormula').textContent = formatPeFormula(res, t, fmt);
    el('outTaxRelief').textContent = fmt(res.estimatedTotalTaxReliefCents);
    el('outTaxBreakdown').textContent = fmtTemplate(t.taxReliefNote, {
      ppSave: fmt(res.estimatedPpTaxSavingCents),
      rate: res.marginalTaxPct,
      pe: fmt(res.pendlereuroAnnualCents)
    });

    const offsetRow = el('offsetRow');
    if (res.offsetAppliedCents > 0) {
      offsetRow.textContent = fmtTemplate(t.offsetNotice, {
        offset: fmt(res.offsetAppliedCents),
        gross: fmt(res.grossAnnualPpCents)
      });
      offsetRow.hidden = false;
    } else {
      offsetRow.hidden = true;
    }

    el('mobileLiveText').textContent = `${fmt(res.netAnnualPpCents)} + ${fmt(res.pendlereuroAnnualCents)} PE`;

    renderBracketHighlight(res, lang);
    renderPrintSheet(res, t, lang);
  }

  function updateState(patch) {
    state = sanitizeState({ ...state, ...patch });
    saveState();
    render();
  }

  function applyResetWithUndo() {
    const prev = { ...state };
    const t = messages[currentLang()];
    state = defaultState();
    saveState();
    render();
    showToast(t.resetDone, () => {
      state = sanitizeState(prev);
      saveState();
      render();
      showToast(messages[currentLang()].restored);
    });
  }

  el('presetKlein').onclick = () => updateState(PRESETS.klein);
  el('presetGross').onclick = () => updateState(PRESETS.gross);
  el('presetPart').onclick = () => updateState(PRESETS.part);
  el('resetBtn').onclick = applyResetWithUndo;
  el('resetLocalBtn').onclick = () => {
    dialog.close();
    applyResetWithUndo();
  };

  el('year2026').onclick = () => updateState({ taxYear: 2026 });
  el('year2025').onclick = () => updateState({ taxYear: 2025 });
  el('modeKlein').onclick = () => updateState({ mode: 'klein' });
  el('modeGross').onclick = () => updateState({ mode: 'gross' });

  el('daysFull').onclick = () => updateState({ daysPerMonth: 11 });
  el('daysTwoThirds').onclick = () => updateState({ daysPerMonth: 8 });
  el('daysOneThird').onclick = () => updateState({ daysPerMonth: 4 });
  el('daysNone').onclick = () => updateState({ daysPerMonth: 0 });

  el('distanceKm').oninput = () => {
    const raw = el('distanceKm').value;
    const km = Math.min(500, calc.parseDecimalNumber(raw));
    updateState({ distanceKm: km });
  };
  el('distanceSlider').oninput = () => {
    const km = Number(el('distanceSlider').value) || 0;
    updateState({ distanceKm: km });
  };
  el('activeMonths').onchange = () => {
    updateState({ activeMonths: Number(el('activeMonths').value) || 12 });
  };
  el('marginalRate').onchange = () => {
    updateState({ marginalTaxPct: Number(el('marginalRate').value) });
  };
  el('employerTicket').oninput = () => {
    const cents = calc.parseEuroCents(el('employerTicket').value);
    updateState({ employerTicketCents: cents });
  };
  el('werkverkehr').onchange = () => {
    updateState({ werkverkehr: el('werkverkehr').checked });
  };

  async function copyText(text, successMsg, failMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return true;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? successMsg : failMsg);
      return ok;
    } catch {
      showToast(failMsg);
      return false;
    }
  }

  el('copySummaryBtn').onclick = () => {
    const lang = currentLang();
    const t = messages[lang];
    const res = lastResult || calc.calculatePendler(state);
    const fmt = c => calc.formatEuroCents(c, lang);
    const modeName = res.mode === 'gross' ? t.modeGrossTitle : t.modeKleinTitle;
    const summary = [
      `${t.appTitle} (${res.taxYear}, AT)`,
      `${modeName} · ${res.effectiveKm} km · ${res.daysPerMonth} d/mo (${res.fraction.label}) · ${res.activeMonths}/12`,
      `${t.ppAnnualLabel}: ${fmt(res.netAnnualPpCents)} (${fmt(res.netMonthlyPpCents)}/mo)`,
      `${t.peAnnualLabel}: ${fmt(res.pendlereuroAnnualCents)}`,
      `${t.taxReliefLabel} (${res.marginalTaxPct}%): ${fmt(res.estimatedTotalTaxReliefCents)}`
    ].join('\n');
    copyText(summary, t.summaryCopied, t.shareFailed);
  };

  el('printBtn').onclick = () => {
    if (typeof window.print === 'function') window.print();
  };

  el('exportCsvBtn').onclick = () => {
    const lang = currentLang();
    const t = messages[lang];
    const res = lastResult || calc.calculatePendler(state);
    const csv = calc.buildSummaryCsv(res, {
      field: t.printParamCol,
      value: t.printValueCol,
      taxYear: t.yearLabel,
      mode: t.modeLabel,
      modeKlein: t.modeKleinTitle,
      modeGross: t.modeGrossTitle,
      distance: t.distanceLabel,
      days: t.daysLabel,
      months: t.monthsLabel,
      ppGross: t.csvPpGross,
      offset: t.csvOffset,
      ppNet: t.csvPpNet,
      ppMonthly: t.csvPpMonthly,
      pendlereuro: t.peAnnualLabel,
      marginalRate: t.marginalRateLabel,
      taxRelief: t.taxReliefLabel
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', `at-pendlerpauschale-${res.taxYear}.csv`);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t.csvExported);
  };

  const shareBtn = el('share');
  if (shareBtn) {
    shareBtn.onclick = async () => {
      const lang = currentLang();
      const t = messages[lang];
      const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
      const title = document.title;
      const summary = url ? `${title} — ${url}` : title;
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share(url ? { title, text: title, url } : { title, text: title });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      await copyText(summary, t.shareCopied, t.shareFailed);
    };
  }

  translate();
})();
