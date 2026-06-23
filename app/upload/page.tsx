import type { Metadata } from "next";

import { TriageTestPanel } from "@/components/upload/triage-test-panel";
import { UploadForm } from "@/components/upload/upload-form";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Upload Center",
  description: "Ingest support tickets and conversation data for AI triage",
};

export default function UploadCenterPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Support Triage"
        description="Type a message to test triage live, or upload ticket data for batch ingestion."
      />

      <Card>
        <CardHeader>
          <CardTitle>Triage test</CardTitle>
          <CardDescription>
            Paste or type a support message to extract messages and classify with Gemini.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TriageTestPanel />
        </CardContent>
      </Card>

     
    </div>
  );
}
