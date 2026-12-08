import { describe, it } from "vitest";

describe("ASM-21–ASM-27: local database and snapshot lifecycle", () => {
  it.todo("ASM-21: snapshots persist in the local Room database without cloud upload");
  it.todo("ASM-22: each snapshot has a stable unique identifier and provenance");
  it.todo("ASM-23: duplicate snapshot identifiers are rejected safely");
  it.todo("ASM-24: snapshots are retrieved in deterministic chronological order");
  it.todo("ASM-25: database corruption or migration failure triggers non-destructive recovery");
  it.todo("ASM-26: recovery preserves recoverable user data and never silently clears the database");
  it.todo("ASM-27: snapshot deletion occurs only after explicit user direction and confirmation");
});
