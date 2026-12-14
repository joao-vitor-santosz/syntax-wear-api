import { FastifyInstance } from "fastify";
import { googleLogin, login, profile, register, signOut } from "../controllers/auth.controller.js";
import {
  csrfProtectionEnabled,
  getCsrfUserInfo,
} from "../middlewares/csrf.middleware.js";
import { authenticate } from "../middlewares/auth.middleware.js";

export async function authRoutes(fastify: FastifyInstance) {
  if (csrfProtectionEnabled) {
    fastify.get(
      "/csrf-token",
      {
        schema: {
          tags: ["Auth"],
          description:
            "Gera um token CSRF para operações mutáveis feitas pelo navegador",
          response: {
            200: {
              type: "object",
              properties: {
                csrfToken: { type: "string" },
              },
              required: ["csrfToken"],
            },
          },
        },
      },
      async (request, reply) => {
        const csrfToken = reply.generateCsrf({
          userInfo: getCsrfUserInfo(request),
        });
        reply.header("Cache-Control", "no-store");
        return { csrfToken };
      },
    );
  }

  fastify.post(
    "/register",
    {
      schema: {
        tags: ["Auth"],
        description: "Registra um novo usuário e retorna um token JWT",
        body: {
          type: "object",
          required: ["firstName", "lastName", "email", "password"],
          properties: {
            firstName: {
              type: "string",
              description: "Nome do usuário. Exemplo: João",
            },
            lastName: { type: "string", description: "Sobrenome do usuário" },
            email: {
              type: "string",
              description: "E-mail do usuário",
            },
            password: {
              type: "string",
              description: "Senha do usuário (mínimo de 6 caracteres)",
            },
            cpf: { type: "string", description: "CPF do usuário" },
            dateOfBirth: {
              type: "string",
              description: "Data de nascimento no formato AAAA-MM-DD",
            },
            phone: { type: "string", description: "Telefone do usuário" },
          },
        },
      },
    },
    register,
  );

  fastify.post(
    "/login",
    {
      schema: {
        tags: ["Auth"],
        description: "Autentica um usuário e retorna um token JWT",
        body: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: {
              type: "string",
              description: "E-mail do usuário",
            },
            password: { type: "string", description: "Senha do usuário" },
          },
        },
      },
    },
    login,
  );

  fastify.get("/profile", {
    preHandler: [authenticate],
    schema: {
      tags: ["Auth"],
      description: "Retorna informações do usuário autenticado",
      security: [{ bearerAuth: [] }],
    },
  }, profile);

  fastify.post(
    "/google",
    {
      schema: {
        tags: ["Auth"],
        description: "Autentica um usuário via Google OAuth2 e retorna um token JWT",
        body: {
          type: "object",
          required: ["credential"],
          properties: {
            credential: {
              type: "string",
              description: "Credencial do Google",
            },
          },
        },
      },
    },
    googleLogin
  );

    fastify.post("/signout", {
    preHandler: [authenticate],
    schema: {
      tags: ["Auth"],
      description: "Faz logout do usuário removendo o cookie JWT",
      security: [{ bearerAuth: [] }],
    },
  }, signOut);
}
