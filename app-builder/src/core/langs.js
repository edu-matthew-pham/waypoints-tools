// The languages code can be in, by any of their usual names
const LANG_WORDS = { python: 'python', py: 'python', python3: 'python', javascript: 'javascript', js: 'javascript' };
export const langCalled = (word) => (Object.hasOwn(LANG_WORDS, String(word).toLowerCase()) ? LANG_WORDS[String(word).toLowerCase()] : null);
