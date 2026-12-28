/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  MULTILINE_FIELD: 1,
  RETURN: 2,
  ASSIGN: 3,
  OR: 4,
  AND: 5,
  COALESCE: 6,
  RANGE: 7,
  EQUALITY: 8,
  COMPARE: 9,
  BITOR: 10,
  BITXOR: 11,
  BITAND: 12,
  SHIFT: 13,
  ADD: 14,
  MUL: 15,
  CAST: 16,
  UNARY: 17,
  POSTFIX: 18,
  CALL: 19,
};

module.exports = grammar({
  name: "lins",

  extras: $ => [
    /[ \t\r\n\f]+/,
    $.line_comment,
    $.block_comment,
  ],

  word: $ => $._raw_identifier,

  conflicts: $ => [
    [$.scoped_type_identifier, $._expression],
    [$.type_identifier, $._expression],
    [$.type_identifier, $.scoped_type_identifier],
    [$.lambda_parameter, $._binding_pattern],
    [$.lambda_parameter, $._expression],
    [$._expression, $.lambda_parameter, $.type_identifier],
    [$.lambda_parameter, $.type_identifier],
    [$._binding_pattern, $.type_identifier],
    [$.struct_literal, $._expression],
    [$.trailing_call_expression, $.type_identifier],
    [$.trailing_call_expression, $._expression],
    [$.trailing_call_expression, $.type_identifier, $._expression],
    [$._single_type, $._expression],
    [$.type_arguments, $._expression],
    [$.return_statement],
    [$.domain_rule, $._expression],
  ],

  rules: {
    source_file: $ => seq(
      optional($.spec_header),
      repeat($._top_item),
    ),

    // -------------------------------------------------------------------------
    // Comments
    // -------------------------------------------------------------------------
    line_comment: _ => token(choice(
      seq("///", /.*/),
      seq("//!", /.*/),
      seq("//", /.*/),
    )),

    block_comment: _ => token(seq(
      "/*",
      /[^*]*\*+([^/*][^*]*\*+)*/,
      "/",
    )),

    // -------------------------------------------------------------------------
    // Spec Header & Top-level Items
    // -------------------------------------------------------------------------
    spec_header: $ => seq(
      "spec",
      "module",
      field("module", choice(".", $.module_path)),
    ),

    module_path: $ => sep1($.identifier, "."),

    _top_item: $ => choice(
      $.import_declaration,
      $.policy_block,
      $.struct_declaration,
      $.enum_declaration,
      $.trait_declaration,
      $.invariant_declaration,
      $.gen_declaration,
      $.spec_function_declaration,
      $.machine_declaration,
      ";",
    ),

    visibility: _ => choice("pub", "internal"),

    // -------------------------------------------------------------------------
    // Imports
    // -------------------------------------------------------------------------
    import_declaration: $ => seq(
      "import",
      field("path", $.import_path),
      optional(seq("as", field("alias", $.identifier))),
      optional($.import_list),
    ),

    import_path: $ => sep1($.identifier, "."),

    import_list: $ => seq(
      "{",
      repeat(seq($.import_item, optional(choice(",", ";")))),
      "}",
    ),

    import_item: $ => seq(
      field("name", $.identifier),
      optional(seq("as", field("alias", $.identifier))),
    ),

    // -------------------------------------------------------------------------
    // Policy Blocks
    // -------------------------------------------------------------------------
    policy_block: $ => seq(
      "policy",
      "{",
      repeat(seq($.policy_rule, optional(";"))),
      "}",
    ),

    policy_rule: $ => seq(
      field("action", choice("forbid", "allow")),
      sep1($._policy_item, ","),
    ),

    _policy_item: $ => choice(
      $.policy_call,
      $.policy_import,
      $.capability,
      $.policy_alias,
    ),

    policy_call: $ => seq(
      "call",
      "(",
      field("pattern", $.string_literal),
      ")",
    ),

    policy_import: $ => seq(
      "import",
      "(",
      field("pattern", $.string_literal),
      ")",
    ),

    capability: _ => prec(2, choice(
      "unsafe",
      "alloc",
      "blocking",
      "fs",
      "net",
      "process",
      "threads",
      "gc",
    )),

    policy_alias: $ => prec(-1, $.identifier),

    // -------------------------------------------------------------------------
    // Type Declarations (struct, enum, trait)
    // -------------------------------------------------------------------------
    struct_declaration: $ => seq(
      optional($.visibility),
      "struct",
      field("name", $.type_identifier),
      optional($.type_parameters),
      optional($.where_clause),
      choice(
        $.struct_body,
        $.tuple_struct_body,
        ";",
      ),
    ),

    struct_body: $ => seq(
      "{",
      repeat(seq($.struct_field, optional(choice(",", ";")))),
      "}",
    ),

    struct_field: $ => seq(
      optional($.visibility),
      optional(choice("let", "var")),
      field("name", $.identifier),
      ":",
      field("type", $._type),
      optional(seq("=", field("default", $._expression))),
    ),

    tuple_struct_body: $ => seq(
      "(",
      optional(sepTrailing(seq(optional($.visibility), $._type), ",")),
      ")",
    ),

    enum_declaration: $ => seq(
      optional($.visibility),
      "enum",
      optional(seq("(", field("backing_type", $._type), ")")),
      field("name", $.type_identifier),
      optional($.type_parameters),
      optional($.where_clause),
      $.enum_body,
    ),

    enum_body: $ => seq(
      "{",
      repeat(seq($.enum_variant, optional(choice(",", ";")))),
      "}",
    ),

    enum_variant: $ => seq(
      field("name", $.type_identifier),
      optional(choice(
        seq("(", optional(sepTrailing($._type, ",")), ")"),
        $.struct_body,
        seq("=", field("discriminant", $._expression)),
      )),
    ),

    trait_declaration: $ => seq(
      optional($.visibility),
      "trait",
      field("name", $.type_identifier),
      optional($.type_parameters),
      optional($.super_traits),
      optional($.where_clause),
      $.trait_body,
    ),

    super_traits: $ => seq(":", sep1($.trait_ref, choice(",", "&", "+"))),

    trait_ref: $ => prec.right(seq(
      $._type_name,
      optional($.type_arguments),
    )),

    trait_body: $ => seq(
      "{",
      repeat(choice($.function_declaration, $.const_declaration, ";")),
      "}",
    ),

    const_declaration: $ => seq(
      optional($.visibility),
      "const",
      field("name", $.identifier),
      optional(seq(":", field("type", $._type))),
      optional(seq("=", field("value", $._expression))),
    ),

    function_declaration: $ => seq(
      optional($.visibility),
      optional("unsafe"),
      "fun",
      field("name", $.identifier),
      optional($.type_parameters),
      field("parameters", $.parameter_list),
      optional(seq("->", field("return_type", $._type))),
      optional($.where_clause),
      optional(field("body", $.block)),
    ),

    // -------------------------------------------------------------------------
    // Contract Declarations: invariant, gen, fun spec, machine
    // -------------------------------------------------------------------------
    type_path: $ => choice(
      $.scoped_type_identifier,
      $.type_identifier,
    ),

    invariant_declaration: $ => seq(
      "invariant",
      field("target", $.type_path),
      field("body", $.predicate_block),
    ),

    gen_declaration: $ => seq(
      "gen",
      field("target", $.type_path),
      "(",
      field("seed", $.identifier),
      ")",
      "=>",
      field("body", $._expression),
    ),

    spec_function_declaration: $ => seq(
      optional($.visibility),
      "fun",
      field("name", choice($.spec_method_name, $.identifier)),
      optional($.type_parameters),
      field("parameters", $.parameter_list),
      optional(seq("->", field("return_type", $._type))),
      optional($.where_clause),
      field("body", $.spec_function_body),
    ),

    spec_method_name: $ => seq(
      field("owner", choice($.spec_method_name, $.type_identifier)),
      token.immediate("."),
      field("method", $.identifier),
    ),

    spec_function_body: $ => seq(
      "{",
      repeat(seq($._spec_function_clause, optional(";"))),
      "}",
    ),

    _spec_function_clause: $ => choice(
      $.policy_block,
      $.instantiate_clause,
      $.domain_block,
      $.requires_block,
      $.ensures_block,
      $.examples_block,
    ),

    instantiate_clause: $ => seq(
      "instantiate",
      sep1($.instantiate_type_list, ","),
    ),

    instantiate_type_list: $ => seq(
      "[",
      sepTrailing(choice($._type, $.integer_literal), ","),
      "]",
    ),

    domain_block: $ => seq(
      "domain",
      "{",
      repeat(seq($.domain_rule, optional(";"))),
      "}",
    ),

    domain_rule: $ => seq(
      field("target", $._expression),
      "in",
      field("domain", choice($.list_literal, $.range_expression)),
    ),

    requires_block: $ => seq(
      "requires",
      field("body", $.predicate_block),
    ),

    ensures_block: $ => seq(
      "ensures",
      optional(seq("(", field("result", $.identifier), ")")),
      field("body", $.predicate_block),
    ),

    predicate_block: $ => seq(
      "{",
      repeat(seq(choice($.let_statement, $.predicate_expression), optional(";"))),
      "}",
    ),

    predicate_expression: $ => $._expression,

    examples_block: $ => seq(
      "examples",
      "{",
      repeat(seq(choice($.let_statement, $.example_case), optional(";"))),
      "}",
    ),

    example_case: $ => seq(
      field("input", choice($.example_arguments, $.call_expression)),
      "=>",
      field("expect", $.example_expect),
    ),

    example_arguments: $ => seq(
      "(",
      optional(sepTrailing($._expression, ",")),
      ")",
    ),

    example_expect: $ => choice(
      seq("let", field("pattern", $._pattern), "where", field("guard", $._expression)),
      prec.right(seq(
        field("value", $._expression),
        optional(seq("where", field("guard", $._expression))),
      )),
    ),

    machine_declaration: $ => seq(
      "machine",
      field("name", $.type_identifier),
      "for",
      field("target", $.type_path),
      field("body", $.machine_body),
    ),

    machine_body: $ => seq(
      "{",
      repeat(seq($._machine_item, optional(";"))),
      "}",
    ),

    _machine_item: $ => choice(
      $.machine_init,
      $.machine_state,
      $.machine_initial,
      $.machine_terminal,
      $.machine_actions,
    ),

    machine_init: $ => seq(
      "init",
      optional(seq("(", field("seed", $.identifier), ")")),
      "=>",
      field("value", $._expression),
    ),

    machine_state: $ => seq(
      "state",
      "(",
      field("receiver", choice($.self, $.identifier)),
      ")",
      "=>",
      field("value", $._expression),
    ),

    machine_initial: $ => seq(
      "initial",
      ":",
      field("state", $.variant_ref),
    ),

    machine_terminal: $ => seq(
      "terminal",
      ":",
      field("states", $.variant_set),
    ),

    machine_actions: $ => seq(
      "actions",
      "{",
      repeat(seq($.machine_action, optional(";"))),
      "}",
    ),

    machine_action: $ => prec.right(seq(
      field("name", $.identifier),
      field("parameters", $.parameter_list),
      ":",
      field("from", $.variant_set),
      "->",
      field("to", $.variant_ref),
      optional(seq("when", field("guard", $._expression))),
    )),

    variant_ref: $ => seq(
      ".",
      field("variant", $.identifier),
    ),

    variant_set: $ => sep1($.variant_ref, "|"),

    // -------------------------------------------------------------------------
    // Parameters, Generics & Where Clauses
    // -------------------------------------------------------------------------
    parameter_list: $ => seq(
      "(",
      optional(sepTrailing(choice($.self_parameter, $.parameter, $.variadic_parameter), ",")),
      ")",
    ),

    self_parameter: _ => seq(optional("var"), "self"),

    variadic_parameter: _ => "...",

    parameter: $ => seq(
      optional("var"),
      field("name", choice($.identifier, "_")),
      optional(seq(":", optional("..."), field("type", $._type))),
      optional(seq("=", field("default", $._expression))),
    ),

    type_parameters: $ => seq(
      "[",
      sepTrailing($.type_parameter, ","),
      "]",
    ),

    type_parameter: $ => seq(
      field("name", $.type_identifier),
      optional(seq(":", sep1($.trait_ref, choice("&", "+")))),
    ),

    type_arguments: $ => seq(
      token.immediate("["),
      sepTrailing(choice($._type, $.integer_literal), ","),
      "]",
    ),

    where_clause: $ => seq(
      "where",
      sepTrailing($.where_bound, ","),
    ),

    where_bound: $ => seq(
      field("type", $.type_identifier),
      ":",
      sep1($.trait_ref, choice("&", "+")),
    ),

    // -------------------------------------------------------------------------
    // Types
    // -------------------------------------------------------------------------
    _type: $ => choice(
      $.result_type,
      $._single_type,
    ),

    result_type: $ => prec.right(1, seq(
      field("ok", $._single_type),
      "!",
      field("err", $._single_type),
    )),

    _single_type: $ => choice(
      $.ref_type,
      $.pointer_type,
      $.optional_type,
      $.dyn_type,
      $.function_type,
      $.parenthesized_type,
      $.anonymous_struct_type,
      $.array_type,
      $.generic_type,
      $._type_name,
    ),

    ref_type: $ => seq("^", $._single_type),
    pointer_type: $ => seq("*", $._single_type),
    optional_type: $ => seq(choice("?", "??"), $._single_type),

    dyn_type: $ => seq("dyn", $.trait_ref),

    function_type: $ => seq(
      "(",
      optional(sepTrailing(seq(optional("var"), $._type), ",")),
      ")",
      "->",
      $._type,
    ),

    parenthesized_type: $ => seq("(", $._type, ")"),

    anonymous_struct_type: $ => seq(
      "struct",
      choice(
        seq("(", optional(sepTrailing($._type, ",")), ")"),
        seq("{", repeat(seq($.identifier, ":", $._type, optional(choice(",", ";")))), "}"),
      ),
    ),

    array_type: $ => seq(
      "[",
      $._type,
      ";",
      $._expression,
      "]",
    ),

    generic_type: $ => prec(1, seq(
      $._type_name,
      $.type_arguments,
    )),

    _type_name: $ => choice(
      $.scoped_type_identifier,
      $.type_identifier,
    ),

    scoped_type_identifier: $ => prec.left(seq(
      $.identifier,
      repeat1(seq(token.immediate("."), $.identifier)),
    )),

    // -------------------------------------------------------------------------
    // Blocks & Statements
    // -------------------------------------------------------------------------
    block: $ => seq(
      "{",
      repeat($._statement),
      "}",
    ),

    _statement: $ => choice(
      $.let_statement,
      $.var_statement,
      $.const_declaration,
      $.return_statement,
      $.break_statement,
      $.continue_statement,
      $.expression_statement,
      ";",
    ),

    let_statement: $ => seq(
      "let",
      field("pattern", $._binding_pattern),
      optional(seq(":", field("type", $._type))),
      "=",
      field("value", $._expression),
    ),

    var_statement: $ => seq(
      "var",
      field("pattern", $._binding_pattern),
      optional(seq(":", field("type", $._type))),
      optional(seq("=", field("value", $._expression))),
    ),

    return_statement: $ => choice(
      prec(PREC.RETURN, prec.dynamic(-1, seq("return", $._expression))),
      prec(PREC.RETURN, "return"),
    ),

    break_statement: $ => prec.right(seq(
      "break",
      optional(field("label", $.identifier)),
    )),

    continue_statement: $ => prec.right(seq(
      "continue",
      optional(field("label", $.identifier)),
    )),

    expression_statement: $ => $._expression,

    // -------------------------------------------------------------------------
    // Expressions
    // -------------------------------------------------------------------------
    _expression: $ => choice(
      $.identifier,
      $.self,
      $.unit_literal,
      $.integer_literal,
      $.float_literal,
      $.boolean_literal,
      $.char_literal,
      $.byte_literal,
      $.string_literal,
      $.raw_string_literal,
      $.multiline_string_literal,
      $.byte_string_literal,
      $.list_literal,
      $.map_literal,
      $.struct_literal,
      $.anonymous_struct_literal,
      $.generic_type,
      $.tuple_expression,
      $.parenthesized_expression,
      $.block,
      $.if_expression,
      $.match_expression,
      $.unsafe_expression,
      $.try_expression,
      $.lambda_expression,
      $.arrow_lambda_expression,
      $.unary_expression,
      $.binary_expression,
      $.assignment_expression,
      $.cast_expression,
      $.range_expression,
      $.call_expression,
      $.trailing_call_expression,
      $.index_expression,
      $.field_expression,
      $.enum_shorthand,
    ),

    self: _ => "self",
    unit_literal: _ => choice(seq("(", ")"), seq(".(", ")")),

    enum_shorthand: $ => prec.right(PREC.POSTFIX, seq(
      ".",
      field("variant", $.identifier),
      optional(seq(token.immediate("("), optional(sepTrailing($._expression, ",")), ")")),
    )),

    parenthesized_expression: $ => seq("(", $._expression, ")"),

    tuple_expression: $ => choice(
      seq(choice(".(", "("), $._expression, ",", ")"),
      seq(choice(".(", "("), $._expression, repeat1(seq(",", $._expression)), optional(","), ")"),
    ),

    list_literal: $ => seq(
      "[",
      optional(sepTrailing($._expression, ",")),
      "]",
    ),

    map_literal: $ => seq(
      "[",
      choice(
        ":",
        sepTrailing($.map_entry, ","),
      ),
      "]",
    ),

    map_entry: $ => seq(
      field("key", $._expression),
      ":",
      field("value", $._expression),
    ),

    struct_literal: $ => prec.dynamic(-1, seq(
      field("name", choice($.generic_type, $._type_name)),
      "{",
      repeat(seq($.field_initializer, optional(choice(",", ";")))),
      "}",
    )),

    anonymous_struct_literal: $ => seq(
      ".{",
      repeat(seq($.field_initializer, optional(choice(",", ";")))),
      "}",
    ),

    field_initializer: $ => seq(
      field("name", $.identifier),
      ":",
      field("value", $._expression),
    ),

    if_expression: $ => prec.right(seq(
      "if",
      choice(
        seq("let", field("pattern", $._pattern), "=", field("value", $._expression)),
        field("condition", $._expression),
      ),
      field("consequence", $.block),
      optional(seq("else", field("alternative", choice($.if_expression, $.block)))),
    )),

    match_expression: $ => seq(
      "match",
      field("value", $._expression),
      "{",
      repeat(seq($.match_arm, optional(choice(",", ";")))),
      "}",
    ),

    match_arm: $ => prec(PREC.POSTFIX, seq(
      field("pattern", $._pattern),
      optional(seq("if", field("guard", $._expression))),
      "=>",
      field("body", choice($.return_statement, $.break_statement, $.continue_statement, $._expression)),
    )),

    unsafe_expression: $ => prec.right(PREC.UNARY, seq("unsafe", $._expression)),
    try_expression: $ => prec.right(PREC.UNARY, seq("try", $._expression)),

    lambda_parameter: $ => seq(
      optional("var"),
      field("name", choice($.identifier, "_")),
      optional(seq(":", field("type", $._type))),
    ),

    lambda_expression: $ => seq(
      "{",
      optional(sepTrailing($.lambda_parameter, ",")),
      "=>",
      repeat($._statement),
      "}",
    ),

    trailing_call_expression: $ => prec.dynamic(-1, seq(
      field("function", choice($.identifier, $.field_expression)),
      optional($.type_arguments),
      $.lambda_expression,
    )),

    arrow_lambda_expression: $ => prec.right(1, choice(
      seq(
        "(",
        optional(sepTrailing($.lambda_parameter, ",")),
        ")",
        optional(seq("->", field("return_type", $._type))),
        "=>",
        field("body", $._expression),
      ),
      seq(
        field("parameter", $.identifier),
        "=>",
        field("body", $._expression),
      ),
      seq(
        "=>",
        field("body", $._expression),
      ),
    )),

    unary_expression: $ => prec.right(PREC.UNARY, seq(
      field("operator", choice("-", "!", "~", "&", "*")),
      field("operand", $._expression),
    )),

    binary_expression: $ => {
      /** @type {[number, string | RuleOrLiteral][]} */
      const table = [
        [PREC.OR, "||"],
        [PREC.AND, "&&"],
        [PREC.COALESCE, "??"],
        [PREC.EQUALITY, choice("==", "!=")],
        [PREC.COMPARE, choice("<", "<=", ">", ">=")],
        [PREC.BITOR, "|"],
        [PREC.BITXOR, "^"],
        [PREC.BITAND, "&"],
        [PREC.SHIFT, choice("<<", ">>")],
        [PREC.ADD, choice("+", "-")],
        [PREC.MUL, choice("*", "/", "%")],
      ];
      return choice(
        ...table.map(([precedence, operator]) =>
          prec.left(precedence, seq(
            field("left", $._expression),
            field("operator", operator),
            field("right", $._expression),
          )),
        ),
      );
    },

    assignment_expression: $ => prec.right(PREC.ASSIGN, seq(
      field("left", choice($._expression, "_")),
      field("operator", choice("=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>=")),
      field("right", $._expression),
    )),

    cast_expression: $ => prec.left(PREC.CAST, seq(
      field("value", $._expression),
      "as",
      field("type", $._type),
    )),

    range_expression: $ => prec.right(PREC.RANGE, seq(
      optional(field("start", $._expression)),
      choice("..=", ".."),
      optional(field("end", $._expression)),
    )),

    named_argument: $ => prec(2, seq(
      field("name", $.identifier),
      choice(":", "="),
      field("value", $._expression),
    )),

    call_expression: $ => prec.left(PREC.CALL, seq(
      field("function", $._expression),
      optional($.type_arguments),
      token.immediate("("),
      optional(sepTrailing(choice($.named_argument, seq(optional(choice("var", "...")), $._expression)), ",")),
      ")",
    )),

    index_expression: $ => prec.left(PREC.POSTFIX, seq(
      field("object", $._expression),
      choice(token.immediate("["), token.immediate("?[")),
      field("index", $._expression),
      "]",
    )),

    field_expression: $ => choice(
      prec.left(PREC.POSTFIX, seq(
        field("object", $._expression),
        choice(token.immediate("."), token.immediate("?.")),
        field("field", choice($.identifier, $.integer_literal)),
      )),
      prec.left(PREC.MULTILINE_FIELD, seq(
        field("object", $._expression),
        choice(".", "?."),
        field("field", choice($.identifier, $.integer_literal)),
      )),
    ),

    // -------------------------------------------------------------------------
    // Patterns
    // -------------------------------------------------------------------------
    _binding_pattern: $ => choice(
      "_",
      $.identifier,
      $.tuple_pattern,
      $.struct_pattern,
    ),

    _pattern: $ => choice(
      $.or_pattern,
      $._single_pattern,
    ),

    or_pattern: $ => prec.left(seq(
      $._single_pattern,
      repeat1(seq("|", $._single_pattern)),
    )),

    _single_pattern: $ => choice(
      "_",
      $.identifier,
      $.integer_literal,
      $.float_literal,
      $.boolean_literal,
      $.char_literal,
      $.byte_literal,
      $.string_literal,
      $.range_pattern,
      $.variant_pattern,
      $.struct_pattern,
      $.tuple_pattern,
      $.list_pattern,
    ),

    range_pattern: $ => prec(1, seq(
      choice($.integer_literal, $.char_literal, $.byte_literal),
      choice("..=", ".."),
      choice($.integer_literal, $.char_literal, $.byte_literal),
    )),

    variant_pattern: $ => choice(
      seq(
        ".",
        field("variant", $.identifier),
        optional(choice(
          seq(token.immediate("("), optional(sepTrailing($._pattern, ",")), ")"),
          seq("{", optional(sepTrailing($.field_pattern, choice(",", ";"))), "}"),
        )),
      ),
      seq(
        $.scoped_type_identifier,
        optional(seq(token.immediate("("), optional(sepTrailing($._pattern, ",")), ")")),
      ),
    ),

    struct_pattern: $ => seq(
      $._type_name,
      "{",
      optional(sepTrailing($.field_pattern, choice(",", ";"))),
      "}",
    ),

    field_pattern: $ => choice(
      "...",
      seq(field("name", $.identifier), ":", field("pattern", $._pattern)),
      field("name", $.identifier),
    ),

    tuple_pattern: $ => seq(
      choice(".(", "("),
      optional(sepTrailing(choice("...", $._pattern), ",")),
      ")",
    ),

    list_pattern: $ => seq(
      "[",
      optional(sepTrailing(choice(seq("...", optional($.identifier)), $._pattern), ",")),
      "]",
    ),

    // -------------------------------------------------------------------------
    // Literals & Identifiers
    // -------------------------------------------------------------------------
    boolean_literal: _ => choice("true", "false"),

    integer_literal: _ => token(choice(
      /0[xX][0-9a-fA-F_]+(i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize)?/,
      /0[bB][01_]+(i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize)?/,
      /0[oO][0-7_]+(i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize)?/,
      /[0-9][0-9_]*(i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize)?/,
    )),

    float_literal: _ => token(choice(
      /0[xX][0-9a-fA-F_]+(\.[0-9a-fA-F_]+)?[pP][+-]?[0-9_]+(f16|f32|f64)?/,
      /[0-9][0-9_]*\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?(f16|f32|f64)?/,
      /[0-9][0-9_]*[eE][+-]?[0-9_]+(f16|f32|f64)?/,
      /[0-9][0-9_]*(f16|f32|f64)/,
    )),

    char_literal: _ => token(seq(
      "'",
      choice(
        /[^'\\\n]/,
        /\\([nrt\\"'$0]|x[0-9a-fA-F]{2}|u\{[0-9a-fA-F]{1,6}\})/,
      ),
      "'",
    )),

    byte_literal: _ => token(seq(
      "b'",
      choice(
        /[^'\\\n]/,
        /\\([nrt\\"'$0]|x[0-9a-fA-F]{2})/,
      ),
      "'",
    )),

    string_literal: $ => seq(
      '"',
      repeat(choice(
        $.escape_sequence,
        $.string_interpolation,
        $.string_content,
      )),
      '"',
    ),

    string_content: _ => token.immediate(prec(1, /[^"\\$\n]+|\$/)),

    escape_sequence: _ => token.immediate(
      /\\([nrt\\"'$0]|x[0-9a-fA-F]{2}|u\{[0-9a-fA-F]{1,6}\})/,
    ),

    string_interpolation: $ => seq(
      token.immediate(prec(2, "${")),
      $._expression,
      "}",
    ),

    multiline_string_literal: _ => token(seq(
      '"""',
      repeat(choice(
        /[^"\\]+/,
        /\\./,
        /"[^"]/,
        /""[^"]/,
      )),
      '"""',
    )),

    raw_string_literal: _ => token(choice(
      rawStringRule("", 4, true),
      rawStringRule("", 3, true),
      rawStringRule("", 2, true),
      rawStringRule("", 1, true),
      rawStringRule("b", 4, true),
      rawStringRule("b", 3, true),
      rawStringRule("b", 2, true),
      rawStringRule("b", 1, true),
      rawStringRule("", 4, false),
      rawStringRule("", 3, false),
      rawStringRule("", 2, false),
      rawStringRule("", 1, false),
      rawStringRule("b", 4, false),
      rawStringRule("b", 3, false),
      rawStringRule("b", 2, false),
      rawStringRule("b", 1, false),
    )),

    byte_string_literal: _ => token(seq(
      'b"',
      repeat(choice(
        /[^"\\\n]+/,
        /\\([nrt\\"'$0]|x[0-9a-fA-F]{2})/,
      )),
      '"',
    )),

    _raw_identifier: _ => token(choice(
      /[\p{XID_Start}_][\p{XID_Continue}]*/u,
      /`[\p{XID_Start}_][\p{XID_Continue}]*`/u,
    )),

    _contextual_keyword: _ => choice(
      "spec",
      "module",
      "policy",
      "forbid",
      "allow",
      "call",
      "invariant",
      "gen",
      "instantiate",
      "domain",
      "requires",
      "ensures",
      "examples",
      "machine",
      "init",
      "state",
      "initial",
      "terminal",
      "actions",
      "when",
      "alloc",
      "blocking",
      "fs",
      "net",
      "process",
      "threads",
      "gc",
    ),

    identifier: $ => choice(
      $._raw_identifier,
      $._contextual_keyword,
    ),

    type_identifier: $ => $.identifier,
  },
});

/**
 * @param {RuleOrLiteral} rule
 * @param {RuleOrLiteral} separator
 */
function sep1(rule, separator) {
  return seq(rule, repeat(seq(separator, rule)));
}

/**
 * @param {string} prefix
 * @param {number} hashes
 * @param {boolean} multiline
 */
function rawStringRule(prefix, hashes, multiline) {
  const h = "#".repeat(hashes);
  if (!multiline) {
    const open = `${prefix}${h}"`;
    if (hashes === 1) {
      return new RegExp(`${open}([^"]|"+[^"#])*"+#`);
    }
    const less = Array.from({ length: hashes - 1 }, (_, i) => "#".repeat(i + 1)).join("|");
    return new RegExp(`${open}([^"]|"+((${less})"+)*((${less})?[^"#]))*"+((${less})"+)*${h}`);
  }
  const open = `${prefix}${h}"""`;
  const mid = [
    /[^"]/,
    /"[^"]/,
    /""[^"]/,
    /"""[^#]/,
  ];
  for (let i = 1; i < hashes; i++) {
    mid.push(new RegExp(`"""${"#".repeat(i)}[^#]`));
  }
  return seq(open, repeat(choice(...mid)), `"""${h}`);
}

/**
 * @param {RuleOrLiteral} rule
 * @param {RuleOrLiteral} separator
 */
function sepTrailing(rule, separator) {
  return seq(rule, repeat(seq(separator, rule)), optional(separator));
}
