// Run from the public project root. Exit nonzero before publishing reserved ORBIT material.
import { statSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const reserved = /(?:^|[\/"'`])(?:internal-reviews?|orbit-reviews?|dealmatch-review|orbit\/(?:reviews?|governance)|DealMatch-Review-Guide\.md)(?=$|[\/"'`?.#])/i;
const marker = /Internal review · |Create review task|DealMatch-Review-Guide\.md|@\/modules\/governance\/governance/;
const violations = new Set();
function inspect(dir) {
  if (!existsSync(dir)) return;
  if (statSync(dir).isFile()) {
    const data = readFileSync(dir, 'utf8');
    if (reserved.test(data) || marker.test(data)) violations.add(dir);
    return;
  }
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, item.name);
    if (reserved.test(file.replaceAll('\\', '/'))) violations.add(file);
    if (item.isDirectory()) inspect(file);
    else if (item.isFile() && /\.(?:[cm]?[jt]sx?|mdx?|html?|json|xml|map)$/i.test(file)) {
      const content = readFileSync(file, 'utf8');
      if (reserved.test(content) || marker.test(content)) violations.add(file);
    }
  }
}
for (const dir of ['app', 'pages', 'src', 'components', 'content', 'public', ...process.argv.slice(2)]) inspect(dir);
if (violations.size) {
  console.error('Internal review material detected. Remove from public delivery:', [...violations]);
  process.exitCode = 1;
}
