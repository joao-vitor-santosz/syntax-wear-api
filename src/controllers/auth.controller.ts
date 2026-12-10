import { FastifyReply, FastifyRequest } from "fastify";
import { loginUser, registerUser } from "../services/auth.service.js";
import { AuthRequest, RegisterRequest } from "../types/index.js";
import { loginSchema, registerSchema } from "../utils/validators.js";

export const register = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const validation = registerSchema.parse(request.body as RegisterRequest);
  const user = await registerUser(validation);

  const token = request.server.jwt.sign({ userId: user.id, role: user.role });

  reply.status(201).send({
    user,
    token,
  });
};

export const login = async (
  request: FastifyRequest<{ Body: AuthRequest }>,
  reply: FastifyReply,
) => {

  const validation = loginSchema.parse(request.body as AuthRequest);

  const user = await loginUser(validation, reply);

  if (!user) return;

  const token = request.server.jwt.sign({ userId: user.id, role: user.role });

  reply.setCookie("syntaxwear.token", token, {
    httpOnly: true, //Não acessível via JavaScript
    secure: process.env.NODE_ENV === "production", // Apenas em HTTPS no ambiente de produção
    sameSite: "lax", // Proteção contra CSRF - permite envio em requisições de mesmo site e links externos
    path: "/", // Cookie disponível em todo o site
    maxAge: 60 * 60 * 24, // 1 day
  })

  reply.status(200).send({
    user
  });
};

export const profile = async (request: FastifyRequest, reply: FastifyReply) => {
  if (!request.authenticatedUser) {
    return reply.status(401).send({ message: "Usuário não autenticado" });
  }

  return reply.send(request.authenticatedUser);
};
