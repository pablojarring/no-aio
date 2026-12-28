<p align="center">
  <img src="branding/icon.svg" width="96" alt="No AIO" />
</p>

<h1 align="center">No AIO</h1>
<p align="center"><b>Google search, minus the AI summary.</b><br/>Google, sin el resumen de IA.</p>

<p align="center">
  <a href="https://github.com/pablojarring/no-aio/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/pablojarring/no-aio/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-8B5CF6"></a>
  <img alt="Manifest V3" src="https://img.shields.io/badge/manifest-v3-0F172A">
  <img alt="No tracking" src="https://img.shields.io/badge/tracking-none-F43F5E">
</p>

<p align="center"><img src="store/assets/screenshot-2-en.png" width="760" alt="Before and after" /></p>

Open-source Chrome extension that removes Google's **AI Overview** (*Visión general creada por IA*) and, optionally, the **AI Mode** tab from Google Search. Google offers no setting to turn AI Overviews off; this is that switch.

> 🇪🇸 Extensión open source que quita el resumen de IA de Google. Google no tiene una opción para desactivarlo, así que No AIO es ese interruptor. [Ver sección en español ↓](#español)

## Why

Google offers no setting to turn AI Overviews off, and the research on them is now hard to ignore:

- **Fewer clicks to the open web:** Pew's browsing panel found people clicked a result on 8% of searches with an AI summary vs. 15% without one ([Pew, 2025](https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/)). A randomised field experiment estimates AI Overviews cause 39.8% fewer organic clicks ([Agarwal & Sen, 2026, working paper](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6513059)).
- **Claims their own sources don't back:** 11% of AI Overview claims weren't supported by the page they cited ([Xu et al., IMC 2026](https://arxiv.org/abs/2605.14021)).
- **Weakest where it matters most:** on 3,611 health questions, AI Overviews scored 54.2% on physician accuracy rubrics ([Agnoli et al., 2026, preprint](https://arxiv.org/abs/2610.39339)).

No AIO doesn't decide for you that AI summaries are bad. It gives you back the choice.

## Modes

| Mode | What it does | Trade-off |
|---|---|---|
| **Hide** (default) | Loads the normal "All" results and hides the AI block as it streams in | Keeps images, videos, "People also ask", side panel |
| **Web (udm=14)** | Opens every search in Google's own Web filter, so no AI summary is generated | Most robust, but plain links only. Off by default |

## Install

- **Chrome Web Store:** [Add to Chrome](https://chromewebstore.google.com/detail/kpjhhjiilfbfcceniodmogmjilefeeai)
- **From source:** `git clone`, then go to `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select the folder.

## How it works

- `src/detector.js` finds headings whose exact text is an AI Overview title (10 languages, `AIO_LABELS`). It then climbs to the highest ancestor that does **not** contain the organic results (`#rso`, `#center_col`, `#rhs`). No reliance on Google's obfuscated class names.
- `src/content.js` runs at `document_start` with a `MutationObserver`, because the AI block streams in after the first paint.
- `rules/udm14.json` is a `declarativeNetRequest` ruleset. It adds `udm=14` only to searches without an existing filter, and the service worker enables it only in Web mode.
- `domains.txt` holds Google's 187 official domains ([source](https://www.google.com/supported_domains)), from which `manifest.json` is generated.

## Privacy

No data collected, no network requests, no remote code. See [PRIVACY.md](PRIVACY.md).

## Contributing

AI Overview titles in new languages and popup translations are the most useful contributions. See [CONTRIBUTING.md](CONTRIBUTING.md).

```bash
npm install && npm test
```

## Español

**Modos:** *Ocultar* deja la búsqueda normal y esconde solo el bloque de IA. *Web (udm=14)* abre siempre el filtro Web de Google, así que el resumen ni se genera.

**Si el resumen vuelve a aparecer:** Google cambió el título o el DOM. Abre un issue con la plantilla "El resumen de IA sigue apareciendo", o agrega el título exacto a `AIO_LABELS` en `src/detector.js` y manda un PR.

**Privacidad:** no recolecta nada. Ver [PRIVACY.md](PRIVACY.md).

---

Made by **Oniria** · MIT License · Not affiliated with or endorsed by Google. "Google" is a trademark of Google LLC.
