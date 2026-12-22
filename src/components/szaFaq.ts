import content from '../content/sza-questions.json';

type Entry = readonly [id: string, question: string, answer: string, aliases: readonly string[]];
type Group = readonly [title: string, entries: readonly Entry[]];

export const faqGroups: readonly Group[] = content.map(({category,questions}) =>
  [category, questions.map(({id, question, answer, aliases}) => [id, question, answer, aliases])]);

export const faqEntries: readonly Entry[] = faqGroups.flatMap<Entry>(([, entries]) => entries);
export type FaqEntry = Entry;
function normalize(text: string) {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
const index = faqEntries.map(entry => ({ entry, question: normalize(entry[1]), aliases: entry[3].map(normalize) }));
const explicit = new Set(['timeline', 'pricing']);
export function matchFaq(input: string): readonly Entry[] {
  const question = normalize(input);
  if (!question || /\b(food delivery|deliver (a )?pizza|track (my |an |the )?(order|parcel|package)|my (parcel|package|order)|shipping (cost|time)|delivery (tracking|address)|when will (my|the) (package|parcel))\b/.test(question)) return [];
  const exact = index.filter(row => row.question === question || row.aliases.includes(question));
  if (exact.length) return exact.map(row => row.entry);
  const matches = index.flatMap(row => {
    const scores = row.aliases.map(alias => {
      const words = alias.split(' ').length;
      const includes = (' ' + question + ' ').includes(' ' + alias + ' ');
      if (!includes) return 0;
      const scopedSingle = words === 1 && /^(what|how|can|do|does|is|will|need|want|your|ai)\b/.test(question) &&
        /\b(your|you|ai|the|our)\b/.test(question) && /^(pricing|budget|price|pilot|timeline|handoff|contact|crm|rollout|demo)$/.test(alias);
      if (words === 1 && !scopedSingle) return 0;
      return 50 + words;
    });
    const score = Math.max(...scores);
    return score ? [{ entry: row.entry, score }] : [];
  });
  if (!matches.length) return [];
  const timingOrCost = matches.filter(({entry}) => explicit.has(entry[0]));
  if (timingOrCost.length && !/\b(and|also|plus|or)\b/.test(question)) return timingOrCost.map(({entry}) => entry);
  const top = Math.max(...matches.map(({ score }) => score));
  const strong = matches.filter(({score}) => score >= 52);
  return (/\b(and|also|plus|or)\b/.test(question) && strong.length > 1 ? strong : matches.filter(({score}) => score === top)).map(({entry}) => entry);
}

const intentTerms: Record<string, string[]> = {
  overview: ['services', 'service', 'offer', 'offering', 'capability', 'capabilities'],
  whatsapp: ['whatsapp', 'messaging'],
  voice: ['voice', 'calling', 'phone calls'],
  qa: ['copilot', 'contact center', 'call center', 'quality assurance'],
  documents: ['documents', 'document', 'invoice', 'pdf'],
  knowledge: ['knowledge', 'policies', 'policy', 'internal search'],
  pricing: ['pricing', 'price', 'cost', 'budget', 'quote'],
  timeline: ['timeline', 'turnaround', 'deadline', 'duration'],
  pilot: ['pilot', 'trial', 'proof of concept'],
  integrate: ['integration', 'integrate', 'connect systems'],
  contact: ['contact', 'reach the team', 'speak to the team'],
};

export function matchIntent(input: string): Entry | undefined {
  const words = ` ${normalize(input)} `;
  const matches = Object.entries(intentTerms)
    .map(([id, terms]) => ({
      id,
      score: Math.max(0, ...terms.map(term =>
        words.includes(` ${term} `) ? term.split(' ').length * 2 + term.length / 100 : 0)),
    }))
    .filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score);
  return faqEntries.find(entry => entry[0] === matches[0]?.id);
}
