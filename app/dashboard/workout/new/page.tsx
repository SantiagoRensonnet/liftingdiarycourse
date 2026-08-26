import { auth } from "@clerk/nextjs/server";
import { format } from "date-fns";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createWorkoutAction } from "./actions";

export default async function NewWorkoutPage() {
  await auth.protect();

  const defaultStartedAt = format(new Date(), "yyyy-MM-dd'T'HH:mm");

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8 sm:px-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          New Workout
        </h1>
        <p className="text-sm text-muted-foreground">
          Start logging a new workout.
        </p>
      </div>

      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>Workout details</CardTitle>
          <CardDescription>Give your workout a name and start time.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createWorkoutAction} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Workout name</Label>
              <Input
                id="name"
                name="name"
                type="text"
                maxLength={100}
                placeholder="e.g. Push day"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="startedAt">Start time</Label>
              <Input
                id="startedAt"
                name="startedAt"
                type="datetime-local"
                defaultValue={defaultStartedAt}
                required
              />
            </div>
            <Button type="submit">Create workout</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
