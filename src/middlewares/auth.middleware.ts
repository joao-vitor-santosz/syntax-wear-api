import { FastifyReply, FastifyRequest } from "fastify";
import { prisma } from "../utils/prisma.js";
import { publicUserSelect } from "../utils/public-user-select.js";

export const authenticate = async (
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void | FastifyReply> => {
  try {
    await request.jwtVerify();

    const userId = request.user.userId;

    if (!userId) {
      return reply
        .status(401)
        .send({ message: "Token inválido. Id do usuário não encontrado" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    });

    if (!user) {
      return reply.status(401).send({ message: "Usuário não encontrado" });
    }

    request.authenticatedUser = user;
    request.user = {
      userId: user.id,
      role: user.role,
    };
  } catch (err) {
    return reply.status(401).send({ message: "Token inválido ou expirado" });
  }
};
