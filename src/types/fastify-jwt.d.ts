import "@fastify/jwt";
import type { User } from "@prisma/client";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: {
      userId: number;
      role: "USER" | "ADMIN";
    };
    user: {
      userId: number;
      role: "USER" | "ADMIN";
    };
  }
}

declare module "fastify" {
  interface FastifyRequest {
    authenticatedUser: Omit<User, "password"> | null;
  }
}
