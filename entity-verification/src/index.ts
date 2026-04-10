export { verifyEntity } from "./verify";
export { queryEntity, queryEntityVerified, composeMsgUpdateEntityVerified } from "./entity";
export { createSignXClient, loginWithQR, signTransactionWithQR } from "./signing";
export type {
  VerificationConfig,
  VerificationResult,
  LoginResult,
  QRCodeData,
  VerificationStep,
  VerificationProgress,
  ProgressCallback,
} from "./types";
