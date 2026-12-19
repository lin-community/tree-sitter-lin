[
  (block)
  (function_declaration)
  (for_expression)
  (lambda_expression)
] @local.scope

(parameter
  name: (identifier) @local.definition)

(let_statement
  pattern: (identifier) @local.definition)

(var_statement
  pattern: (identifier) @local.definition)

(identifier) @local.reference
