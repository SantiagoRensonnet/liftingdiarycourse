import { readFileSync } from "fs";
import { join } from "path";
import { db } from "./index";
import { exercises, setTypes, sets, workoutExercises, workouts } from "./schema";

const defaultSetTypes = ["warmup", "working", "failure", "drop"];

const exampleExercises = [
  { name: "Bench Press", muscleGroup: "chest" },
  { name: "Squat", muscleGroup: "legs" },
  { name: "Deadlift", muscleGroup: "back" },
  { name: "Overhead Press", muscleGroup: "shoulders" },
  { name: "Barbell Row", muscleGroup: "back" },
  { name: "Pull-up", muscleGroup: "back" },
  { name: "Bicep Curl", muscleGroup: "arms" },
];

const workoutNames = ["Push Day", "Pull Day", "Leg Day", "Upper Body", "Full Body"];

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

function getUserIds(): string[] {
  const csvPath = join(__dirname, "..", "..", "fake_accounts.csv");
  const lines = readFileSync(csvPath, "utf-8").trim().split("\n");
  return lines.slice(1).map((line) => line.split(",")[0].trim());
}

async function seedExampleData() {
  const userIds = getUserIds();

  await db.insert(setTypes).values(defaultSetTypes.map((name) => ({ name }))).onConflictDoNothing();
  const allSetTypes = await db.select().from(setTypes);

  await db.insert(exercises).values(exampleExercises).onConflictDoNothing();
  const allExercises = await db.select().from(exercises);

  for (const userId of userIds) {
    const numWorkouts = randInt(5, 8);

    for (let w = 0; w < numWorkouts; w++) {
      const daysAgo = randInt(0, 28);
      const startedAt = new Date();
      startedAt.setDate(startedAt.getDate() - daysAgo);
      const completedAt = new Date(startedAt.getTime() + randInt(30, 90) * 60 * 1000);

      const [workout] = await db
        .insert(workouts)
        .values({
          userId,
          name: randomChoice(workoutNames),
          startedAt,
          completedAt,
        })
        .returning();

      const numExercises = randInt(3, 5);
      const workoutExercisesList = [...allExercises]
        .sort(() => Math.random() - 0.5)
        .slice(0, numExercises);

      for (let e = 0; e < workoutExercisesList.length; e++) {
        const [we] = await db
          .insert(workoutExercises)
          .values({
            workoutId: workout.id,
            exerciseId: workoutExercisesList[e].id,
            order: e + 1,
          })
          .returning();

        const numSets = randInt(3, 4);
        const setValues = Array.from({ length: numSets }, (_, i) => ({
          workoutExerciseId: we.id,
          setTypeId: randomChoice(allSetTypes).id,
          setNumber: i + 1,
          weight: String(randInt(20, 140)),
          reps: randInt(4, 12),
          restSeconds: randInt(60, 180),
        }));

        await db.insert(sets).values(setValues);
      }
    }
  }

  console.log(`Seeded example data for ${userIds.length} user(s).`);
}

seedExampleData();
