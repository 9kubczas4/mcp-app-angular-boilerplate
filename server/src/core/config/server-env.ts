export interface ServerEnv {
  port: number;
  publicBaseUrl: string;
}

export function loadServerEnv(): ServerEnv {
  const port = parseInt(process.env["PORT"] ?? "8080", 10);
  const publicBaseUrl =
    process.env["PUBLIC_BASE_URL"] ?? `http://localhost:${port}`;

  return { port, publicBaseUrl };
}
