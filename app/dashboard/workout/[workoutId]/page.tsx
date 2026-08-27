import { auth } from "@clerk/nextjs/server";
import { format } from "date-fns";
import { notFound } from "next/navigation";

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
import { getWorkoutById } from "@/src/data/workouts";

import { updateWorkoutAction } from "./actions";

export default async function EditWorkoutPage(
  props: PageProps<"/dashboard/workout/[workoutId]">
) {
  const { userId } = await auth.protect();
  const { workoutId } = await props.params;

  const workout = await getWorkoutById(userId, workoutId);
  if (!workout) notFound();

  const defaultStartedAt = format(workout.startedAt, "yyyy-MM-dd'T'HH:mm");

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8 sm:px-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Edit Workout
        </h1>
        <p className="text-sm text-muted-foreground">
          Update your workout&apos;s details.
        </p>
      </div>

      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>Workout details</CardTitle>
          <CardDescription>
            Update your workout&apos;s name and start time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={updateWorkoutAction} className="flex flex-col gap-4">
            <input type="hidden" name="workoutId" value={workout.id} />
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Workout name</Label>
              <Input
                id="name"
                name="name"
                type="text"
                maxLength={100}
                placeholder="e.g. Push day"
                defaultValue={workout.name ?? ""}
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
            <Button type="submit">Save changes</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
