import assert from 'node:assert/strict';

// The callback reads snapshots synchronously. It never calls a chunk or changes a task.
export function evaluatedHostProbes(server, client) {
  function insert(body, anchor, replacement) {
    assert.equal(body.split(anchor).length, 2, 'non-unique probe anchor: ' + anchor);
    return body.replace(anchor, replacement);
  }

  return {
    server(body) {
      body = insert(body, '(jsonValue.thenableState = getThenableStateAfterSuspending()),',
        '$&\n              observe("save", jsonValue, task, parentPropertyName),');
      body = insert(body, '(task.implicitSlot = prevImplicitSlot),\n              (JSCompiler_inline_result = parent',
        '(task.implicitSlot = prevImplicitSlot),\n              observe("restore", task),\n              (JSCompiler_inline_result = parent');
      return insert(body, 'function retryTaskWithRequest(request, task) {',
        '$&\n  observe("attempt", task);');
    },
    client(body) {
      body = insert(body, 'createLazyChunkWrapper(response)\n        );',
        '(observe("edge", response, parentObject), createLazyChunkWrapper(response))\n        );');
      body = insert(body, 'chunk.status = "resolved_model";\n    chunk.value = value;',
        '$&\n    observe("resolve", chunk, resolveListeners);');
      body = insert(body, 'createResolvedModelChunk(response, row)),\n          model.set(id, response));',
        'createResolvedModelChunk(response, row)),\n          model.set(id, response), observe("resolve", response, null));');
      body = insert(body, '    initializingHandler = $jscomp$optchain$tmp766194998$5;\n  }\n}',
        '    observe("initialize", chunk);\n$&');
      body = insert(body, 'function readChunk(chunk) {', '$&\n  observe("read", chunk);');
      return insert(body, 'case "fulfilled":\n      return chunk.value;',
        'case "fulfilled":\n      observe("value", chunk);\n      return chunk.value;');
    },
    serverObserver: server,
    clientObserver: client,
  };
}
