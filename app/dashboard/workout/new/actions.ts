"use server";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createWorkout } from "@/src/data/workouts";

const createWorkoutSchema = z.object({
  name: z.string().min(1).max(100),
  startedAt: z.coerce.date(),
});

export async function createWorkoutAction(formData: FormData) {
  const { userId } = await auth.protect();

  const { name, startedAt } = createWorkoutSchema.parse({
    name: formData.get("name"),
    startedAt: formData.get("startedAt"),
  });

  await createWorkout(userId, name, startedAt);

  redirect("/dashboard");
}
