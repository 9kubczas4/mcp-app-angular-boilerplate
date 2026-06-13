export function readMcpServerUrl(): string | null {
  const meta = document.querySelector('meta[name="mcp-server-url"]');
  const content = meta?.getAttribute('content')?.trim();
  return content || null;
}

export function isEmbeddedMcpView(): boolean {
  try {
    return window.parent !== window;
  } catch {
    return true;
  }
}

/** Calls an MCP tool over stateless HTTP (fallback when host proxy is unavailable). */
export async function callMcpToolViaHttp(
  mcpUrl: string,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const response = await fetch(mcpUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: { name, arguments: args },
    }),
  });

  if (!response.ok) {
    throw new Error(`MCP HTTP request failed (${response.status})`);
  }

  const body = parseSseJson(await response.text()) as {
    error?: { message?: string };
    result?: { isError?: boolean; structuredContent?: unknown };
  };

  if (body.error) {
    throw new Error(body.error.message ?? 'MCP request failed');
  }
  const result = body.result;
  if (!result || result.structuredContent === undefined) {
    throw new Error('Tool response missing structuredContent');
  }
  if (result.isError) {
    throw new Error('Tool returned an error');
  }
  return result.structuredContent;
}

/** The Streamable HTTP transport may answer with an SSE `data:` frame. */
function parseSseJson(text: string): unknown {
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('data:')) {
      return JSON.parse(trimmed.slice('data:'.length).trim()) as unknown;
    }
  }
  return JSON.parse(text) as unknown;
}
