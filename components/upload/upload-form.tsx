"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { uploadFormSchema, type UploadFormValues } from "@/lib/validators/upload";

export function UploadForm() {
  const form = useForm<UploadFormValues>({
    resolver: zodResolver(uploadFormSchema),
    defaultValues: {
      batchName: "",
      notes: "",
    },
  });

  return (
    <form
      onSubmit={form.handleSubmit(() => {
        // Business logic will be implemented in a later phase.
      })}
      className="space-y-6"
    >
      <div className="space-y-2">
        <Label htmlFor="batchName">Batch name</Label>
        <Input
          id="batchName"
          placeholder="e.g. Q2 support export"
          {...form.register("batchName")}
        />
        {form.formState.errors.batchName ? (
          <p className="text-sm text-destructive">{form.formState.errors.batchName.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="file">Ticket file</Label>
        <Input id="file" type="file" accept=".json,.csv,.txt,.pdf" />
        <p className="text-xs text-muted-foreground">File ingestion will be wired to the parser layer.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          placeholder="Optional context for this upload batch"
          {...form.register("notes")}
        />
      </div>

      <Button type="submit">
        Upload batch
      </Button>
    </form>
  );
}
