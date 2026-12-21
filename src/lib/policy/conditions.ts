import type {
  AttrValue,
  Condition,
  ConditionValue,
  NativeConditionGroup,
  NativeConditions,
  NativeLeafCondition,
  NativeOperator,
  Operator,
} from "./types"

export const OPERATORS: Operator[] = [
  "equals",
  "not-equals",
  "greater-than",
  "greater-than-equals",
  "less-than",
  "less-than-equals",
  "in",
  "not-in",
  "array_contains",
  "array_not_contains",
  "string_contains",
  "array_length",
  "array_length_greater",
  "array_length_less",
  "subset_of",
  "superset_of",
  "intersects_with",
]

/** DSL spelling of each operator. */
export const OP_SYMBOL: Record<Operator, string> = {
  equals: "==",
  "not-equals": "!=",
  "greater-than": ">",
  "greater-than-equals": ">=",
  "less-than": "<",
  "less-than-equals": "<=",
  in: "in",
  "not-in": "not in",
  array_contains: "contains",
  array_not_contains: "not contains",
  string_contains: "string_contains",
  array_length: "array_length",
  array_length_greater: "array_length_greater",
  array_length_less: "array_length_less",
  subset_of: "subset_of",
  superset_of: "superset_of",
  intersects_with: "intersects_with",
}

/** Supported native ABAC operator enum. */
export const NATIVE_OPERATORS: readonly NativeOperator[] = [
  "EQUALS",
  "NOT_EQUALS",
  "EQUALS_REF",
  "NOT_EQUALS_REF",
  "CONTAINS",
  "ARRAY_LENGTH",
  "ARRAY_LENGTH_GREATER",
  "ARRAY_LENGTH_LESS",
  "SUBSET_OF_REF",
  "SUPERSET_OF_REF",
  "INTERSECTS_WITH_REF",
  "CONTAINS_REF",
  "STRING_CONTAINS",
  "STRING_CONTAINS_REF",
  "GREATER_THAN",
  "LESS_THAN",
  "GREATER_THAN_OR_EQUAL",
  "LESS_THAN_OR_EQUAL",
  "GREATER_THAN_REF",
  "LESS_THAN_REF",
  "GREATER_THAN_OR_EQUAL_REF",
  "LESS_THAN_OR_EQUAL_REF",
]

export const NATIVE_OPERATOR_SET = new Set<string>(NATIVE_OPERATORS)

export const REF_NATIVE_OPERATORS = new Set<NativeOperator>([
  "EQUALS_REF",
  "NOT_EQUALS_REF",
  "SUBSET_OF_REF",
  "SUPERSET_OF_REF",
  "INTERSECTS_WITH_REF",
  "CONTAINS_REF",
  "STRING_CONTAINS_REF",
  "GREATER_THAN_REF",
  "LESS_THAN_REF",
  "GREATER_THAN_OR_EQUAL_REF",
  "LESS_THAN_OR_EQUAL_REF",
])

export const NUMERIC_LITERAL_OPERATORS = new Set<NativeOperator>([
  "ARRAY_LENGTH",
  "ARRAY_LENGTH_GREATER",
  "ARRAY_LENGTH_LESS",
  "GREATER_THAN",
  "LESS_THAN",
  "GREATER_THAN_OR_EQUAL",
  "LESS_THAN_OR_EQUAL",
])

const NATIVE_TO_INTERNAL: Record<NativeOperator, Operator> = {
  EQUALS: "equals",
  NOT_EQUALS: "not-equals",
  EQUALS_REF: "equals",
  NOT_EQUALS_REF: "not-equals",
  CONTAINS: "array_contains",
  CONTAINS_REF: "array_contains",
  STRING_CONTAINS: "string_contains",
  STRING_CONTAINS_REF: "string_contains",
  GREATER_THAN: "greater-than",
  GREATER_THAN_REF: "greater-than",
  LESS_THAN: "less-than",
  LESS_THAN_REF: "less-than",
  GREATER_THAN_OR_EQUAL: "greater-than-equals",
  GREATER_THAN_OR_EQUAL_REF: "greater-than-equals",
  LESS_THAN_OR_EQUAL: "less-than-equals",
  LESS_THAN_OR_EQUAL_REF: "less-than-equals",
  ARRAY_LENGTH: "array_length",
  ARRAY_LENGTH_GREATER: "array_length_greater",
  ARRAY_LENGTH_LESS: "array_length_less",
  SUBSET_OF_REF: "subset_of",
  SUPERSET_OF_REF: "superset_of",
  INTERSECTS_WITH_REF: "intersects_with",
}

const INTERNAL_TO_NATIVE: Partial<Record<Operator, { literal?: NativeOperator; ref?: NativeOperator }>> = {
  equals: { literal: "EQUALS", ref: "EQUALS_REF" },
  "not-equals": { literal: "NOT_EQUALS", ref: "NOT_EQUALS_REF" },
  "greater-than": { literal: "GREATER_THAN", ref: "GREATER_THAN_REF" },
  "greater-than-equals": { literal: "GREATER_THAN_OR_EQUAL", ref: "GREATER_THAN_OR_EQUAL_REF" },
  "less-than": { literal: "LESS_THAN", ref: "LESS_THAN_REF" },
  "less-than-equals": { literal: "LESS_THAN_OR_EQUAL", ref: "LESS_THAN_OR_EQUAL_REF" },
  array_contains: { literal: "CONTAINS", ref: "CONTAINS_REF" },
  string_contains: { literal: "STRING_CONTAINS", ref: "STRING_CONTAINS_REF" },
  array_length: { literal: "ARRAY_LENGTH" },
  array_length_greater: { literal: "ARRAY_LENGTH_GREATER" },
  array_length_less: { literal: "ARRAY_LENGTH_LESS" },
  subset_of: { ref: "SUBSET_OF_REF" },
  superset_of: { ref: "SUPERSET_OF_REF" },
  intersects_with: { ref: "INTERSECTS_WITH_REF" },
}

export interface EvalContext {
  user: Record<string, unknown>
  resource: Record<string, unknown>
}

export interface ConditionCheck {
  attribute: string
  op: Operator
  expected: unknown
  actual: unknown
  ok: boolean
}

export const isRef = (v: unknown): v is { ref: string } =>
  typeof v === "object" && v !== null && !Array.isArray(v) && typeof (v as { ref?: unknown }).ref === "string"

export function lookup(ctx: EvalContext, path: string): unknown {
  const [head, ...rest] = path.split(".")
  let cur: unknown = head === "user" ? ctx.user : head === "resource" ? ctx.resource : undefined
  for (const part of rest) {
    if (cur === null || typeof cur !== "object") return undefined
    cur = (cur as Record<string, unknown>)[part]
  }
  return cur
}

/** Equality that also handles stringified literals from native schema conditions (`"true"`, `"5"`, `"null"`). */
const eq = (a: unknown, b: unknown): boolean => {
  if (JSON.stringify(a) === JSON.stringify(b)) return true
  if (a === undefined || b === undefined) return false
  if (a === null && b === "null") return true
  if (b === null && a === "null") return true
  if (a === null || b === null) return false
  if (typeof a === "boolean" && typeof b === "string") return String(a) === b
  if (typeof b === "boolean" && typeof a === "string") return String(b) === a
  if (typeof a === "number" && typeof b === "string") return b.trim() !== "" && Number(b) === a
  if (typeof b === "number" && typeof a === "string") return a.trim() !== "" && Number(a) === b
  return false
}

function toNum(v: unknown): number | undefined {
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v)
    return Number.isFinite(n) ? n : undefined
  }
  return undefined
}

function compare(op: Operator, actual: unknown, expected: unknown): boolean {
  switch (op) {
    case "equals":
      return eq(actual, expected)
    case "not-equals":
      return !eq(actual, expected)
    case "greater-than": {
      const a = toNum(actual)
      const b = toNum(expected)
      return a !== undefined && b !== undefined && a > b
    }
    case "greater-than-equals": {
      const a = toNum(actual)
      const b = toNum(expected)
      return a !== undefined && b !== undefined && a >= b
    }
    case "less-than": {
      const a = toNum(actual)
      const b = toNum(expected)
      return a !== undefined && b !== undefined && a < b
    }
    case "less-than-equals": {
      const a = toNum(actual)
      const b = toNum(expected)
      return a !== undefined && b !== undefined && a <= b
    }
    case "in":
      return Array.isArray(expected) && expected.some((e) => eq(e, actual))
    case "not-in":
      return Array.isArray(expected) && !expected.some((e) => eq(e, actual))
    case "array_contains":
      return Array.isArray(actual) && actual.some((e) => eq(e, expected))
    case "array_not_contains":
      return !Array.isArray(actual) || !actual.some((e) => eq(e, expected))
    case "string_contains":
      return typeof actual === "string" && typeof expected === "string" && actual.includes(expected)
    case "array_length": {
      const n = toNum(expected)
      return Array.isArray(actual) && n !== undefined && actual.length === n
    }
    case "array_length_greater": {
      const n = toNum(expected)
      return Array.isArray(actual) && n !== undefined && actual.length > n
    }
    case "array_length_less": {
      const n = toNum(expected)
      return Array.isArray(actual) && n !== undefined && actual.length < n
    }
    case "subset_of":
      return Array.isArray(actual) && Array.isArray(expected) && actual.every((x) => expected.some((y) => eq(x, y)))
    case "superset_of":
      return Array.isArray(actual) && Array.isArray(expected) && expected.every((y) => actual.some((x) => eq(x, y)))
    case "intersects_with":
      return Array.isArray(actual) && Array.isArray(expected) && actual.some((x) => expected.some((y) => eq(x, y)))
  }
}

/** Evaluates a condition tree, collecting every leaf comparison for the trace. */
export function evaluate(cond: Condition, ctx: EvalContext, checks: ConditionCheck[] = []): boolean {
  if ("allOf" in cond && Array.isArray(cond.allOf)) {
    let ok = true
    for (const c of cond.allOf as Condition[]) ok = evaluate(c, ctx, checks) && ok
    return ok
  }
  if ("anyOf" in cond && Array.isArray(cond.anyOf)) {
    let ok = false
    for (const c of cond.anyOf as Condition[]) ok = evaluate(c, ctx, checks) || ok
    return ok
  }
  let ok = true
  for (const [attribute, ops] of Object.entries(cond as Record<string, Partial<Record<Operator, ConditionValue>>>)) {
    for (const [op, raw] of Object.entries(ops) as [Operator, ConditionValue][]) {
      const expected = isRef(raw) ? lookup(ctx, raw.ref) : raw
      const actual = lookup(ctx, attribute)
      const pass = compare(op, actual, expected)
      checks.push({ attribute, op, expected: isRef(raw) ? `${raw.ref} (${JSON.stringify(expected)})` : expected, actual, ok: pass })
      ok = pass && ok
    }
  }
  return ok
}

/** Every attribute path a condition reads, for validation. */
export function attributesOf(cond: Condition, out: string[] = []): string[] {
  if ("allOf" in cond && Array.isArray(cond.allOf)) (cond.allOf as Condition[]).forEach((c) => attributesOf(c, out))
  else if ("anyOf" in cond && Array.isArray(cond.anyOf)) (cond.anyOf as Condition[]).forEach((c) => attributesOf(c, out))
  else
    for (const [attr, ops] of Object.entries(cond)) {
      out.push(attr)
      for (const v of Object.values(ops as object)) if (isRef(v)) out.push(v.ref)
    }
  return out
}

/** Counts leaf comparisons in a condition tree. */
export function countLeaves(cond: Condition): number {
  if ("allOf" in cond && Array.isArray(cond.allOf)) return (cond.allOf as Condition[]).reduce((n, c) => n + countLeaves(c), 0)
  if ("anyOf" in cond && Array.isArray(cond.anyOf)) return (cond.anyOf as Condition[]).reduce((n, c) => n + countLeaves(c), 0)
  let n = 0
  for (const ops of Object.values(cond)) n += Object.keys(ops as object).length
  return n
}

export function formatValue(v: ConditionValue | AttrValue): string {
  if (isRef(v)) return v.ref
  return JSON.stringify(v)
}

/** Prints a condition tree as a DSL expression. */
export function printCondition(cond: Condition, top = true): string {
  if ("allOf" in cond && Array.isArray(cond.allOf)) {
    const parts = (cond.allOf as Condition[]).map((c) => printCondition(c, false))
    const s = parts.join(" and ")
    return top || parts.length < 2 ? s : `(${s})`
  }
  if ("anyOf" in cond && Array.isArray(cond.anyOf)) {
    const parts = (cond.anyOf as Condition[]).map((c) => printCondition(c, false))
    const s = parts.join(" or ")
    return top || parts.length < 2 ? s : `(${s})`
  }
  const leaves: string[] = []
  for (const [attr, ops] of Object.entries(cond))
    for (const [op, v] of Object.entries(ops as object))
      leaves.push(`${attr} ${OP_SYMBOL[op as Operator]} ${formatValue(v as ConditionValue)}`)
  const s = leaves.join(" and ")
  return top || leaves.length < 2 ? s : `(${s})`
}

/* ------------------------------------------- native schema conditions */

function nativeLeafToCondition(leaf: NativeLeafCondition): Condition {
  const op = NATIVE_TO_INTERNAL[leaf.operator]
  if (REF_NATIVE_OPERATORS.has(leaf.operator)) return { [leaf.left]: { [op]: { ref: leaf.right } } }
  if (NUMERIC_LITERAL_OPERATORS.has(leaf.operator)) {
    const n = toNum(leaf.right)
    return { [leaf.left]: { [op]: n !== undefined ? n : leaf.right } }
  }
  return { [leaf.left]: { [op]: leaf.right } }
}

/** Converts a native JSON conditions block into the internal Condition tree. */
export function fromNativeConditions(raw: NativeConditions): Condition {
  const convertGroup = (g: NativeConditionGroup): Condition => {
    if (Array.isArray(g.all_of)) {
      const items = g.all_of.map(nativeLeafToCondition)
      return items.length === 1 ? items[0] : { allOf: items }
    }
    if (Array.isArray(g.any_of)) {
      const items = g.any_of.map(nativeLeafToCondition)
      return items.length === 1 ? items[0] : { anyOf: items }
    }
    return { allOf: [] }
  }

  if (Array.isArray(raw.all_of)) {
    const groups = raw.all_of.map(convertGroup)
    if (groups.length === 1 && ("allOf" in groups[0] || "anyOf" in groups[0])) return groups[0]
    return { allOf: groups }
  }
  if (Array.isArray(raw.any_of)) {
    const groups = raw.any_of.map(convertGroup)
    if (groups.length === 1 && ("allOf" in groups[0] || "anyOf" in groups[0])) return groups[0]
    return { anyOf: groups }
  }
  return { allOf: [] }
}

type BoolNode =
  | { kind: "leaf"; leaf: NativeLeafCondition }
  | { kind: "and"; children: BoolNode[] }
  | { kind: "or"; children: BoolNode[] }

function literalToString(v: AttrValue): string {
  if (typeof v === "string") return v
  if (typeof v === "number" || typeof v === "boolean") return String(v)
  if (v === null) return "null"
  return JSON.stringify(v)
}

function leafToBoolNode(attr: string, op: Operator, raw: ConditionValue): BoolNode {
  if (op === "in") {
    if (!Array.isArray(raw) || raw.length === 0)
      throw new Error(`Operator 'in' on '${attr}' requires a non-empty array to convert to native schema conditions`)
    const leaves: BoolNode[] = raw.map((item) => ({
      kind: "leaf",
      leaf: { left: attr, operator: "EQUALS", right: literalToString(item as AttrValue) },
    }))
    return leaves.length === 1 ? leaves[0] : { kind: "or", children: leaves }
  }
  if (op === "not-in") {
    if (!Array.isArray(raw) || raw.length === 0)
      throw new Error(`Operator 'not in' on '${attr}' requires a non-empty array to convert to native schema conditions`)
    const leaves: BoolNode[] = raw.map((item) => ({
      kind: "leaf",
      leaf: { left: attr, operator: "NOT_EQUALS", right: literalToString(item as AttrValue) },
    }))
    return leaves.length === 1 ? leaves[0] : { kind: "and", children: leaves }
  }
  const mapping = INTERNAL_TO_NATIVE[op]
  if (!mapping) throw new Error(`Operator '${OP_SYMBOL[op]}' on '${attr}' is not supported`)
  if (isRef(raw)) {
    if (!mapping.ref) throw new Error(`Operator '${OP_SYMBOL[op]}' on '${attr}' does not support attribute references in the export schema`)
    return { kind: "leaf", leaf: { left: attr, operator: mapping.ref, right: raw.ref } }
  }
  if (!mapping.literal) throw new Error(`Operator '${OP_SYMBOL[op]}' on '${attr}' requires an attribute reference in the export schema`)
  return { kind: "leaf", leaf: { left: attr, operator: mapping.literal, right: literalToString(raw) } }
}

function flattenBool(cond: Condition): BoolNode {
  if ("allOf" in cond && Array.isArray(cond.allOf)) {
    const flat: BoolNode[] = []
    for (const c of cond.allOf as Condition[]) {
      const n = flattenBool(c)
      if (n.kind === "and") flat.push(...n.children)
      else flat.push(n)
    }
    return flat.length === 1 ? flat[0] : { kind: "and", children: flat }
  }
  if ("anyOf" in cond && Array.isArray(cond.anyOf)) {
    const flat: BoolNode[] = []
    for (const c of cond.anyOf as Condition[]) {
      const n = flattenBool(c)
      if (n.kind === "or") flat.push(...n.children)
      else flat.push(n)
    }
    return flat.length === 1 ? flat[0] : { kind: "or", children: flat }
  }
  const leaves: BoolNode[] = []
  for (const [attr, ops] of Object.entries(cond as Record<string, Partial<Record<Operator, ConditionValue>>>)) {
    for (const [op, val] of Object.entries(ops) as [Operator, ConditionValue][]) {
      leaves.push(leafToBoolNode(attr, op, val))
    }
  }
  return leaves.length === 1 ? leaves[0] : { kind: "and", children: leaves }
}

/** Distributes an arbitrary boolean tree into DNF (list of conjunctions of leaves). */
function toDnf(node: BoolNode): NativeLeafCondition[][] {
  if (node.kind === "leaf") return [[node.leaf]]
  if (node.kind === "or") return node.children.flatMap(toDnf)
  let acc: NativeLeafCondition[][] = [[]]
  for (const child of node.children) {
    const right = toDnf(child)
    const next: NativeLeafCondition[][] = []
    for (const a of acc) for (const b of right) next.push([...a, ...b])
    acc = next
  }
  return acc
}

/** Converts an internal Condition tree into the 2-level native JSON conditions format. */
export function toNativeConditions(cond: Condition): NativeConditions {
  const node = flattenBool(cond)
  if (node.kind === "leaf") return { all_of: [{ all_of: [node.leaf] }] }

  if (node.kind === "and") {
    if (node.children.length === 0) return { all_of: [] }
    if (node.children.every((c) => c.kind === "leaf")) {
      return { all_of: [{ all_of: node.children.map((c) => (c as { kind: "leaf"; leaf: NativeLeafCondition }).leaf) }] }
    }
    if (node.children.every((c) => c.kind === "leaf" || (c.kind === "or" && c.children.every((x) => x.kind === "leaf")))) {
      const groups: NativeConditionGroup[] = []
      const standalone: NativeLeafCondition[] = []
      for (const c of node.children) {
        if (c.kind === "leaf") standalone.push(c.leaf)
        else {
          if (standalone.length) {
            groups.push({ all_of: standalone.splice(0) })
          }
          groups.push({ any_of: c.children.map((x) => (x as { kind: "leaf"; leaf: NativeLeafCondition }).leaf) })
        }
      }
      if (standalone.length) groups.push({ all_of: standalone })
      return { all_of: groups }
    }
  }

  if (node.kind === "or") {
    if (node.children.length === 0) return { any_of: [] }
    if (node.children.every((c) => c.kind === "leaf")) {
      return { any_of: [{ any_of: node.children.map((c) => (c as { kind: "leaf"; leaf: NativeLeafCondition }).leaf) }] }
    }
    if (node.children.every((c) => c.kind === "leaf" || (c.kind === "and" && c.children.every((x) => x.kind === "leaf")))) {
      return {
        any_of: node.children.map((c) =>
          c.kind === "leaf"
            ? { all_of: [c.leaf] }
            : { all_of: c.children.map((x) => (x as { kind: "leaf"; leaf: NativeLeafCondition }).leaf) },
        ),
      }
    }
  }

  // Fallback for 3+ level nesting: distribute to DNF (2-level any_of of all_of groups)
  const clauses = toDnf(node).filter((c) => c.length > 0)
  return { any_of: clauses.map((c) => ({ all_of: c })) }
}
