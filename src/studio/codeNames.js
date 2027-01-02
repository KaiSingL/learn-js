// Code-name audit for Concept Studio.
//
// The graph records what a human remembered to record. This scanner reads
// the learner-facing code itself and extracts uses of built-in / API names
// that need a homeland: globals (Promise, structuredClone), known member
// paths (Object.assign, Symbol.iterator) and receiver-sensitive properties
// (a declared function's .length, an array's .push, arguments.length).
// Ordinary example names are not catalogued: locally declared variables,
// parameters, object-literal keys and properties the snippet itself
// attaches are ignored, so the audit does not flood the panel with every
// identifier a lesson invents.
//
// The catalog says what to look for and which recorded names count as its
// teaching. Where it is taught still comes from the graph (node newNames,
// uses edges, nameSeeds, mystery usesNames), so removing the teaching
// record, or the concept that carries it, makes the warning come back.
// `baseline` is the one deliberate exception: console.log is the output
// mechanism every mystery already spends, recorded here explicitly rather
// than silently allowlisted.

export var CODE_NAME_CATALOG = [
  { name: "console.log", kind: "path", aliases: ["console.log"], baseline: "Output mechanism spent from the first mystery; output comments state what it prints." },
  { name: "undefined", kind: "global", aliases: ["undefined"] },
  { name: "NaN", kind: "global", aliases: ["NaN"] },
  { name: "globalThis", kind: "global", aliases: ["globalThis"] },
  { name: "window", kind: "global", aliases: ["window"] },
  { name: "arguments", kind: "global", aliases: ["arguments"] },
  { name: "arguments.length", kind: "arguments-member", property: "length", aliases: ["arguments.length"] },
  { name: "function.length", kind: "function-member", property: "length", aliases: ["function.length", "function length", "built-in length"] },
  { name: "function.name", kind: "function-member", property: "name", aliases: ["function.name"] },
  { name: "function.prototype", kind: "function-member", property: "prototype", aliases: ["prototype", "function.prototype", ".prototype"] },
  { name: "Function.prototype.call", kind: "function-member", property: "call", aliases: ["call"] },
  { name: "Function.prototype.apply", kind: "function-member", property: "apply", aliases: ["apply"] },
  { name: "Function.prototype.bind", kind: "function-member", property: "bind", aliases: ["bind"] },
  { name: "Object.getOwnPropertyNames", kind: "path", aliases: ["Object.getOwnPropertyNames", "getOwnPropertyNames"] },
  { name: "Object.assign", kind: "path", aliases: ["Object.assign"] },
  { name: "Object.create", kind: "path", aliases: ["Object.create"] },
  { name: "Object.defineProperty", kind: "path", aliases: ["Object.defineProperty", "defineProperty"] },
  { name: "Object.getOwnPropertyDescriptor", kind: "path", aliases: ["Object.getOwnPropertyDescriptor", "getOwnPropertyDescriptor"] },
  { name: "Object.keys", kind: "path", aliases: ["Object.keys"] },
  { name: "Array.isArray", kind: "path", aliases: ["Array.isArray"] },
  { name: "Array.prototype", kind: "path", aliases: ["Array.prototype"] },
  { name: "Array.prototype.slice", kind: "path", aliases: ["Array.prototype.slice", "Array.prototype.slice.call (method borrowing)", "Array.prototype.slice.call conversion"] },
  { name: "array.length", kind: "array-member", property: "length", aliases: ["array.length", "length as the append boundary", "arr[arr.length]"] },
  { name: "Array.prototype.push", kind: "array-member", property: "push", aliases: ["push"] },
  { name: "Array.prototype.map", kind: "array-member", property: "map", aliases: ["map"] },
  { name: "Array.prototype.filter", kind: "array-member", property: "filter", aliases: ["filter"] },
  { name: "Array.prototype.reduce", kind: "array-member", property: "reduce", aliases: ["reduce"] },
  { name: "Array.prototype.find", kind: "array-member", property: "find", aliases: ["find"] },
  { name: "Array.prototype.sort", kind: "array-member", property: "sort", aliases: ["sort"] },
  { name: "Array.prototype.join", kind: "array-member", property: "join", aliases: ["join"] },
  { name: "Array.prototype.slice (array receiver)", kind: "array-member", property: "slice", aliases: ["Array.prototype.slice", "Array.prototype.slice.call (method borrowing)", "slice"] },
  { name: "Array.prototype.concat", kind: "array-member", property: "concat", aliases: ["concat"] },
  { name: "Array.prototype.splice", kind: "array-member", property: "splice", aliases: ["splice"] },
  { name: "Array.prototype.indexOf", kind: "array-member", property: "indexOf", aliases: ["indexOf"] },
  { name: "string.length", kind: "string-member", property: "length", aliases: ["string.length"] },
  { name: "String.prototype.toUpperCase", kind: "string-member", property: "toUpperCase", aliases: ["toUpperCase"] },
  { name: "Object.prototype.hasOwnProperty", kind: "member", property: "hasOwnProperty", aliases: ["hasOwnProperty"] },
  { name: "constructor property", kind: "member", property: "constructor", aliases: ["constructor property", ".constructor property"] },
  { name: "Math.round", kind: "path", aliases: ["Math.round"] },
  { name: "Number", kind: "global", aliases: ["Number"] },
  { name: "Boolean", kind: "global", aliases: ["Boolean"] },
  { name: "String", kind: "global", aliases: ["String", "new String"] },
  { name: "setTimeout", kind: "global", aliases: ["setTimeout"] },
  { name: "Error", kind: "global", aliases: ["Error", "custom error constructors"] },
  { name: "RangeError", kind: "global", aliases: ["RangeError"] },
  { name: "error.message", kind: "member", property: "message", aliases: ["error.message"] },
  { name: "error.name", kind: "member", property: "name", aliases: ["error.name"] },
  { name: "error.stack", kind: "member", property: "stack", aliases: ["error.stack"] },
  { name: "Promise", kind: "global", aliases: ["Promise", "promise"] },
  { name: "Promise.then", kind: "member", property: "then", aliases: ["then", "Promise.then"] },
  { name: "Promise.catch", kind: "member", property: "catch", aliases: ["catch", "Promise.catch"] },
  { name: "Promise.resolve", kind: "path", aliases: ["Promise.resolve"] },
  { name: "Promise.finally", kind: "member", property: "finally", aliases: ["Promise.finally"] },
  { name: "fetch", kind: "global", aliases: ["fetch"] },
  { name: "queueMicrotask", kind: "global", aliases: ["queueMicrotask"] },
  { name: "Symbol", kind: "global", aliases: ["Symbol"] },
  { name: "Symbol.iterator", kind: "path", aliases: ["Symbol.iterator"] },
  { name: "iterator.next", kind: "member", property: "next", aliases: ["iterator.next", "next method", "next"] },
  { name: "structuredClone", kind: "global", aliases: ["structuredClone"] },
  { name: "Date", kind: "global", aliases: ["Date"] },
  { name: "JSON.parse", kind: "path", aliases: ["JSON.parse", "JSON round-trip"] },
  { name: "JSON.stringify", kind: "path", aliases: ["JSON.stringify", "JSON round-trip"] },
];

var KEYWORDS = {
  var: 1, let: 1, const: 1, function: 1, return: 1, if: 1, else: 1, for: 1,
  while: 1, do: 1, switch: 1, case: 1, break: 1, continue: 1, new: 1,
  typeof: 1, instanceof: 1, in: 1, of: 1, delete: 1, void: 1, this: 1,
  true: 1, false: 1, null: 1, class: 1, extends: 1, super: 1, import: 1,
  export: 1, from: 1, default: 1, try: 1, catch: 1, finally: 1, throw: 1,
  async: 1, await: 1, yield: 1, static: 1, get: 1, set: 1,
};

// Blank comments and string/template text while preserving line numbers
// and column positions. Template ${...} expressions stay, they are code.
export function stripCodeNoise(code) {
  var src = String(code || "");
  var out = "";
  var i = 0;
  while (i < src.length) {
    var ch = src[i];
    var next = src[i + 1] || "";
    if (ch === "/" && next === "/") {
      while (i < src.length && src[i] !== "\n") { out += " "; i += 1; }
    } else if (ch === "/" && next === "*") {
      out += "  "; i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) {
        out += src[i] === "\n" ? "\n" : " "; i += 1;
      }
      if (i < src.length) { out += "  "; i += 2; }
    } else if (ch === '"' || ch === "'") {
      var quote = ch;
      out += " "; i += 1;
      while (i < src.length && src[i] !== quote) {
        if (src[i] === "\\") { out += "  "; i += 2; continue; }
        out += src[i] === "\n" ? "\n" : " "; i += 1;
      }
      if (i < src.length) { out += " "; i += 1; }
    } else if (ch === "`") {
      out += " "; i += 1;
      while (i < src.length && src[i] !== "`") {
        if (src[i] === "\\") { out += "  "; i += 2; continue; }
        if (src[i] === "$" && src[i + 1] === "{") {
          out += "  "; i += 2;
          var depth = 1;
          while (i < src.length && depth > 0) {
            if (src[i] === "{") depth += 1;
            if (src[i] === "}") depth -= 1;
            if (depth > 0) out += src[i];
            else out += " ";
            i += 1;
          }
          continue;
        }
        out += src[i] === "\n" ? "\n" : " "; i += 1;
      }
      if (i < src.length) { out += " "; i += 1; }
    } else {
      out += ch; i += 1;
    }
  }
  return out;
}

function lineAt(src, index) {
  var line = 1;
  for (var i = 0; i < index && i < src.length; i += 1) if (src[i] === "\n") line += 1;
  return line;
}

function declaredNames(src) {
  var functions = {};
  var types = {}; // name -> function|array|string|object|unknown
  var declared = {};
  var m;
  var fnRe = /\bfunction\s*\*?\s*([A-Za-z_$][\w$]*)?\s*\(([^)]*)\)/g;
  while ((m = fnRe.exec(src))) {
    if (m[1]) { functions[m[1]] = true; types[m[1]] = "function"; declared[m[1]] = true; }
    m[2].split(",").forEach(function (param) {
      var name = param.trim().replace(/^\.\.\./, "").split("=")[0].trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name)) {
        declared[name] = true;
        if (/^(callback|cb|fn|handler|listener|originalListener|predicate|transform|combine)$/.test(name)) { functions[name] = true; types[name] = "function"; }
      }
    });
  }
  var classRe = /\bclass\s+([A-Za-z_$][\w$]*)/g;
  while ((m = classRe.exec(src))) { functions[m[1]] = true; types[m[1]] = "function"; declared[m[1]] = true; }
  var arrowRe = /(?:\(([^)]*)\)|([A-Za-z_$][\w$]*))\s*=>/g;
  while ((m = arrowRe.exec(src))) {
    var params = m[1] !== undefined ? m[1].split(",") : [m[2]];
    params.forEach(function (param) {
      var name = String(param || "").trim().replace(/^\.\.\./, "").split("=")[0].trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name)) {
        declared[name] = true;
        if (/^(callback|cb|fn|handler|listener|originalListener|predicate|transform|combine)$/.test(name)) { functions[name] = true; types[name] = "function"; }
      }
    });
  }
  var catchRe = /\bcatch\s*\(\s*([A-Za-z_$][\w$]*)/g;
  while ((m = catchRe.exec(src))) declared[m[1]] = true;
  var importRe = /\bimport\s+(?:\{([^}]*)\}|([A-Za-z_$][\w$]*))/g;
  while ((m = importRe.exec(src))) {
    if (m[2]) declared[m[2]] = true;
    (m[1] || "").split(",").forEach(function (part) {
      var name = part.trim().split(/\s+as\s+/).pop().trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name)) declared[name] = true;
    });
  }
  // Variable declarations and plain assignments, with a shallow type guess
  // from the right-hand side so receiver-sensitive properties resolve.
  var assignRe = /(?:\b(?:var|let|const)\s+|(?<![\w$.]))([A-Za-z_$][\w$]*)\s*=(?![=>])\s*([^\n;]*)/g;
  var pendingAlias = [];
  while ((m = assignRe.exec(src))) {
    var name2 = m[1];
    var rhs = (m[2] || "").trim();
    declared[name2] = true;
    if (/^function\b/.test(rhs) || /^class\b/.test(rhs) || /^(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/.test(rhs)) types[name2] = "function";
    else if (/^\[/.test(rhs)) types[name2] = "array";
    else if (/^\{/.test(rhs)) types[name2] = "object";
    else if (/^["'`]/.test(rhs)) types[name2] = "string";
    else if (/^([A-Za-z_$][\w$]*)$/.test(rhs)) pendingAlias.push([name2, rhs]);
    else if (/^new\s+([A-Za-z_$][\w$]*)/.test(rhs)) types[name2] = "object";
  }
  // Destructuring declarations: const [a, b] = ... / const { x } = ...
  var destructureRe = /\b(?:var|let|const)\s*[\[{]([^\]}]*)[\]}]/g;
  while ((m = destructureRe.exec(src))) {
    m[1].split(",").forEach(function (part) {
      var name = part.split(":").pop().split("=")[0].trim().replace(/^\.\.\./, "");
      if (/^[A-Za-z_$][\w$]*$/.test(name)) declared[name] = true;
    });
  }
  pendingAlias.forEach(function (pair) {
    if (types[pair[1]]) types[pair[0]] = types[pair[1]];
    if (functions[pair[1]]) functions[pair[0]] = true;
  });
  // Properties the snippet itself attaches or defines are the learner's
  // own names, not built-ins: obj.method = ..., this.then = ..., { run() {} }
  var ownProps = {};
  var ownPairs = {};
  var attachRe = /([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\s*=(?![=>])/g;
  while ((m = attachRe.exec(src))) { ownProps[m[2]] = true; ownPairs[m[1] + "." + m[2]] = true; }
  var methodRe = /(?:^|[{,]\s*)([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/g;
  while ((m = methodRe.exec(src))) {
    if (!KEYWORDS[m[1]]) ownProps[m[1]] = true;
  }
  return { functions: functions, types: types, declared: declared, ownProps: ownProps, ownPairs: ownPairs };
}

// Extract catalogued built-in/API uses from one code field.
// Returns [{ name, line, text }] in source order, one per occurrence.
export function scanCodeNames(code, catalog) {
  var entries = (catalog || CODE_NAME_CATALOG).filter(function (entry) {
    return entry && typeof entry.name === "string" && entry.name &&
      ["global", "path", "member", "function-member", "array-member", "string-member", "arguments-member"].indexOf(entry.kind) !== -1 &&
      (entry.kind.indexOf("member") === -1 || typeof entry.property === "string");
  });
  var src = stripCodeNoise(code);
  var info = declaredNames(String(code || ""));
  var strippedInfo = declaredNames(src);
  Object.keys(strippedInfo.ownProps).forEach(function (k) { info.ownProps[k] = true; });
  Object.keys(strippedInfo.ownPairs).forEach(function (k) { info.ownPairs[k] = true; });
  var uses = [];
  function add(entry, index, text) {
    uses.push({ name: entry.name, line: lineAt(src, index), index: index, text: text });
  }
  entries.forEach(function (entry) {
    var m;
    if (entry.kind === "global") {
      var re = new RegExp("(?<![\\w$.])" + entry.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\w$])", "g");
      while ((m = re.exec(src))) {
        // A declaration or parameter of the same name shadows the global.
        var before = src.slice(Math.max(0, m.index - 24), m.index);
        if (/\b(?:var|let|const|function|class)\s+$/.test(before)) continue;
        if (info.declared[entry.name] && entry.name !== "arguments") continue;
        add(entry, m.index, entry.name);
      }
    } else if (entry.kind === "path") {
      var pathRe = new RegExp("(?<![\\w$.])" + entry.name.replace(/\./g, "\\.") + "(?![\\w$])", "g");
      while ((m = pathRe.exec(src))) {
        if (info.declared[entry.name.split(".")[0]]) continue;
        add(entry, m.index, entry.name);
      }
    } else {
      var prop = entry.property;
      // Match every .property, including chained receivers (a.b.push),
      // by scanning dots rather than consuming receiver+property pairs.
      var memberRe = /(?:\?\.|\.)\s*([A-Za-z_$][\w$]*)/g;
      while ((m = memberRe.exec(src))) {
        if (m[1] !== prop) continue;
        var before = src.slice(0, m.index);
        var chainMatch = /([A-Za-z_$][\w$]*(?:\s*(?:\?\.|\.)\s*[A-Za-z_$][\w$]*)*|\]|\))\s*$/.exec(before);
        if (!chainMatch) continue;
        var chain = chainMatch[1].replace(/\s+/g, "");
        var parts = chain.split(/\??\./);
        var receiver = parts[0];
        var receiverLast = parts[parts.length - 1];
        var chained = parts.length > 1;
        if (info.ownPairs[receiver + "." + prop] || info.ownPairs[chain + "." + prop]) continue;
        var after = src.slice(m.index + m[0].length, m.index + m[0].length + 8);
        if (/^\s*=(?![=>])/.test(after)) continue;
        var receiverType = chained ? null : info.types[receiver] || null;
        var isFunction = !chained && (Boolean(info.functions[receiver]) || receiverType === "function");
        // A method the snippet itself defines suppresses unknown-receiver
        // spends of that name, but not a receiver typed as the built-in's
        // own kind (a real array still spends push).
        if (info.ownProps[prop] && !receiverType && !isFunction) continue;
        if (entry.kind === "function-member" && !isFunction && !chained) continue;
        if (entry.kind === "function-member" && chained && prop !== "call" && prop !== "apply" && prop !== "bind") continue;
        if (entry.kind === "array-member" && receiverType && receiverType !== "array") continue;
        if (entry.kind === "string-member" && prop === "length" &&
            receiverType !== "string" && !/^(name|text|label|title|word|line)$/.test(receiverLast)) continue;
        if (entry.kind === "string-member" && prop !== "length" && receiverType && receiverType !== "string") continue;
        if ((entry.name === "error.message" || entry.name === "error.name" || entry.name === "error.stack") && !/^(error|err|errorCaught|caughtError)$/.test(receiverLast)) continue;
        if (entry.kind === "arguments-member" && receiver !== "arguments") continue;
        if (prop === "length" && receiverType === "object" && !chained) continue;
        if (prop === "length" && receiver === "arguments" && entry.kind !== "arguments-member") continue;
        if (entry.kind === "array-member" && prop === "length" && receiverType !== "array" && !chained &&
            !/(s|tags|items|list|listeners|events|reactions|callbacks)$/.test(receiver)) continue;
        add(entry, chainMatch.index, chain + "." + prop);
      }
    }
  });
  // String-literal receivers and bracket access are invisible after
  // stripping, so scan the original text for those two shapes.
  var original = String(code || "");
  entries.forEach(function (entry) {
    if (!entry.property) return;
    var literalRe = new RegExp("([\"'])(?:\\\\.|(?!\\1)[\\s\\S])*\\1\\s*(?:\\?\\.|\\.)\\s*" + entry.property + "\\b", "g");
    var lm;
    if (entry.kind === "string-member") {
      while ((lm = literalRe.exec(original))) add(entry, lm.index, "string." + entry.property);
    }
    var bracketRe = new RegExp("([A-Za-z_$][\\w$]*)\\s*\\[\\s*([\"'])" + entry.property + "\\2\\s*\\]", "g");
    while ((lm = bracketRe.exec(original))) {
      var receiver = lm[1];
      if (info.ownPairs[receiver + "." + entry.property]) continue;
      if (entry.kind === "function-member" && !info.functions[receiver]) continue;
      if (entry.kind === "array-member" && info.types[receiver] !== "array") continue;
      if (entry.kind === "arguments-member" && receiver !== "arguments") continue;
      if (entry.kind === "string-member" && info.types[receiver] !== "string") continue;
      if (entry.kind === "member" && info.ownProps[entry.property]) continue;
      add(entry, lm.index, receiver + "." + entry.property);
    }
  });
  uses.sort(function (a, b) { return a.index - b.index; });
  return uses;
}

export function catalogEntry(catalog, name) {
  var entries = catalog || CODE_NAME_CATALOG;
  for (var i = 0; i < entries.length; i += 1) if (entries[i] && entries[i].name === name) return entries[i];
  return null;
}
