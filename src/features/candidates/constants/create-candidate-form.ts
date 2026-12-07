/** Fixed create-form order shared by the manual drawer and CV Reader review. */
export const CREATE_CANDIDATE_FIELD_KEYS = [
  "firstName",
  "lastName",
  "patronymic",
  "fullNameEn",
  "phone",
  "email",
  "position",
  "isRecommended",
  "recommenderFullName",
  "notes",
  "keywords",
] as const;

export const CREATE_CANDIDATE_READ_ONLY_FIELD_KEYS = ["fullNameEn"] as const;
