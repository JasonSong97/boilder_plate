export interface UserProperties {
  createdAt: Date;
  email: string;
  id: string;
  name?: string | null;
  passwordHash: string;
  updatedAt: Date;
}

export class User {
  private constructor(private readonly properties: UserProperties) {}

  static fromPersistence(properties: UserProperties): User {
    return new User(properties);
  }

  get id(): string {
    return this.properties.id;
  }

  get email(): string {
    return this.properties.email;
  }

  get passwordHash(): string {
    return this.properties.passwordHash;
  }

  get name(): string | null | undefined {
    return this.properties.name;
  }

  get createdAt(): Date {
    return this.properties.createdAt;
  }

  get updatedAt(): Date {
    return this.properties.updatedAt;
  }

  toSafeObject(): SafeUser {
    return {
      id: this.id,
      email: this.email,
      name: this.name ?? null,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}

export interface SafeUser {
  createdAt: Date;
  email: string;
  id: string;
  name: string | null;
  updatedAt: Date;
}
