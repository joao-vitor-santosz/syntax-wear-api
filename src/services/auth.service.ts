import { FastifyReply } from "fastify";
import { AuthRequest, RegisterRequest } from "../types/index.js";
import { prisma } from "../utils/prisma.js";
import { publicUserSelect } from "../utils/public-user-select.js";
import bcrypt from "bcrypt";

const BCRYPT_ROUNDS = 10;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  "invalid-user-password",
  BCRYPT_ROUNDS,
);

export const registerUser = async (payload: RegisterRequest) => {
  const existingUser = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  if (existingUser) {
    throw new Error("Email já cadastrado.");
  }

  const hashedPassword = await bcrypt.hash(payload.password, BCRYPT_ROUNDS);

  const newUser = await prisma.user.create({
    data: {
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      password: hashedPassword,
      cpf: payload.cpf,
      birthDate: payload.dateOfBirth
        ? new Date(payload.dateOfBirth)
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