/* [2026-12-26] "Fix indentation" (the editor's Settings): only the spaces at the start of each
   line change. DKReindent(text, lang) -> text. lang: js, css, html, py, lua, cpp, cs. */
(function (root) {
    'use strict';
    var UNIT = '  ';
    function pad(n) { return new Array(Math.max(0, n) + 1).join(UNIT); }
    function body(l) { return l.replace(/^[ \t]+/, ''); }

    // JavaScript, CSS, C++, C#: by the brackets. All opened on one line count once.
    // (long: inside C#'s @"..." or """...""", or C++'s R"x(...)x", where the spaces are part of the text)
    function braces(lines, base, lang) {
        var open = [], quote = '', long = '', block = false, out = [], prev = '';
        lines.forEach(function (line, n) {
            var t = body(line);
            if (quote === '`' || long || block) out.push(block && /^\*/.test(t) ? pad(base + levels(open)) + ' ' + t : line);
            else if (!t) out.push('');
            else {
                var k = open.length, m = /^[\}\)\]]+/.exec(t.replace(/^([\}\)\]])[ \t]+(?=[\}\)\]])/, '$1'));
                if (m) {
                    k = Math.max(0, k - m[0].length);
                    // (a { closed here: the ( opened on its line doesn't count either, as in "}, 2);")
                    var shut = open[k];
                    while (shut && k > 0 && open[k - 1].line === shut.line) k--;
                }
                var at = levels(open.slice(0, k)), top = open[k - 1];
                var label = /^(case\b[^:]*|default\s*):/.test(t);
                if (top && top.cased && !label) at++;
                if (label && top) top.cased = true;
                // (an if, for or else with no { }, or a sum carried onto the next line)
                var hangs = /^(if|for|while)\b.*\)$|^(\}\s*)?else(\s+if\b.*\))?$/.test(prev) || /(&&|\|\||[=?]|[^+]\+|[^-]-|\*)$/.test(prev);
                if (hangs && !m && t.charAt(0) !== '{') at++;
                out.push(pad(base + at) + t);
            }
            var code = '', i = 0, c;
            for (; i < t.length; i++) {
                c = t.charAt(i);
                if (block) { if (c === '*' && t.charAt(i + 1) === '/') { block = false; i++; } continue; }
                if (long === '@') { if (c === '"') { if (t.charAt(i + 1) === '"') i++; else { long = ''; code += 'x'; } } continue; }
                if (long) { if (t.substr(i, long.length) === long) { i += long.length - 1; long = ''; code += 'x'; } continue; }
                if (quote) {
                    if (c === '\\') i++;
                    else if (c === quote) { quote = ''; code += 'x'; }
                    continue;
                }
                if (c === '/' && t.charAt(i + 1) === '/') break;
                if (c === '/' && t.charAt(i + 1) === '*') { block = true; i++; continue; }
                if (lang === 'cs') {
                    var at3 = /^"""+/.exec(t.slice(i)), verb = /^(@\$*|\$+@)"/.exec(t.slice(i));
                    if (verb) { long = '@'; i += verb[0].length - 1; continue; }
                    if (at3) { long = at3[0]; i += long.length - 1; continue; }
                }
                if (lang === 'cpp' && c === 'R' && /(^|[^A-Za-z0-9_]|\b(u8|[uUL]))$/.test(t.slice(0, i))) {
                    var raw = /^R"([^\s()\\]{0,16})\(/.exec(t.slice(i));
                    if (raw) { long = ')' + raw[1] + '"'; i += raw[0].length - 1; continue; }
                }
                if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
                if (c === '/' && /(^|[=(,:;!&|?{}\[+\-*<>]|\breturn)\s*$/.test(code)) {
                    var cls = false;
                    for (i++; i < t.length; i++) {
                        var r = t.charAt(i);
                        if (r === '\\') i++;
                        else if (r === '[') cls = true;
                        else if (r === ']') cls = false;
                        else if (r === '/' && !cls) break;
                    }
                    code += 'x';
                    continue;
                }
                if (c === '{' || c === '(' || c === '[') open.push({ line: n });
                else if (c === '}' || c === ')' || c === ']') open.pop();
                code += c;
            }
            if (quote !== '`') quote = '';
            if (code.trim()) prev = code.trim();
        });
        return out;
    }
    function levels(open) {
        var n = 0, last = -1;
        open.forEach(function (o) { if (o.line !== last) { n++; last = o.line; } });
        return n;
    }

    // HTML: by the tags; the script and style inside by their brackets; <pre> left alone
    var VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr|!doctype)$/i;
    function html(lines) {
        var out = [], stack = [], comment = false, i = 0;
        while (i < lines.length) {
            var t = body(lines[i]);
            var raw = stack.length && /^(script|style|pre|textarea)$/.test(stack[stack.length - 1]) ? stack[stack.length - 1] : '';
            if (raw) {
                var j = i, end = new RegExp('</' + raw, 'i');
                while (j < lines.length && !end.test(lines[j])) j++;
                var inner = lines.slice(i, j);
                out = out.concat(raw === 'script' || raw === 'style' ? braces(inner, stack.length) : inner);
                i = j;
                if (i >= lines.length) break;
                stack.pop();
                out.push(raw === 'pre' || raw === 'textarea' ? lines[i] : pad(stack.length) + body(lines[i]));
                i++;
                continue;
            }
            var re = /<!--|-->|<(\/?)([!a-zA-Z][\w-]*)(?:"[^"]*"|'[^']*'|[^'">])*?(\/?)>/g, m, depth = stack.length, first = true;
            while ((m = re.exec(t))) {
                if (m[0] === '<!--') { comment = true; continue; }
                if (m[0] === '-->') { comment = false; continue; }
                if (comment) continue;
                var tag = m[2].toLowerCase();
                if (m[1]) {
                    var k = stack.lastIndexOf(tag);
                    if (k >= 0) stack.length = k;
                    if (first && m.index === 0) depth = stack.length;
                } else if (!VOID.test(tag) && !m[3]) stack.push(tag);
                first = false;
            }
            out.push(t ? pad(depth) + t : '');
            i++;
        }
        return out;
    }

    // Python: the indentation is the program, so only the width of each step changes
    function py(lines) {
        var widths = [0], colon = false, open = 0, triple = '', shift = 0;
        return lines.map(function (line) {
            var t = body(line), ws = line.slice(0, line.length - t.length), out;
            var w = ws.replace(/\t/g, '    ').length;
            if (triple) out = line;
            else if (!t) return '';
            else if (open > 0) out = pad(0) + new Array(Math.max(0, w + shift) + 1).join(' ') + t;
            else if (t.charAt(0) === '#') {
                var at = 0;
                widths.forEach(function (x, i) { if (x <= w) at = i; });
                return pad(at) + t;
            } else {
                if (colon) widths.push(Math.max(w, widths[widths.length - 1] + 1));
                else while (widths.length > 1 && w < widths[widths.length - 1]) widths.pop();
                out = pad(widths.length - 1) + t;
                shift = (widths.length - 1) * UNIT.length - w;
            }
            var code = '';
            for (var i = 0; i < t.length; i++) {
                var c = t.charAt(i), three = t.substr(i, 3);
                if (triple) { if (three === triple) { triple = ''; i += 2; } continue; }
                if (three === '"""' || three === "'''") { triple = three; i += 2; code += 'x'; continue; }
                if (c === '#') break;
                if (c === '"' || c === "'") {
                    for (i++; i < t.length && t.charAt(i) !== c; i++) if (t.charAt(i) === '\\') i++;
                    code += 'x';
                    continue;
                }
                if (c === '(' || c === '[' || c === '{') open++;
                else if (c === ')' || c === ']' || c === '}') open--;
                code += c;
            }
            colon = !triple && open <= 0 && /:\s*$/.test(code);
            return out;
        });
    }

    // Lua: by the words that open and close a block
    function lua(lines) {
        var depth = 0, long = '';
        return lines.map(function (line) {
            var t = body(line), inLong = !!long, code = '', i = 0;
            for (; i < t.length; i++) {
                if (long) { if (t.substr(i, long.length) === long) { i += long.length - 1; long = ''; } continue; }
                var m = /^(--)?\[(=*)\[/.exec(t.slice(i));
                if (m) { long = ']' + m[2] + ']'; i += m[0].length - 1; continue; }
                if (t.substr(i, 2) === '--') break;
                var c = t.charAt(i);
                if (c === '"' || c === "'") {
                    for (i++; i < t.length && t.charAt(i) !== c; i++) if (t.charAt(i) === '\\') i++;
                    code += ' x ';
                    continue;
                }
                code += c;
            }
            var back = /^(end|else|elseif|until)\b|^[\}\)\]]/.test(t) ? 1 : 0;
            var out = inLong ? line : t ? pad(depth - back) + t : '';
            var up = (code.match(/\b(function|then|do|repeat)\b|[\{\(]/g) || []).length;
            var down = (code.match(/\b(end|until|elseif)\b|[\}\)]/g) || []).length;
            depth = Math.max(0, depth + Math.max(-9, Math.min(1, up - down)) );
            return out;
        });
    }

    function reindent(text, lang, width) {
        UNIT = width === 4 ? '    ' : '  '; // ([2026-12-27] Settings: indent with 4 spaces)
        var lines = String(text).split('\n').map(function (l) { return l.replace(/\r$/, ''); });
        var out = lang === 'py' ? py(lines) : lang === 'lua' ? lua(lines) : lang === 'html' ? html(lines) : braces(lines, 0, lang);
        return out.join('\n');
    }
    root.DKReindent = reindent;
    if (typeof module !== 'undefined') module.exports = reindent;
})(typeof window !== 'undefined' ? window : globalThis);
