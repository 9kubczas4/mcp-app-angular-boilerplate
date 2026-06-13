import { z } from "zod";

export const inputSchema = {
  name: z.string().optional().describe("Who to greet. Defaults to 'World'."),
};

export const outputSchema = {
  greeting: z.string(),
  timestamp: z.string(),
};
