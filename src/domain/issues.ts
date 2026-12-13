export type Observation = Readonly<{
  sourceId: string;
  localId: string;
  criterionId: string;
  behavior: string;
  reproduction: string;
  title: string;
}>;
export type Issue = Readonly<{
  canonicalId: string;
  criterionId: string;
  behavior: string;
  reproduction: string;
  sourceAliases: readonly string[];
}>;
export type OpenMatch = Readonly<{
  refs: readonly string[];
  reason: "conflicting" | "incompatible" | "unknown";
}>;
export type Index = Readonly<{ issues: readonly Issue[]; open: readonly OpenMatch[] }>;

export function ref(observation: Observation): string {
  return observation.sourceId + "/" + observation.localId;
}

export function indexObservations(
  observations: readonly Observation[],
  links: readonly (readonly string[])[],
): Index {
  const byRef = new Map(observations.map((o) => [ref(o), o]));
  const claims = new Map<string, number>();
  for (const group of links)
    for (const r of new Set(group)) claims.set(r, (claims.get(r) ?? 0) + 1);
  const open: OpenMatch[] = [];
  const grouped = new Set<string>();
  const issues: Issue[] = [];
  for (const group of links) {
    const refs = [...new Set(group)];
    const members = refs.map((r) => byRef.get(r));
    if (members.some((m) => !m)) open.push({ refs, reason: "unknown" });
    else if (refs.some((r) => (claims.get(r) ?? 0) > 1)) open.push({ refs, reason: "conflicting" });
    else if (!compatible(members as Observation[])) open.push({ refs, reason: "incompatible" });
    else issues.push(issue(members as Observation[]));
    refs.forEach((r) => grouped.add(r));
  }
  for (const observation of observations)
    if (!grouped.has(ref(observation))) issues.push(issue([observation]));
  return { issues, open };
}

function compatible(members: readonly Observation[]): boolean {
  const [first] = members;
  return members.every(
    (m) =>
      m.criterionId === first.criterionId &&
      m.behavior === first.behavior &&
      m.reproduction === first.reproduction,
  );
}

function issue(members: readonly Observation[]): Issue {
  const sourceAliases = members.map(ref).sort();
  const [first] = members;
  return {
    canonicalId: "D:" + sourceAliases[0],
    criterionId: first.criterionId,
    behavior: first.behavior,
    reproduction: first.reproduction,
    sourceAliases,
  };
}
