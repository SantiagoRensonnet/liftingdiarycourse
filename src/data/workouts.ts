import { db } from "@/src/db";
import { workouts } from "@/src/db/schema";

export async function createWorkout(
  userId: string,
  name: string,
  startedAt: Date
): Promise<{ id: string }> {
  const [workout] = await db
    .insert(workouts)
    .values({ userId, name, startedAt })
    .returning({ id: workouts.id });

  return workout;
}
