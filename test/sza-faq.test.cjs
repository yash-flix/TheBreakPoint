const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/components/szaFaq.ts'), 'utf8');
const js = ts.transpileModule(source, {compilerOptions: {esModuleInterop: true, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
const sandbox = {exports: {}, require: (specifier) => require(path.join(__dirname, '../src/components', specifier))};
vm.runInNewContext(js, sandbox);
const {faqEntries, matchFaq} = sandbox.exports;
const ids = text => Array.from(matchFaq(text), entry => entry[0]);

test('every handbook question and alias maps uniquely to its answer', () => {
  assert.ok(faqEntries.length > 0);
  assert.equal(new Set(faqEntries.map(entry => entry[0])).size, faqEntries.length);
  for (const [id, question, answer, aliases] of faqEntries) {
    assert.ok(question.trim() && answer.trim() && aliases.length, id);
    for (const wording of [question, ...aliases]) assert.deepEqual(ids(wording), [id], wording);
  }
});

test('natural buyer phrasings map to the expected topic', () => {
  const cases = [
    ['what services do we offer?', 'overview'], ['What services do you offer?', 'overview'], ['What does TheBreakPoint do?', 'overview'],
    ['How do we work?', 'pilot'], ['How do you work?', 'pilot'], ['What’s your process from discovery to rollout?', 'pilot'],
    ['How much time does it take for us to deliver?', 'timeline'], ['How much time does it take for you to deliver?', 'timeline'],
    ['How long does a pilot for WhatsApp take?', 'timeline'], ['How much do your services cost?', 'pricing'], ['Can you quote ₹20K for a WhatsApp agent?', 'pricing'],
    ['Do you offer enterprise WhatsApp agents?', 'whatsapp'], ['Can you give our call center agents summaries and QA?', 'qa'],
    ['Can you route help-desk tickets?', 'it'], ['Can you extract invoice details from PDFs?', 'documents'], ['Can staff query internal policies without getting access to restricted files?', 'knowledge'],
  ];
  for (const [wording, id] of cases) assert.deepEqual(ids(wording), [id], wording);
});

test('multi-topic questions offer a choice; off-topic questions do not overmatch', () => {
  assert.deepEqual(ids('How long does it take and how much does it cost?').sort(), ['pricing', 'timeline']);
  for (const wording of ['What is the weather?', 'How long does my food delivery take?', 'Can you deliver pizza and how much does it cost?', 'Where is my order?', 'Our family has a dog', 'What is the capital of France?', 'Which drones are best?']) {
    assert.deepEqual(ids(wording), [], wording);
  }
});

test('typed FAQ stays outside the reviewed enquiry; preview never fetches', () => {
  let state = [], index = 0, fetches = 0, focused = 0;
  const react = {
    useRef: () => ({current: {focus: () => focused++}}),
    useEffect: () => {},
    useState: initial => {
      const n = index++;
      if (!(n in state)) state[n] = initial;
      return [state[n], value => { state[n] = value; }];
    },
  };
  const component = fs.readFileSync(path.join(__dirname, '../src/components/SzaChat.tsx'), 'utf8')
    .replace('import.meta.env.VITE_SZA_CONTACT_ENDPOINT', '"/never-send-preview"');
  const compiled = ts.transpileModule(component, {compilerOptions: {jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
  const preview = {
    exports: {},
    fetch: () => { fetches++; throw Error('Preview issued a request'); },
    requestAnimationFrame: callback => callback(),
    require: specifier => ({
      react,
      'react/jsx-runtime': require('react/jsx-runtime'),
      './szaFaq': sandbox.exports,
    }[specifier] || {}),
  };
  vm.runInNewContext(compiled, preview);
  const flat = x => !x || typeof x !== 'object' ? [] : Array.isArray(x) ? x.flatMap(flat) : [x, ...flat(x.props?.children)];
  const nodes = () => { index = 0; return flat(preview.exports.default({preview: true})); };
  const get = predicate => { const item = nodes().find(predicate); assert.ok(item); return item; };
  const click = label => get(x => x.type === 'button' && JSON.stringify(x.props.children)?.includes(label)).props.onClick();
  const field = (predicate, value) => get(predicate).props.onChange({target: {value}});
  const submit = () => get(x => x.type === 'form').props.onSubmit({preventDefault() {}});
  get(x => x.props['aria-label'] === 'Ask Sza, the studio guide').props.onClick();
  click('Explore AI services');
  assert.equal(nodes().filter(x => x.type === 'h3').length, sandbox.exports.faqGroups.length);
  assert.equal(get(x => x.props.className === 'sza-group-button').props['aria-expanded'], true);
  click('What can an enterprise WhatsApp agent do?');
  field(x => x.props.id === 'sza-question', 'Synthetic FAQ only');
  submit();
  assert.equal(get(x => x.type === 'h2').props.children, 'I don’t have a prepared answer for that.');
  click('Contact the team');
  assert.equal(get(x => x.type === 'textarea').props.value, '');
  field(x => x.props.autoComplete === 'name', 'Preview Tester');
  field(x => x.props.autoComplete === 'email', 'preview@example.com');
  field(x => x.type === 'textarea', 'Synthetic enquiry only.');
  submit();
  assert.equal(get(x => x.type === 'h2').props.children, 'Review your enquiry');
  assert.ok(!JSON.stringify(nodes()).includes('Synthetic FAQ only'));
  click('Edit details');
  assert.equal(get(x => x.type === 'textarea').props.value, 'Synthetic enquiry only.');
  submit();
  click('Confirm preview');
  assert.equal(get(x => x.type === 'h2').props.children, 'Preview only. No enquiry saved.');
  assert.equal(fetches, 0);
  get(x => x.props.role === 'dialog').props.onKeyDown({key:'Escape', stopPropagation() {}});
  assert.equal(focused, 1);
  assert.ok(get(x => x.props['aria-label'] === 'Ask Sza, the studio guide'));
});
