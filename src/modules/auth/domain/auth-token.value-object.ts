export class AuthToken {
  constructor(readonly accessToken: string) {
    if (accessToken.trim().length === 0) {
      throw new Error('Access token cannot be empty');
    }
  }
}
