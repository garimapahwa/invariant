import { DEMO_QUESTIONS, getDemoQuestion } from "@/lib/questions";
import { DemoClient } from "./DemoClient";

export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const question = getDemoQuestion(q ?? "bookings") ?? DEMO_QUESTIONS[0]!;
  return <DemoClient question={question} />;
}
