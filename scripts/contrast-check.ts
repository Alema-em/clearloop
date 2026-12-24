import { checkContrast } from "../src/ui/contrast";

const results = checkContrast();
for (const row of results) {
  const mark = row.pass ? "pass" : "FAIL";
  console.log(`${mark}  ${row.ratio.toFixed(2)}  ${row.name}  ${row.foreground} on ${row.background}  min ${row.minimum}`);
}
const failed = results.filter((row) => !row.pass);
if (failed.length > 0) {
  console.error(`${failed.length} contrast pair(s) failed`);
  process.exit(1);
}
