import {
  VerificationConfig,
  VerificationResult,
  QRCodeData,
  ProgressCallback,
} from "./types";
import { queryEntity, composeMsgUpdateEntityVerified, encodeTxBodyHex } from "./entity";
import { createSignXClient, loginWithQR, signTransactionWithQR } from "./signing";

/**
 * Execute the full entity verification process with QR code signing.
 *
 * Flow:
 * 1. Initialize SignX client with the relayer endpoint
 * 2. Authenticate the relayer operator via QR code login (Impacts X wallet)
 * 3. Query the entity on-chain to validate it exists
 * 4. Validate the config relayerNodeDid matches the entity's on-chain relayer node
 * 5. Compose the MsgUpdateEntityVerified transaction using the relayer node entity DID
 * 6. Encode the transaction and submit for QR code signing
 * 7. Mobile wallet signs and broadcasts the transaction
 * 8. Return the verification result
 *
 * @param config - Verification configuration (entityDid, relayerEndpoint, rpcEndpoint, etc.)
 * @param onQRCode - Callback invoked when a QR code needs to be displayed to the user.
 *                   Called twice: once for login, once for transaction signing.
 * @param onProgress - Optional callback for step-by-step progress updates.
 * @returns The verification result with transaction hash on success.
 */
export async function verifyEntity(
  config: VerificationConfig,
  onQRCode: (qr: QRCodeData) => void,
  onProgress?: ProgressCallback
): Promise<VerificationResult> {
  const entityVerified = config.entityVerified ?? true;

  try {
    // Step 1: Initialize SignX client
    onProgress?.({
      step: "initializing",
      message: "Initializing SignX client for QR code signing...",
    });
    const signXClient = createSignXClient(config);

    // Step 2: Authenticate via QR code
    onProgress?.({
      step: "awaiting_login",
      message: "Waiting for QR code authentication with Impacts X wallet...",
    });
    const loginResult = await loginWithQR(signXClient, onQRCode, onProgress);

    // Step 3: Query the entity on-chain
    onProgress?.({
      step: "querying_entity",
      message: `Querying entity ${config.entityDid} on-chain...`,
    });
    const entity = await queryEntity(config.rpcEndpoint, config.entityDid);

    // Step 4: Validate the config relayerNodeDid matches the entity's on-chain relayer node
    if (entity.relayerNode && entity.relayerNode !== config.relayerNodeDid) {
      throw new Error(
        `Provided relayer node DID (${config.relayerNodeDid}) does not match the entity's ` +
          `on-chain relayer node (${entity.relayerNode}). Only the registered relayer node ` +
          `can verify this entity.`
      );
    }

    // Step 5: Compose the verification message
    // relayerNodeDid = the relayer node entity DID (from config, matches on-chain)
    // relayerNodeAddress = the wallet address of the signer who controls the relayer node
    onProgress?.({
      step: "composing_transaction",
      message: `Composing MsgUpdateEntityVerified (verified=${entityVerified})...`,
    });
    const msg = composeMsgUpdateEntityVerified({
      entityDid: config.entityDid,
      entityVerified,
      relayerNodeDid: config.relayerNodeDid,
      relayerNodeAddress: loginResult.address,
    });

    // Step 6: Encode to TxBody hex for SignX
    const txBodyHex = encodeTxBodyHex([msg]);

    // Step 7: Submit for QR code signing
    onProgress?.({
      step: "awaiting_signature",
      message: "Scan the QR code with Impacts X to sign the verification transaction...",
    });
    const txResult = await signTransactionWithQR(
      signXClient,
      {
        address: loginResult.address,
        did: loginResult.did,
        pubkey: loginResult.pubKey,
        timestamp: new Date().toISOString(),
        txBodyHex,
      },
      onQRCode,
      onProgress
    );

    // Step 8: Return result
    const result: VerificationResult = {
      success: txResult.code === 0,
      transactionHash: txResult.transactionHash,
      code: txResult.code,
      entityDid: config.entityDid,
      entityVerified,
    };

    onProgress?.({
      step: "complete",
      message: result.success
        ? `Entity ${config.entityDid} verified successfully! Tx: ${txResult.transactionHash}`
        : `Transaction failed with code ${txResult.code}`,
      data: result,
    });

    // Clean up
    signXClient.stopPolling();
    signXClient.dispose();

    return result;
  } catch (error: any) {
    const result: VerificationResult = {
      success: false,
      entityDid: config.entityDid,
      entityVerified,
      error: error.message,
    };

    onProgress?.({
      step: "error",
      message: `Verification failed: ${error.message}`,
      data: result,
    });

    return result;
  }
}
