# Orchestra documentation

[Project overview](../README.md) · [Current handoff](HANDOFF.md) · [Contribution rules](../CONTRIBUTING.md)

**Implementation** · [Spec queue](../specs/QUEUE.md) · [Branch and handoff guide](SPEC_HANDOFF.md)

| Topic | Canonical reference | Update when |
| --- | --- | --- |
| Scope, acceptance and sequence | [Full plan](FULL_PLAN.md) | A milestone or product decision changes |
| Future specs and proof | [Delivery sequence and 25 acceptance scenarios](DELIVERY.md) | A dependency, experiment, test or release condition changes |
| Domain boundaries | [Clean Architecture](ARCHITECTURE.md) | A dependency or execution owner changes |
| Implementation architecture | [Blueprint and source layout](IMPLEMENTATION.md) | A module, target or execution owner changes |
| Commands and routing | [Execution contracts](implementation/engine.md) | Inputs, evidence or transitions change |
| Durable state | [Transactions, SQL and recovery](implementation/storage.md) | Data ownership, migrations or Git effects change |
| Host and UI | [T3, presentation and Windows](implementation/host.md) | Integration or UI responsibilities change |
| Implementation sequence | [First PR and build order](implementation/build.md) | A dependency or handoff changes |
| Spec Kit breakdown | [Proposed specifications](FULL_PLAN.md#specification-backlog) · [Worked feature](implementation/build.md#worked-decomposition-of-w02a) | A feature splits, moves or gains a prerequisite |
| Coding standards | [Coding and review guidelines](implementation/coding.md) | A boundary, convention, contract or verification rule changes |
| Template rules and evidence | [Full Team](FULL_TEAM.md) | A role, route, limit or report changes |
| Role library | [Agents, prompts and skills](../templates/full-team/README.md) | Role instructions or skill bindings change |
| Contributor tools | [Developer setup](DEVELOPMENT.md) | A command, skill or toolchain changes |
| Automated PR reviews | [Diagnosis, triage and setup](PR_REVIEW.md) | A review skill, provider setting or validation gate changes |
| Documentation | [Writing and indexing](DOCUMENTATION.md) | A record or review convention changes |
| Current work | [Handoff](HANDOFF.md) | A task pauses, finishes or changes hands |
| Development principles | [Constitution](../.specify/memory/constitution.md) | A governing principle changes |
| Spec discovery | [Spec register](../specs/README.md) | A branch adds or updates a spec |

Use the spec register on the relevant branch for its requirements, plan, tasks and evidence. Pending work is visible in [open PRs](https://github.com/moudy99/Orchestra/pulls).

Explore [the workflow diagram](assets/full-team.svg) or open [the offline interactive walkthrough](full-team.html) locally. [Spec 004](../specs/004-workflow-guide/spec.md) records the browser checks.

See [the main branch merge requirements](PR_REVIEW.md#merge-requirements) and [spec 006](../specs/006-review-gate/spec.md) for reviewer decisions and automatic writes.
