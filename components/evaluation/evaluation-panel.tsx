import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const metricPlaceholders = [
  { label: "Accuracy", value: "—" },
  { label: "Precision", value: "—" },
  { label: "Recall", value: "—" },
  { label: "F1 Score", value: "—" },
] as const;

export function EvaluationPanel() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">Pending benchmark run</Badge>
        <Badge variant="outline">No ground-truth dataset loaded</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metricPlaceholders.map((metric) => (
          <Card key={metric.label}>
            <CardHeader className="pb-2">
              <CardDescription>{metric.label}</CardDescription>
              <CardTitle className="text-3xl">{metric.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Evaluation Runs</CardTitle>
          <CardDescription>Historical model performance across triage categories</CardDescription>
        </CardHeader>
        <CardContent>
          <Separator className="mb-4" />
          <p className="text-sm text-muted-foreground">
            Evaluation results will be rendered here once the evaluation module is connected.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
