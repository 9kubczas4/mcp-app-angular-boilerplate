import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal,
} from '@angular/core';

import { McpBridgeService } from './mcp-bridge.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="card">
      <h1>{{ greeting() }}</h1>
      <p class="subtitle">A minimal MCP App served by the MCP server.</p>

      <form class="row" (submit)="onSubmit($event)">
        <input
          type="text"
          name="name"
          placeholder="Your name"
          [value]="name()"
          (input)="onNameInput($event)"
          [disabled]="loading()"
        />
        <button type="submit" [disabled]="loading()">
          {{ loading() ? 'Saying hello…' : 'Say hello' }}
        </button>
      </form>

      @if (timestamp()) {
        <p class="meta">Last response: {{ timestamp() }}</p>
      }
      @if (error()) {
        <p class="error">{{ error() }}</p>
      }
    </main>
  `,
  styles: [
    `
      :host {
        display: block;
        padding: 24px;
      }
      .card {
        max-width: 480px;
        margin: 0 auto;
        padding: 32px;
        border-radius: 16px;
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        color: #fff;
        box-shadow: 0 12px 40px rgba(99, 102, 241, 0.35);
      }
      h1 {
        margin: 0 0 8px;
        font-size: 28px;
        font-weight: 700;
      }
      .subtitle {
        margin: 0 0 24px;
        opacity: 0.85;
        font-size: 14px;
      }
      .row {
        display: flex;
        gap: 8px;
      }
      input {
        flex: 1;
        padding: 10px 12px;
        border: none;
        border-radius: 8px;
        font-size: 14px;
        color: #1a1a2e;
      }
      button {
        padding: 10px 16px;
        border: none;
        border-radius: 8px;
        background: #1a1a2e;
        color: #fff;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
      .meta {
        margin: 16px 0 0;
        font-size: 12px;
        opacity: 0.75;
      }
      .error {
        margin: 16px 0 0;
        font-size: 13px;
        color: #fecaca;
      }
    `,
  ],
})
export class AppComponent implements OnInit {
  private readonly bridge = inject(McpBridgeService);

  readonly greeting = signal('Hello, World!');
  readonly name = signal('');
  readonly timestamp = signal('');
  readonly loading = signal(false);
  readonly error = signal('');

  async ngOnInit(): Promise<void> {
    await this.bridge.initialize();
    await this.fetchGreeting();
  }

  onNameInput(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await this.fetchGreeting();
  }

  private async fetchGreeting(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const result = await this.bridge.sayHello(this.name());
      this.greeting.set(result.greeting);
      this.timestamp.set(new Date(result.timestamp).toLocaleTimeString());
    } catch (err) {
      this.error.set(
        err instanceof Error ? err.message : 'Failed to reach the MCP server.',
      );
    } finally {
      this.loading.set(false);
    }
  }
}
