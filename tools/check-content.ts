import { CONTENT } from '../src/content';
import { formatContentError, validateContent } from '../src/content/validate';

const errors = validateContent(CONTENT);
for (const e of errors) console.error(formatContentError(e));
if (errors.length > 0) {
  console.error(`content check: ${errors.length} problem(s)`);
  process.exit(1);
}
console.log('content check: ok');
