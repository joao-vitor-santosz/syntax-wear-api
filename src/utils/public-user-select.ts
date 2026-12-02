import type { Prisma } from "@prisma/client";

export const publicUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  cpf: true,
  birthDate: true,
  phone: true,
  createdAt: true,
  updatedAt: true,
  role: true,
} satisfies Prisma.UserSelect;
