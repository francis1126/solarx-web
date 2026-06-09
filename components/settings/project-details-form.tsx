"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  ProjectDetailsSchema, 
  ProjectDetailsPayload, 
} from "@/lib/validations/settings";
import { updateProjectDetails } from "@/actions/settings";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";

interface ProjectDetailsFormProps {
  projectId: string;
  initialData: ProjectDetailsPayload;
}

export function ProjectDetailsForm({ projectId, initialData }: ProjectDetailsFormProps) {
  const [isPending, setIsPending] = useState(false);

  const form = useForm<ProjectDetailsPayload>({
    resolver: zodResolver(ProjectDetailsSchema),
    defaultValues: initialData,
  });

  useEffect(() => {
    form.reset(initialData);
  }, [initialData]);

  async function onSubmit(values: ProjectDetailsPayload) {
    setIsPending(true);
    try {
      const result = await updateProjectDetails(projectId, values);
      if (result.success) {
        toast.success("Project details updated successfully");
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
      console.error(error);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Card className="bg-bg-surface border-border-default">
      <CardHeader>
        <CardTitle className="text-text-primary">Project Details</CardTitle>
        <CardDescription className="text-text-muted">
          Update your project identification and location for AI analysis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-text-primary">Project Name</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      className="bg-bg-base border-border-default text-text-primary"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-text-primary">Description</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      value={field.value ?? ""}
                      className="bg-bg-base border-border-default text-text-primary"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="latitude"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-text-primary">Latitude</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.000001"
                        {...field} 
                        value={field.value === null || field.value === undefined || Number.isNaN(field.value) ? "" : field.value}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "") {
                            field.onChange(null);
                          } else {
                            const parsed = parseFloat(val);
                            field.onChange(Number.isNaN(parsed) ? null : parsed);
                          }
                        }}
                        className="bg-bg-base border-border-default text-text-primary"
                      />
                    </FormControl>
                    <FormDescription className="text-text-muted">
                      Used for sun position calculation.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="longitude"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-text-primary">Longitude</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.000001"
                        {...field} 
                        value={field.value === null || field.value === undefined || Number.isNaN(field.value) ? "" : field.value}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "") {
                            field.onChange(null);
                          } else {
                            const parsed = parseFloat(val);
                            field.onChange(Number.isNaN(parsed) ? null : parsed);
                          }
                        }}
                        className="bg-bg-base border-border-default text-text-primary"
                      />
                    </FormControl>
                    <FormDescription className="text-text-muted">
                      Coordinates: -180 to 180.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Button 
              type="submit" 
              disabled={isPending}
              className="bg-accent-primary hover:opacity-90 text-black font-medium"
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
