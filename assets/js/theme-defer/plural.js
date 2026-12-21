// returns the form of a text that fits a number; the forms are keyed by a number each
// of them is used for, see `_relearn/pluralForms.gotmpl`, or are a plain text if it is
// alike for every number
export function pluralForm(forms, count) {
  if (typeof forms == 'string') {
    return forms;
  }
  // a language unknown to the browser follows the rules of English, as it does in Hugo,
  // instead of the ones of the reader's own language
  var rules = new Intl.PluralRules([document.documentElement.lang || 'en', 'en']);
  var category = rules.select(count);
  var samples = Object.keys(forms);
  var sample = samples.find(function (n) {
    return rules.select(Number(n)) == category;
  });
  return forms[sample ?? samples.at(-1)];
}
