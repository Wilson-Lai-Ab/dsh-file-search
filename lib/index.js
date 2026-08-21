var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/.pnpm/ignore@7.0.6/node_modules/ignore/index.js
var require_ignore = __commonJS({
  "node_modules/.pnpm/ignore@7.0.6/node_modules/ignore/index.js"(exports, module) {
    function makeArray(subject) {
      return Array.isArray(subject) ? subject : [subject];
    }
    var UNDEFINED = void 0;
    var EMPTY = "";
    var SPACE = " ";
    var ESCAPE = "\\";
    var REGEX_TEST_BLANK_LINE = /^\s+$/;
    var REGEX_INVALID_TRAILING_BACKSLASH = /(?:[^\\]|^)\\$/;
    var REGEX_REPLACE_LEADING_EXCAPED_EXCLAMATION = /^\\!/;
    var REGEX_REPLACE_LEADING_EXCAPED_HASH = /^\\#/;
    var REGEX_SPLITALL_CRLF = /\r?\n/g;
    var REGEX_TEST_INVALID_PATH = /^\.{0,2}\/|^\.{1,2}$/;
    var REGEX_TEST_TRAILING_SLASH = /\/$/;
    var SLASH = "/";
    var TMP_KEY_IGNORE = "node-ignore";
    if (typeof Symbol !== "undefined") {
      TMP_KEY_IGNORE = Symbol.for("node-ignore");
    }
    var KEY_IGNORE = TMP_KEY_IGNORE;
    var define = (object, key, value) => {
      Object.defineProperty(object, key, { value });
      return value;
    };
    var REGEX_REGEXP_RANGE = /([0-z])-([0-z])/g;
    var RETURN_FALSE = () => false;
    var sanitizeRange = (range) => range.replace(
      REGEX_REGEXP_RANGE,
      (match, from, to) => from.charCodeAt(0) <= to.charCodeAt(0) ? match : EMPTY
    );
    var negateRange = (range) => range.startsWith("!") || range.startsWith("\\^") ? `^${range.slice(range[0] === "!" ? 1 : 2)}` : range;
    var cleanRangeBackSlash = (slashes) => {
      const { length } = slashes;
      return slashes.slice(0, length - length % 2);
    };
    var REPLACERS = [
      [
        // Remove BOM
        // TODO:
        // Other similar zero-width characters?
        /^\uFEFF/,
        () => EMPTY
      ],
      // > Trailing spaces are ignored unless they are quoted with backslash ("\")
      [
        // (a\ ) -> (a )
        // (a  ) -> (a)
        // (a ) -> (a)
        // (a \ ) -> (a  )
        /((?:\\\\)*?)(\\?\s+)$/,
        (_, m1, m2) => m1 + (m2.indexOf("\\") === 0 ? SPACE : EMPTY)
      ],
      // Replace (\ ) with ' '
      // (\ ) -> ' '
      // (\\ ) -> '\\ '
      // (\\\ ) -> '\\ '
      [
        /(\\+?)\s/g,
        (_, m1) => {
          const { length } = m1;
          return m1.slice(0, length - length % 2) + SPACE;
        }
      ],
      // Escape metacharacters
      // which is written down by users but means special for regular expressions.
      // > There are 12 characters with special meanings:
      // > - the backslash \,
      // > - the caret ^,
      // > - the dollar sign $,
      // > - the period or dot .,
      // > - the vertical bar or pipe symbol |,
      // > - the question mark ?,
      // > - the asterisk or star *,
      // > - the plus sign +,
      // > - the opening parenthesis (,
      // > - the closing parenthesis ),
      // > - and the opening square bracket [,
      // > - the opening curly brace {,
      // > These special characters are often called "metacharacters".
      [
        /[\\$.|*+(){^]/g,
        (match) => `\\${match}`
      ],
      [
        // > a question mark (?) matches a single character
        /(?!\\)\?/g,
        () => "[^/]"
      ],
      // leading slash
      [
        // > A leading slash matches the beginning of the pathname.
        // > For example, "/*.c" matches "cat-file.c" but not "mozilla-sha1/sha1.c".
        // A leading slash matches the beginning of the pathname
        /^\//,
        () => "^"
      ],
      // replace special metacharacter slash after the leading slash
      [
        /\//g,
        () => "\\/"
      ],
      [
        // > A leading "**" followed by a slash means match in all directories.
        // > For example, "**/foo" matches file or directory "foo" anywhere,
        // > the same as pattern "foo".
        // > "**/foo/bar" matches file or directory "bar" anywhere that is directly
        // >   under directory "foo".
        // Notice that the '*'s have been replaced as '\\*'
        /^\^*(?:\\\*\\\*\\\/)+/,
        // '**/foo' <-> 'foo'
        () => "^(?:.*\\/)?"
      ],
      // starting
      [
        // there will be no leading '/'
        //   (which has been replaced by section "leading slash")
        // If starts with '**', adding a '^' to the regular expression also works
        /^(?=[^^])/,
        function startingReplacer() {
          return !/\/(?!$)/.test(this) ? "(?:^|\\/)" : "^";
        }
      ],
      // two globstars
      [
        // Use lookahead assertions so that we could match more than one `'/**'`
        /\\\/\\\*\\\*(?=\\\/|$)/g,
        // Zero, one or several directories
        // should not use '*', or it will be replaced by the next replacer
        // Check if it is not the last `'/**'`
        (_, index, str) => index + 6 < str.length ? "(?:\\/[^\\/]+)*" : "\\/.+"
      ],
      // normal intermediate wildcards
      [
        // Never replace escaped '*'
        // ignore rule '\*' will match the path '*'
        // 'abc.*/' -> go
        // 'abc.*'  -> skip this rule,
        //    coz trailing single wildcard will be handed by [trailing wildcard]
        /(^|[^\\]+)(\\\*)+(?=.+)/g,
        // '*.js' matches '.js'
        // '*.js' doesn't match 'abc'
        (_, p1, p2) => {
          const unescaped = p2.replace(/\\\*/g, "[^\\/]*");
          return p1 + unescaped;
        }
      ],
      [
        // unescape, revert step 3 except for back slash
        // For example, if a user escape a '\\*',
        // after step 3, the result will be '\\\\\\*'
        /\\\\\\(?=[$.|*+(){^])/g,
        () => ESCAPE
      ],
      [
        // '\\\\' -> '\\'
        /\\\\/g,
        () => ESCAPE
      ],
      [
        // > The range notation, e.g. [a-zA-Z],
        // > can be used to match one of the characters in a range.
        // `\` is escaped by step 3
        /(\\)?\[([^\]/]*?)(\\*)($|\])/g,
        (match, leadEscape, range, endEscape, close) => leadEscape === ESCAPE ? `\\[${range}${cleanRangeBackSlash(endEscape)}${close}` : close === "]" ? endEscape.length % 2 === 0 ? `[${negateRange(sanitizeRange(range))}${endEscape}]` : "[]" : "[]"
      ],
      // ending
      [
        // 'js' will not match 'js.'
        // 'ab' will not match 'abc'
        /(?:[^*])$/,
        // WTF!
        // https://git-scm.com/docs/gitignore
        // changes in [2.22.1](https://git-scm.com/docs/gitignore/2.22.1)
        // which re-fixes #24, #38
        // > If there is a separator at the end of the pattern then the pattern
        // > will only match directories, otherwise the pattern can match both
        // > files and directories.
        // 'js*' will not match 'a.js'
        // 'js/' will not match 'a.js'
        // 'js' will match 'a.js' and 'a.js/'
        (match) => /\/$/.test(match) ? `${match}$` : `${match}(?=$|\\/$)`
      ]
    ];
    var REGEX_REPLACE_TRAILING_WILDCARD = /(^|\\\/)?\\\*$/;
    var MODE_IGNORE = "regex";
    var MODE_CHECK_IGNORE = "checkRegex";
    var UNDERSCORE = "_";
    var TRAILING_WILD_CARD_REPLACERS = {
      [MODE_IGNORE](_, p1) {
        const prefix = p1 ? `${p1}[^/]+` : "[^/]*";
        return `${prefix}(?=$|\\/$)`;
      },
      [MODE_CHECK_IGNORE](_, p1) {
        const prefix = p1 ? `${p1}[^/]*` : "[^/]*";
        return `${prefix}(?=$|\\/$)`;
      }
    };
    var makeRegexPrefix = (pattern) => REPLACERS.reduce(
      (prev, [matcher, replacer]) => prev.replace(matcher, replacer.bind(pattern)),
      pattern
    );
    var isString = (subject) => typeof subject === "string";
    var checkPattern = (pattern) => pattern && isString(pattern) && !REGEX_TEST_BLANK_LINE.test(pattern) && !REGEX_INVALID_TRAILING_BACKSLASH.test(pattern) && pattern.indexOf("#") !== 0;
    var splitPattern = (pattern) => pattern.split(REGEX_SPLITALL_CRLF).filter(Boolean);
    var IgnoreRule = class {
      constructor(pattern, mark, body, ignoreCase, negative, prefix) {
        this.pattern = pattern;
        this.mark = mark;
        this.negative = negative;
        define(this, "body", body);
        define(this, "ignoreCase", ignoreCase);
        define(this, "regexPrefix", prefix);
      }
      get regex() {
        const key = UNDERSCORE + MODE_IGNORE;
        if (this[key]) {
          return this[key];
        }
        return this._make(MODE_IGNORE, key);
      }
      get checkRegex() {
        const key = UNDERSCORE + MODE_CHECK_IGNORE;
        if (this[key]) {
          return this[key];
        }
        return this._make(MODE_CHECK_IGNORE, key);
      }
      _make(mode, key) {
        const str = this.regexPrefix.replace(
          REGEX_REPLACE_TRAILING_WILDCARD,
          // It does not need to bind pattern
          TRAILING_WILD_CARD_REPLACERS[mode]
        );
        const regex = this.ignoreCase ? new RegExp(str, "i") : new RegExp(str);
        return define(this, key, regex);
      }
    };
    var createRule = ({
      pattern,
      mark
    }, ignoreCase) => {
      let negative = false;
      let body = pattern;
      if (body.indexOf("!") === 0) {
        negative = true;
        body = body.substr(1);
      }
      body = body.replace(REGEX_REPLACE_LEADING_EXCAPED_EXCLAMATION, "!").replace(REGEX_REPLACE_LEADING_EXCAPED_HASH, "#");
      const regexPrefix = makeRegexPrefix(body);
      return new IgnoreRule(
        pattern,
        mark,
        body,
        ignoreCase,
        negative,
        regexPrefix
      );
    };
    var RuleManager = class {
      constructor(ignoreCase) {
        this._ignoreCase = ignoreCase;
        this._rules = [];
      }
      _add(pattern) {
        if (pattern && pattern[KEY_IGNORE]) {
          this._rules = this._rules.concat(pattern._rules._rules);
          this._added = true;
          return;
        }
        if (isString(pattern)) {
          pattern = {
            pattern
          };
        }
        if (checkPattern(pattern.pattern)) {
          const rule = createRule(pattern, this._ignoreCase);
          this._added = true;
          this._rules.push(rule);
        }
      }
      // @param {Array<string> | string | Ignore} pattern
      add(pattern) {
        this._added = false;
        makeArray(
          isString(pattern) ? splitPattern(pattern) : pattern
        ).forEach(this._add, this);
        return this._added;
      }
      // Test one single path without recursively checking parent directories
      //
      // - checkUnignored `boolean` whether should check if the path is unignored,
      //   setting `checkUnignored` to `false` could reduce additional
      //   path matching.
      // - check `string` either `MODE_IGNORE` or `MODE_CHECK_IGNORE`
      // @returns {TestResult} true if a file is ignored
      test(path, checkUnignored, mode) {
        let ignored = false;
        let unignored = false;
        let matchedRule;
        this._rules.forEach((rule) => {
          const { negative } = rule;
          if (unignored === negative && ignored !== unignored || negative && !ignored && !unignored && !checkUnignored) {
            return;
          }
          const matched = rule[mode].test(path);
          if (!matched) {
            return;
          }
          ignored = !negative;
          unignored = negative;
          matchedRule = negative ? UNDEFINED : rule;
        });
        const ret = {
          ignored,
          unignored
        };
        if (matchedRule) {
          ret.rule = matchedRule;
        }
        return ret;
      }
    };
    var throwError = (message, Ctor) => {
      throw new Ctor(message);
    };
    var checkPath = (path, originalPath, doThrow) => {
      if (!isString(path)) {
        return doThrow(
          `path must be a string, but got \`${originalPath}\``,
          TypeError
        );
      }
      if (!path) {
        return doThrow(`path must not be empty`, TypeError);
      }
      if (checkPath.isNotRelative(path)) {
        const r = "`path.relative()`d";
        return doThrow(
          `path should be a ${r} string, but got "${originalPath}"`,
          RangeError
        );
      }
      return true;
    };
    var isNotRelative = (path) => REGEX_TEST_INVALID_PATH.test(path);
    checkPath.isNotRelative = isNotRelative;
    checkPath.convert = (p) => p;
    var Ignore = class {
      constructor({
        ignorecase = true,
        ignoreCase = ignorecase,
        allowRelativePaths = false
      } = {}) {
        define(this, KEY_IGNORE, true);
        this._rules = new RuleManager(ignoreCase);
        this._strictPathCheck = !allowRelativePaths;
        this._initCache();
      }
      _initCache() {
        this._ignoreCache = /* @__PURE__ */ Object.create(null);
        this._testCache = /* @__PURE__ */ Object.create(null);
      }
      add(pattern) {
        if (this._rules.add(pattern)) {
          this._initCache();
        }
        return this;
      }
      // legacy
      addPattern(pattern) {
        return this.add(pattern);
      }
      // @returns {TestResult}
      _test(originalPath, cache, checkUnignored, slices) {
        const path = originalPath && checkPath.convert(originalPath);
        checkPath(
          path,
          originalPath,
          this._strictPathCheck ? throwError : RETURN_FALSE
        );
        return this._t(path, cache, checkUnignored, slices);
      }
      checkIgnore(path) {
        if (!REGEX_TEST_TRAILING_SLASH.test(path)) {
          return this.test(path);
        }
        const slices = path.split(SLASH).filter(Boolean);
        slices.pop();
        if (slices.length) {
          const parent = this._t(
            slices.join(SLASH) + SLASH,
            this._testCache,
            true,
            slices
          );
          if (parent.ignored) {
            return parent;
          }
        }
        return this._rules.test(path, false, MODE_CHECK_IGNORE);
      }
      _t(path, cache, checkUnignored, slices) {
        if (path in cache) {
          return cache[path];
        }
        if (!slices) {
          slices = path.split(SLASH).filter(Boolean);
        }
        slices.pop();
        if (!slices.length) {
          return cache[path] = this._rules.test(path, checkUnignored, MODE_IGNORE);
        }
        const parent = this._t(
          slices.join(SLASH) + SLASH,
          cache,
          checkUnignored,
          slices
        );
        return cache[path] = parent.ignored ? parent : this._rules.test(path, checkUnignored, MODE_IGNORE);
      }
      ignores(path) {
        return this._test(path, this._ignoreCache, false).ignored;
      }
      createFilter() {
        return (path) => !this.ignores(path);
      }
      filter(paths) {
        return makeArray(paths).filter(this.createFilter());
      }
      // @returns {TestResult}
      test(path) {
        return this._test(path, this._testCache, true);
      }
    };
    var factory = (options) => new Ignore(options);
    var isPathValid = (path) => checkPath(path && checkPath.convert(path), path, RETURN_FALSE);
    var setupWindows = () => {
      const makePosix = (str) => /^\\\\\?\\/.test(str) || /["<>|\u0000-\u001F]+/u.test(str) ? str : str.replace(/\\/g, "/");
      checkPath.convert = makePosix;
      const REGEX_TEST_WINDOWS_PATH_ABSOLUTE = /^[a-z]:\//i;
      checkPath.isNotRelative = (path) => REGEX_TEST_WINDOWS_PATH_ABSOLUTE.test(path) || isNotRelative(path);
    };
    if (
      // Detect `process` so that it can run in browsers.
      typeof process !== "undefined" && process.platform === "win32"
    ) {
      setupWindows();
    }
    module.exports = factory;
    factory.default = factory;
    module.exports.isPathValid = isPathValid;
    define(module.exports, Symbol.for("setupWindows"), setupWindows);
  }
});

// src/rg.ts
import { spawn as nodeSpawn } from "node:child_process";
import { isAbsolute, relative, resolve, sep } from "node:path";
var DEFAULT_MAX_HITS = 1e4;
var PER_FILE_MAX = 100;
function buildRgArgs(query, _cwd) {
  const args = ["--json", "--max-count", String(PER_FILE_MAX)];
  if (!query.regexp) args.push("--fixed-strings");
  if (!query.caseSensitive) args.push("--ignore-case");
  if (query.wholeWord) args.push("--word-regexp");
  const include = query.include.trim();
  if (include !== "") args.push("--glob", include);
  const exclude = query.exclude.trim();
  if (exclude !== "") args.push("--glob", `!${exclude}`);
  args.push("--", query.query, ".");
  return args;
}
function parseRgJsonLine(line, cwd) {
  let parsed;
  try {
    parsed = JSON.parse(line);
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== "object") return null;
  const record = parsed;
  if (record.type !== "match" || record.data === null || typeof record.data !== "object") return null;
  const data = record.data;
  const relRaw = data.path?.text;
  if (typeof relRaw !== "string" || relRaw === "") return null;
  const rel = relRaw.replace(/\\/g, "/");
  const abs = isAbsolute(rel) ? resolve(rel) : resolve(cwd, rel);
  const root = resolve(cwd);
  const relToRoot = relative(root, abs);
  if (relToRoot.startsWith("..") || isAbsolute(relToRoot)) return null;
  if (typeof data.line_number !== "number") return null;
  const textRaw = typeof data.lines?.text === "string" ? data.lines.text : "";
  const text = textRaw.replace(/\n$/, "");
  const first = data.submatches?.[0];
  const matchStart = typeof first?.start === "number" ? first.start : 0;
  const matchEnd = typeof first?.end === "number" ? first.end : matchStart;
  return {
    path: abs.split(sep).join("/"),
    rel: relToRoot.split(sep).join("/"),
    line: data.line_number,
    text,
    matchStart,
    matchEnd
  };
}
async function runRipgrep(query, cwd, options) {
  const spawn = options.spawn ?? nodeSpawn;
  const maxHits = query.maxHits ?? DEFAULT_MAX_HITS;
  const args = buildRgArgs(query, cwd);
  const child = spawn(options.rgPath, args, {
    cwd,
    stdio: ["ignore", "pipe", "pipe"]
  });
  const hits = [];
  let truncated = false;
  let timedOut = false;
  let leftover = "";
  const consume = (chunk) => {
    leftover += chunk;
    const lines = leftover.split("\n");
    leftover = lines.pop() ?? "";
    for (const line of lines) {
      if (hits.length >= maxHits) {
        truncated = true;
        return;
      }
      const hit = parseRgJsonLine(line, cwd);
      if (hit !== null) hits.push(hit);
    }
  };
  return await new Promise((resolveResult, reject) => {
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", onAbort);
      if (error !== void 0) {
        reject(error);
        return;
      }
      if (leftover !== "" && hits.length < maxHits) {
        const hit = parseRgJsonLine(leftover, cwd);
        if (hit !== null) hits.push(hit);
      }
      resolveResult({ hits, truncated, timedOut });
    };
    const kill = () => {
      child.kill("SIGTERM");
    };
    const onAbort = () => {
      kill();
    };
    const timer = setTimeout(() => {
      timedOut = true;
      kill();
    }, options.timeoutMs);
    if (options.signal !== void 0) {
      if (options.signal.aborted) {
        kill();
      } else {
        options.signal.addEventListener("abort", onAbort);
      }
    }
    child.stdout?.setEncoding("utf8");
    child.stdout?.on("data", (chunk) => {
      consume(chunk);
      if (truncated) kill();
    });
    child.stderr?.resume();
    child.on("error", (error) => {
      finish(error instanceof Error ? error : new Error(String(error)));
    });
    child.on("close", () => {
      finish();
    });
  });
}
async function resolveRgPath() {
  const mod = await import("@vscode/ripgrep");
  if (typeof mod.rgPath !== "string" || mod.rgPath === "") {
    throw new Error("file-search: ripgrep binary is missing");
  }
  return mod.rgPath;
}

// src/fuzzy.ts
function normalizeRel(rel) {
  return rel.replace(/\\/g, "/");
}
function scoreAgainst(query, text, indexOffset) {
  const q = query.toLowerCase();
  const lower = text.toLowerCase();
  const indices = [];
  let qi = 0;
  let score = 0;
  let consec = 0;
  for (let i = 0; i < lower.length && qi < q.length; i += 1) {
    if (lower[i] !== q[qi]) {
      consec = 0;
      continue;
    }
    indices.push(i + indexOffset);
    let bonus = 1;
    if (i === 0 || text[i - 1] === "/" || text[i - 1] === "-" || text[i - 1] === "_" || text[i - 1] === ".") bonus += 8;
    if (consec > 0) bonus += 8;
    if (i > 0 && /[a-z]/.test(text[i - 1]) && /[A-Z]/.test(text[i])) bonus += 10;
    score += bonus;
    consec += 1;
    qi += 1;
  }
  if (qi < q.length) return null;
  if (indices[0] === indexOffset) score += 18;
  const lastLocal = indices[indices.length - 1] - indexOffset;
  const after = lastLocal + 1;
  if (after < text.length && /[A-Z]/.test(text[after])) score += 22;
  if (after === text.length || text[after] === ".") score += 16;
  score -= (text.length - q.length) * 0.04;
  return { score, indices };
}
function scoreFileNameMatch(query, rel) {
  const q = query.trim();
  if (q === "") return null;
  const path = normalizeRel(rel);
  if (q.includes("/") || q.includes("\\")) {
    return scoreAgainst(q.replace(/\\/g, "/"), path, 0);
  }
  const baseStart = path.lastIndexOf("/") + 1;
  const match = scoreAgainst(q, path.slice(baseStart), baseStart);
  if (match === null) return null;
  return { score: match.score + 24, indices: match.indices };
}

// src/index-files.ts
import { opendir, readFile } from "node:fs/promises";
import { join, relative as relative2, sep as sep2 } from "node:path";

// src/ignore.ts
var import_ignore = __toESM(require_ignore(), 1);
var SKIP_DIRS = /* @__PURE__ */ new Set([
  "node_modules",
  ".git",
  "dist",
  "lib",
  "coverage",
  ".pnpm-store",
  "target",
  "build",
  ".next",
  ".turbo",
  "out"
]);
function shouldSkipDir(name2) {
  return name2.startsWith(".") || SKIP_DIRS.has(name2);
}
function parseGitignore(text) {
  const ig = (0, import_ignore.default)({ ignorecase: true });
  ig.add(text);
  return (rel, isDir) => {
    const path = rel.replace(/\\/g, "/");
    return ig.ignores(isDir ? path.replace(/\/?$/, "/") : path);
  };
}

// src/index-files.ts
async function indexFiles(root, options) {
  const now = options.now ?? Date.now;
  const deadline = now() + options.maxMs;
  let gitignoreText = options.gitignoreText;
  if (gitignoreText === void 0) {
    try {
      gitignoreText = await readFile(join(root, ".gitignore"), "utf8");
    } catch {
      gitignoreText = "";
    }
  }
  const ignored = parseGitignore(gitignoreText);
  const files = [];
  const stack = [root];
  let truncated = false;
  while (stack.length > 0) {
    options.signal?.throwIfAborted();
    if (now() > deadline || files.length >= options.maxFiles) {
      truncated = true;
      break;
    }
    const dir = stack.pop();
    let handle;
    try {
      handle = await opendir(dir);
    } catch {
      continue;
    }
    const children = [];
    try {
      for await (const dirent of handle) {
        if (now() > deadline || files.length >= options.maxFiles) {
          truncated = true;
          break;
        }
        if (dirent.isSymbolicLink()) continue;
        const abs = join(dir, dirent.name);
        const rel = relative2(root, abs).split(sep2).join("/");
        if (dirent.isDirectory()) {
          if (shouldSkipDir(dirent.name) || ignored(rel, true)) continue;
          children.push(abs);
          continue;
        }
        if (!dirent.isFile()) continue;
        if (dirent.name.startsWith(".") || ignored(rel, false)) continue;
        files.push({ path: abs, rel });
      }
    } catch {
    }
    for (let i = children.length - 1; i >= 0; i -= 1) stack.push(children[i]);
  }
  return { files, truncated };
}

// src/search-files.ts
var HIT_LIMIT = 50;
async function searchFiles(root, query, options = { maxFiles: 2e4, maxMs: 2e3 }) {
  const q = query.query.trim();
  if (q === "") return { hits: [], truncated: false };
  const indexed = await indexFiles(root, {
    maxFiles: query.maxFiles ?? options.maxFiles,
    maxMs: options.maxMs,
    signal: options.signal
  });
  const hits = [];
  for (const file of indexed.files) {
    const match = scoreFileNameMatch(q, file.rel);
    if (match === null) continue;
    hits.push({ path: file.path, rel: file.rel, score: match.score, indices: match.indices });
  }
  hits.sort((a, b) => b.score - a.score || a.rel.localeCompare(b.rel));
  return { hits: hits.slice(0, HIT_LIMIT), truncated: indexed.truncated };
}

// src/index.ts
var name = "dsh-file-search";
var inject = ["webServer", "sessions"];
function writeJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}
async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const bytes = typeof chunk === "string" ? new TextEncoder().encode(chunk) : chunk;
    total += bytes.byteLength;
    if (total > 1 << 20) throw new Error("request body too large");
    chunks.push(bytes);
  }
  const text = new TextDecoder().decode(Buffer.concat(chunks.map((c) => Buffer.from(c))));
  if (text.trim() === "") return {};
  return JSON.parse(text);
}
function asRecord(value) {
  return value !== null && typeof value === "object" ? value : {};
}
function requireString(record, key) {
  const value = record[key];
  if (typeof value !== "string" || value === "") throw new Error(`missing ${key}`);
  return value;
}
function sessionCwdOf(ctx, sessionId, clientCwd) {
  const headerCwd = ctx.sessions.get(sessionId)?.header.cwd;
  if (headerCwd !== void 0 && headerCwd !== "") return headerCwd;
  if (clientCwd !== void 0 && clientCwd !== "") return clientCwd;
  return process.cwd();
}
function filesQueryOf(record) {
  return {
    query: typeof record.query === "string" ? record.query : "",
    maxFiles: typeof record.maxFiles === "number" ? record.maxFiles : void 0
  };
}
function contentQueryOf(record) {
  return {
    query: typeof record.query === "string" ? record.query : "",
    caseSensitive: record.caseSensitive === true,
    wholeWord: record.wholeWord === true,
    regexp: record.regexp === true,
    include: typeof record.include === "string" ? record.include : "",
    exclude: typeof record.exclude === "string" ? record.exclude : "",
    maxHits: typeof record.maxHits === "number" ? record.maxHits : void 0
  };
}
function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: "prefix",
    path: "/file-search/api",
    handler: async (req, res) => {
      if (req.method !== "POST") {
        writeJson(res, 405, { ok: false, error: { code: "method-error", message: "method not allowed" } });
        return;
      }
      const pathname = new URL(req.url ?? "/", "http://dsh.internal").pathname;
      const method = pathname.startsWith("/file-search/api/") ? pathname.slice("/file-search/api/".length) : "";
      try {
        const payload = asRecord(await readJsonBody(req));
        const sessionId = requireString(payload, "sessionId");
        const cwd = sessionCwdOf(ctx, sessionId, typeof payload.cwd === "string" ? payload.cwd : void 0);
        if (method === "files") {
          writeJson(res, 200, { ok: true, value: await searchFiles(cwd, filesQueryOf(payload)) });
          return;
        }
        if (method === "content") {
          const query = contentQueryOf(payload);
          if (query.query.trim() === "") {
            writeJson(res, 200, { ok: true, value: { hits: [], truncated: false, timedOut: false } });
            return;
          }
          if (query.regexp) {
            try {
              new RegExp(query.query);
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error);
              writeJson(res, 400, { ok: false, error: { code: "bad-request", message } });
              return;
            }
          }
          const rgPath = await resolveRgPath();
          writeJson(res, 200, {
            ok: true,
            value: await runRipgrep(query, cwd, { rgPath, timeoutMs: 8e3 })
          });
          return;
        }
        writeJson(res, 404, { ok: false, error: { code: "not-found", message: `unknown method "${method}"` } });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        writeJson(res, 400, { ok: false, error: { code: "bad-request", message } });
      }
    }
  }), "dsh-file-search: /file-search/api");
}
export {
  apply,
  inject,
  name
};
//# sourceMappingURL=index.js.map
