export interface VerificationConfig {
  /** The DID of the entity to verify (e.g. "did:ixo:entity/abc123") */
  entityDid: string;
  /** The relayer node's message relayer endpoint URL */
  relayerEndpoint: string;
  /** The RPC endpoint for the ixo blockchain node */
  rpcEndpoint: string;
  /** Network identifier for SignX ("mainnet" | "testnet" | "devnet") */
  network: "mainnet" | "testnet" | "devnet";
  /** Display name of the application shown in QR code */
  sitename: string;
  /** Set to true to mark entity as verified, false to unverify (default: true) */
  entityVerified?: boolean;
  /** Optional: SignX polling interval in ms (default: 2500) */
  pollingInterval?: number;
  /** Optional: SignX session timeout in ms (default: 120000) */
  timeout?: number;
}

export interface LoginResult {
  /** Wallet display name */
  name: string;
  /** Cosmos account address (ixo1...) */
  address: string;
  /** Hex-encoded public key */
  pubKey: string;
  /** Signing algorithm (secp256k1 or ed25519) */
  algo: string;
  /** DID of the signer */
  did: string;
}

export interface VerificationResult {
  success: boolean;
  transactionHash?: string;
  code?: number;
  entityDid: string;
  entityVerified: boolean;
  error?: string;
}

export interface QRCodeData {
  /** Raw data to encode into a QR code */
  qrData: string;
  /** The hash identifier for this session */
  hash: string;
  /** The session hash for transaction tracking */
  sessionHash?: string;
}

export type VerificationStep =
  | "initializing"
  | "awaiting_login"
  | "logged_in"
  | "querying_entity"
  | "composing_transaction"
  | "awaiting_signature"
  | "broadcasting"
  | "complete"
  | "error";

export interface VerificationProgress {
  step: VerificationStep;
  message: string;
  data?: LoginResult | QRCodeData | VerificationResult;
}

export type ProgressCallback = (progress: VerificationProgress) => void;
