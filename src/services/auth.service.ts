import { FastifyReply } from "fastify";
import { AuthRequest, RegisterRequest } from "../types/index.js";
import { prisma } from "../utils/prisma.js";
import { publicUserSelect } from "../utils/public-user-select.js";
import bcrypt from "bcrypt";
import { OAuth2Client } from "google-auth-library";

const BCRYPT_ROUNDS = 10;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  "invalid-user-password",
  BCRYPT_ROUNDS,
);

export const registerUser = async (payload: RegisterRequest, reply: FastifyReply) => {
  const existingUser = await prisma.user.findFirst({
    where: { 
      OR: [{ email: payload.email }, { cpf: payload.cpf }],
    },
  });

  if (existingUser) {
    if (existingUser.email === payload.email) {
      return reply.status(409).send({ message: "E-mail já está cadastrado." });
    }

    if (existingUser.cpf && payload.cpf && existingUser.cpf === payload.cpf) {
      return reply.status(409).send({ message: "CPF já está cadastrado." });
    }
  }

  console.log("Payload de registro:", payload);
  console.log("payload.birthDate:", payload.birthDate);

  const hashedPassword = await bcrypt.hash(payload.password, BCRYPT_ROUNDS);

  const newUser = await prisma.user.create({
    data: {
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      password: hashedPassword,
      cpf: payload.cpf,
      birthDate: payload.birthDate
        ? new Date(payload.birthDate)
        : undefined,
      phone: payload.phone,
      role: "USER",
    },
    select: publicUserSelect,
  });

  return newUser;
};

export const loginUser = async (data: AuthRequest, reply: FastifyReply) => {
  const user = await prisma.user.findUnique({
    where: {
      email: data.email,
    },
    select: {
      ...publicUserSelect,
      password: true,
    },
  });

  const passwordHash = user?.password ?? DUMMY_PASSWORD_HASH;
  const isValidPassword = await bcrypt.compare(data.password, passwordHash);

  if (!user || !isValidPassword) {
    reply.status(401).send({ message: "As credenciais estão incorretas." });
    return;
  }

  const { password, ...userWithoutPassword } = user;
  return userWithoutPassword;
};

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const loginWithGoogle = async (
  credential: string,
  reply: FastifyReply,
) => {
  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();

  if (!payload || !payload.email) {
    reply.status(401).send({ message: "Token inválido" });
    return;
  }

  const { email, given_name, family_name } = payload;

  let user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    user = await prisma.user.create({
      data: {
        firstName: given_name || "Usuário",
        lastName: family_name || "",
        email,
        password: "", // Senha vazia, pois o login será feito via Google
        role: "USER",
      },
    });
  }

  const { password, ...userWithoutPassword } = user;
  return userWithoutPassword;
};
