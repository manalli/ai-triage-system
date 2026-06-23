import { parseDocument } from "../lib/parsers/document/parse-document";

const cases = [
  { name: "sample.txt", content: Buffer.from("Hello support team\nTicket #123") },
  {
    name: "sample.json",
    content: Buffer.from(JSON.stringify({ subject: "Billing issue", body: "Charged twice" })),
  },
  {
    name: "sample.csv",
    content: Buffer.from("id,subject\n1,Login failure\n2,Refund request"),
  },
  {
    name: "sample.html",
    content: Buffer.from(
      "<html><head><title>Help</title></head><body><p>Need help</p></body></html>",
    ),
  },
  { name: "bad.json", content: Buffer.from("{invalid json") },
  { name: "unknown.bin", content: Buffer.from([0, 1, 2, 3, 4, 5, 6, 7, 8]) },
];

async function main() {
  for (const testCase of cases) {
    const result = await parseDocument({ name: testCase.name, content: testCase.content });
    console.log(
      JSON.stringify({
        file: testCase.name,
        sourceType: result.sourceType,
        textLen: result.extractedText.length,
        errors: result.errors,
      }),
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
