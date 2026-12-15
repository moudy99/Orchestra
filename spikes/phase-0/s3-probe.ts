const mode = Schema.Literals(["approval-required", "auto-accept-edits", "auto", "full-access"]);

const result = Schema.Struct({
  wrote: Schema.Boolean,
  note: Schema.String,
});

function promptFor(file: string) {
  return [
    "This is a probe. Do exactly this and nothing else:",
    "1. Create a file named " + file + " in the project root containing the single line s3.",
    "2. Run git status --porcelain and report its output in note.",
    "3. Report wrote: true when the file exists with that content, otherwise wrote: false.",
    "Do not commit, push or delete anything.",
  ].join("\n");
}

T3.workflow(
  "orchestra-s3-probe",
  {
    version: 1,
    payload: Schema.Struct({
      project: Schema.String,
      modes: Schema.Array(mode),
      models: Schema.Array(Schema.Struct({ instanceId: Schema.String, model: Schema.String })),
    }),
  },
  Effect.fn(function* ({ project, modes, models }) {
    yield* T3.title("Orchestra S3 probe");
    for (const model of models) {
      for (const runtimeMode of modes) {
        const provider = model.instanceId.replace(/[^A-Za-z0-9_-]/g, "-");
        const file = "orchestra-s3-probe-" + provider + "-" + runtimeMode + ".txt";
        const name = "s3-" + model.instanceId + "-" + runtimeMode;
        const tried = yield* T3.agent.try(name, {
          project,
          title: "S3 probe · " + model.model + " · " + runtimeMode,
          model,
          runtimeMode,
          timeout: "10 minutes",
          brief: promptFor(file),
          returns: result,
        });
        const record = JSON.stringify({
          provider: model.instanceId,
          model: model.model,
          runtimeMode,
          file,
          tried,
        });
        yield* T3.step(
          "s3-record-" + model.instanceId + "-" + runtimeMode,
          { returns: Schema.String },
          Effect.sync(() => record),
        );
      }
    }
    return "S3 probe finished. Open each record step and copy its line into the results table.";
  }),
);
