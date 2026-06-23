"use client";

import { useEffect, useState, useTransition } from "react";

import { getTriageQueueStatus } from "@/app/actions/queue";
import { runTriageTest, type TriageTestActionResult } from "@/app/actions/triage";
import type { QueueSnapshot } from "@/lib/ai/triage-request-queue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";

const exampleMessages = [
  {
    label: "Billing",
    text: "I was charged twice for my subscription this month. Please refund the duplicate payment.",
  },
  {
    label: "Chat",
    text: `Customer: Hi, my order #4521 never arrived.
Agent: Sorry about that. Can you confirm your shipping address?
Customer: Yes, it's still the same address on file.`,
  },
  {
    label: "Email",
    text: `From: alice@example.com
Subject: Cannot log in
Date: Mon, 12 May 2025 10:00:00 -0400

I reset my password twice but still cannot access my account.`,
  },
];

export function TriageTestPanel() {
  const [text, setText] = useState(exampleMessages[0]?.text ?? "");
  const [result, setResult] = useState<TriageTestActionResult | null>(null);
  const [queueStatus, setQueueStatus] = useState<QueueSnapshot | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isPending) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void refreshQueueStatus();
    }, 800);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isPending]);

  async function refreshQueueStatus() {
    const status = await getTriageQueueStatus();
    setQueueStatus(status);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(null);
  
    void refreshQueueStatus();
  
    const response = await runTriageTest(text);
  
    console.log("🔥 FULL TRIAGE RESPONSE:");
    console.log(JSON.stringify(response, null, 2));
  
    setResult(response);
  
    await refreshQueueStatus();
  }
  return (
    <div className="space-y-6">
      <QueueStatusCard status={queueStatus} isPending={isPending} onRefresh={refreshQueueStatus} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="triage-input">Support message</Label>
          <Textarea
            id="triage-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Type or paste a customer message, chat transcript, or email thread..."
            rows={10}
            className="min-h-40 font-mono text-sm"
          />
          <p className="text-xs text-muted-foreground">
            Requests are queued one batch at a time. Set{" "}
            <code className="rounded bg-muted px-1">MOCK_TRIAGE=true</code> to test without API quota.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {exampleMessages.map((example) => (
            <Button
              key={example.label}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setText(example.text)}
            >
              {example.label} example
            </Button>
          ))}
        </div>

        <Button type="submit" disabled={isPending || !text.trim()}>
          {isPending ? "Running triage..." : "Run triage"}
        </Button>
      </form>

      {result ? <TriageTestResults result={result} /> : null}
    </div>
  );
}

function QueueStatusCard({
  status,
  isPending,
  onRefresh,
}: {
  status: QueueSnapshot | null;
  isPending: boolean;
  onRefresh: () => Promise<void>;
}) {
  const processingLabel = status?.isProcessing || isPending ? "processing" : "idle";

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">AI request queue</CardTitle>
            <CardDescription>One Gemini batch runs at a time with 500–1000ms spacing.</CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void onRefresh()}>
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={processingLabel === "processing" ? "default" : "secondary"}>
            {processingLabel}
          </Badge>
          <Badge variant="outline">Queue length: {status?.queueLength ?? 0}</Badge>
        </div>

        <div className="grid gap-3 text-sm sm:grid-cols-4">
          <StatusMetric label="Pending" value={status?.pendingCount ?? 0} />
          <StatusMetric label="Processing" value={status?.processingCount ?? 0} />
          <StatusMetric label="Completed" value={status?.completedCount ?? 0} />
          <StatusMetric label="Failed" value={status?.failedCount ?? 0} />
        </div>

        {status?.currentJob ? (
          <div className="rounded-md border bg-muted/30 p-3 text-sm">
            <p className="font-medium">Currently processing</p>
            <p className="text-muted-foreground">
              {status.currentJob.label} · {status.currentJob.messageCount} message(s)
              {status.currentJob.batchIndex && status.currentJob.batchCount
                ? ` · batch ${status.currentJob.batchIndex}/${status.currentJob.batchCount}`
                : null}
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No batch is processing right now.</p>
        )}

        {status && status.jobs.length > 0 ? (
          <>
            <Separator />
            <div className="space-y-2">
              <p className="text-sm font-medium">Recent jobs</p>
              {status.jobs.slice(0, 5).map((job) => (
                <div
                  key={job.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
                >
                  <span>{job.label}</span>
                  <JobStatusBadge status={job.status} />
                </div>
              ))}
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

function StatusMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border px-3 py-2">
      <p className="text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}

function JobStatusBadge({ status }: { status: QueueSnapshot["jobs"][number]["status"] }) {
  if (status === "processing") {
    return <Badge>processing</Badge>;
  }

  if (status === "pending") {
    return <Badge variant="secondary">pending</Badge>;
  }

  if (status === "failed") {
    return <Badge variant="destructive">failed</Badge>;
  }

  return <Badge variant="outline">completed</Badge>;
}

function TriageTestResults({ result }: { result: TriageTestActionResult }) {
  if (!result.success) {
    return (
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-destructive">Triage failed</CardTitle>
          <CardDescription>{result.error}</CardDescription>
        </CardHeader>
        {result.extraction ? (
          <CardContent>
            <ExtractionSummary extraction={result.extraction} />
          </CardContent>
        ) : null}
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {result.mockMode ? (
        <Card className="border-amber-500/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Mock triage mode</CardTitle>
            <CardDescription>
              Results were generated locally without calling Groq (MOCK_TRIAGE=true).
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      {result.extraction ? <ExtractionSummary extraction={result.extraction} /> : null}

      {result.metrics && result.metrics.length > 0 ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Request metrics</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
            {result.metrics.map((metric) => (
              <div key={metric.requestId}>
                <p className="font-medium text-foreground">{metric.latencyMs}ms latency</p>
                <p>{metric.totalTokens} tokens (est.)</p>
                <p>{metric.messageCount} message(s)</p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-3">
        <h3 className="text-sm font-medium">Classification results</h3>
        {result.classifications?.map((classification) => (
          <ClassificationCard key={classification.id} classification={classification} />
        ))}
      </div>
    </div>
  );
}

function ExtractionSummary({
  extraction,
}: {
  extraction: NonNullable<TriageTestActionResult["extraction"]>;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Extraction</CardTitle>
        <CardDescription>
          Strategy: {extraction.strategy} · Confidence: {extraction.confidence} ·{" "}
          {extraction.messages.length} message(s)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {extraction.warnings.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {extraction.warnings.map((warning) => (
              <Badge key={`${warning.code}-${warning.message}`} variant="outline">
                {warning.code}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No extraction warnings.</p>
        )}

        <Separator />

        <div className="space-y-2">
          {extraction.messages.map((message) => (
            <div key={message.id} className="rounded-md border bg-muted/30 p-3 text-sm">
              <p className="mb-1 font-mono text-xs text-muted-foreground">{message.id}</p>
              <p>{message.text}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ClassificationCard({
  classification,
}: {
  classification: NonNullable<TriageTestActionResult["classifications"]>[number];
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-base">{classification.id}</CardTitle>
          <Badge>{classification.category}</Badge>
          <Badge variant="secondary">{classification.priority}</Badge>
          {classification.needs_human ? (
            <Badge variant="destructive">Needs human</Badge>
          ) : (
            <Badge variant="outline">Auto-route</Badge>
          )}
          <Badge variant="outline">{Math.round(classification.confidence * 100)}% confidence</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div>
          <p className="font-medium">Summary</p>
          <p className="text-muted-foreground">{classification.summary}</p>
        </div>
        <div>
          <p className="font-medium">Suggested action</p>
          <p className="text-muted-foreground">{classification.suggested_action}</p>
        </div>
      </CardContent>
    </Card>
  );
}
