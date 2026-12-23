import assert from "node:assert/strict";
import { lstatSync, readFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import { posix } from "node:path";
import { transform } from "lightningcss";
import { type ESTree, parseSync, Visitor } from "vite";
import { type ComponentPlan, receiptKey } from "./receipt.ts";

// Treat even shadowed names conservatively. Opaque loaders may be captured
// and called elsewhere without their original identifier at the call site.
const opaque = new Set([
  "fetch",
  "eval",
  "Function",
  "getBuiltinModule",
  "process",
  "globalThis",
  "global",
  "window",
  "self",
  "module",
]);

const shared = [
  "package.json",
  "package-lock.json",
  "scripts/studio/receipt.ts",
  "scripts/studio/receiptReporter.ts",
  "scripts/studio/impact.ts",
];

function literal(node: ESTree.Node | undefined) {
  assert(node?.type === "Literal" && typeof node.value === "string", "computed dependency");
  return node.value;
}

// Resolve exact project files only. A package, virtual module, glob, computed
// import or ambiguous path needs fresh checks until its resolution is modeled.
function dependencies(file: string) {
  let current = ".";
  for (const part of file.split("/")) {
    assert(part && part !== "." && part !== ".." && !/[\\:\0]/.test(part), "unsafe path");
    current += `/${part}`;
    assert(!lstatSync(current).isSymbolicLink(), "linked input");
  }
  assert(lstatSync(file).isFile(), "expected a regular file");
  const edges = new Set<string>();
  const local = (path: string, base = posix.dirname(file)) => {
    assert(path && !path.startsWith("/") && !/[\\:%?#\0]/.test(path), "unsupported URL or path");
    edges.add(posix.join(base, path));
  };
  const module = (path: string, directFs = false) => {
    if (path === "node:fs" || path === "fs") assert(directFs, "unknown filesystem access");
    if (isBuiltin(path)) {
      assert(
        !/^(node:)?(module|child_process|worker_threads|vm|process|fs\/promises)$/.test(path),
        "external loader",
      );
      return;
    }
    assert(path.startsWith("./") || path.startsWith("../"), `unresolved module ${path}`);
    local(path);
  };

  if (file.endsWith(".css")) {
    const css = transform({ filename: file, code: readFileSync(file), analyzeDependencies: true });
    assert(!css.warnings.length && css.dependencies, "uncertain stylesheet");
    for (const dep of css.dependencies) {
      assert("url" in dep, "unsupported stylesheet dependency");
      if (!dep.url.startsWith("data:")) local(dep.url);
    }
  } else if (/\.[cm]?[jt]sx?$/.test(file)) {
    const parsed = parseSync(file, readFileSync(file, "utf8"));
    assert(!parsed.errors.length, "syntax error");
    const knownMeta = new Set<number>();
    // Only a validated import binding or a direct call may name a file
    // reader. Match exact AST offsets, including both import identifiers.
    const direct = new Set<number>();
    new Visitor({
      Identifier({ name, start }) {
        assert(!opaque.has(name), `unresolved runtime reference: ${name}`);
        if (name === "require" || name === "readFileSync")
          assert(direct.has(start), `indirect loader: ${name}`);
      },
      ImportDeclaration({ source, specifiers }) {
        module(source.value, true);
        if (source.value === "node:fs" || source.value === "fs") {
          for (const spec of specifiers) {
            assert(
              spec.type === "ImportSpecifier" &&
                spec.imported.type === "Identifier" &&
                spec.imported.name === "readFileSync" &&
                spec.local.name === "readFileSync",
              "unknown filesystem access",
            );
            direct.add(spec.imported.start);
            direct.add(spec.local.start);
          }
        }
      },
      ExportNamedDeclaration({ source }) {
        if (source) module(source.value);
      },
      ExportAllDeclaration({ source }) {
        module(source.value);
      },
      TSImportType({ source }) {
        module(source.value);
      },
      TSExternalModuleReference({ expression }) {
        module(expression.value);
      },
      ImportExpression({ source }) {
        module(literal(source));
      },
      CallExpression({ callee, arguments: args }) {
        if (callee.type === "Identifier") {
          if (callee.name === "require" || callee.name === "readFileSync") direct.add(callee.start);
          if (callee.name === "require") module(literal(args[0]));
          if (callee.name === "readFileSync") {
            if (args[0]?.type === "NewExpression") {
              assert(
                args[0].callee.type === "Identifier" && args[0].callee.name === "URL",
                "unknown file URL",
              );
            } else local(literal(args[0]), ".");
          }
        }
      },
      NewExpression({ callee, arguments: args }) {
        if (callee.type !== "Identifier" || callee.name !== "URL") return;
        const base = args[1];
        assert(
          base?.type === "MemberExpression" &&
            base.object.type === "MetaProperty" &&
            base.object.meta.name === "import" &&
            !base.computed &&
            base.property.type === "Identifier" &&
            base.property.name === "url",
          "unsupported URL base",
        );
        knownMeta.add(base.object.start);
        local(literal(args[0]));
      },
      MetaProperty(node) {
        if (node.meta.name === "import")
          assert(knownMeta.has(node.start), "unresolved import.meta");
      },
    }).visit(parsed.program);
  } else {
    assert(
      /\.(json|txt|md|woff2?|ttf|png|webp|jpe?g|svg|gif|ogg|mp3|wav)$/i.test(file),
      "unknown file format",
    );
  }
  return edges;
}

function roots(plan: ComponentPlan) {
  return [
    plan.test,
    ...plan.source,
    ...plan.imports,
    ...plan.schemas,
    ...plan.fixtures,
    ...plan.assets,
    ...plan.licenses,
  ];
}

// Rebuild from the current checkout before each selection. Register every
// component in one scope. Prerequisite keys refer to IDs in this registry.
// Declare non-module data, licenses, flags and indirect I/O in the plan.
// A resolved plan is only a candidate: always verify its pinned C03 receipt.
export function impactGraph(components: Record<string, ComponentPlan>) {
  const ids = Object.keys(components).sort();
  assert(ids.length && ids.every((id) => id.trim() === id && id), "empty component scope");
  const consumers = new Map<string, Set<string>>();
  const plans = new Map<string, ComponentPlan>();
  const uncertain = new Map<string, string[]>();
  const cache = new Map<string, Set<string>>();
  for (const id of ids) {
    const plan = components[id];
    const reasons = new Set<string>();
    const scope = new Set([id]);
    const paths = new Set<string>();
    // Set iterators visit additions exactly once, including in cyclic graphs.
    for (const unit of scope) {
      if (!Object.hasOwn(components, unit)) {
        reasons.add(`unknown prerequisite ${unit}`);
        continue;
      }
      const parent = components[unit];
      if (unit !== id) {
        try {
          receiptKey(parent);
        } catch (error) {
          reasons.add(`invalid prerequisite ${unit}: ${String(error)}`);
          continue;
        }
      }
      for (const key of Object.keys(parent.prerequisites)) scope.add(key);
      for (const path of roots(parent)) paths.add(path);
    }
    for (const path of paths) {
      try {
        const next = cache.get(path) ?? dependencies(path);
        cache.set(path, next);
        for (const dep of next) paths.add(dep);
      } catch (error) {
        reasons.add(`${path}: ${String(error)}`);
      }
    }
    for (const path of shared) paths.add(path);
    for (const path of paths) {
      const users = consumers.get(path) ?? new Set<string>();
      users.add(id);
      consumers.set(path, users);
    }
    if (!reasons.size) {
      const declared = new Set(roots(plan));
      const imports = [
        ...new Set([...plan.imports, ...[...paths].filter((path) => !declared.has(path))]),
      ].sort();
      const resolved = { ...plan, imports };
      try {
        receiptKey(resolved);
        plans.set(id, resolved);
      } catch (error) {
        reasons.add(String(error));
      }
    }
    if (reasons.size) uncertain.set(id, [...reasons].sort());
  }
  function affected(changed: readonly string[]) {
    const checks = new Set(uncertain.keys());
    for (const path of changed) {
      const users = consumers.get(path);
      if (!users) return [...ids];
      for (const id of users) checks.add(id);
    }
    return [...checks].sort();
  }
  return { plans, consumers, uncertain, affected };
}
