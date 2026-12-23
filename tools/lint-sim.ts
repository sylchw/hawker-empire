import { formatViolation, lintSimTree } from './simLint.ts';

const root = process.cwd();
const violations = lintSimTree(root);
for (const v of violations) console.error(formatViolation(v, root));
if (violations.length > 0) {
  console.error(`sim lint: ${violations.length} problem(s)`);
  process.exit(1);
}
console.log('sim lint: ok');
