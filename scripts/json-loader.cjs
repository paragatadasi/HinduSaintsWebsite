// Turbopack-only loader (see next.config.ts). Turbopack's own JSON parser can
// change the last digit of a decimal, which breaks the digests that lock the
// museum guides. JSON.parse is exact, and it spares the bundler from building a
// syntax tree for megabytes of data.
module.exports = function jsonLoader(source) {
  JSON.parse(source);
  return `export default JSON.parse(${JSON.stringify(source)});`;
};
