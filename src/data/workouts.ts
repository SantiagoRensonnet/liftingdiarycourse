import { endOfDay, startOfDay } from "date-fns";
import { and, asc, eq, gte, lte } from "drizzle-orm";

import { db } from "@/src/db";
import { exercises, sets, workoutExercises, workouts } from "@/src/db/schema";

export type WorkoutSet = {
  id: string;
  setNumber: number;
  weight: string | null;
  reps: number | null;
};

export type WorkoutExerciseWithSets = {
  id: string;
  name: string;
  muscleGroup: string | null;
  sets: WorkoutSet[];
};

export type WorkoutWithExercises = {
  id: string;
  name: string | null;
  startedAt: Date;
  completedAt: Date | null;
  exercises: WorkoutExerciseWithSets[];
};

export type Workout = {
  id: string;
  name: string | null;
  startedAt: Date;
};

export async function getWorkoutById(
  userId: string,
  workoutId: string
): Promise<Workout | null> {
  const [workout] = await db
    .select({
      id: workouts.id,
      name: workouts.name,
      startedAt: workouts.startedAt,
    })
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
    .limit(1);

  return workout ?? null;
}

export async function getWorkoutsForUserOnDate(
  userId: string,
  date: Date
): Promise<WorkoutWithExercises[]> {
  const dayStart = startOfDay(date);
  const dayEnd = endOfDay(date);

  const rows = await db
    .select({
      workoutId: workouts.id,
      workoutName: workouts.name,
      startedAt: workouts.startedAt,
      completedAt: workouts.completedAt,
      workoutExerciseId: workoutExercises.id,
      workoutExerciseOrder: workoutExercises.order,
      exerciseId: exercises.id,
      exerciseName: exercises.name,
      exerciseMuscleGroup: exercises.muscleGroup,
      setId: sets.id,
      setNumber: sets.setNumber,
      setWeight: sets.weight,
      setReps: sets.reps,
    })
    .from(workouts)
    .leftJoin(workoutExercises, eq(workoutExercises.workoutId, workouts.id))
    .leftJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
    .leftJoin(sets, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(
      and(
        eq(workouts.userId, userId),
        gte(workouts.startedAt, dayStart),
        lte(workouts.startedAt, dayEnd)
      )
    )
    .orderBy(
      asc(workouts.startedAt),
      asc(workoutExercises.order),
      asc(sets.setNumber)
    );

  const workoutMap = new Map<string, WorkoutWithExercises>();
  const exerciseMap = new Map<string, WorkoutExerciseWithSets>();

  for (const row of rows) {
    let workout = workoutMap.get(row.workoutId);
    if (!workout) {
      workout = {
        id: row.workoutId,
        name: row.workoutName,
        startedAt: row.startedAt,
        completedAt: row.completedAt,
        exercises: [],
      };
      workoutMap.set(row.workoutId, workout);
    }

    if (row.workoutExerciseId && row.exerciseId) {
      let exercise = exerciseMap.get(row.workoutExerciseId);
      if (!exercise) {
        exercise = {
          id: row.workoutExerciseId,
          name: row.exerciseName!,
          muscleGroup: row.exerciseMuscleGroup,
          sets: [],
        };
        exerciseMap.set(row.workoutExerciseId, exercise);
        workout.exercises.push(exercise);
      }

      if (row.setId && row.setNumber != null) {
        exercise.sets.push({
          id: row.setId,
          setNumber: row.setNumber,
          weight: row.setWeight,
          reps: row.setReps,
        });
      }
    }
  }

  return Array.from(workoutMap.values());
}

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

export async function updateWorkout(
  userId: string,
  workoutId: string,
  name: string,
  startedAt: Date
): Promise<void> {
  await db
    .update(workouts)
    .set({ name, startedAt })
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)));
}
