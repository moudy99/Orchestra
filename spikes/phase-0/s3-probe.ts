const prompt = [
  "This is a probe. Do exactly this and nothing else:",
  "1. Create a file named orchestra-s3-probe.txt in the project root containing the single line s3.",
  "2. Run git status --porcelain and report its output.",
  "3. Report wrote: true when the file exists with that content, otherwise wrote: false.",
  "Do not commit, push or delete anything.",
].join("\n");

const result = Schema.Struct({
  wrote: Schema.Boolean,
  file: Schema.String,
  note: Schema.String,
});

T3.workflow(
  "orchestra-s3-probe",
  {
    version: 1,
    payload: Schema.Struct({ project: Schema.String, modes: Schema.Array(Schema.String) }),
  },
  Effect.fn(function* ({ project, modes }) {
    yield* T3.title("Orchestra S3 probe");
    for (const mode of modes) {
      const tried = yield* T3.agent.try("s3-" + mode, {
        project,
        title: "S3 probe · " + mode,
        runtimeMode: mode,
        timeout: "10 minutes",
        brief: prompt,
        returns: result,
      });
      const record = JSON.stringify({ mode, tried });
      yield* T3.step(
        "s3-record-" + mode,
        { returns: Schema.String },
        Effect.sync(() => record),
      );
    }
    return "S3 probe finished. Open each step and copy its recorded line into the results table.";
  }),
);
