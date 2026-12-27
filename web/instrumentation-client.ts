/**
 * Next runs this before anything else on a page. A computer with Windows 7 gets no newer browser than Chrome 109, and some
 * old phones are in the same place. They lack four small functions the scripts use, and without them a page would only say
 * that something went wrong. styles/tokens.css and a few stylesheets do the same for the looks: search for "@supports not".
 */
const missing = {
  toSorted(this: unknown[], compare?: (one: unknown, other: unknown) => number) {
    return [...this].sort(compare);
  },
  toReversed(this: unknown[]) {
    // oxlint-disable-next-line unicorn/no-array-reverse -- there is no other way in the browsers this is for
    return [...this].reverse();
  },
  toSpliced(this: unknown[], ...change: [number, number, ...unknown[]]) {
    const copy = [...this];
    copy.splice(...change);
    return copy;
  },
  with(this: unknown[], index: number, value: unknown) {
    const copy = [...this];
    copy[index < 0 ? copy.length + index : index] = value;
    return copy;
  }
};

for (const [name, value] of Object.entries(missing)) {
  // oxlint-disable-next-line no-extend-native -- the scripts of Next and React use these names, too
  if (!(name in Array.prototype)) Object.defineProperty(Array.prototype, name, { value, writable: true, configurable: true });
}

// oxlint-disable-next-line unicorn/require-module-specifiers -- without an import or an export this file is not a module, and cannot be tested
export {};
