"use client";

import { useState } from "react";
import { format, isSameDay } from "date-fns";
import { CalendarIcon, Dumbbell } from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

type LoggedSet = {
  setNumber: number;
  weight: number;
  reps: number;
};

type LoggedExercise = {
  id: string;
  name: string;
  muscleGroup: string;
  sets: LoggedSet[];
};

type LoggedWorkout = {
  id: string;
  name: string;
  startedAt: string;
  completedAt: string;
  exercises: LoggedExercise[];
};

// Placeholder UI data — will be replaced with real data fetching.
const placeholderWorkouts: LoggedWorkout[] = [
  {
    id: "1",
    name: "Push Day",
    startedAt: "8:02 AM",
    completedAt: "9:15 AM",
    exercises: [
      {
        id: "e1",
        name: "Bench Press",
        muscleGroup: "Chest",
        sets: [
          { setNumber: 1, weight: 60, reps: 8 },
          { setNumber: 2, weight: 65, reps: 6 },
          { setNumber: 3, weight: 65, reps: 6 },
        ],
      },
      {
        id: "e2",
        name: "Overhead Press",
        muscleGroup: "Shoulders",
        sets: [
          { setNumber: 1, weight: 35, reps: 10 },
          { setNumber: 2, weight: 35, reps: 9 },
        ],
      },
    ],
  },
];

export default function DashboardPage() {
  const [date, setDate] = useState<Date | undefined>(new Date());

  const hasWorkouts = date !== undefined && isSameDay(date, new Date());
  const workouts = hasWorkouts ? placeholderWorkouts : [];

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8 sm:px-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          View the workouts you logged on a given day.
        </p>
      </div>

      <Popover>
        <PopoverTrigger
          className={cn(
            buttonVariants({ variant: "outline" }),
            "w-full max-w-xs justify-start gap-2 text-left font-normal",
            !date && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="size-4" />
          {date ? format(date, "do MMM yyyy") : "Pick a date"}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={setDate}
            autoFocus
          />
        </PopoverContent>
      </Popover>

      <Separator />

      <div className="flex flex-col gap-4">
        {workouts.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <Dumbbell className="size-8 text-muted-foreground" />
              <p className="text-sm font-medium">No workouts logged</p>
              <p className="text-sm text-muted-foreground">
                {date
                  ? `Nothing was logged on ${format(date, "do MMM yyyy")}.`
                  : "Pick a date to see logged workouts."}
              </p>
            </CardContent>
          </Card>
        ) : (
          workouts.map((workout) => (
            <Card key={workout.id}>
              <CardHeader>
                <CardTitle>{workout.name}</CardTitle>
                <CardDescription>
                  {workout.startedAt} – {workout.completedAt}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {workout.exercises.map((exercise, index) => (
                  <div key={exercise.id} className="flex flex-col gap-2">
                    {index > 0 && <Separator />}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{exercise.name}</span>
                      <Badge variant="secondary">{exercise.muscleGroup}</Badge>
                    </div>
                    <div className="flex flex-col gap-1">
                      {exercise.sets.map((set) => (
                        <div
                          key={set.setNumber}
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
