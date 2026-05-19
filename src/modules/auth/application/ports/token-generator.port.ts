export const TOKEN_GENERATOR = Symbol('TOKEN_GENERATOR');

export interface AccessTokenPayload {
  email: string;
  sub: string;
}

export interface TokenGeneratorPort {
  generateAccessToken(payload: AccessTokenPayload): Promise<string>;
}
