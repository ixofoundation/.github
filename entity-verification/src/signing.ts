import { SignX } from "@ixo/signx-sdk";
import {
  LoginResult,
  QRCodeData,
  VerificationConfig,
  ProgressCallback,
} from "./types";

// SignX event constants
const SIGN_X_LOGIN_SUCCESS = "SIGN_X_LOGIN_SUCCESS";
const SIGN_X_LOGIN_ERROR = "SIGN_X_LOGIN_ERROR";
const SIGN_X_TRANSACT_SUCCESS = "SIGN_X_TRANSACT_SUCCESS";
const SIGN_X_TRANSACT_ERROR = "SIGN_X_TRANSACT_ERROR";

/**
 * Initialize a SignX client for QR code based authentication and signing.
 */
export function createSignXClient(config: VerificationConfig): SignX {
  return new SignX({
    endpoint: config.relayerEndpoint,
    sitename: config.sitename,
    network: config.network,
    timeout: config.timeout ?? 120000,
    pollingInterval: config.pollingInterval ?? 2500,
  });
}

/**
 * Perform QR code login via SignX.
 *
 * Returns a promise that resolves with the user's login credentials
 * after they scan the QR code with their mobile wallet (Impacts X).
 *
 * The `onQRCode` callback receives the QR data to display to the user.
 */
export function loginWithQR(
  signXClient: SignX,
  onQRCode: (qr: QRCodeData) => void,
  onProgress?: ProgressCallback
): Promise<LoginResult> {
  return new Promise(async (resolve, reject) => {
    signXClient.on(SIGN_X_LOGIN_SUCCESS, (data: any) => {
      onProgress?.({
        step: "logged_in",
        message: `Logged in as ${data.data.name} (${data.data.address})`,
        data: data.data,
      });
      resolve({
        name: data.data.name,
        address: data.data.address,
        pubKey: data.data.pubKey,
        algo: data.data.algo,
        did: data.data.did,
      });
    });

    signXClient.on(SIGN_X_LOGIN_ERROR, (error: any) => {
      reject(new Error(error?.message ?? "QR login failed"));
    });

    try {
      const loginData = await signXClient.login({});

      onProgress?.({
        step: "awaiting_login",
        message: "Scan the QR code with your Impacts X wallet to authenticate",
      });

      // Provide QR data to the caller for rendering
      onQRCode({
        qrData: JSON.stringify(loginData),
        hash: (loginData as any).hash ?? "",
      });
    } catch (err: any) {
      reject(new Error(`Failed to initiate login: ${err.message}`));
    }
  });
}

/**
 * Submit a transaction for QR code signing via SignX.
 *
 * The mobile wallet will receive the transaction, display it for review,
 * sign it, and broadcast it to the blockchain. The result is returned
 * once the transaction is confirmed.
 *
 * The `onQRCode` callback receives QR data for a new signing session.
 * If a session is already active from login, no new QR code is needed.
 */
export function signTransactionWithQR(
  signXClient: SignX,
  transactData: {
    address: string;
    did: string;
    pubkey: string;
    timestamp: string;
    txBodyHex: string;
  },
  onQRCode: (qr: QRCodeData) => void,
  onProgress?: ProgressCallback
): Promise<{ transactionHash: string; code: number }> {
  return new Promise(async (resolve, reject) => {
    signXClient.on(SIGN_X_TRANSACT_SUCCESS, (response: any) => {
      resolve({
        transactionHash: response.data?.transactionHash ?? "",
        code: response.data?.code ?? 0,
      });
    });

    signXClient.on(SIGN_X_TRANSACT_ERROR, (error: any) => {
      reject(new Error(error?.message ?? "Transaction signing failed"));
    });

    try {
      onProgress?.({
        step: "awaiting_signature",
        message: "Waiting for transaction signature via QR code...",
      });

      const transactResult = await signXClient.transact({
        address: transactData.address,
        did: transactData.did,
        pubkey: transactData.pubkey,
        timestamp: transactData.timestamp,
        transactions: [{ txBodyHex: transactData.txBodyHex }],
      });

      // If a new session was started, provide QR data for scanning
      if (transactResult && (transactResult as any).sessionHash) {
        onQRCode({
          qrData: JSON.stringify(transactResult),
          hash: (transactResult as any).hash ?? "",
          sessionHash: (transactResult as any).sessionHash,
        });

        onProgress?.({
          step: "awaiting_signature",
          message:
            "New signing session created. Scan the QR code with Impacts X to sign the transaction.",
        });
      }
    } catch (err: any) {
      reject(new Error(`Failed to initiate signing: ${err.message}`));
    }
  });
}
