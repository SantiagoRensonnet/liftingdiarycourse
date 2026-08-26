import { auth } from "@clerk/nextjs/server";
import { format, isValid, parse } from "date-fns";
import { Dumbbell } from "lucide-react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getWorkoutsForUserOnDate } from "@/data/workouts";

import { DashboardDatePicker } from "./date-picker";

function resolveDate(dateParam: string | string[] | undefined): Date {
  if (typeof dateParam === "string") {
    const parsed = parse(dateParam, "yyyy-MM-dd", new Date());
    if (isValid(parsed)) return parsed;
  }
  return new Date();
}

export default async function DashboardPage(props: PageProps<"/dashboard">) {
  const { userId } = await auth();
  const searchParams = await props.searchParams;
  const date = resolveDate(searchParams.date);

  console.log(date);
  
  const workouts = userId ? await getWorkoutsForUserOnDate(userId, date) : [];

  console.log(workouts);
  

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8 sm:px-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          View the workouts you logged on a given day.
        </p>
      </div>

      <DashboardDatePicker selectedDate={date} />

      <Separator />

      <div className="flex flex-col gap-4">
        {workouts.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <Dumbbell className="size-8 text-muted-foreground" />
              <p className="text-sm font-medium">No workouts logged</p>
              <p className="text-sm text-muted-foreground">
                {`Nothing was logged on ${format(date, "do MMM yyyy")}.`}
              </p>
            </CardContent>
          </Card>
        ) : (
          workouts.map((workout) => (
            <Card key={workout.id}>
              <CardHeader>
                <CardTitle>{workout.name ?? "Workout"}</CardTitle>
                <CardDescription>
                  {format(workout.startedAt, "do MMM yyyy")}
                  {workout.completedAt
                    ? ` · ${format(workout.startedAt, "p")} – ${format(workout.completedAt, "p")}`
                    : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {workout.exercises.map((exercise, index) => (
                  <div key={exercise.id} className="flex flex-col gap-2">
                    {index > 0 && <Separator />}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{exercise.name}</span>
                      {exercise.muscleGroup && (
                        <Badge variant="secondary">
                          {exercise.muscleGroup}
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      {exercise.sets.map((set) => (
                        <div
                          key={set.id}
                          className="flex items-center justify-between text-sm text-muted-foreground"
                        >
                          <span>Set {set.setNumber}</span>
                          <span>
                            {set.weight}kg × {set.reps} reps
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
