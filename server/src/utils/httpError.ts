// Erreur "attendue" : renvoyée telle quelle au client sous la forme { message }.
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly errors?: Record<string, string>,
  ) {
    super(message);
  }

  static badRequest = (m = "Requête invalide", errors?: Record<string, string>) =>
    new HttpError(400, m, errors);
  static unauthorized = (m = "Non authentifié") => new HttpError(401, m);
  static forbidden = (m = "Accès refusé") => new HttpError(403, m);
  static notFound = (m = "Ressource introuvable") => new HttpError(404, m);
  static conflict = (m = "Conflit") => new HttpError(409, m);
}
