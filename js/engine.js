// engine.js: computes the seven indicator scores (I1–I7) from the current decisions, plus a rule trace.
// Reads MODEL from model.js. Used by simulator.js (live dashboard) and model-page.js (worked example, tables).
// No randomness and no AI: every change to a score comes from one rule or interaction in model.js.

// computeScores(decisions) → { scores, rawScores, trace, activeInteractions }: applies main rules, then interactions
// decisions looks like { V1: 'historical', V3: 'noReview' }; a variable with no choice is simply skipped.
function computeScores(decisions) {
  const scores = {};              // indicator id → score
  const trace = [];               // every rule that fired, in the order it was applied
  const activeInteractions = [];  // ids of interactions whose conditions all matched

  // STEP 1: start every indicator at baseline 50
  for (const indicator of MODEL.indicators) {
    scores[indicator.id] = MODEL.baseline;
  }

  // STEP 2: apply main-effect rules for each chosen option
  for (const rule of MODEL.rules) {
    const chosenOption = decisions[rule.if.variable];
    if (chosenOption === rule.if.option) {
      scores[rule.then.indicator] += rule.then.delta;
      trace.push({ ruleId: rule.id, indicator: rule.then.indicator, delta: rule.then.delta, because: rule.because });
    }
  }

  // STEP 3: apply active interactions
  for (const interaction of MODEL.interactions) {
    if (interactionIsActive(interaction, decisions)) {
      activeInteractions.push(interaction.id);
      // One interaction can change more than one indicator (e.g. X3 changes I4 and I6)
      for (const effect of interaction.then) {
        scores[effect.indicator] += effect.delta;
        trace.push({ ruleId: interaction.id, indicator: effect.indicator, delta: effect.delta, because: interaction.because });
      }
    }
  }

  // STEP 4: clamp to 0–100 and return scores + trace
  const rawScores = Object.assign({}, scores);  // keep the unclamped totals so the UI can show when clamping happened
  for (const id in scores) {
    scores[id] = clamp(scores[id]);
  }
  return { scores: scores, rawScores: rawScores, trace: trace, activeInteractions: activeInteractions };
}

// interactionIsActive(interaction, decisions) → true only if EVERY condition matches a chosen option
function interactionIsActive(interaction, decisions) {
  for (const condition of interaction.if) {
    const chosenOption = decisions[condition.variable];
    if (!condition.options.includes(chosenOption)) {
      return false;
    }
  }
  return true;
}

// clamp(value) → value kept within MODEL.min–MODEL.max (0–100)
function clamp(value) {
  return Math.min(MODEL.max, Math.max(MODEL.min, value));
}

// ---------- Lookup helpers (used by the page scripts: simulator.js and model-page.js) ----------

// findVariable(variableId) → the variable object, e.g. findVariable('V1')
function findVariable(variableId) {
  return MODEL.variables.find(function (variable) { return variable.id === variableId; });
}

// findOption(variableId, optionId) → the option object inside that variable
function findOption(variableId, optionId) {
  return findVariable(variableId).options.find(function (option) { return option.id === optionId; });
}

// findIndicator(indicatorId) → the indicator object, e.g. findIndicator('I1')
function findIndicator(indicatorId) {
  return MODEL.indicators.find(function (indicator) { return indicator.id === indicatorId; });
}

// findRule(ruleId) → a main-effect rule ('R1.1') or an interaction ('X1')
function findRule(ruleId) {
  const all = MODEL.rules.concat(MODEL.interactions);
  return all.find(function (rule) { return rule.id === ruleId; });
}

// findSource(sourceId) → the source object, e.g. findSource('dastin2018')
function findSource(sourceId) {
  return MODEL.sources.find(function (source) { return source.id === sourceId; });
}

// bandFor(score) → the band object ('Concern', 'Mixed' or 'Strong') that the score falls in
function bandFor(score) {
  return MODEL.bands.find(function (band) { return score >= band.min && score <= band.max; });
}

// isInteraction(ruleId) → true for interaction ids (X1–X6), false for main rules (R…)
function isInteraction(ruleId) {
  return ruleId.charAt(0) === 'X';
}

// ---------- Text helpers (used by the page scripts) ----------

// conditionText(rule) → plain-language IF part, e.g. 'V1 Training data = Historical company hires'
function conditionText(rule) {
  if (!isInteraction(rule.id)) {
    const variable = findVariable(rule.if.variable);
    return variable.id + ' ' + variable.name + ' = ' + findOption(variable.id, rule.if.option).label;
  }
  // Interactions: join each condition with AND; several allowed options are joined with "or"
  const parts = rule.if.map(function (condition) {
    const variable = findVariable(condition.variable);
    const labels = condition.options.map(function (optionId) { return findOption(variable.id, optionId).label; });
    return variable.id + ' ' + variable.name + ' = ' + labels.join(' or ');
  });
  return parts.join(' AND ');
}

// choiceLabel(ruleId) → short name of what triggered a rule, e.g. 'V4 None' or 'X1 Historical data × No audit'
function choiceLabel(ruleId) {
  const rule = findRule(ruleId);
  if (isInteraction(ruleId)) {
    return ruleId + ' ' + rule.name;
  }
  return rule.if.variable + ' ' + findOption(rule.if.variable, rule.if.option).label;
}

// formatDelta(delta) → '+8' or '−15' (uses a real minus sign so it reads clearly)
function formatDelta(delta) {
  if (delta > 0) return '+' + delta;
  if (delta < 0) return '−' + Math.abs(delta);
  return '0';
}

// joinWords(['a', 'b', 'c']) → 'a, b and c'
function joinWords(words) {
  if (words.length <= 1) return words.join('');
  return words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1];
}
