const CHECKS = [
  ['at least 8 characters', (text) => text.length >= 8],
  ['a capital letter', (text) => /\p{Lu}/u.test(text)],
  ['a small letter', (text) => /\p{Ll}/u.test(text)],
  ['a number', (text) => /\p{N}/u.test(text)],
  ['a symbol', (text) => /[^\p{L}\p{N}\s]/u.test(text)],
];

/** How strong a password looks: score 0 to 5, and what would make it stronger. */
export const checkPassword = (text) => {
  const missing = CHECKS.filter(([, passes]) => !passes(text)).map(([label]) => label);
  return { score: CHECKS.length - missing.length, missing };
};
