/** What somebody can tell us, and what a note has to have. The form asks here before it sends, and the server asks again. */
export const WELCOME = "Share corrections, source notes, alternate spellings, or other feedback with the editorial team.";

export const TOPICS = [
  { value: "comment_testimony", label: "Comment/testimony" },
  { value: "correction", label: "Correction" },
  { value: "source_citation", label: "Source or citation" },
  { value: "name_spelling", label: "Name or spelling" },
  { value: "missing_information", label: "Missing information" },
  { value: "technical_issue", label: "Technical issue" },
  { value: "other", label: "Other" }
] as const;

/** Letters at most. */
export const LONGEST = { message: 5000, source: 1000, name: 120, email: 254 };

/** What is written in the form, field by field. An empty field is an empty text. */
export type Written = Record<"message" | "source" | "name" | "email" | "policy", string>;

/** A link without its beginning is still a link. A phone writes "Https://", which the team's inbox would not take. */
export function wholeLink(text: string) {
  const link = text.trim(), web = /^(https?):\/*(.*)$/is.exec(link);
  if (web) return `${web[1].toLowerCase()}://${web[2]}`;
  return !link || /^[a-z]+:/i.test(link) ? link : `https://${link}`;
}

function isLink(text: string) {
  try {
    const { protocol, hostname } = new URL(text);
    return /^https?:$/.test(protocol) && hostname.includes(".");
  } catch {
    return false;
  }
}

/** The team's inbox knows the same rule. */
const isAddress = (text: string) => /^(?!\.)(?!.*\.\.)[\w'+.-]*[\w+-]@(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i.test(text);

/** One sentence for every field that needs another look, in the order in which they stand. */
export function problemsOf({ message, source, email, policy }: Written) {
  const problems: Partial<Record<keyof Written, string>> = {};
  if (!message.trim()) problems.message = "Share a note before sending.";
  if (source.trim() && !isLink(wholeLink(source))) problems.source = "Add the full link, starting with https://";
  if (email.trim() && !isAddress(email.trim())) problems.email = "This email address looks incomplete.";
  if (!policy) problems.policy = "Please acknowledge the Privacy Policy before sending.";
  return problems;
}
