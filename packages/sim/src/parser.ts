import { MAX_FUNCTION_CHARS, type ShotMode } from './constants';

/** Compiled expression: (x, y, dy) => value. May return NaN or Infinity. */
export type CompiledFn = (x: number, y: number, dy: number) => number;

export class ParseError extends Error {
  constructor(message: string, public readonly position: number) {
    super(message);
    this.name = 'ParseError';
  }
}

type Tok =
  | { t: 'num'; v: number; p: number }
  | { t: 'id'; v: string; p: number }
  | { t: 'op'; v: string; p: number };

const FUNCS: Record<string, (a: number) => number> = {
  sqrt: Math.sqrt,
  log: Math.log10,
  ln: Math.log,
  abs: Math.abs,
  sin: Math.sin,
  sen: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  tg: Math.tan,
  exp: Math.exp,
  // The calculus update: reciprocal, inverse and hyperbolic trig, and rounding.
  sec: (a) => 1 / Math.cos(a),
  csc: (a) => 1 / Math.sin(a),
  cot: (a) => 1 / Math.tan(a),
  asin: Math.asin,
  arcsin: Math.asin,
  acos: Math.acos,
  arccos: Math.acos,
  atan: Math.atan,
  arctan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  floor: Math.floor,
  ceil: Math.ceil,
  sign: Math.sign,
  sgn: Math.sign,
};
const CONSTS: Record<string, number> = { e: Math.E, pi: Math.PI };
/** Variables: x, y and y' for curves, theta for polar shots, t for parametric shots. */
export type ShotVar = 'x' | 'y' | "y'" | 'theta' | 't';
const VARS = new Set<string>(['x', 'y', "y'", 'theta', 't']);
// log_b(x) is a logarithm with base b. θ is typed straight in as theta.
const IDS = ["y'", ...Object.keys(FUNCS), 'log_', 'pi', 'x', 'y', 'e', 'theta', 'θ', 't'].sort((a, b) => b.length - a.length);

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const s = src.toLowerCase();
  while (i < s.length) {
    const c = s[i]!;
    if (c === ' ' || c === '\t') { i++; continue; }
    if ((c >= '0' && c <= '9') || c === '.' || c === ',') {
      const m = /^(\d+[.,]?\d*|[.,]\d+)/.exec(s.slice(i));
      if (!m) throw new ParseError(`"${c}" isn't a valid number`, i);
      out.push({ t: 'num', v: parseFloat(m[0].replace(',', '.')), p: i });
      i += m[0].length;
      continue;
    }
    if ('+-*/^()|'.includes(c)) { out.push({ t: 'op', v: c, p: i }); i++; continue; }
    const id = IDS.find((n) => s.startsWith(n, i));
    if (id) { out.push({ t: 'id', v: id === 'θ' ? 'theta' : id, p: i }); i += id.length; continue; }
    throw new ParseError(`"${src[i]}" isn't something I can read here`, i);
  }
  return out;
}

export interface ParseOptions {
  /** Which variables are allowed. Defaults to all of x, y, y'. */
  vars?: ReadonlyArray<ShotVar>;
}

/**
 * Parses a math expression into a fast closure. Never uses eval.
 * Precedence: unary minus binds looser than ^, so -x^2 = -(x^2) and 2^-x works.
 * Implicit multiplication is allowed: 2x, 3sin(x), (x+1)(x-1).
 */
export function compile(src: string, opts: ParseOptions = {}): CompiledFn {
  if (src.length > MAX_FUNCTION_CHARS) {
    throw new ParseError(`Too long: the limit is ${MAX_FUNCTION_CHARS} characters`, MAX_FUNCTION_CHARS);
  }
  const allowed = new Set<string>(opts.vars ?? ['x', 'y', "y'"]);
  const toks = tokenize(src);
  if (toks.length === 0) throw new ParseError('Type a function first', 0);
  let pos = 0;
  const peek = () => toks[pos];
  const isOp = (v: string) => { const t = peek(); return !!t && t.t === 'op' && t.v === v; };
  const here = () => peek()?.p ?? src.length;
  // Inside |...| a bar closes the value instead of starting a new one.
  let absDepth = 0;

  function expr(): CompiledFn {
    let l = term();
    while (isOp('+') || isOp('-')) {
      const op = (toks[pos++] as Tok).v;
      const a = l, b = term();
      l = op === '+' ? (x, y, d) => a(x, y, d) + b(x, y, d) : (x, y, d) => a(x, y, d) - b(x, y, d);
    }
    return l;
  }

  function startsFactor(): boolean {
    const t = peek();
    if (!t) return false;
    if (t.t === 'num' || t.t === 'id') return true;
    return t.t === 'op' && (t.v === '(' || (t.v === '|' && absDepth === 0));
  }

  function term(): CompiledFn {
    let l = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const op = (toks[pos++] as Tok).v;
        const a = l, b = unary();
        l = op === '*' ? (x, y, d) => a(x, y, d) * b(x, y, d) : (x, y, d) => a(x, y, d) / b(x, y, d);
      } else if (startsFactor()) {
        const a = l, b = power();
        l = (x, y, d) => a(x, y, d) * b(x, y, d);
      } else return l;
    }
  }

  function unary(): CompiledFn {
    if (isOp('-')) {
      pos++;
      const a = unary();
      return (x, y, d) => -a(x, y, d);
    }
    if (isOp('+')) { pos++; return unary(); }
    return power();
  }

  function power(): CompiledFn {
    const base = atom();
    if (isOp('^')) {
      pos++;
      const ex = unary(); // right associative
      return (x, y, d) => Math.pow(base(x, y, d), ex(x, y, d));
    }
    return base;
  }

  function atom(): CompiledFn {
    const t = peek();
    if (!t) throw new ParseError('The function ends too early', src.length);
    if (t.t === 'num') { pos++; const v = t.v; return () => v; }
    if (t.t === 'op') {
      if (t.v === '(') {
        pos++;
        const inner = expr();
        if (!isOp(')')) throw new ParseError('Missing )', here());
        pos++;
        return inner;
      }
      if (t.v === '|') {
        // |x| is the absolute value.
        pos++;
        absDepth++;
        const inner = expr();
        absDepth--;
        if (!isOp('|')) throw new ParseError('Missing closing |', here());
        pos++;
        return (x, y, d) => Math.abs(inner(x, y, d));
      }
      throw new ParseError(t.v === ')' ? 'Extra )' : `"${t.v}" needs a value before it`, t.p);
    }
    pos++;
    const name = t.v;
    if (name === 'log_') {
      // log_b(x): a logarithm with base b, written as a number straight after log_.
      const b = peek();
      if (!b || b.t !== 'num') throw new ParseError('Write the base after log_, like log_2(x)', here());
      pos++;
      const lnBase = Math.log(b.v);
      const arg = unaryArg('log_' + b.v, t.p);
      return (x, y, d) => Math.log(arg(x, y, d)) / lnBase;
    }
    const fn = FUNCS[name];
    if (fn) {
      const arg = unaryArg(name, t.p);
      return (x, y, d) => fn(arg(x, y, d));
    }
    const c = CONSTS[name];
    if (c !== undefined) return () => c;
    if (VARS.has(name)) {
      if (!allowed.has(name)) {
        throw new ParseError(`${name} can't be used in this mode`, t.p);
      }
      // theta and t take the first slot, like x: each mode has just one of them.
      if (name === 'x' || name === 'theta' || name === 't') return (x) => x;
      if (name === 'y') return (_x, y) => y;
      return (_x, _y, d) => d;
    }
    throw new ParseError(`Unknown name "${name}"`, t.p);
  }

  function unaryArg(name: string, p: number): CompiledFn {
    if (!isOp('(')) throw new ParseError(`${name} needs parentheses, like ${name}(x)`, p);
    return atom();
  }

  const result = expr();
  if (pos < toks.length) {
    const t = toks[pos]!;
    throw new ParseError(t.t === 'op' && t.v === ')' ? 'Extra )' : `Unexpected "${t.v}"`, t.p);
  }
  return result;
}

export function varsForMode(mode: ShotMode): ReadonlyArray<ShotVar> {
  if (mode === 'fn') return ['x'];
  if (mode === 'ode1') return ['x', 'y'];
  if (mode === 'polar') return ['theta'];
  if (mode === 'param') return ['t'];
  return ['x', 'y', "y'"];
}

/** A parametric shot is written as two functions of t, "x(t);y(t)". */
export function splitParam(src: string): [string, string] | null {
  const parts = src.split(';');
  if (parts.length !== 2) return null;
  return [parts[0]!.trim(), parts[1]!.trim()];
}

/** A curve of the shot parameter (theta or t): offsets in field units. */
export type CurveFn = (s: number) => [number, number];

/** Compiles a polar r = f(theta) or a parametric x(t);y(t) shot into points along the curve. */
export function compileCurve(mode: 'polar' | 'param', src: string): CurveFn {
  if (mode === 'polar') {
    const r = compile(src, { vars: ['theta'] });
    return (th) => {
      const v = r(th, 0, 0);
      return [v * Math.cos(th), v * Math.sin(th)];
    };
  }
  const parts = splitParam(src);
  if (!parts || !parts[0] || !parts[1]) throw new ParseError('Write both parts, like t ; t^2', 0);
  const fx = compile(parts[0], { vars: ['t'] });
  let gy: CompiledFn;
  try {
    gy = compile(parts[1], { vars: ['t'] });
  } catch (e) {
    // Point the error at the second part.
    if (e instanceof ParseError) throw new ParseError(e.message, e.position + parts[0].length + 1);
    throw e;
  }
  return (t) => [fx(t, 0, 0), gy(t, 0, 0)];
}

/** Returns an error message for an expression, or null if it parses. */
export function validate(src: string, mode: ShotMode): { message: string; position: number } | null {
  try {
    if (mode === 'polar' || mode === 'param') compileCurve(mode, src);
    else compile(src, { vars: varsForMode(mode) });
    return null;
  } catch (e) {
    if (e instanceof ParseError) return { message: e.message, position: e.position };
    throw e;
  }
}
