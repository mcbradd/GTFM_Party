import { relative, sep } from "node:path";
import type { TestEvent } from "node:test/reporters";

// Emit structured observations. Text printed by a test is never a test result.
export default async function* report(events: AsyncIterable<TestEvent>) {
  const passed: string[] = [];
  const failures: string[] = [];
  const summaries = [];
  for await (const { type, data } of events) {
    if (type === "test:pass" && !data.skip && !data.todo) passed.push(data.name);
    if (type === "test:fail") failures.push(`${data.name}: ${data.details.error?.message}`);
    if (type === "test:summary")
      summaries.push({
        ...data,
        file: data.file && relative(process.cwd(), data.file).split(sep).join("/"),
      });
    if (type === "test:stderr" || type === "test:stdout") process.stderr.write(data.message);
  }
  yield JSON.stringify({ passed: passed.sort(), failures, summaries });
}
