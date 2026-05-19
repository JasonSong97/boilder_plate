import { Injectable } from '@nestjs/common';
import { User as PrismaUser } from '@prisma/client';

import { PrismaService } from '../../../../prisma/prisma.service';
import { User } from '../../domain/user.entity';
import {
  CreateUserInput,
  UsersRepositoryPort,
} from '../../application/ports/users.repository.port';

@Injectable()
export class PrismaUsersRepository implements UsersRepositoryPort {
  constructor(private readonly prismaService: PrismaService) {}

  async create(input: CreateUserInput): Promise<User> {
    const user = await this.prismaService.user.create({
      data: {
        email: input.email,
        passwordHash: input.passwordHash,
        name: input.name,
      },
    });

    return this.toDomain(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await this.prismaService.user.findUnique({
      where: {
        email,
      },
    });

    return user === null ? null : this.toDomain(user);
  }

  async findById(id: string): Promise<User | null> {
    const user = await this.prismaService.user.findUnique({
      where: {
        id,
      },
    });

    return user === null ? null : this.toDomain(user);
  }

  private toDomain(user: PrismaUser): User {
    return User.fromPersistence({
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      name: user.name,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  }
}
