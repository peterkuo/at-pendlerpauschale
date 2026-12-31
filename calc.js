'use strict';

// Single-source-of-truth adapter delegating all Austrian Pendlerpauschale (§ 16 Abs. 1 Z 6 EStG),
// § 2 PendlerVO distance rounding, aliquot tiers, employer Öffi-Ticket offset, and Pendlereuro
// (§ 33 Abs. 5 Z 4 EStG: €2/km in 2025, €6/km from 2026) to calculator-kit + descriptor.
((root) => {
  const isNodeCjs = typeof module === 'object' && module.exports && typeof require === 'function';
  const CK = isNodeCjs
    ? require('./calc-kit.js')
    : (typeof root.CalculatorKit !== 'undefined' ? root.CalculatorKit : null);
  const DESCRIPTOR = isNodeCjs
    ? require('./calc-descriptor.js')
    : (typeof root.CalculatorDescriptor !== 'undefined' ? root.CalculatorDescriptor : null);

  if (!CK || !DESCRIPTOR) {
    throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
  }

  const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
  const P2025 = DESCRIPTOR.params.at2025;
  const P2026 = DESCRIPTOR.params.at2026;
  const MAX_DISTANCE_SCALED = CK.parseBigIntDecimalString(String(P2026.maxDistanceScaled));
  const MAX_TICKET_CENTS = 99999999n;

  const LAW_META = Object.freeze({
    region: DESCRIPTOR.LAW_META.region,
    taxYear: DESCRIPTOR.LAW_META.taxYear,
    effectiveFrom: '2025-01-01',
    reviewDue: DESCRIPTOR.LAW_META.reviewDue,
    authority: DESCRIPTOR.LAW_META.authority,
    officialUrl: DESCRIPTOR.LAW_META.officialUrl
  });

  function freezeBrackets(rows) {
    return Object.freeze(rows.map(r => Object.freeze({
      id: r.bracketId,
      minKm: Number(r.min),
      maxKm: r.max === null ? Infinity : Number(r.max),
      monthlyCents: Number(r.monthlyCents)
    })));
  }

  const KLEINES_BRACKETS = freezeBrackets(P2026.kleinesBrackets);
  const GROSSES_BRACKETS = freezeBrackets(P2026.grossesBrackets);

  const PENDLEREURO_RATE_CENTS = Object.freeze({
    2025: Number(P2025.peRatePerKmCents),
    2026: Number(P2026.peRatePerKmCents)
  });

  const MARGINAL_TAX_RATES = Object.freeze(
    Object.keys(P2026.taxRateMap).map(Number).sort((a, b) => a - b)
  );

  function parseIsoDateUtc(isoStr) {
    const parsed = CK.parseStrictIsoDate(String(isoStr || '').trim());
    if (parsed.status !== 'ok') return null;
    return parsed.value.dayIndex * 86400000;
  }

  // R130: Date.UTC() comparison against LAW_META.reviewDue (stays open past due date).
  function isLawReviewDue(meta = LAW_META, nowDate = new Date()) {
    const dueMs = parseIsoDateUtc(meta && meta.reviewDue);
    if (dueMs === null) return false;
    const d = nowDate instanceof Date ? nowDate : new Date(nowDate);
    if (Number.isNaN(d.getTime())) return false;
    const todayUtcMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return todayUtcMs > dueMs;
  }

  // Strict decimal parser accepting Austrian comma (19,4 / 1.200,50) and English dot (19.4 / 1,200.50),
  // delegating final grammar & range validation to CalculatorKit.parseStrictInputNumber.
  function normalizeDecimalToAtString(raw) {
    const cleaned = String(raw ?? '').replace(/[€km\u00A0\u202F\s]/gi, '').trim();
    if (!cleaned) return '';
    if (/[eE]|[－−+]/.test(cleaned)) return cleaned;
    const lastDot = cleaned.lastIndexOf('.');
    const lastComma = cleaned.lastIndexOf(',');
    // Reject mixed ambiguous separators that cannot be cleanly canonicalized
    if (lastDot !== -1 && lastComma !== -1) {
      if (lastComma > lastDot) {
        // Austrian/DE: 1.234,56 -> group '.' decimal ','
        return cleaned;
      }
      // EN: 1,234.56 -> convert to Austrian format preserving grouping positions for strict check
      const [whole, frac] = cleaned.split('.');
      if (cleaned.indexOf('.') !== lastDot) return cleaned;
      return whole.replaceAll(',', '.') + ',' + frac;
    }
    if (lastDot !== -1) {
      // Single dot (e.g. 19.4 or 1.2.3) -> convert only single decimal dot to comma
      if (cleaned.indexOf('.') !== lastDot) return cleaned;
      return cleaned.replace('.', ',');
    }
    return cleaned;
  }

  function parseDecimalStrict(raw, { digits = 2, minScaled = 0n, maxScaled = MAX_DISTANCE_SCALED, allowGrouping = false } = {}) {
    if (raw === undefined || raw === null) {
      return { status: 'missing', scaled: null, value: null, reason: 'empty' };
    }
    let candidate;
    if (typeof raw === 'number') {
      if (!Number.isFinite(raw)) {
        return { status: 'invalid', scaled: null, value: null, reason: 'non-finite' };
      }
      if (raw < 0) {
        return { status: 'invalid', scaled: null, value: null, reason: 'negative-not-allowed' };
      }
      const scale = 10 ** digits;
      const rounded = Math.round(raw * scale);
      if (Math.abs(raw * scale - rounded) > 1e-6) {
        return { status: 'invalid', scaled: null, value: null, reason: 'excess-precision' };
      }
      candidate = CK.formatMinorToDecimalString(BigInt(rounded), digits, ',');
    } else if (typeof raw === 'string') {
      candidate = normalizeDecimalToAtString(raw);
    } else {
      return { status: 'invalid', scaled: null, value: null, reason: 'not-string' };
    }
    const parsed = CK.parseStrictInputNumber(candidate, {
      digits,
      decimal: ',',
      group: '.',
      allowGrouping,
      signed: false,
      min: minScaled,
      max: maxScaled
    });
    if (parsed.status !== 'ok') {
      return { status: parsed.status, scaled: null, value: null, reason: parsed.reason };
    }
    return {
      status: 'ok',
      scaled: parsed.value,
      value: CK.toSafeIntegerOrThrow(parsed.value) / (10 ** digits),
      reason: null
    };
  }

  function parseDecimalNumber(raw) {
    const strict = parseDecimalStrict(raw, { digits: 2, minScaled: 0n, maxScaled: 9999999999n, allowGrouping: true });
    return strict.status === 'ok' ? strict.value : 0;
  }

  function parseEuroCentsStrict(raw) {
    const strict = parseDecimalStrict(raw, { digits: 2, minScaled: 0n, maxScaled: MAX_TICKET_CENTS, allowGrouping: true });
    return {
      status: strict.status,
      cents: strict.status === 'ok' ? CK.toSafeIntegerOrThrow(strict.scaled) : null,
      reason: strict.reason
    };
  }

  function parseEuroCents(raw) {
    const strict = parseEuroCentsStrict(raw);
    return strict.status === 'ok' ? strict.cents : 0;
  }

  // § 2 Pendlerverordnung: one-way distance rounded up to whole kilometers via BigInt CEIL.
  function roundCommuteKm(rawKm) {
    const cleanNum = Math.min(500, Math.max(0, Math.round(parseDecimalNumber(rawKm) * 100) / 100));
    const scaled = BigInt(Math.round(cleanNum * 100));
    if (scaled <= 0n) return { rawKm: 0, effectiveKm: 0, wasRoundedUp: false };
    const effBig = CK.divRoundBigInt(scaled, 100n, 'CEIL');
    const effectiveKm = CK.toSafeIntegerOrThrow(effBig);
    return {
      rawKm: cleanNum,
      effectiveKm,
      wasRoundedUp: effBig * 100n !== scaled
    };
  }

  // § 16 Abs. 1 Z 6 lit. e EStG: aliquot fraction by monthly commute days.
  function aliquotFraction(daysPerMonth) {
    const d = Math.max(0, Math.min(31, Math.round(Number(daysPerMonth) || 0)));
    const tiers = P2026.aliquotTiers;
    let num = 0;
    for (const row of tiers) {
      if (d >= Number(row.min) && d <= Number(row.max)) {
        num = Number(row.num);
        break;
      }
    }
    const tier = num === 3 ? 'full' : num === 2 ? 'twoThirds' : num === 1 ? 'oneThird' : 'none';
    return { num, den: 3, label: `${num}/3`, tier };
  }

  function findBracket(effectiveKm, mode) {
    const list = mode === 'gross' ? GROSSES_BRACKETS : KLEINES_BRACKETS;
    for (const b of list) {
      if (effectiveKm >= b.minKm && effectiveKm <= b.maxKm) return b;
    }
    return list[0];
  }

  function fractionFromNum(num) {
    const n = Number(num) || 0;
    const tier = n === 3 ? 'full' : n === 2 ? 'twoThirds' : n === 1 ? 'oneThird' : 'none';
    return { num: n, den: 3, label: `${n}/3`, tier };
  }

  function resolveEvaluationDate(input) {
    if (typeof input.evaluationDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.evaluationDate)) {
      return input.evaluationDate;
    }
    return Number(input.taxYear) === 2025 ? '2025-06-15' : '2026-06-15';
  }

  function normalizeDistanceForEngine(rawDistance) {
    if (rawDistance === undefined || rawDistance === null || rawDistance === '') {
      return '0,00';
    }
    if (typeof rawDistance === 'number') {
      if (!Number.isFinite(rawDistance) || rawDistance < 0) return '0,00';
      const clampedCenti = Math.min(50000, Math.round(rawDistance * 100));
      return CK.formatMinorToDecimalString(BigInt(clampedCenti), 2, ',');
    }
    const strict = parseDecimalStrict(rawDistance, { digits: 2, minScaled: 0n, maxScaled: 9999999999n, allowGrouping: true });
    if (strict.status !== 'ok') return '0,00';
    const clamped = strict.scaled > MAX_DISTANCE_SCALED ? MAX_DISTANCE_SCALED : strict.scaled;
    return CK.formatMinorToDecimalString(clamped, 2, ',');
  }

  function calculatePendler(input = {}) {
    const evaluationDate = resolveEvaluationDate(input);
    const taxYear = evaluationDate.startsWith('2025') ? 2025 : 2026;
    const mode = input.mode === 'gross' || input.publicTransitReasonable === false ? 'gross' : 'klein';
    const publicTransitReasonable = mode === 'klein';
    const distanceKmStr = input.strictRaw === true
      ? normalizeDecimalToAtString(input.distanceKm)
      : normalizeDistanceForEngine(input.distanceKm);
    const daysPerMonth = Math.max(0, Math.min(31, Math.round(Number(input.daysPerMonth ?? 11) || 0)));
    const activeMonths = Math.max(1, Math.min(12, Math.round(Number(input.activeMonths ?? 12) || 12)));
    const werkverkehr = Boolean(input.werkverkehr);
    const employerTicketCents = Math.max(0, Math.min(99999999, Math.round(Number(input.employerTicketCents ?? 0) || 0)));
    const marginalTaxPct = MARGINAL_TAX_RATES.includes(Number(input.marginalTaxPct))
      ? Number(input.marginalTaxPct)
      : 30;

    const evalRes = kitEngine.evaluate({
      distanceKm: distanceKmStr,
      publicTransitReasonable,
      daysPerMonth: String(daysPerMonth),
      activeMonths: String(activeMonths),
      werkverkehr,
      employerTicketCents: CK.formatMinorToDecimalString(BigInt(employerTicketCents), 2, ','),
      marginalTaxPct: String(marginalTaxPct)
    }, { evaluationDate });

    if (!evalRes.actionsAllowed || !evalRes.snapshot) {
      return {
        taxYear,
        mode,
        publicTransitReasonable,
        rawKm: null,
        effectiveKm: null,
        wasRoundedUp: false,
        daysPerMonth,
        activeMonths,
        fraction: fractionFromNum(0),
        bracketId: null,
        werkverkehr,
        employerTicketCents,
        marginalTaxPct,
        peRatePerKmCents: PENDLEREURO_RATE_CENTS[taxYear],
        entitled: false,
        actionsAllowed: false,
        errorField: evalRes.errorField,
        reason: evalRes.reason,
        statusCode: 'invalidInput',
        baseMonthlyPpCents: 0,
        baseAnnualPpCents: 0,
        grossAnnualPpCents: 0,
        offsetAppliedCents: 0,
        netAnnualPpCents: 0,
        netMonthlyPpCents: 0,
        pendlereuroBaseAnnualCents: 0,
        pendlereuroAnnualCents: 0,
        estimatedPpTaxSavingCents: 0,
        estimatedTotalTaxReliefCents: 0,
        snapshot: null
      };
    }

    const out = evalRes.snapshot.outputs;
    const rawKm = CK.toSafeIntegerOrThrow(out.rawKmScaled) / 100;
    const effectiveKm = CK.toSafeIntegerOrThrow(out.effectiveKm);
    const wasRoundedUp = Boolean(out.wasRoundedUp);
    const fraction = fractionFromNum(CK.toSafeIntegerOrThrow(out.aliquotNum));
    const entitled = Boolean(out.entitled);
    const netAnnualPpCents = CK.toSafeIntegerOrThrow(out.netAnnualPpCents);
    const offsetAppliedCents = CK.toSafeIntegerOrThrow(out.offsetAppliedCents);
    const eligibleByDistance = findBracket(effectiveKm, mode).monthlyCents > 0;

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
      publicTransitReasonable,
      rawKm,
      effectiveKm,
      wasRoundedUp,
      daysPerMonth,
      activeMonths,
      fraction,
      bracketId: String(out.bracketId),
      werkverkehr,
      employerTicketCents,
      marginalTaxPct,
      peRatePerKmCents: CK.toSafeIntegerOrThrow(out.peRatePerKmCents),
      entitled,
      actionsAllowed: true,
      errorField: null,
      reason: null,
      statusCode,
      baseMonthlyPpCents: CK.toSafeIntegerOrThrow(out.baseMonthlyPpCents),
      baseAnnualPpCents: CK.toSafeIntegerOrThrow(out.baseAnnualPpCents),
      grossAnnualPpCents: CK.toSafeIntegerOrThrow(out.grossAnnualPpCents),
      offsetAppliedCents,
      netAnnualPpCents,
      netMonthlyPpCents: CK.toSafeIntegerOrThrow(out.netMonthlyPpCents),
      pendlereuroBaseAnnualCents: CK.toSafeIntegerOrThrow(out.pendlereuroBaseAnnualCents),
      pendlereuroAnnualCents: CK.toSafeIntegerOrThrow(out.pendlereuroAnnualCents),
      estimatedPpTaxSavingCents: CK.toSafeIntegerOrThrow(out.estimatedPpTaxSavingCents),
      estimatedTotalTaxReliefCents: CK.toSafeIntegerOrThrow(out.estimatedTotalTaxReliefCents),
      snapshot: evalRes.snapshot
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

  // R190: Formula-injection safe CSV cell escaping + UTF-8 BOM via CalculatorKit.
  function csvCell(value) {
    return CK.formatCsvCell({ kind: 'text', value: String(value ?? '') });
  }

  function buildSummaryCsv(result, labels = {}) {
    const rows = [
      [
        { kind: 'text', value: labels.field || 'Parameter / Kennzahl' },
        { kind: 'text', value: labels.value || 'Wert' }
      ],
      [
        { kind: 'text', value: labels.taxYear || 'Veranlagungsjahr' },
        { kind: 'text', value: String(result.taxYear) }
      ],
      [
        { kind: 'text', value: labels.mode || 'Pauschale-Art' },
        { kind: 'text', value: result.mode === 'gross' ? (labels.modeGross || 'Großes Pendlerpauschale') : (labels.modeKlein || 'Kleines Pendlerpauschale') }
      ],
      [
        { kind: 'text', value: labels.distance || 'Einfache Wegstrecke (km)' },
        { kind: 'validated-number', minor: BigInt(result.effectiveKm ?? 0), digits: 0 }
      ],
      [
        { kind: 'text', value: labels.days || 'Pendlertage / Monat' },
        { kind: 'text', value: `${result.daysPerMonth} (${result.fraction.label})` }
      ],
      [
        { kind: 'text', value: labels.months || 'Anspruchsmonate / Jahr' },
        { kind: 'validated-number', minor: BigInt(result.activeMonths), digits: 0 }
      ],
      [
        { kind: 'text', value: labels.ppGross || 'Pendlerpauschale brutto / Jahr (EUR)' },
        { kind: 'validated-number', minor: BigInt(result.grossAnnualPpCents), digits: 2 }
      ],
      [
        { kind: 'text', value: labels.offset || 'Anrechnung Arbeitgeber-Öffi-Ticket (EUR)' },
        { kind: 'validated-number', minor: BigInt(result.offsetAppliedCents), digits: 2 }
      ],
      [
        { kind: 'text', value: labels.ppNet || 'Pendlerpauschale netto / Jahr (EUR)' },
        { kind: 'validated-number', minor: BigInt(result.netAnnualPpCents), digits: 2 }
      ],
      [
        { kind: 'text', value: labels.ppMonthly || 'Pendlerpauschale / Monat (EUR)' },
        { kind: 'validated-number', minor: BigInt(result.netMonthlyPpCents), digits: 2 }
      ],
      [
        { kind: 'text', value: labels.pendlereuro || 'Pendlereuro / Jahr (EUR)' },
        { kind: 'validated-number', minor: BigInt(result.pendlereuroAnnualCents), digits: 2 }
      ],
      [
        { kind: 'text', value: labels.marginalRate || 'Grenzsteuersatz (%)' },
        { kind: 'validated-number', minor: BigInt(result.marginalTaxPct), digits: 0 }
      ],
      [
        { kind: 'text', value: labels.taxRelief || 'Geschätzte Steuerentlastung / Jahr (EUR)' },
        { kind: 'validated-number', minor: BigInt(result.estimatedTotalTaxReliefCents), digits: 2 }
      ]
    ];
    return CK.serializeCsvWithBom(rows);
  }

  const api = {
    LAW_META,
    KLEINES_BRACKETS,
    GROSSES_BRACKETS,
    PENDLEREURO_RATE_CENTS,
    MARGINAL_TAX_RATES,
    ENGINE_VERSION: CK.ENGINE_VERSION,
    kitEngine,
    parseIsoDateUtc,
    isLawReviewDue,
    parseDecimalStrict,
    parseDecimalNumber,
    parseEuroCentsStrict,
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
