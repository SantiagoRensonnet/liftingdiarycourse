import { db } from "./index";
import { setTypes } from "./schema";

const defaultSetTypes = ["warmup", "working", "failure", "drop"];

async function seed() {
  await db
    .insert(setTypes)
    .values(defaultSetTypes.map((name) => ({ name })))
    .onConflictDoNothing();
  console.log("Seeded default set types.");
}

seed();
