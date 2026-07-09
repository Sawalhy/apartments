/**
 * Domain errors thrown by services. They carry business meaning only — no HTTP
 * knowledge — and are translated to status codes by the global exception
 * filter. This keeps services transport-agnostic and easy to unit-test.
 */
export abstract class DomainError extends Error {
  protected constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Mapped to 404 Not Found. */
export class EntityNotFoundError extends DomainError {
  constructor(entityName: string, entityId: string) {
    super(`${entityName} with id "${entityId}" was not found`);
  }
}

/** Mapped to 409 Conflict. */
export class DuplicateEntityError extends DomainError {
  constructor(entityName: string, detail: string) {
    super(`${entityName} already exists: ${detail}`);
  }
}

/** Mapped to 400 Bad Request — semantically invalid input that passed shape validation. */
export class InvalidInputError extends DomainError {
  constructor(detail: string) {
    super(detail);
  }
}

/** Mapped to 400 Bad Request — a confirmed upload could not be verified in object storage. */
export class UploadVerificationError extends DomainError {
  constructor(detail: string) {
    super(detail);
  }
}
