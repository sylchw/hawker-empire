import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { parseSync } from 'oxc-parser';

export interface Violation {
  readonly file: string;
  readonly line: number;
  readonly column: number;
  readonly message: string;
}

const BANNED_MATH = new Set([
  'random', 'pow', 'exp', 'expm1', 'log', 'log2', 'log10', 'log1p', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'atan2', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh', 'cbrt', 'hypot',
]);

const BANNED_GLOBALS = new Set([
  'Date', 'performance', 'Intl', 'window', 'document', 'globalThis', 'self', 'navigator', 'location', 'localStorage',
  'sessionStorage', 'indexedDB', 'fetch', 'XMLHttpRequest', 'WebSocket', 'setTimeout', 'setInterval',
  'requestAnimationFrame', 'process', 'crypto',
]);

const BANNED_METHODS = new Set([
  'localeCompare', 'toLocaleString', 'toLocaleDateString', 'toLocaleTimeString', 'toLocaleUpperCase', 'toLocaleLowerCase',
]);

type Node = { type: string; start: number; end: number; [key: string]: unknown };

function isNode(v: unknown): v is Node {
  return typeof v === 'object' && v !== null && typeof (v as Node).type === 'string';
}

function propName(member: Node): string | null {
  const prop = member.property as Node;
  if (!member.computed && prop.type === 'Identifier') return prop.name as string;
  if (member.computed && prop.type === 'Literal' && typeof prop.value === 'string') return prop.value;
  return null;
}

/** True when an Identifier is a name binding or key, not a value reference. */
function isNonReference(parent: Node | null, key: string): boolean {
  if (!parent) return false;
  switch (parent.type) {
    case 'MemberExpression':
      return key === 'property' && !parent.computed;
    case 'Property':
    case 'PropertyDefinition':
    case 'MethodDefinition':
    case 'TSPropertySignature':
    case 'TSMethodSignature':
      return key === 'key' && !parent.computed && !(parent.type === 'Property' && parent.shorthand);
    case 'ImportSpecifier':
    case 'ExportSpecifier':
    case 'TSQualifiedName':
    case 'LabeledStatement':
    case 'BreakStatement':
    case 'ContinueStatement':
      return true;
    default:
      return false;
  }
}

function lineCol(source: string, offset: number): { line: number; column: number } {
  let line = 1;
  let last = -1;
  for (let i = 0; i < offset; i++) {
    if (source.charCodeAt(i) === 10) {
      line++;
      last = i;
    }
  }
  return { line, column: offset - last };
}

function importAllowed(file: string, spec: string, simRoot: string, contentRoot: string): boolean {
  if (spec === 'vitest' && file.endsWith('.test.ts')) return true;
  if (!spec.startsWith('.')) return false;
  const target = resolve(dirname(file), spec);
  const inside = (root: string) => target === root || target.startsWith(root + sep);
  return inside(simRoot) || inside(contentRoot);
}

export function lintSimSource(file: string, source: string, simRoot: string, contentRoot: string): Violation[] {
  const out: Violation[] = [];
  const parsed = parseSync(file, source);
  const report = (node: Node, message: string) => {
    const { line, column } = lineCol(source, node.start);
    out.push({ file, line, column, message });
  };
  for (const err of parsed.errors) out.push({ file, line: 0, column: 0, message: `parse error: ${err.message}` });

  const visit = (node: Node, parent: Node | null, key: string) => {
    switch (node.type) {
      case 'MemberExpression': {
        const obj = node.object as Node;
        const name = propName(node);
        if (obj.type === 'Identifier' && obj.name === 'Math' && name !== null && BANNED_MATH.has(name)) {
          report(node, `Math.${name} is banned in src/sim: use lookup tables or the seeded generator`);
        }
        if (name !== null && BANNED_METHODS.has(name)) report(node, `${name} is banned in src/sim: use plain comparison`);
        break;
      }
      case 'BinaryExpression':
      case 'AssignmentExpression':
        if (node.operator === '**' || node.operator === '**=') report(node, `${node.operator} is banned in src/sim: use lookup tables`);
        break;
      case 'Identifier': {
        const name = node.name as string;
        if (BANNED_GLOBALS.has(name) && !isNonReference(parent, key)) {
          report(node, `${name} is banned in src/sim: pass values in as actions`);
        }
        if (name === 'Math' && parent?.type !== 'MemberExpression' && !isNonReference(parent, key)) {
          report(node, 'Math may only be used as Math.<allowed function> in src/sim');
        }
        break;
      }
      case 'ImportDeclaration':
      case 'ExportAllDeclaration':
      case 'ExportNamedDeclaration':
      case 'ImportExpression': {
        const src = node.source as Node | null;
        if (src && src.type === 'Literal' && typeof src.value === 'string') {
          if (!importAllowed(file, src.value, simRoot, contentRoot)) {
            report(node, `import "${src.value}" is not allowed in src/sim: only src/sim and src/content`);
          }
        } else if (src) {
          report(node, 'dynamic import paths are not allowed in src/sim');
        }
        break;
      }
      case 'CallExpression': {
        const callee = node.callee as Node;
        if (callee.type === 'Identifier' && (callee.name === 'require' || callee.name === 'eval')) {
          report(node, `${callee.name} is not allowed in src/sim`);
        }
        break;
      }
      case 'NewExpression': {
        const callee = node.callee as Node;
        if (callee.type === 'Identifier' && callee.name === 'Function') report(node, 'new Function is not allowed in src/sim');
        break;
      }
    }
    for (const [k, v] of Object.entries(node)) {
      if (Array.isArray(v)) {
        for (const child of v) if (isNode(child)) visit(child, node, k);
      } else if (isNode(v)) {
        visit(v, node, k);
      }
    }
  };
  visit(parsed.program as unknown as Node, null, '');
  return out;
}

function listTs(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listTs(full));
    else if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out.sort();
}

export function lintSimTree(repoRoot: string): Violation[] {
  const simRoot = resolve(repoRoot, 'src/sim');
  const contentRoot = resolve(repoRoot, 'src/content');
  return listTs(simRoot).flatMap((file) => lintSimSource(file, readFileSync(file, 'utf8'), simRoot, contentRoot));
}

export function formatViolation(v: Violation, repoRoot: string): string {
  return `${relative(repoRoot, v.file)}:${v.line}:${v.column} ${v.message}`;
}
