export const start = [
  { step: "interview", draft: "req-v1" },
  { step: "confirm", draft: "req-v1", decision: "approve" },
];
export function revision(head: string, score?: number) {
  return [
    { step: "plan", ready: true },
    { step: "implement", head },
    { step: "review", head, findings: score === undefined ? [] : ["R1"] },
    { step: "score", head, decisions: score === undefined ? [] : [{ id: "R1", score }] },
  ];
}
export function testing(head: string, valid?: boolean) {
  return [
    {
      step: "test",
      reports: ["functional", "ux", "regression"].map((agent) => ({
        agent,
        head,
        passedCoverage: true,
        bugs: agent === "ux" && valid !== undefined ? ["B1"] : [],
      })),
    },
    { step: "validate", head, decisions: valid === undefined ? [] : [{ id: "B1", valid }] },
  ];
}
export const example = [
  ...start,
  ...revision("a", 8),
  ...revision("b", 5),
  ...testing("b", true),
  ...revision("c"),
  ...testing("c", false),
  { step: "report", head: "c", published: true },
];
