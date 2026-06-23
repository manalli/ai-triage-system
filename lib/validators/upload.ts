import { z } from "zod";

export const uploadFormSchema = z.object({
  batchName: z.string().min(1, "Batch name is required"),
  notes: z.string().optional(),
});

export type UploadFormValues = z.infer<typeof uploadFormSchema>;
