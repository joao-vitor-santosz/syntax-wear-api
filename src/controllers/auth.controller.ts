import { FastifyReply, FastifyRequest } from "fastify";
import {
  loginUser,
  loginWithGoogle,
  registerUser,
} from "../services/auth.service.js";
import { AuthRequest, RegisterRequest } from "../types/index.js";
import { loginSchema, registerSchema } from "../utils/validators.js";

export const register = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const validation = registerSchema.parse(request.body as RegisterRequest);
  const user = await registerUser(validation, reply);

  const token = request.server.jwt.sign({ userId: user.id, role: user.role });

  reply.setCookie("syntaxwear.token", token, {
    httpOnly: true, //Não acessível via JavaScript
    secure: process.env.NODE_ENV === "production", // Apenas em HTTPS no ambiente de produção
    sameSite: "lax", // Proteção contra CSRF - permite envio em requisições de mesmo site e links externos
    path: "/", // Cookie disponível em todo o site
    maxAge: 60 * 60 * 24, // 1 day
  });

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
  });

  reply.status(200).send({
    user,
  });
};

export const profile = async (request: FastifyRequest, reply: FastifyReply) => {
  if (!request.authenticatedUser) {
    return reply.status(401).send({ message: "Usuário não autenticado" });
  }

  return reply.send(request.authenticatedUser);
};

export const googleLogin = async (
  request: FastifyRequest<{ Body: { credential: string } }>,
  reply: FastifyReply,
) => {
  const { credential } = request.body;

  if (!credential) {
    return reply
      .status(400)
      .send({ message: "Credencial do google obrigatória" });
  }

  const user = await loginWithGoogle(credential, reply);

  if (!user) return;

  const token = request.server.jwt.sign({ userId: user.id, role: user.role });

  reply.setCookie("syntaxwear.token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  reply.status(200).send({ user });
};

export const signOut = async (request: FastifyRequest, reply: FastifyReply) => {
  reply.clearCookie("syntaxwear.token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  reply.status(200).send({ message: "Logout realizado com sucesso" });
};
