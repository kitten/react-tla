import assert from 'node:assert/strict';
import { Script } from 'node:vm';

const publish = /^\$RC\("B:([\da-f]+)","S:([\da-f]+)"\)/;
const handoff = /^\$RX\("B:([\da-f]+)","([a-z-]+)"(?:,"(?:[^"\\\r\n]|\\[^\r\n])*"){0,3}\)/;
const clock = 'requestAnimationFrame(function(){$RT=performance.now()})';
const helper = /^\$R[VCX]=function\([a-z,]*\)\{/;
const helperToken = /"(?:[^"\\\r\n]|\\[^\r\n])*"|[{}]|[^{}"'\x60/\\]+/y;

// Consume the inert function definitions in the fixture wire format, not
// arbitrary JavaScript. A call after the closing brace is a new statement.
function helperEnd(code, start) {
  const token = new RegExp(helperToken);
  token.lastIndex = start;
  let depth = 1;
  while (depth) {
    const m = token.exec(code);
    assert.ok(m, 'Unrecognized or incomplete Fizz helper');
    if (m[0] === '{') depth++;
    if (m[0] === '}') depth--;
  }
  return token.lastIndex;
}

export function* instructions(code, digest) {
  // A syntax error anywhere prevents the entire classic script from running.
  // Parse without executing before projecting any wire instructions.
  new Script(code);
  code = code.trim();
  assert.ok(code, 'Empty Fizz script');
  while (code) {
    const p = publish.exec(code);
    const x = p ?? handoff.exec(code);
    const definition = helper.exec(code);
    let end;
    if (x) {
      if (!p) assert.equal(x[2],digest,'Unexpected Fizz handoff digest');
      yield {address:x[1], content:p?.[2]};
      end = x[0].length;
    } else if (definition) {
      end = helperEnd(code,definition[0].length);
    } else if (code.startsWith('$RB=[]')) {
      end = '$RB=[]'.length;
    } else if (code.startsWith(clock)) {
      end = clock.length;
    } else {
      assert.fail('Unrecognized Fizz script statement');
    }
    const rest = code.slice(end).trimStart();
    assert.ok(!rest || rest.startsWith(';'), 'Missing Fizz script statement separator');
    code = rest.replace(/^[;\s]+/, '');
  }
}
