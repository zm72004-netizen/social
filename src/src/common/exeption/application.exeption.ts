type ExceptionOptions = { message?: string; cause?: unknown };

export class ApplicationException extends Error {
    status: number;

    constructor(message: string, status: number, cause?: unknown) {
        super(message);
        this.status = status;
        (this as any).cause = cause;
        this.name = this.constructor.name;
    }
}

export class BadRequestException extends ApplicationException {
    constructor({ message = "Bad Request", cause }: ExceptionOptions = {}) {
        super(message, 400, cause);
    }
}

export class NotFoundException extends ApplicationException {
    constructor({ message = "Not Found Error", cause }: ExceptionOptions = {}) {
        super(message, 404, cause);
    }
}

export class ConflictException extends ApplicationException {
    constructor({ message = "Conflict Error", cause }: ExceptionOptions = {}) {
        super(message, 409, cause);
    }
}

export class UnAuthorizedException extends ApplicationException {
    constructor({ message = "UnAuthorized Error", cause }: ExceptionOptions = {}) {
        super(message, 401, cause);
    }
}

export class ForbiddenException extends ApplicationException {
    constructor({ message = "Forbidden Error", cause }: ExceptionOptions = {}) {
        super(message, 403, cause);
    }
}
