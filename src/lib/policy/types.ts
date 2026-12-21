// Types for the vAuthz authorization policy model.

export type AttributeType = "bool" | "number" | "string" | "time" | "array" | "json" | "object" | "object_array"

export const ATTRIBUTE_TYPES: AttributeType[] = ["bool", "number", "string", "time", "array", "json", "object", "object_array"]

export type Primitive = string | number | boolean | null
export type AttrValue = Primitive | Primitive[] | { [k: string]: unknown }
export type Attributes = Record<string, AttrValue>

export interface Tenant {
  key: string
  name?: string
}

/** Grants a resource role to users holding `role` on a related `on_resource` instance. */
export interface RoleDerivation {
  role: string
  on_resource: string
  linked_by_relation: string
}

export interface DerivedRoleBlock {
  when?: { no_direct_roles_on_object?: boolean } | null
  users_with_role?: RoleDerivation[]
}

export interface ResourceRole {
  name?: string | null
  description?: string | null
  permissions: string[]
  /** Supported in DSL; flattened into `permissions` when exporting to JSON. */
  extends?: string[]
  granted_to?: DerivedRoleBlock
}

export interface ActionDef {
  key?: string
  name?: string | null
  description?: string | null
  attributes?: Record<string, unknown>
}

export interface AttributeDef {
  key?: string
  description?: string | null
  type: AttributeType
}

export interface Resource {
  key: string
  name?: string
  description?: string | null
  group?: boolean
  urn?: string | null
  actions: Record<string, ActionDef>
  attributes?: Record<string, AttributeDef>
  /** relation key -> subject resource key */
  relations?: Record<string, string>
  /** optional display names for relations (from `relationExport.name`) */
  relation_names?: Record<string, string | null>
  roles?: Record<string, ResourceRole>
}

/**
 * Top-level (tenant-wide) role. Permissions are `resource:action` or `resource:*`.
 * Top-level roles do not extend one another; each lists its permissions in full.
 */
export interface Role {
  key: string
  name?: string | null
  description?: string | null
  permissions: string[]
  /** Optional resource key for global role derivations. */
  resource?: string | null
  granted_to?: DerivedRoleBlock
}

export type Operator =
  | "equals"
  | "not-equals"
  | "greater-than"
  | "greater-than-equals"
  | "less-than"
  | "less-than-equals"
  | "in"
  | "not-in"
  | "array_contains"
  | "array_not_contains"
  | "string_contains"
  | "array_length"
  | "array_length_greater"
  | "array_length_less"
  | "subset_of"
  | "superset_of"
  | "intersects_with"

export type NativeOperator =
  | "EQUALS"
  | "NOT_EQUALS"
  | "EQUALS_REF"
  | "NOT_EQUALS_REF"
  | "CONTAINS"
  | "ARRAY_LENGTH"
  | "ARRAY_LENGTH_GREATER"
  | "ARRAY_LENGTH_LESS"
  | "SUBSET_OF_REF"
  | "SUPERSET_OF_REF"
  | "INTERSECTS_WITH_REF"
  | "CONTAINS_REF"
  | "STRING_CONTAINS"
  | "STRING_CONTAINS_REF"
  | "GREATER_THAN"
  | "LESS_THAN"
  | "GREATER_THAN_OR_EQUAL"
  | "LESS_THAN_OR_EQUAL"
  | "GREATER_THAN_REF"
  | "LESS_THAN_REF"
  | "GREATER_THAN_OR_EQUAL_REF"
  | "LESS_THAN_OR_EQUAL_REF"

export interface NativeLeafCondition {
  left: string
  operator: NativeOperator
  right: string
}

export interface NativeConditionGroup {
  all_of?: NativeLeafCondition[]
  any_of?: NativeLeafCondition[]
}

export interface NativeConditions {
  all_of?: NativeConditionGroup[]
  any_of?: NativeConditionGroup[]
}

export type ConditionValue = AttrValue | { ref: string }

export type Condition = { allOf: Condition[] } | { anyOf: Condition[] } | { [attribute: string]: Partial<Record<Operator, ConditionValue>> }

export interface UserSet {
  key: string
  name?: string | null
  description?: string | null
  type: "userset"
  conditions: Condition
}

export interface ResourceSet {
  key: string
  name?: string | null
  description?: string | null
  type: "resourceset"
  /** Present in DSL when declared with `on <resource>`; omitted in JSON. */
  resource_type?: string
  conditions: Condition
}

export type ConditionSet = UserSet | ResourceSet

export interface ConditionSetRule {
  key?: string | null
  user_set: string
  /** `resource:action` */
  permission: string
  /** a resource set key, or a resource key to cover every instance of that type */
  resource_set: string
}

export type MenuDevice = "WEBSITE" | "MOBILE" | "TABLET"

export interface ResourceMenu {
  key: string
  name?: string | null
  description?: string | null
  parent_key?: string | null
  view_order?: number | null
  device: MenuDevice
  roles?: string[]
  path?: string | null
  icon?: string | null
}

export interface ProjectDetail {
  app_version?: string | null
  version_description?: string | null
  icon?: string | null
  color?: string | null
  path?: string | null
  user_manual?: string[]
}

export interface Schema {
  tenants: Tenant[]
  resources: Resource[]
  roles: Role[]
  condition_sets: ConditionSet[]
  condition_set_rules: ConditionSetRule[]
  resource_menus?: ResourceMenu[]
  project_detail?: ProjectDetail
}

export interface RoleAssignment {
  role: string
  /** top-level role scope */
  tenant?: string | null
  /** `resource:key` for instance roles (ReBAC) */
  resource_instance?: string | null
}

export interface User {
  key: string
  email?: string | null
  first_name?: string | null
  last_name?: string | null
  tenant_id?: string | null
  attributes?: Attributes
  roles?: RoleAssignment[]
}

export interface ResourceInstance {
  key: string
  resource: string
  tenant?: string | null
  attributes?: Attributes
}

export interface RelationshipTuple {
  /** `resource:key` */
  subject: string
  relation: string
  /** `resource:key` */
  object: string
  tenant?: string | null
}

export interface Data {
  users: User[]
  resource_instances: ResourceInstance[]
  relationship_tuples: RelationshipTuple[]
}

export interface Test {
  user: string
  action: string
  /** `resource:key`, or a bare resource key for a type-level check */
  resource: string
  tenant?: string
  expected: boolean
  /** extra attributes merged on top of stored ones for this check */
  context?: { user?: Attributes; resource?: Attributes }
}

export interface PolicyFile {
  schema: Schema
  data: Data
  tests: Test[]
}

export interface Diagnostic {
  message: string
  severity: "error" | "warning"
  /** 0-based character offsets into the source text */
  from: number
  to: number
}

export type PolicyFormat = "dsl" | "json"

export const emptySchema = (): Schema => ({
  tenants: [],
  resources: [],
  roles: [],
  condition_sets: [],
  condition_set_rules: [],
})

export const emptyData = (): Data => ({
  users: [],
  resource_instances: [],
  relationship_tuples: [],
})
