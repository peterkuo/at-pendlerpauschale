# LAW-SPEC: Austria 2026 Pendlerpauschale & Pendlereuro (€6/km) (`at-pendlerpauschale`)

## 1. Metadata & Effective Window
- **App Slug**: `at-pendlerpauschale`
- **Jurisdiction**: Austria (AT — Bundesministerium für Finanzen / BMF)
- **Statute / Scheme**: EStG § 16 Abs. 1 Z 6 & § 33 Abs. 5 Z 4 — Kleines (€696 / €1,356 / €2,016) & Großes (€372 / €1,476 / €2,568 / €3,672) Pendlerpauschale Plus 2026 Tripled Pendlereuro (€6/km Direct Tax Credit)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: EUR (€); exact statutory integer/2-decimal annual amounts (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Bundesministerium für Finanzen (BMF Österreich) | Pendlerpauschale und Pendlereuro (Kleines & Großes Pendlerpauschale Jahressätze & €6/km Pendlereuro) | https://www.bmf.gv.at/themen/steuern/arbeitnehmerinnenveranlagung/pendlerfoerderung-das-pendlerpauschale/allgemeines-zum-pendlerpauschale.html |
| S2 | Arbeiterkammer Österreich | Pendlerpauschale & Pendlereuro 2026 (Zumutbarkeit öffentlicher Verkehrsmittel & Entfernungsklassen) | https://www.arbeiterkammer.at/beratung/steuerundrecht/pendler/Pendlerpauschale.html |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `publicTransitReasonable` | boolean | `true` \| `false` | `true` | `true` = Kleines Pendlerpauschale (`>= 20 km`); `false` = Großes Pendlerpauschale (`>= 2 km`). |
| `oneWayKm` | number | `>= 0` | `30` | One-way commuting distance between residence and workplace in km (full entitlement requires >= 11 commute days/month). |

### 3.2 Core Statutory Constants (2026 BMF, S1, S2)
1. **Kleines Pendlerpauschale** (`publicTransitReasonable == true`, tax-base deduction):
   - `< 20 km`: `€0` | `20–40 km`: **`€696/yr`** | `>40–60 km`: **`€1,356/yr`** | `>60 km`: **`€2,016/yr`**.
2. **Großes Pendlerpauschale** (`publicTransitReasonable == false`, tax-base deduction):
   - `< 2 km`: `€0` | `2–20 km`: **`€372/yr`** | `>20–40 km`: **`€1,476/yr`** | `>40–60 km`: **`€2,568/yr`** | `>60 km`: **`€3,672/yr`**.
3. **Pendlereuro (2026 Direct Tax Credit)**: **`€6.00 × oneWayKm`** per year whenever Pendlerpauschale > `€0` (tripled from `€2/km` to `€6/km`).

### 3.3 Exact Calculation Algorithm
```text
if publicTransitReasonable:
  ppAnnual = (oneWayKm > 60) ? 2016 : (oneWayKm > 40) ? 1356 : (oneWayKm >= 20) ? 696 : 0
else:
  ppAnnual = (oneWayKm > 60) ? 3672 : (oneWayKm > 40) ? 2568 : (oneWayKm > 20) ? 1476 : (oneWayKm >= 2) ? 372 : 0
pendlereuroAnnual = (ppAnnual > 0) ? round2(oneWayKm * 6) : 0
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Kleines, 15 km < 20 km -> Pendlerpauschale €0, Pendlereuro €0)**: `publicTransitReasonable=true, oneWayKm=15, ppAnnual=0, pendlereuroAnnual=0` (S1).
2. **Case 2 (Kleines, 30 km -> €696/yr deduction + €180 Pendlereuro direct credit)**: `publicTransitReasonable=true, oneWayKm=30, ppAnnual=696, pendlereuroAnnual=180` (S1).
3. **Case 3 (Kleines, 65 km -> €2,016/yr deduction + €390 Pendlereuro)**: `publicTransitReasonable=true, oneWayKm=65, ppAnnual=2016, pendlereuroAnnual=390` (S1).
4. **Case 4 (Großes, 10 km -> €372/yr deduction + €60 Pendlereuro)**: `publicTransitReasonable=false, oneWayKm=10, ppAnnual=372, pendlereuroAnnual=60` (S1).
5. **Case 5 (Großes, 70 km -> €3,672/yr deduction + €420 Pendlereuro)**: `publicTransitReasonable=false, oneWayKm=70, ppAnnual=3672, pendlereuroAnnual=420` (S1, S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Austria 2026 Pendlerpauschale (Kleines €696-€2,016 / Großes €372-€3,672) and tripled €6/km Pendlereuro across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | R0 read-only runtime audit confirmed MATCH across all 5 spot checks (calc.js and app.js default to 2026 brackets and €6/km Pendlereuro); upgraded to R0-VERIFIED. | S1, S2 |
| 2027-01-01 | batch-a1-at-pendlerpauschale | `verified-enacted-in-force` | Editorial fix in § 3.3 pseudocode (`> 60` / `> 40` matching § 3.2 & BMF S1) during A-track calculator-kit migration; runtime preserves stricter `reviewDue: 2027-01-01` per migration SOP (never delayed). | S1, S2 |
