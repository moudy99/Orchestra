# Storage, effects and crash recovery

[Blueprint](../IMPLEMENTATION.md) · [Execution contracts](engine.md) · [Host adapter](host.md) · [Implementation order](build.md)

## Choose the authority once

Start with a deterministic in-memory store for tests. The first production candidate is the supported T3 workflow journal and store. For that candidate use the logical keys below and prove the transactions and recovery cases against the host. The SQLite schema is the concrete fallback for a **local execution owner** only. Do not install a writable shadow journal next to a T3-owned run. A history cache must be discardable and must never dispatch.

| Record | T3 storage candidate within a project namespace | Local representation |
| --- | --- | --- |
| Immutable plan and state | `workflow/<id>/<revision>` and `run/<id>/current` | workflow_revision, run |
| Ordered event and request receipt | `run/<id>/event/<padded-seq>` and `receipt/<actor>/<request>` | event, receipt |
| Human question | `run/<id>/question/<id>` | question |
| Operation and assignment attempt | `run/<id>/operation/<key>` and `run/<id>/attempt/<id>` | operation, attempt |
| Group and required members | `run/<id>/group/<visit>` | test_member plus pinned group state |
| Artifacts and issue mapping | `run/<id>/artifact/<id>` and `run/<id>/issue/<canonical-id>` | artifact, issue, occurrence, correction |
| Exclusive write ownership | Supported shared project lock with durable evidence | writer_lease |

The keys are Orchestra's proposed data layout. They are not host API names. Verify the real store's scope, transaction isolation, scan order, limits, retention and access from independent runs. A run-local store alone cannot implement a project-wide writer lock. If the selected host lacks a cross-run lock, require a proven equivalent before concurrent writes or select another owner. Use one shared identity for a repository even when opened through different paths.

## Local schema draft

Use one database per local user, partitioned by project with globally generated run IDs. Persist a repository identity independent of display name. Store only verified relative report paths, provider references and safe summaries. UTC integer timestamps use milliseconds. Content digests include the hash algorithm. Bind values through parameters. SQL identifiers below are stable migration names. Place the first migration in `src/adapters/sqlite/migrations/001.sql` only if the local owner is selected.

The following executable SQLite fixture covers the writes needed by the first vertical slice and constraints needed by subsequent work. Introduce tables with their first use case. JSON columns contain versioned data decoded on every boundary. Successful SQL parsing alone does not validate business rules.

```sql
PRAGMA foreign_keys = ON;
BEGIN IMMEDIATE;
CREATE TABLE project (
  id TEXT PRIMARY KEY,
  repository_key TEXT NOT NULL UNIQUE,
  root_ref TEXT NOT NULL,
  policy_digest TEXT NOT NULL
) STRICT;
CREATE TABLE workflow_revision (
  project_id TEXT NOT NULL REFERENCES project(id),
  workflow_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision > 0),
  schema_version INTEGER NOT NULL,
  digest TEXT NOT NULL,
  plan_json TEXT NOT NULL CHECK(json_valid(plan_json)),
  PRIMARY KEY(project_id, workflow_id, revision)
) STRICT;
CREATE TABLE run (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  workflow_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  start_key TEXT NOT NULL,
  actor TEXT NOT NULL,
  snapshot_digest TEXT NOT NULL,
  owner_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN
    ('queued','running','waiting','pausing','paused','reconciling',
     'cancelling','cancelled','failed','completed')),
  version INTEGER NOT NULL DEFAULT 0 CHECK(version >= 0),
  seq INTEGER NOT NULL DEFAULT 0 CHECK(seq >= 0),
  base_sha TEXT NOT NULL,
  head_sha TEXT NOT NULL,
  state_json TEXT NOT NULL CHECK(json_valid(state_json)),
  updated_ms INTEGER NOT NULL,
  FOREIGN KEY(project_id,workflow_id,revision)
    REFERENCES workflow_revision(project_id,workflow_id,revision),
  UNIQUE(project_id,actor,start_key),
  UNIQUE(project_id,id)
) STRICT;
CREATE INDEX history ON run(project_id,updated_ms DESC,id DESC);
CREATE TABLE receipt (
  project_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  request_id TEXT NOT NULL,
  run_id TEXT NOT NULL,
  digest TEXT NOT NULL,
  reply_json TEXT NOT NULL CHECK(json_valid(reply_json)),
  PRIMARY KEY(project_id,actor,request_id),
  FOREIGN KEY(project_id,run_id) REFERENCES run(project_id,id)
) STRICT;
CREATE TABLE event (
  run_id TEXT NOT NULL REFERENCES run(id),
  seq INTEGER NOT NULL CHECK(seq > 0),
  source TEXT NOT NULL,
  source_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  schema_version INTEGER NOT NULL,
  body_json TEXT NOT NULL CHECK(json_valid(body_json)),
  at_ms INTEGER NOT NULL,
  PRIMARY KEY(run_id,seq),
  UNIQUE(run_id,source,source_id)
) STRICT;
CREATE TABLE question (
  run_id TEXT NOT NULL REFERENCES run(id),
  id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  digest TEXT NOT NULL,
  unresolved INTEGER NOT NULL CHECK(unresolved >= 0),
  state TEXT NOT NULL CHECK(state IN ('open','answered','superseded','cancelled')),
  decision_json TEXT CHECK(decision_json IS NULL OR json_valid(decision_json)),
  PRIMARY KEY(run_id,id),
  CHECK((state = 'answered') = (decision_json IS NOT NULL))
) STRICT;
CREATE UNIQUE INDEX open_question ON question(run_id) WHERE state='open';
CREATE TABLE operation (
  run_id TEXT NOT NULL REFERENCES run(id),
  effect_key TEXT NOT NULL,
  visit TEXT NOT NULL,
  assignment TEXT NOT NULL,
  kind TEXT NOT NULL,
  input_digest TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN
    ('ready','leased','sent','unknown','done','stopped')),
  fence INTEGER NOT NULL DEFAULT 0 CHECK(fence >= 0),
  lease_until_ms INTEGER,
  deadline_ms INTEGER,
  external_ref TEXT,
  PRIMARY KEY(run_id,effect_key)
) STRICT;
CREATE INDEX pending ON operation(state,lease_until_ms,deadline_ms);
CREATE TABLE attempt (
  run_id TEXT NOT NULL,
  id TEXT NOT NULL,
  effect_key TEXT NOT NULL,
  ordinal INTEGER NOT NULL CHECK(ordinal > 0),
  provider_instance TEXT NOT NULL,
  requested_model TEXT NOT NULL,
  actual_model TEXT,
  thread_ref TEXT,
  outcome TEXT NOT NULL,
  evidence_json TEXT NOT NULL CHECK(json_valid(evidence_json)),
  PRIMARY KEY(run_id,id),
  UNIQUE(run_id,effect_key,ordinal),
  FOREIGN KEY(run_id,effect_key) REFERENCES operation(run_id,effect_key)
) STRICT;
CREATE TABLE artifact (
  run_id TEXT NOT NULL,
  id TEXT NOT NULL,
  attempt_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  relative_path TEXT NOT NULL,
  digest TEXT NOT NULL,
  bytes INTEGER NOT NULL CHECK(bytes >= 0),
  head_sha TEXT,
  parents_json TEXT NOT NULL CHECK(json_valid(parents_json)),
  PRIMARY KEY(run_id,id),
  UNIQUE(run_id,relative_path),
  FOREIGN KEY(run_id,attempt_id) REFERENCES attempt(run_id,id)
) STRICT;
CREATE TABLE test_member (
  run_id TEXT NOT NULL REFERENCES run(id),
  visit TEXT NOT NULL,
  assignment TEXT NOT NULL,
  expected_head TEXT NOT NULL,
  result_id TEXT,
  PRIMARY KEY(run_id,visit,assignment),
  UNIQUE(run_id,result_id),
  FOREIGN KEY(run_id,result_id) REFERENCES artifact(run_id,id)
) STRICT;
CREATE TABLE issue (
  run_id TEXT NOT NULL REFERENCES run(id),
  id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('review','bug')),
  status TEXT NOT NULL,
  last_head TEXT NOT NULL,
  PRIMARY KEY(run_id,id)
) STRICT;
CREATE TABLE occurrence (
  run_id TEXT NOT NULL,
  report_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  issue_id TEXT NOT NULL,
  PRIMARY KEY(run_id,report_id,source_id),
  FOREIGN KEY(run_id,report_id) REFERENCES artifact(run_id,id),
  FOREIGN KEY(run_id,issue_id) REFERENCES issue(run_id,id)
) STRICT;
CREATE TABLE correction (
  run_id TEXT NOT NULL,
  round INTEGER NOT NULL CHECK(round > 0),
  issue_id TEXT NOT NULL,
  PRIMARY KEY(run_id,round,issue_id),
  FOREIGN KEY(run_id,issue_id) REFERENCES issue(run_id,id)
) STRICT;
CREATE TABLE writer_lease (
  workspace_key TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES run(id),
  fence INTEGER NOT NULL CHECK(fence > 0),
  expires_ms INTEGER NOT NULL
) STRICT;
PRAGMA user_version = 1;
COMMIT;
```

**Ownership of derived data.** The run row owns the current cursor and counters. `state_json` contains visit number, open group, scope digest, approval reference, stop barrier, active intervals, budgets, paused reason and snapshot location. Keep status, row version, sequence and head only in the typed columns. The immutable run snapshot contains the resolved capabilities and grants used for dispatch. One transaction increments version once. It may append multiple consecutive events and set seq to the last one. Issue and correction rows are indexed evidence that must reconcile with the counters. A single event is the source record for each disposition. No independent background process increments policy counters.

**Additional storage introduced with W10–W13.** Use a workflow library row keyed by (project, workflow) with current published revision, name, normalized uniqueness key, archived timestamp and edit version. Give each editor a local draft referenced by (project, workflow, draft), based-on revision, dirty version, document and view layout. Compare the expected revision inside the publication transaction. Publication inserts a revision and advances the library pointer together. Deletion first checks history references. Archive a referenced template. Keep display layout and provider secrets out of execution hashes.

## Transaction recipes

### Start and answer

1. Check project access and decode a bounded payload before opening a transaction. Stage immutable files first. Resolve host capabilities outside the writer lock. Recheck relevant versions inside.
2. Begin a short write transaction. Lookup the request receipt by project, actor and key. If present compare the digest and return or reject. Check role and session grants before disclosure. Load the run by both project and ID. No row or wrong actor yields the same denied result.
3. For start, insert the pinned run, initial events and one interview operation. For answer, apply [decideAnswer](engine.md#first-vertical-slice--approve-a-specific-draft), then update the question only where the ID, owner, digest and open state still match. Require one affected row. Record decision, feedback and time. Do not call the provider within the transaction.
4. Update the run only where version and expected state still match. Write state, new version and sequence, insert events, one reserved operation and the reply receipt. Any failed insert or row-count mismatch rolls back every mutation. A concurrency conflict restarts at the receipt lookup. On repeated contention return a safe retry result without looping.
5. Commit. Notify subscribers after commit. A lost response is recovered by asking with the original key. An unclaimed ready operation survives restart.

### Claim, send and accept

- Select eligible work only for a runnable run. In one transaction compare state and current fence, advance the fence, persist lease expiry and attempt, and return immutable input references. A fence is a monotonically increasing claim number. Reject callbacks carrying a prior number. A renewed lease for the same owner retains its number.
- Persist dispatch intent before calling an external system. Distinguish definitely unsent from possibly sent. After a crash in between, reconcile first. Record the thread or effect reference when acknowledged. Use the same logical effect key across safe recovery attempts. A new attempt ID does not authorize a second commit.
- Decode the terminal result. Stage and verify its files. Begin the acceptance transaction and check active attempt, expected head, grant, barrier, parent digests and source identity again. If the same source event has different bytes, quarantine it. For repeated deliveries with different source IDs, the already closed operation protects against double application.
- For parallel tests, fill a member's result only where it was empty and expected_head matches. Verify report assignment and attempt before linking. The last writer checks every member in the same transaction, inserts a single join event and reserves one validation operation. Never infer completeness from a count alone.
- If cancellation arrived first, record late evidence separately and reconcile any external change. Do not advance the workflow. A recovered stale worker cannot renew ownership or release another owner's lease.

### Artifact write and reconciliation

Use a local root outside the repository and keep ownership explicit. Use generated opaque IDs, never display names or model-supplied paths. Resolve the expected path under the owned root. Reject absolute paths, path traversal, ambiguous case, alternate streams and reparse points escaping the root. A destination collision with different bytes is an integrity error.

| Crash point | Inspect on restart | Safe result |
| --- | --- | --- |
| Before temporary write completes | No linked artifact and incomplete temporary sibling | Discard only the identified temporary file. Repeat a safe rendering step. |
| After flush, before final rename | Expected byte count and digest, original attempt lease and pending intent | Finish only if all match. Otherwise quarantine. |
| After rename, before database commit | Final bytes, intent, parent hashes and evidence owner | Link the same verified bytes once or report an orphan. Never overwrite them. |
| After commit, before UI notification | Committed sequence and projection cursor | Replay committed events to the UI. Never resubmit the model request. |
| After user moves or removes a referenced file | Validate path and digest | Recover from a verified copy or pause. A similarly named file cannot substitute. |

### Git write boundary

Use an argument-vector process adapter with the explicit verified repository root as the working directory. Never interpret arbitrary commands from a report. Read the current top-level directory, common Git directory, worktree registry, porcelain status, exact parent and tree. Resolve repository identity once per request. Deny an unexpected symlink, another run's workspace or a changed root.

1. Reserve one write operation and acquire the workspace lease. Choose a supported host-managed worktree or an explicitly authorized isolated local workspace. Never let both create a workspace. Persist ownership and the expected parent.
2. Give the Implementer only the approved workspace and permitted actions. Prefer returning a proposed change and letting a single trusted commit adapter execute the write. If the host itself commits, disable local commit execution for that operation. Test actual tool enforcement.
3. Compare changed and staged paths to the approved work, run authorized checks, inspect file modes and diff, and verify no ignored secret or internal report is staged. Preserve repository identity and hook policy. Stop on unexpected extra changes.
4. Persist expected parent and proposed tree under the stable effect key. Immediately before commit recheck the lease, stop barrier and parent. Verify the new commit independently. Record parent, SHA, tree, changed paths and result. Never push as part of Full Team.
5. On a lost acknowledgement inspect the isolated branch and its recorded operation. A uniquely matching authorized parent, tree and operation evidence can be adopted. If still at the parent with work present, show the diff and reconcile. If ambiguous, pause. A lease by itself cannot prevent an already running OS process from finishing. Confirm the old process stopped before transferring write ownership.

**Migration and rollback.** Verify schema and free space, close other writers, back up through a consistent SQLite snapshot and test opening the backup. Enable foreign keys on every connection. Apply migrations in order with a schema ledger. Verify integrity and the last recorded event of each active run before reopening. If migration fails, roll back and retain the previous package and evidence. A newer unsupported schema is read-only. Test an interrupted migration, database locked, loss of disk capacity, missing report, two concurrent answers and a restore on Windows.
