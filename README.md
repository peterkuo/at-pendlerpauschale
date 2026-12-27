# AT Pendlerpauschale Calc

An offline-first Austrian commuter tax allowance calculator (`data-region="AT"`) covering **Kleines Pendlerpauschale** (≥ 20 km, public transit reasonable) and **Großes Pendlerpauschale** (≥ 2 km, public transit unreasonable) under **§ 16 Abs. 1 Z 6 EStG**, plus **Pendlereuro** (**€2/km/yr** in 2025, **€6/km/yr** from 2026 under **§ 33 Abs. 5 Z 4 EStG**).

## Features

- **Statutory Distance Brackets & Rounding**: Automatically rounds one-way commute distance up to full kilometers per § 2 PendlerVO and highlights the active bracket (`2–20`, `> 20–40`, `> 40–60`, `> 60 km`).
- **Part-Time & Hybrid Pro-Rating**: Supports monthly commute frequency tiers (`≥ 11 days = 3/3`, `8–10 days = 2/3`, `4–7 days = 1/3`, `< 4 days = 0`) and qualifying months (`1–12`).
- **Optional Exceptions & Tax Estimate**: Collapsed section for marginal income tax bracket (`0%–55%`), employer transit pass / Klimaticket offset, and employer-provided *Werkverkehr*.
- **Print & Export**: Clean A4 print stylesheet (`@media print`), clipboard summary copy, and UTF-8 BOM formula-safe CSV export.
- **100% Local & Bilingual (`de` / `en`)**: Runs completely offline with zero data upload. Language selector and share tools sit inside the **?** Help dialog.

## Disclaimer

For indicative personal calculation only; not formal tax or legal advice. Only the official Austrian BMF Pendlerrechner (`pendlerrechner.bmf.gv.at`) is binding for payroll (Form L34) and FinanzOnline tax filing.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
