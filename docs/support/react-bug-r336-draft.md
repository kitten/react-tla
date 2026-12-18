# React MCP server rejects compile requests with the locked SDK

Local draft for owner review. Unfiled under Q23.

At bd1b10d8245dafb4aa78bd459ea546464fd0faa0 build react-mcp-server
from the frozen compiler workspace. Start its standard I/O entry,
initialize an SDK client and list tools. The compile tool is present.
Call it with a text argument containing a valid function component
such as `export default function App({x}) { return <span>{x}</span>; }`.

Expected compiled text. Instead the call returns JSON-RPC error -32603,
`keyValidator._parse is not a function`, before entering the tool handler.

The tool declarations import zod/v4. SDK 1.9.0 builds the enclosing
input schema using its nested Zod 3.24.3. In a separate control,
resolving only the tool declaration schema import to that SDK dependency
allows the same server to compile this component and distinguish Hook
bailouts from parse errors. Consider aligning schema and SDK versions
and covering a compile call over the actual transport.

See [R-336](../../llp/0438-compiler-tools.explainer.md#r-336).
