# Design · Continue the same team run

[Spec](spec.md) · [Tasks](tasks.md) · [Evidence](progress.md)

Keep the existing conductor journal as the single recovery source. Schema 1 gains optional child references, pause accounting and a checkpoint counter. Use the existing idle stop reason to distinguish a reversible suspension from explicit cancellation, including on old journals. Older readers see the stop and cannot dispatch work through it. Resume opens only a matching existing journal. Restore time by discounting only recorded idle intervals from future workflow clock reads.

Persist per-step dispatch identity, pass stable client request IDs and verify recovered children with the existing result checks. A resumed call carries the follow-up separately from the original request. The composer consults the published index for the active thread. The CLI checks the authoritative state again.

Use optional discovery notes in the existing requirements result, preserve the last evidence across revisions and project it into relevant tasks. Keep full results in history and limit repeated context in task text. Keep role-specific checks, head verification, issue coverage and human decisions intact.

New conductor journals opt into selective tester retries. A replay reconstructs verified reports from completed entries for the same node, visit, role and Git head. Older journals and plain folders retain whole-group retries. A corrected head always gets a fresh group. Finish these new runs before rolling back to a build without selective retries, since that build would expect an entire retry group.

The composer shares one run index across subscribers. Keep unfinished tickets visible beyond the 50 most recent runs. Upgrade the old idle reason when publishing history. Paused steps have no working indicator. Each delayed idle command carries the checkpoint seen before its timer started. Ordinary provider turns and T3 question answers use separate send paths.

Read the selected local Orchestra build marker for status and doctor. T3 persists the trusted directory across updates. Its name alone cannot establish the build or conductor version. Do not change settings or follow links to unrelated frontends. Use one compatibility decision in setup, installation, upgrades and repair. New packages require matching desktop and server versions and a thread reader with message history and JSON output. Legacy manifests retain explicit pairs. Prefer an intact selected build for this Orchestra version. For new builds try the host's source first and fall back to the tested frontend source if its upstream tag or patch sites are unavailable.
