import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
    UnAuthorizedException,
} from "../exeption/application.exeption";

// small helpers so services stay short:  throw notFound("User not found")
export const badRequest = (message: string, cause?: unknown) => new BadRequestException({ message, cause } as any);
export const notFound = (message: string, cause?: unknown) => new NotFoundException({ message, cause } as any);
export const conflict = (message: string, cause?: unknown) => new ConflictException({ message, cause } as any);
export const unauthorized = (message: string, cause?: unknown) => new UnAuthorizedException({ message, cause } as any);
export const forbidden = (message: string, cause?: unknown) => new ForbiddenException({ message, cause } as any);
