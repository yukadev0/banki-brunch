declare const brand: unique symbol;

type Brand<T, B extends string> = T & { readonly [brand]: B };

export type UserId = Brand<string, "UserId">;
export type QuestionId = Brand<string, "QuestionId">;
export type AnswerId = Brand<string, "AnswerId">;
export type TagId = Brand<string, "TagId">;
export type RoomId = Brand<string, "RoomId">;

export const asUserId = (id: string): UserId => id as UserId;
export const asQuestionId = (id: string): QuestionId => id as QuestionId;
export const asAnswerId = (id: string): AnswerId => id as AnswerId;
export const asTagId = (id: string): TagId => id as TagId;
export const asRoomId = (id: string): RoomId => id as RoomId;
