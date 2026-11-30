# Employee Recruitment

**AI screening and shortlisting of job applicants** *(working title)*

IS 201 Technology and Society, final group project.

This website is an ethics simulator. You choose how an organization deploys an AI screening tool (seven decisions), and the site shows the ethical consequences on seven indicators. It also shows who gains, who loses, which values are traded off, and exactly which rules produced each number.

It is **not** an AI screener, and it uses **no AI at runtime**. The model is fully rule-based and transparent: every score change comes from one written rule in `js/model.js`.

- Live site: https://team-sugbo.github.io/Employee-Recruitment/
- Group: Team Sugbo: Acedillo, Jesfrancis L.; Dagmang, Czarina Catherine A.; Coritico, Floriven P.; Ortelano, Robert Einstein Newton V.; Palapar, Ronson Rey A.

## File map

| File | What it does |
|---|---|
| `index.html` | Home: animated hero, group, video walkthrough, scenario overview, stakeholders |
| `simulator.html` | Simulator: decision inputs, chart (with hover preview) and score cards, ethical explanation, rule trace, presets |
| `model.html` | How the Model Works: every table is generated from `js/model.js` |
| `references.html` | APA 7 references (generated from `js/model.js`), declaration of AI use, contributions |
| `css/style.css` | All styles and CSS effects. Colours are tokens at the top (`:root`); the chart and the home-page animation read them too |
| `js/model.js` | **Single source of truth:** variables V1–V7, indicators I1–I7, rules, interactions X1–X6, presets, assumptions, limitations, sources |
| `js/engine.js` | `computeScores(decisions)`: scoring in four numbered steps, plus small lookup and text helpers |
| `js/simulator.js` | UI for `simulator.html`: input change → recompute → render every panel; URL hash for sharing |
| `js/model-page.js` | Builds the tables on `model.html` and the reference list on `references.html` from `js/model.js` |
| `js/hero.js` | The animated "AI screen" on the home page: dots drift slowly through a gate and ease into shortlisted or rejected. Decorative only: its numbers are for the picture, not the model |
| `js/site.js` | Small effects shared by every page: section headings scanned into view, and the current section marked in the "On this page" bar |
| `js/theme.js` | Light or dark mode. Loaded in each page's `<head>` so the colours are right before the page is drawn; follows the device setting until the visitor uses the switch in the header, then remembers that choice |
| `.tours/how-the-simulator-works.tour` | A step-by-step code walkthrough (open with the CodeTour extension in VS Code) |

Script order matters: each page loads `model.js`, then `engine.js`, then its page script, then `site.js` last. The home page loads only `hero.js` and `site.js`. `theme.js` is the exception: it loads in the `<head>` of every page.

Every effect respects the visitor's "reduce motion" setting: the hero becomes a still picture, headings and scores appear without animation.

## How the scoring works

Every rule has the same form:

> **IF** *decision = option* **THEN** *indicator* changes by *delta* **BECAUSE** *evidence or reasoning*

`computeScores(decisions)` in `js/engine.js` runs four steps every time a choice changes:

1. **STEP 1:** every indicator (I1–I7) starts at the baseline of **50** (scale 0–100; higher is always better).
2. **STEP 2:** for each chosen option, every main-effect rule for that option adds its delta (86 rules, each changing one indicator).
3. **STEP 3:** each interaction (X1–X6) whose conditions all match adds its extra delta(s). Each interaction uses a different pair of variables.
4. **STEP 4:** each total is clamped to 0–100. The function returns `{ scores, rawScores, trace, activeInteractions }`.

Example: the *Cost-cutting automation* preset gives Equity 50 − 15 (R1.1) − 8 (R2.9) − 5 (R3.1) − 6 (R4.1) − 8 (X1) = **8**.

There is deliberately **no overall "ethics score"**: the seven indicators sit side by side so the trade-offs stay visible. **All weights are hypothetical, set by group judgment from cited evidence**; the evidence decides the direction of each effect and a fixed scale (Minor ±2–3, Moderate ±4–6, Strong ±8–10, Major ±12–15) decides its size. The model is not empirically calibrated. See `model.html` for every rule, its evidence, its weight rationale and its assumption.

The "Who gains / Who loses / Values traded off" panel is assembled from the rules that fired (their `because` text, the indicator's stakeholder and the indicator's value word). It is template text, not generated text.

## Changing the model

Edit only `js/model.js`. The simulator, the How the Model Works page and the references update automatically.

- To change a weight, edit the rule's `then.delta` and update its `weightRationale`.
- To add a rule, copy an existing rule object, give it a new `id` (e.g. `R2.15`), and add a one-line comment above it.
- Text in `model.js` is inserted into the pages as HTML (so `<em>` works in references). Only put your own trusted text there.
- When you have confirmed a source marked `[VERIFY]`, clear its `verify` field (`verify: ''`).

## Run it locally

The site is plain HTML, CSS and JavaScript with no build step.

```bash
# from the project folder
python -m http.server 8000
# then open http://localhost:8000/
```

Opening `index.html` directly also works. Chart.js and the fonts (Archivo and Public Sans) load from CDNs, so you need an internet connection for the chart and fonts; without it, the simulator shows the scores as cards and a text note instead of the chart.

## Publish on GitHub Pages

1. Push this folder to a **public** GitHub repository.
2. In the repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute the site is live at `https://<user>.github.io/<repo>/`.

All paths in the site are relative, so it works under the `/<repo>/` sub-path.

## Before submitting: placeholders to fill in

- The final title, if the group changes the working title "Employee Recruitment": the header link and `<title>` on all four pages, the home page heading and subtitle, and this README
- `[YOUTUBE_VIDEO_ID]` in `index.html` (the part after `watch?v=` in the YouTube link)
- `[TO BE COMPLETED BY GROUP]` in the AI-use declaration and `[ROLE]` / `[SPECIFIC CONTRIBUTIONS]` in `references.html`
- Every `[VERIFY]` note on `references.html` (open each source and confirm the flagged detail)

## Requirements checklist

| Requirement | Where |
|---|---|
| ≥ 5 decision variables, each with ≥ 2 options | 7 variables × 3 options (`model.html#variables`) |
| ≥ 5 indicators incl. equity, governance, sustainability | 7 indicators; I1 Equity, I2 Accountability & Contestability, I3 Environmental Footprint |
| ≥ 4 interactions on different variable pairs, with justifications | 6 interactions X1–X6 (`model.html#interactions`) |
| Live ethical explanations | `simulator.html`, "Ethical explanation" |
| Rule trace | `simulator.html`, "Why these numbers?" |
| Assumptions and limitations | `model.html#assumptions` |
| References linked to rules | `references.html#references` |
| Declaration of AI use, contributions table | `references.html#ai-use`, `#contributions` |
| Embedded video | `index.html`, "Video walkthrough" |
