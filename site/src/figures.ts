import { said } from "./pages";

/** What was measured, taken from the page that says how. */

const load = "docs/load-test.md";

export const headlines = [
  { figure: said(load, "3,000,100"), what: "events in five minutes, none lost and none counted twice", page: "load-test" },
  { figure: said(load, "10,000 ads"), what: "served for a campaign limited to exactly that many, with 50,000 requests racing for them", page: "load-test" },
  { figure: said(load, "3.6 ms"), what: "or less for 95 of 100 answers, at 10,000 events a second", page: "load-test" },
];
