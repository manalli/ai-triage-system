import type { TriageResult } from "@/lib/validators/ticket";

export type GroundTruthLabel = {
  ticketId: string;
  expectedPriority: TriageResult["priority"];
  expectedCategory: TriageResult["category"];
};

export type EvaluationMetrics = {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
};

export type EvaluationRun = {
  id: string;
  runAt: string;
  datasetName: string;
  metrics: EvaluationMetrics;
};

export type EvaluationRunner = {
  run: (predictions: TriageResult[], groundTruth: GroundTruthLabel[]) => EvaluationRun;
};
