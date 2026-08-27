"use server";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { z } from "zod";

import { updateWorkout } from "@/src/data/workouts";

const updateWorkoutSchema = z.object({
  workoutId: z.string().uuid(),
  name: z.string().min(1).max(100),
  startedAt: z.coerce.date(),
});

export async function updateWorkoutAction(formData: FormData) {
  const { userId } = await auth.protect();

  const { workoutId, name, startedAt } = updateWorkoutSchema.parse({
    workoutId: formData.get("workoutId"),
    name: formData.get("name"),
    startedAt: formData.get("startedAt"),
  });

  await updateWorkout(userId, workoutId, name, startedAt);

  redirect("/dashboard");
}
