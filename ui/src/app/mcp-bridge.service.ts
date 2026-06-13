import { Injectable } from '@angular/core';
import { App, PostMessageTransport } from '@modelcontextprotocol/ext-apps';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import {
  callMcpToolViaHttp,
  isEmbeddedMcpView,
  readMcpServerUrl,
} from './mcp-http-client';

export interface HelloResult {
  greeting: string;
  timestamp: string;
}

/**
 * Thin integration layer between the Angular UI and the MCP host.
 * Prefers the host postMessage proxy, with a direct HTTP fallback to `/mcp`.
 */
@Injectable({ providedIn: 'root' })
export class McpBridgeService {
  private readonly app = new App(
    { name: 'hello-world-ui', version: '0.1.0' },
    {},
  );

  private initPromise: Promise<void> | null = null;
  private readonly mcpHttpUrl = readMcpServerUrl();

  /** Performs the `ui/initialize` handshake with the MCP host (if embedded). */
  async initialize(): Promise<void> {
    if (!isEmbeddedMcpView()) {
      return;
    }
    if (!this.initPromise) {
      this.initPromise = this.connectToHost();
    }
    await this.initPromise;
  }

  async sayHello(name: string): Promise<HelloResult> {
    const args = name.trim() ? { name: name.trim() } : {};
    const structured = await this.callServerTool('say_hello', args);
    return structured as HelloResult;
  }

  private async connectToHost(): Promise<void> {
    const transport = new PostMessageTransport(window.parent, window.parent);
    try {
      await this.app.connect(transport);
    } catch {
      // Host proxy unavailable — callServerTool will fall back to HTTP.
      this.initPromise = null;
    }
  }

  private async callServerTool(
    name: string,
    args: Record<string, unknown>,
  ): Promise<unknown> {
    if (this.mcpHttpUrl && isEmbeddedMcpView()) {
      return callMcpToolViaHttp(this.mcpHttpUrl, name, args);
    }

    try {
      const result = await this.app.callServerTool({ name, arguments: args });
      return this.unwrapToolResult(result);
    } catch (err) {
      if (this.mcpHttpUrl) {
        return callMcpToolViaHttp(this.mcpHttpUrl, name, args);
      }
      throw err;
    }
  }

  private unwrapToolResult(result: CallToolResult): unknown {
    if (result.isError) {
      throw new Error('Tool returned an error');
    }
    if (result.structuredContent !== undefined) {
      return result.structuredContent;
    }
    throw new Error('Tool response missing structuredContent');
  }
}
