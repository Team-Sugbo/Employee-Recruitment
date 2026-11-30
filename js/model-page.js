// model-page.js: fills model.html (tables, worked example) and references.html (APA list) FROM model.js,
// so the documentation can never drift from the logic. Uses MODEL (model.js) plus computeScores and helpers (engine.js).

// renderModelPage(): fills every container that exists on the current page (each page has only some of them)
function renderModelPage() {
  fill('model-counts', countsHtml());
  fill('variables-table', variablesTableHtml());
  fill('indicators-table', indicatorsTableHtml());
  fill('worked-example', workedExampleHtml());
  fill('weight-scale', weightScaleHtml());
  fill('rules-overview', overviewTableHtml());
  fill('rules-tables', rulesTablesHtml());
  fill('interactions-table', interactionsTableHtml());
  fill('assumptions-list', listItemsHtml(MODEL.assumptions));
  fill('limitations-list', listItemsHtml(MODEL.limitations));
  fill('references-list', referencesHtml());
  makeTablesKeyboardScrollable();
  scrollToHashTarget();
  window.addEventListener('hashchange', scrollToHashTarget);  // in-page links, e.g. from the worked example
}

// makeTablesKeyboardScrollable(): wide tables scroll sideways on phones, so let keyboard users focus them
// (a focused region can be scrolled with the arrow keys; the caption becomes its accessible name)
function makeTablesKeyboardScrollable() {
  for (const wrap of document.querySelectorAll('.table-wrap')) {
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', wrap.querySelector('caption').textContent);
  }
}

// fill(id, html): puts html into the element with that id, if the element is on this page
function fill(id, html) {
  const element = document.getElementById(id);
  if (element) {
    element.innerHTML = html;
  }
}

// scrollToHashTarget(): links like model.html#rule-R1.1 point at rows created above, so open their table and scroll there
function scrollToHashTarget() {
  if (!window.location.hash) return;
  const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
  if (target) {
    const closedTable = target.closest('details');
    if (closedTable) {
      closedTable.classList.add('is-instant');  // open at once, without the slide, so the scroll lands on the row
      closedTable.open = true;
    }
    // Highlight the linked row or reference for a moment (the fade is in css/style.css)
    for (const old of document.querySelectorAll('.is-target')) {
      old.classList.remove('is-target');
    }
    target.classList.add('is-target');
    target.scrollIntoView();
  }
}

// ---------- Overview ----------

// countsHtml() → one sentence counting what the model contains
function countsHtml() {
  let optionCount = 0;
  for (const variable of MODEL.variables) {
    optionCount += variable.options.length;
  }
  return `The model has <strong>${MODEL.variables.length} decision variables</strong> with ${optionCount} options,
    <strong>${MODEL.indicators.length} consequence indicators</strong>,
    <strong>${MODEL.rules.length} main-effect rules</strong> and
    <strong>${MODEL.interactions.length} interactions</strong>.`;
}

// ---------- Variables and indicators ----------

// variablesTableHtml() → table of V1–V7 and their options
function variablesTableHtml() {
  let rows = '';
  for (const variable of MODEL.variables) {
    const options = variable.options.map(function (option) {
      return `<li><strong>${option.label}</strong>: ${option.description}</li>`;
    }).join('');
    rows += `<tr>
        <td><strong>${variable.id}</strong></td>
        <td><strong>${variable.name}</strong><br>${variable.question}</td>
        <td><ul>${options}</ul></td>
      </tr>`;
  }
  return `<div class="table-wrap"><table>
      <caption>Decision variables (V1–V7) and their options</caption>
      <thead><tr><th scope="col">ID</th><th scope="col">Decision</th><th scope="col">Options</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
}

// indicatorsTableHtml() → table of I1–I7 with what they measure and how to read each band
function indicatorsTableHtml() {
  let rows = '';
  for (const indicator of MODEL.indicators) {
    // One line per band, e.g. "Concern (0–34): …"
    const bands = MODEL.bands.map(function (band) {
      return `<li><strong>${band.label} (${band.min}–${band.max})</strong>: ${indicator.interpret[band.key]}</li>`;
    }).join('');
    rows += `<tr>
        <td><strong>${indicator.id}</strong></td>
        <td><strong>${indicator.name}</strong><br><span class="tag">${MODEL.courseConcepts[indicator.courseArea]}</span></td>
        <td>${indicator.measures}<br><strong>${indicator.higherMeans}</strong></td>
        <td><ul>${bands}</ul></td>
        <td>${indicator.stakeholder}</td>
      </tr>`;
  }
  return `<div class="table-wrap"><table class="rules-table">
      <caption>Consequence indicators (I1–I7): every one starts at ${MODEL.baseline}, and higher is always better</caption>
      <thead><tr>
        <th scope="col">ID</th><th scope="col">Indicator and course area</th><th scope="col">What it measures</th>
        <th scope="col">How to read the score</th><th scope="col">Who is mainly affected</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
}

// ---------- Worked example (computed live by engine.js, so it always matches) ----------

// workedExampleHtml() → step-by-step calculation of I1 Equity for the first preset, plus a clamping example
function workedExampleHtml() {
  const preset = MODEL.presets[0];
  const indicator = findIndicator('I1');
  const result = computeScores(preset.decisions);

  // The choices that make up the preset
  const choices = MODEL.variables.map(function (variable) {
    return `<li>${variable.id} ${variable.name}: <strong>${findOption(variable.id, preset.decisions[variable.id]).label}</strong></li>`;
  }).join('');

  // One table row per step, keeping a running total
  let running = MODEL.baseline;
  let rows = `<tr><td>STEP 1</td><td>Start at the baseline</td><td class="num"></td><td class="num">${running}</td></tr>`;
  for (const entry of result.trace) {
    if (entry.indicator !== indicator.id) continue;
    running += entry.delta;
    const step = isInteraction(entry.ruleId) ? 'STEP 3' : 'STEP 2';
    rows += `<tr>
        <td>${step}</td>
        <td><a href="#rule-${entry.ruleId}">${entry.ruleId}</a>: IF ${conditionText(findRule(entry.ruleId))}</td>
        <td class="num ${entry.delta > 0 ? 'is-gain' : 'is-loss'}">${formatDelta(entry.delta)}</td>
        <td class="num">${running}</td>
      </tr>`;
  }
  const score = result.scores[indicator.id];
  const clampText = running === score ? running + ' is already inside the range' : running + ' is outside the range, so it becomes ' + score;
  rows += `<tr class="subtotal"><td>STEP 4</td><td>Clamp to ${MODEL.min}–${MODEL.max}: ${clampText}</td>
      <td class="num"></td><td class="num">${score}</td></tr>`;

  return `<p>Example: the <strong>${preset.label}</strong> preset, which chooses:</p>
    <ul>${choices}</ul>
    <div class="table-wrap"><table>
      <caption>Calculating ${indicator.id} ${indicator.name} for “${preset.label}”</caption>
      <thead><tr><th scope="col">Step</th><th scope="col">What happens</th><th scope="col">Change</th><th scope="col">Running total</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    ${clampExampleHtml()}`;
}

// clampExampleHtml() → shows STEP 4 doing real work: a setup whose Equity total goes below 0
function clampExampleHtml() {
  const example = { V1: 'historical', V2: 'proxies', V3: 'noReview', V4: 'noAudit', V6: 'keywordFilter' };
  const result = computeScores(example);
  const choices = Object.keys(example).map(function (variableId) {
    return findOption(variableId, example[variableId]).label;
  });
  return `<p><strong>Clamping example.</strong> With ${joinWords(choices)}, the I1 Equity rules add up to
    ${result.rawScores.I1}. STEP 4 clamps that to <strong>${result.scores.I1}</strong>, because scores cannot go below ${MODEL.min}.</p>`;
}

// ---------- Weights, rules and interactions ----------

// weightScaleHtml() → table explaining Minor / Moderate / Strong / Major weight sizes
function weightScaleHtml() {
  const rows = MODEL.weightScale.map(function (step) {
    return `<tr><td class="num">${step.size}</td><td><strong>${step.label}</strong></td><td>${step.meaning}</td></tr>`;
  }).join('');
  return `<div class="table-wrap"><table>
      <caption>How the size of each change was chosen</caption>
      <thead><tr><th scope="col">Size</th><th scope="col">Label</th><th scope="col">Used when</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
}

// overviewTableHtml() → every rule at a glance: one row per decision, one column per indicator.
// A cell lists each option's change in the order the options are named, e.g. "−15 / +8 / +10".
function overviewTableHtml() {
  const head = MODEL.indicators.map(function (indicator) {
    return `<th scope="col">${indicator.short}</th>`;
  }).join('');

  let rows = '';
  for (const variable of MODEL.variables) {
    const optionNames = variable.options.map(function (option) { return option.short; }).join(' / ');
    let cells = '';
    for (const indicator of MODEL.indicators) {
      const deltas = variable.options.map(function (option) {
        return deltaFor(variable.id, option.id, indicator.id);
      });
      const changesSomething = deltas.some(function (delta) { return delta !== 0; });
      cells += `<td class="num">${changesSomething ? deltas.map(formatDelta).join(' / ') : ''}</td>`;
    }
    rows += `<tr><th scope="row">${variable.id} ${variable.name}<br><span class="small">${optionNames}</span></th>${cells}</tr>`;
  }

  let interactionRows = '';
  for (const interaction of MODEL.interactions) {
    let cells = '';
    for (const indicator of MODEL.indicators) {
      const effect = interaction.then.find(function (e) { return e.indicator === indicator.id; });
      cells += `<td class="num">${effect ? formatDelta(effect.delta) : ''}</td>`;
    }
    interactionRows += `<tr><th scope="row"><a href="#rule-${interaction.id}">${interaction.id}</a> ${interaction.name}</th>${cells}</tr>`;
  }

  return `<div class="table-wrap"><table class="overview-table">
      <caption>Every rule at a glance: the change each option makes to each indicator</caption>
      <thead><tr><th scope="col">Decision and options</th>${head}</tr></thead>
      <tbody>${rows}</tbody>
      <tbody><tr class="group-row"><th colspan="${MODEL.indicators.length + 1}" scope="rowgroup">Interactions: an extra change when both choices are made</th></tr>
        ${interactionRows}</tbody>
    </table></div>`;
}

// deltaFor(variableId, optionId, indicatorId) → the change that option makes to that indicator (0 if no rule)
function deltaFor(variableId, optionId, indicatorId) {
  let total = 0;
  for (const rule of MODEL.rules) {
    if (rule.if.variable === variableId && rule.if.option === optionId && rule.then.indicator === indicatorId) {
      total += rule.then.delta;
    }
  }
  return total;
}

// rulesTablesHtml() → one collapsible table of main-effect rules per variable (V1–V7)
function rulesTablesHtml() {
  let html = '';
  for (const variable of MODEL.variables) {
    const rules = MODEL.rules.filter(function (rule) { return rule.if.variable === variable.id; });
    const rows = rules.map(function (rule) {
      const indicator = findIndicator(rule.then.indicator);
      return ruleRowHtml(rule, `IF ${conditionText(rule)}<br>THEN ${indicator.id} ${indicator.name} changes by
        <strong class="${rule.then.delta > 0 ? 'delta is-gain' : 'delta is-loss'}">${formatDelta(rule.then.delta)}</strong>`);
    }).join('');
    html += `<details class="disclosure" id="rules-${variable.id}">
      <summary>${variable.id} ${variable.name} (${rules.length} rules)</summary>
      <div class="table-wrap"><table class="rules-table">
        <caption>Main-effect rules for ${variable.id} ${variable.name}</caption>
        ${ruleTableHead()}
        <tbody>${rows}</tbody>
      </table></div>
    </details>`;
  }
  return html;
}

// interactionsTableHtml() → table of X1–X6 in the same format as the rules
function interactionsTableHtml() {
  const rows = MODEL.interactions.map(function (interaction) {
    const effects = interaction.then.map(function (effect) {
      const indicator = findIndicator(effect.indicator);
      return `${indicator.id} ${indicator.name} changes by <strong class="delta is-loss">${formatDelta(effect.delta)}</strong>`;
    }).join(' AND ');
    return ruleRowHtml(interaction, `<strong>${interaction.name}</strong><br>IF ${conditionText(interaction)}<br>THEN ${effects}`);
  }).join('');
  return `<div class="table-wrap"><table class="rules-table">
      <caption>Interactions (X1–X6), applied after all main-effect rules</caption>
      ${ruleTableHead()}
      <tbody>${rows}</tbody>
    </table></div>`;
}

// ruleTableHead() → the shared header row for rule and interaction tables
function ruleTableHead() {
  return `<thead><tr>
      <th scope="col">ID</th><th scope="col">What the rule does</th><th scope="col">Because (evidence and reasoning)</th>
      <th scope="col">How the weight was set</th><th scope="col">Course concepts</th><th scope="col">Assumption</th>
    </tr></thead>`;
}

// ruleRowHtml(rule, whatHtml) → one table row for a rule or interaction (the row id lets other pages link to it)
function ruleRowHtml(rule, whatHtml) {
  const concepts = rule.courseConcepts.map(function (id) {
    return `<span class="tag">${MODEL.courseConcepts[id]}</span>`;
  }).join(' ');
  const weightNote = rule.hypothetical ? `<br><span class="small">${MODEL.weightLabel}.</span>` : '';
  return `<tr id="rule-${rule.id}">
      <td>${rule.id}</td>
      <td>${whatHtml}</td>
      <td>${rule.because}<br><span class="small">${evidenceHtml(rule.evidence)}</span></td>
      <td>${rule.weightRationale}${weightNote}</td>
      <td>${concepts}</td>
      <td>${rule.assumption}</td>
    </tr>`;
}

// evidenceHtml(sourceIds) → in-text citations linked to references.html, or a note that it is group reasoning
function evidenceHtml(sourceIds) {
  if (sourceIds.length === 0) {
    return 'Evidence: group reasoning, no direct source.';
  }
  const links = sourceIds.map(function (id) {
    return `<a href="references.html#src-${id}">${findSource(id).cite}</a>`;
  });
  return 'Evidence: ' + links.join('; ');
}

// listItemsHtml(texts) → <li> items for the assumptions and limitations lists
function listItemsHtml(texts) {
  return texts.map(function (text) { return '<li>' + text + '</li>'; }).join('');
}

// ---------- References (references.html) ----------

// referencesHtml() → APA 7 list in alphabetical order; each entry lists the rules it supports
function referencesHtml() {
  // Sort by the reference text with HTML tags removed, as APA lists are alphabetical
  const sorted = MODEL.sources.slice().sort(function (a, b) {
    return stripTags(a.apa).localeCompare(stripTags(b.apa));
  });

  return sorted.map(function (source) {
    const ruleLinks = rulesUsing(source.id).map(function (ruleId) {
      return `<a href="model.html#rule-${ruleId}">${ruleId}</a>`;
    });
    const verify = source.verify ? `<span class="ref-meta"><span class="verify">[VERIFY]</span> ${source.verify}</span>` : '';
    return `<li id="src-${source.id}">${source.apa} <a href="${source.url}">${source.url}</a>
        <span class="ref-meta">Supports: ${ruleLinks.join(', ')}</span>${verify}</li>`;
  }).join('');
}

// rulesUsing(sourceId) → ids of every rule and interaction that cite this source
function rulesUsing(sourceId) {
  const all = MODEL.rules.concat(MODEL.interactions);
  return all
    .filter(function (rule) { return rule.evidence.includes(sourceId); })
    .map(function (rule) { return rule.id; });
}

// ---------- Small helpers ----------

// stripTags('<em>Reuters</em>') → 'Reuters' (only used for sorting)
function stripTags(html) {
  return html.replace(/<[^>]*>/g, '');
}

// Scripts are loaded at the end of <body>, so the page is ready: fill it in
renderModelPage();
