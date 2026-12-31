'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "at-pendlerpauschale",
  "revision": "2.0.0",
  "mode": "production",
  "templates": [
    "A",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "AT",
    "jurisdiction": "AT-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "BMF Österreich (§ 16 Abs. 1 Z 6 & § 33 Abs. 5 Z 4 EStG)",
    "officialUrl": "https://www.bmf.gv.at/themen/steuern/arbeitnehmerinnenveranlagung/pendlerpauschale-und-pendlereuro.html",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Vienna",
    "sources": [
      "BMF Österreich — Pendlerpauschale und Pendlereuro (§ 16 Abs. 1 Z 6 & § 33 Abs. 5 Z 4 EStG 1988, Budgetbegleitgesetz 2025 Pendlereuro 6 €/km ab 2026)",
      "Arbeiterkammer Österreich — Pendlerpauschale & Pendlereuro 2026 (Zumutbarkeit öffentlicher Verkehrsmittel & Entfernungsklassen)",
      "Pendlerverordnung (PendlerVO) § 2 — Wegzeitermittlung und Rundung angefangener Kilometer"
    ],
    "exclusions": [
      "Verbindliche Einstufung (Zumutbarkeit & Wegstrecke) erfolgt ausschließlich über den amtlichen BMF-Pendlerrechner (pendlerrechner.bmf.gv.at).",
      "Kein Dienstwagen-Sachbezug oder Werkverkehr-Kostenersatz im Detailmodell."
    ],
    "assumptions": [
      "Einfache Wegstrecke zwischen Wohnung und Arbeitsstätte wird für die Wegzeit-/Stufenprüfung auf volle Kilometer aufgerundet (§ 2 PendlerVO).",
      "Arbeitgeber-Öffi-Ticket (§ 26 Z 5 lit. b EStG) mindert ausschließlich das Pendlerpauschale; der Pendlereuro bleibt unberührt."
    ]
  },
  "ruleSets": [
    {
      "id": "at-pendler-2025",
      "from": "2025-01-01",
      "toExclusive": "2026-01-01",
      "paramsRef": "at2025"
    },
    {
      "id": "at-pendler-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "at2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ",",
    "group": ".",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "distanceKm",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "50000",
      "default": "34,00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "publicTransitReasonable",
      "type": "boolean",
      "default": true,
      "privacy": "public",
      "required": true
    },
    {
      "id": "daysPerMonth",
      "type": "integer",
      "min": "0",
      "max": "31",
      "default": "11",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "activeMonths",
      "type": "integer",
      "min": "1",
      "max": "12",
      "default": "12",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "werkverkehr",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "employerTicketCents",
      "type": "money",
      "min": "0",
      "max": "99999999",
      "default": "0",
      "emptyValue": "0",
      "allowGrouping": true,
      "privacy": "private",
      "required": false
    },
    {
      "id": "marginalTaxPct",
      "type": "enum",
      "options": [
        "0",
        "20",
        "30",
        "40",
        "48",
        "50",
        "55"
      ],
      "default": "30",
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "klein",
      "kind": "synthetic",
      "values": {
        "distanceKm": "34,00",
        "publicTransitReasonable": true,
        "daysPerMonth": "11",
        "activeMonths": "12",
        "werkverkehr": false,
        "employerTicketCents": "0",
        "marginalTaxPct": "30"
      }
    },
    {
      "id": "gross",
      "kind": "synthetic",
      "values": {
        "distanceKm": "28,00",
        "publicTransitReasonable": false,
        "daysPerMonth": "11",
        "activeMonths": "12",
        "werkverkehr": false,
        "employerTicketCents": "0",
        "marginalTaxPct": "30"
      }
    },
    {
      "id": "part",
      "kind": "synthetic",
      "values": {
        "distanceKm": "52,00",
        "publicTransitReasonable": true,
        "daysPerMonth": "8",
        "activeMonths": "12",
        "werkverkehr": false,
        "employerTicketCents": "0",
        "marginalTaxPct": "30"
      }
    }
  ],
  "params": {
    "at2025": {
      "peRatePerKmCents": "200",
      "maxDistanceScaled": "50000",
      "kleinesBrackets": [
        {
          "min": "0",
          "max": "19",
          "monthlyCents": "0",
          "bracketId": "under20"
        },
        {
          "min": "20",
          "max": "40",
          "monthlyCents": "5800",
          "bracketId": "k20_40"
        },
        {
          "min": "41",
          "max": "60",
          "monthlyCents": "11300",
          "bracketId": "k41_60"
        },
        {
          "min": "61",
          "max": null,
          "monthlyCents": "16800",
          "bracketId": "k60plus"
        }
      ],
      "grossesBrackets": [
        {
          "min": "0",
          "max": "1",
          "monthlyCents": "0",
          "bracketId": "under2"
        },
        {
          "min": "2",
          "max": "20",
          "monthlyCents": "3100",
          "bracketId": "g2_20"
        },
        {
          "min": "21",
          "max": "40",
          "monthlyCents": "12300",
          "bracketId": "g21_40"
        },
        {
          "min": "41",
          "max": "60",
          "monthlyCents": "21400",
          "bracketId": "g41_60"
        },
        {
          "min": "61",
          "max": null,
          "monthlyCents": "30600",
          "bracketId": "g60plus"
        }
      ],
      "aliquotTiers": [
        {
          "min": "0",
          "max": "3",
          "num": "0"
        },
        {
          "min": "4",
          "max": "7",
          "num": "1"
        },
        {
          "min": "8",
          "max": "10",
          "num": "2"
        },
        {
          "min": "11",
          "max": "31",
          "num": "3"
        }
      ],
      "taxRateMap": {
        "0": {
          "pct": "0"
        },
        "20": {
          "pct": "20"
        },
        "30": {
          "pct": "30"
        },
        "40": {
          "pct": "40"
        },
        "48": {
          "pct": "48"
        },
        "50": {
          "pct": "50"
        },
        "55": {
          "pct": "55"
        }
      }
    },
    "at2026": {
      "peRatePerKmCents": "600",
      "maxDistanceScaled": "50000",
      "kleinesBrackets": [
        {
          "min": "0",
          "max": "19",
          "monthlyCents": "0",
          "bracketId": "under20"
        },
        {
          "min": "20",
          "max": "40",
          "monthlyCents": "5800",
          "bracketId": "k20_40"
        },
        {
          "min": "41",
          "max": "60",
          "monthlyCents": "11300",
          "bracketId": "k41_60"
        },
        {
          "min": "61",
          "max": null,
          "monthlyCents": "16800",
          "bracketId": "k60plus"
        }
      ],
      "grossesBrackets": [
        {
          "min": "0",
          "max": "1",
          "monthlyCents": "0",
          "bracketId": "under2"
        },
        {
          "min": "2",
          "max": "20",
          "monthlyCents": "3100",
          "bracketId": "g2_20"
        },
        {
          "min": "21",
          "max": "40",
          "monthlyCents": "12300",
          "bracketId": "g21_40"
        },
        {
          "min": "41",
          "max": "60",
          "monthlyCents": "21400",
          "bracketId": "g41_60"
        },
        {
          "min": "61",
          "max": null,
          "monthlyCents": "30600",
          "bracketId": "g60plus"
        }
      ],
      "aliquotTiers": [
        {
          "min": "0",
          "max": "3",
          "num": "0"
        },
        {
          "min": "4",
          "max": "7",
          "num": "1"
        },
        {
          "min": "8",
          "max": "10",
          "num": "2"
        },
        {
          "min": "11",
          "max": "31",
          "num": "3"
        }
      ],
      "taxRateMap": {
        "0": {
          "pct": "0"
        },
        "20": {
          "pct": "20"
        },
        "30": {
          "pct": "30"
        },
        "40": {
          "pct": "40"
        },
        "48": {
          "pct": "48"
        },
        "50": {
          "pct": "50"
        },
        "55": {
          "pct": "55"
        }
      }
    }
  },
  "nodes": [
    {
      "id": "checkedDistanceScaled",
      "op": "round.clamp",
      "args": [
        "$in.distanceKm"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxDistanceScaled"
    },
    {
      "id": "effectiveKm",
      "op": "math.divRound",
      "args": [
        "$n.checkedDistanceScaled",
        {
          "int": "100"
        }
      ],
      "rounding": "CEIL"
    },
    {
      "id": "effectiveKmTimes100",
      "op": "math.mul",
      "args": [
        "$n.effectiveKm",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "wasRoundedUp",
      "op": "logic.ne",
      "args": [
        "$n.effectiveKmTimes100",
        "$n.checkedDistanceScaled"
      ]
    },
    {
      "id": "kleinesMonthlyRaw",
      "op": "lookup.range",
      "args": [
        "$p.kleinesBrackets",
        "$n.effectiveKm"
      ],
      "field": "monthlyCents"
    },
    {
      "id": "grossesMonthlyRaw",
      "op": "lookup.range",
      "args": [
        "$p.grossesBrackets",
        "$n.effectiveKm"
      ],
      "field": "monthlyCents"
    },
    {
      "id": "kleinesBracketId",
      "op": "lookup.range",
      "args": [
        "$p.kleinesBrackets",
        "$n.effectiveKm"
      ],
      "field": "bracketId"
    },
    {
      "id": "grossesBracketId",
      "op": "lookup.range",
      "args": [
        "$p.grossesBrackets",
        "$n.effectiveKm"
      ],
      "field": "bracketId"
    },
    {
      "id": "rawMonthlyPpSel",
      "op": "logic.if",
      "args": [
        "$in.publicTransitReasonable",
        "$n.kleinesMonthlyRaw",
        "$n.grossesMonthlyRaw"
      ]
    },
    {
      "id": "rawMonthlyPpCents",
      "op": "math.add",
      "args": [
        "$n.rawMonthlyPpSel",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "bracketId",
      "op": "logic.if",
      "args": [
        "$in.publicTransitReasonable",
        "$n.kleinesBracketId",
        "$n.grossesBracketId"
      ]
    },
    {
      "id": "eligibleByDistance",
      "op": "logic.gt",
      "args": [
        "$n.rawMonthlyPpCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "aliquotNumRaw",
      "op": "lookup.range",
      "args": [
        "$p.aliquotTiers",
        "$in.daysPerMonth"
      ],
      "field": "num"
    },
    {
      "id": "aliquotNum",
      "op": "math.add",
      "args": [
        "$n.aliquotNumRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "eligibleByDays",
      "op": "logic.gt",
      "args": [
        "$n.aliquotNum",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "notWerkverkehr",
      "op": "logic.not",
      "args": [
        "$in.werkverkehr"
      ]
    },
    {
      "id": "entitled",
      "op": "logic.and",
      "args": [
        "$n.notWerkverkehr",
        "$n.eligibleByDistance",
        "$n.eligibleByDays"
      ]
    },
    {
      "id": "baseMonthlyPpCents",
      "op": "logic.if",
      "args": [
        "$n.entitled",
        "$n.rawMonthlyPpCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "baseAnnualPpCents",
      "op": "math.mul",
      "args": [
        "$n.baseMonthlyPpCents",
        "$in.activeMonths"
      ]
    },
    {
      "id": "grossAnnualPpCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.baseAnnualPpCents",
        "$n.aliquotNum",
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "offsetRawCents",
      "op": "math.min",
      "args": [
        "$n.grossAnnualPpCents",
        "$in.employerTicketCents"
      ]
    },
    {
      "id": "offsetAppliedCents",
      "op": "logic.if",
      "args": [
        "$n.entitled",
        "$n.offsetRawCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "netAnnualPpCents",
      "op": "math.sub",
      "args": [
        "$n.grossAnnualPpCents",
        "$n.offsetAppliedCents"
      ]
    },
    {
      "id": "netMonthlyPpCents",
      "op": "math.divRound",
      "args": [
        "$n.netAnnualPpCents",
        "$in.activeMonths"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "peRatePerKmCents",
      "op": "math.add",
      "args": [
        "$p.peRatePerKmCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "peBaseAnnualRawCents",
      "op": "math.mul",
      "args": [
        "$n.effectiveKm",
        "$n.peRatePerKmCents"
      ]
    },
    {
      "id": "pendlereuroBaseAnnualCents",
      "op": "logic.if",
      "args": [
        "$n.entitled",
        "$n.peBaseAnnualRawCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "peFactorNum",
      "op": "math.mul",
      "args": [
        "$in.activeMonths",
        "$n.aliquotNum"
      ]
    },
    {
      "id": "pendlereuroAnnualCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.pendlereuroBaseAnnualCents",
        "$n.peFactorNum",
        {
          "int": "36"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "marginalTaxPctRaw",
      "op": "lookup.exact",
      "args": [
        "$p.taxRateMap",
        "$in.marginalTaxPct"
      ],
      "field": "pct"
    },
    {
      "id": "marginalTaxPct",
      "op": "math.add",
      "args": [
        "$n.marginalTaxPctRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "estimatedPpTaxSavingCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.netAnnualPpCents",
        "$n.marginalTaxPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "estimatedTotalTaxReliefCents",
      "op": "math.add",
      "args": [
        "$n.estimatedPpTaxSavingCents",
        "$n.pendlereuroAnnualCents"
      ]
    },
    {
      "id": "ppAnnualEur",
      "op": "math.divRound",
      "args": [
        "$n.netAnnualPpCents",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "pendlereuroAnnualEur",
      "op": "math.divRound",
      "args": [
        "$n.pendlereuroAnnualCents",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    }
  ],
  "outputs": [
    {
      "id": "rawKmScaled",
      "ref": "$n.checkedDistanceScaled",
      "type": "decimal",
      "scale": 2,
      "unit": "km"
    },
    {
      "id": "effectiveKm",
      "ref": "$n.effectiveKm",
      "type": "integer",
      "unit": "km"
    },
    {
      "id": "wasRoundedUp",
      "ref": "$n.wasRoundedUp",
      "type": "boolean"
    },
    {
      "id": "aliquotNum",
      "ref": "$n.aliquotNum",
      "type": "integer"
    },
    {
      "id": "bracketId",
      "ref": "$n.bracketId",
      "type": "text"
    },
    {
      "id": "entitled",
      "ref": "$n.entitled",
      "type": "boolean"
    },
    {
      "id": "peRatePerKmCents",
      "ref": "$n.peRatePerKmCents",
      "type": "money"
    },
    {
      "id": "baseMonthlyPpCents",
      "ref": "$n.baseMonthlyPpCents",
      "type": "money"
    },
    {
      "id": "baseAnnualPpCents",
      "ref": "$n.baseAnnualPpCents",
      "type": "money"
    },
    {
      "id": "grossAnnualPpCents",
      "ref": "$n.grossAnnualPpCents",
      "type": "money"
    },
    {
      "id": "offsetAppliedCents",
      "ref": "$n.offsetAppliedCents",
      "type": "money"
    },
    {
      "id": "netAnnualPpCents",
      "ref": "$n.netAnnualPpCents",
      "type": "money"
    },
    {
      "id": "netMonthlyPpCents",
      "ref": "$n.netMonthlyPpCents",
      "type": "money"
    },
    {
      "id": "pendlereuroBaseAnnualCents",
      "ref": "$n.pendlereuroBaseAnnualCents",
      "type": "money"
    },
    {
      "id": "pendlereuroAnnualCents",
      "ref": "$n.pendlereuroAnnualCents",
      "type": "money"
    },
    {
      "id": "marginalTaxPct",
      "ref": "$n.marginalTaxPct",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "estimatedPpTaxSavingCents",
      "ref": "$n.estimatedPpTaxSavingCents",
      "type": "money"
    },
    {
      "id": "estimatedTotalTaxReliefCents",
      "ref": "$n.estimatedTotalTaxReliefCents",
      "type": "money"
    },
    {
      "id": "ppAnnual",
      "ref": "$n.ppAnnualEur",
      "type": "integer",
      "unit": "EUR"
    },
    {
      "id": "pendlereuroAnnual",
      "ref": "$n.pendlereuroAnnualEur",
      "type": "integer",
      "unit": "EUR"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "netAnnualPpCents",
          "pendlereuroAnnualCents",
          "estimatedTotalTaxReliefCents"
        ]
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "AT-PP-SPEC-01-KLEINES-15KM",
      "AT-PP-SPEC-02-KLEINES-30KM",
      "AT-PP-SPEC-03-KLEINES-65KM",
      "AT-PP-SPEC-04-GROSSES-10KM",
      "AT-PP-SPEC-05-GROSSES-70KM",
      "AT-PP-BOUNDARY-20KM-KLEIN-2026",
      "AT-PP-BOUNDARY-20KM-GROSS-2026",
      "AT-PP-BOUNDARY-20P1-GROSS-2025",
      "AT-PP-BOUNDARY-19P4-KLEIN-2026",
      "AT-PP-BOUNDARY-40KM-KLEIN-2026",
      "AT-PP-BOUNDARY-40P01-KLEIN-2026",
      "AT-PP-BOUNDARY-60KM-GROSS-2026",
      "AT-PP-BOUNDARY-60P01-GROSS-2026",
      "AT-PP-ALIQUOT-2THIRDS-65KM",
      "AT-PP-ALIQUOT-1THIRD-45KM-OFFSET",
      "AT-PP-OFFSET-FULL-34KM",
      "AT-PP-WERKVERKEHR-34KM"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
