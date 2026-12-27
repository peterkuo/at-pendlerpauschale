'use strict';

((root) => {
  const LAW_META = Object.freeze({
    region: 'AT',
    taxYear: '2025-2026',
    effectiveFrom: '2025-01-01',
    reviewDue: '2027-01-01',
    authority: 'BMF Österreich (§ 16 Abs. 1 Z 6 & § 33 Abs. 5 Z 4 EStG)',
    officialUrl: 'https://www.bmf.gv.at/themen/steuern/arbeitnehmerinnenveranlagung/pendlerpauschale-und-pendlereuro.html'
  });

  // Statutory monthly Pendlerpauschale amounts in Euro cents (§ 16 Abs. 1 Z 6 lit. c & d EStG 1988).
  const KLEINES_BRACKETS = Object.freeze([
    { id: 'under20', minKm: 0, maxKm: 19, monthlyCents: 0 },
    { id: 'k20_40', minKm: 20, maxKm: 40, monthlyCents: 5800 },
    { id: 'k41_60', minKm: 41, maxKm: 60, monthlyCents: 11300 },
    { id: 'k60plus', minKm: 61, maxKm: Infinity, monthlyCents: 16800 }
  ]);

  const GROSSES_BRACKETS = Object.freeze([
    { id: 'under2', minKm: 0, maxKm: 1, monthlyCents: 0 },
    { id: 'g2_20', minKm: 2, maxKm: 20, monthlyCents: 3100 },
    { id: 'g21_40', minKm: 21, maxKm: 40, monthlyCents: 12300 },
    { id: 'g41_60', minKm: 41, maxKm: 60, monthlyCents: 21400 },
    { id: 'g60plus', minKm: 61, maxKm: Infinity, monthlyCents: 30600 }
  ]);

  // § 33 Abs. 5 Z 4 EStG: €2/km/yr through 2025, €6/km/yr from 2026.
  const PENDLEREURO_RATE_CENTS = Object.freeze({
    2025: 200,
    2026: 600
  });

  const MARGINAL_TAX_RATES = Object.freeze([0, 20, 30, 40, 48, 50, 55]);

  function parseIsoDateUtc(isoStr) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
    if (!m) return null;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function isLawReviewDue(meta = LAW_META, nowDate = new Date()) {
    const dueMs = parseIsoDateUtc(meta && meta.reviewDue);
    if (dueMs === null) return false;
    const d = nowDate instanceof Date ? nowDate : new Date(nowDate);
    if (Number.isNaN(d.getTime())) return false;
    const todayUtcMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return todayUtcMs > dueMs;
  }

  function parseDecimalNumber(raw) {
    if (typeof raw === 'number') {
      return Number.isFinite(raw) && raw >= 0 ? raw : 0;
    }
    const cleaned = String(raw ?? '').replace(/[€km\s]/gi, '').trim();
    if (!cleaned) return 0;
    const lastDot = cleaned.lastIndexOf('.');
    const lastComma = cleaned.lastIndexOf(',');
    let normalized = cleaned;
    if (lastComma > lastDot) {
      normalized = cleaned.replaceAll('.', '').replace(',', '.');
    } else if (lastDot > lastComma) {
      normalized = cleaned.replaceAll(',', '');
    } else {
      normalized = cleaned.replace(',', '.');
    }
    const val = Number.parseFloat(normalized);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  }

  function parseEuroCents(raw) {
    const val = parseDecimalNumber(raw);
    return Math.min(99999999, Math.round(val * 100));
  }

  // § 2 Pendlerverordnung: one-way distance is rounded up to whole kilometers.
  function roundCommuteKm(rawKm) {
    const clean = Math.min(500, Math.max(0, Math.round(parseDecimalNumber(rawKm) * 100) / 100));
    if (clean <= 0) return { rawKm: 0, effectiveKm: 0, wasRoundedUp: false };
    const effectiveKm = Math.ceil(clean);
    return {
      rawKm: clean,
      effectiveKm,
      wasRoundedUp: effectiveKm !== clean
    };
  }

  // § 16 Abs. 1 Z 6 lit. e EStG: monthly aliquot fraction by commute days.
  function aliquotFraction(daysPerMonth) {
    const d = Math.max(0, Math.min(31, Math.round(Number(daysPerMonth) || 0)));
    if (d >= 11) return { num: 3, den: 3, label: '3/3', tier: 'full' };
    if (d >= 8) return { num: 2, den: 3, label: '2/3', tier: 'twoThirds' };
    if (d >= 4) return { num: 1, den: 3, label: '1/3', tier: 'oneThird' };
    return { num: 0, den: 3, label: '0/3', tier: 'none' };
  }

  function findBracket(effectiveKm, mode) {
    const list = mode === 'gross' ? GROSSES_BRACKETS : KLEINES_BRACKETS;
    for (const b of list) {
      if (effectiveKm >= b.minKm && effectiveKm <= b.maxKm) return b;
    }
    return list[0];
  }

  function calculatePendler(input = {}) {
    const taxYear = Number(input.taxYear) === 2025 ? 2025 : 2026;
    const mode = input.mode === 'gross' ? 'gross' : 'klein';
    const { rawKm, effectiveKm, wasRoundedUp } = roundCommuteKm(input.distanceKm ?? 0);
    const daysPerMonth = Math.max(0, Math.min(31, Math.round(Number(input.daysPerMonth ?? 11) || 0)));
    const activeMonths = Math.max(1, Math.min(12, Math.round(Number(input.activeMonths ?? 12) || 12)));
    const werkverkehr = Boolean(input.werkverkehr);
    const employerTicketCents = Math.max(0, Math.round(Number(input.employerTicketCents ?? 0) || 0));
    const marginalTaxPct = MARGINAL_TAX_RATES.includes(Number(input.marginalTaxPct))
      ? Number(input.marginalTaxPct)
      : 30;

    const fraction = aliquotFraction(daysPerMonth);
    const bracket = findBracket(effectiveKm, mode);
    const peRatePerKmCents = PENDLEREURO_RATE_CENTS[taxYear];

    // Base statutory entitlement before employer ticket / Werkverkehr offset.
    const eligibleByDistance = bracket.monthlyCents > 0;
    const entitled = !werkverkehr && eligibleByDistance && fraction.num > 0;

    const baseMonthlyPpCents = entitled ? bracket.monthlyCents : 0;
    const baseAnnualPpCents = baseMonthlyPpCents * activeMonths;
    const grossAnnualPpCents = entitled ? Math.round((baseAnnualPpCents * fraction.num) / 3) : 0;

    const offsetAppliedCents = entitled ? Math.min(grossAnnualPpCents, employerTicketCents) : 0;
    const netAnnualPpCents = grossAnnualPpCents - offsetAppliedCents;
    const netMonthlyPpCents = activeMonths > 0 ? Math.round(netAnnualPpCents / activeMonths) : 0;

    // Pendlereuro (§ 33 Abs. 5 Z 4 EStG): pro-rated by activeMonths/12 and aliquot fraction.
    const pendlereuroBaseAnnualCents = entitled ? effectiveKm * peRatePerKmCents : 0;
    const pendlereuroAnnualCents = entitled
      ? Math.round((pendlereuroBaseAnnualCents * activeMonths * fraction.num) / 36)
      : 0;

    const estimatedPpTaxSavingCents = Math.round((netAnnualPpCents * marginalTaxPct) / 100);
    const estimatedTotalTaxReliefCents = estimatedPpTaxSavingCents + pendlereuroAnnualCents;

    let statusCode = 'ok';
    if (werkverkehr) statusCode = 'werkverkehr';
    else if (effectiveKm === 0) statusCode = 'empty';
    else if (!eligibleByDistance) statusCode = mode === 'klein' ? 'tooShortKlein' : 'tooShortGross';
    else if (fraction.num === 0) statusCode = 'tooFewDays';
    else if (netAnnualPpCents === 0 && offsetAppliedCents > 0) statusCode = 'offsetFull';
    else if (fraction.num < 3) statusCode = 'partial';

    return {
      taxYear,
      mode,
      rawKm,
      effectiveKm,
      wasRoundedUp,
      daysPerMonth,
      activeMonths,
      fraction,
      bracketId: bracket.id,
      werkverkehr,
      employerTicketCents,
      marginalTaxPct,
      peRatePerKmCents,
      entitled,
      statusCode,
      baseMonthlyPpCents,
      baseAnnualPpCents,
      grossAnnualPpCents,
      offsetAppliedCents,
      netAnnualPpCents,
      netMonthlyPpCents,
      pendlereuroBaseAnnualCents,
      pendlereuroAnnualCents,
      estimatedPpTaxSavingCents,
      estimatedTotalTaxReliefCents
    };
  }

  function formatEuroCents(cents, lang = 'de') {
    const val = (Math.round(Number(cents) || 0) / 100);
    try {
      return new Intl.NumberFormat(lang === 'de' ? 'de-AT' : 'en-IE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(val) + ' €';
    } catch {
      return val.toFixed(2).replace('.', ',') + ' €';
    }
  }

  // R190: Formula-injection safe CSV cell escaping + UTF-8 BOM.
  function csvCell(value) {
    let str = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    if (/[",\r\n;]/.test(str)) {
      return '"' + str.replaceAll('"', '""') + '"';
    }
    return str;
  }

  function buildSummaryCsv(result, labels = {}) {
    const rows = [
      [labels.field || 'Parameter / Kennzahl', labels.value || 'Wert'],
      [labels.taxYear || 'Veranlagungsjahr', String(result.taxYear)],
      [labels.mode || 'Pauschale-Art', result.mode === 'gross' ? (labels.modeGross || 'Großes Pendlerpauschale') : (labels.modeKlein || 'Kleines Pendlerpauschale')],
      [labels.distance || 'Einfache Wegstrecke (km)', String(result.effectiveKm)],
      [labels.days || 'Pendlertage / Monat', `${result.daysPerMonth} (${result.fraction.label})`],
      [labels.months || 'Anspruchsmonate / Jahr', String(result.activeMonths)],
      [labels.ppGross || 'Pendlerpauschale brutto / Jahr (EUR)', (result.grossAnnualPpCents / 100).toFixed(2)],
      [labels.offset || 'Anrechnung Arbeitgeber-Öffi-Ticket (EUR)', (result.offsetAppliedCents / 100).toFixed(2)],
      [labels.ppNet || 'Pendlerpauschale netto / Jahr (EUR)', (result.netAnnualPpCents / 100).toFixed(2)],
      [labels.ppMonthly || 'Pendlerpauschale / Monat (EUR)', (result.netMonthlyPpCents / 100).toFixed(2)],
      [labels.pendlereuro || 'Pendlereuro / Jahr (EUR)', (result.pendlereuroAnnualCents / 100).toFixed(2)],
      [labels.marginalRate || 'Grenzsteuersatz (%)', String(result.marginalTaxPct)],
      [labels.taxRelief || 'Geschätzte Steuerentlastung / Jahr (EUR)', (result.estimatedTotalTaxReliefCents / 100).toFixed(2)]
    ];
    return '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
  }

  const api = {
    LAW_META,
    KLEINES_BRACKETS,
    GROSSES_BRACKETS,
    PENDLEREURO_RATE_CENTS,
    MARGINAL_TAX_RATES,
    parseIsoDateUtc,
    isLawReviewDue,
    parseDecimalNumber,
    parseEuroCents,
    roundCommuteKm,
    aliquotFraction,
    findBracket,
    calculatePendler,
    formatEuroCents,
    csvCell,
    buildSummaryCsv
  };

  root.PendlerCalc = api;
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
