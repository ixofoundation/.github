/**
 * Example: Verify an entity on ixo world using QR code signing.
 *
 * Usage:
 *   npx ts-node src/example.ts <entityDid> <relayerNodeDid> <relayerEndpoint> [rpcEndpoint]
 *
 * Example:
 *   npx ts-node src/example.ts \
 *     "did:ixo:entity:706b8dc3e7c9a995dae97658845efd65" \
 *     "did:ixo:entity:47d9c64891e77cb8e588d33b83ab3042" \
 *     "https://signx.ixo.world" \
 *     "https://impacthub.ixo.world/rpc/"
 */

import * as QRCode from "qrcode";
import { verifyEntity, VerificationConfig, QRCodeData, VerificationProgress } from "./index";

async function main() {
  const [entityDid, relayerNodeDid, relayerEndpoint, rpcEndpoint] = process.argv.slice(2);

  if (!entityDid || !relayerNodeDid || !relayerEndpoint) {
    console.error(
      "Usage: npx ts-node src/example.ts <entityDid> <relayerNodeDid> <relayerEndpoint> [rpcEndpoint]"
    );
    console.error("");
    console.error("Arguments:");
    console.error("  entityDid        The DID of the entity to verify");
    console.error("  relayerNodeDid   The DID of the relayer node entity that controls verification");
    console.error("  relayerEndpoint  The SignX message relayer URL");
    console.error("  rpcEndpoint      The ixo blockchain RPC endpoint (optional)");
    process.exit(1);
  }

  const config: VerificationConfig = {
    entityDid,
    relayerNodeDid,
    relayerEndpoint,
    rpcEndpoint: rpcEndpoint || "https://impacthub.ixo.world/rpc/",
    network: "mainnet",
    sitename: "Entity Verification Tool",
    entityVerified: true,
  };

  console.log("=== ixo Entity Verification with QR Code Signing ===\n");
  console.log(`Entity DID:       ${config.entityDid}`);
  console.log(`Relayer Node DID: ${config.relayerNodeDid}`);
  console.log(`SignX Relayer:    ${config.relayerEndpoint}`);
  console.log(`RPC:              ${config.rpcEndpoint}`);
  console.log(`Network:          ${config.network}`);
  console.log("");

  const result = await verifyEntity(
    config,
    // QR code display callback - called when user needs to scan
    async (qrData: QRCodeData) => {
      console.log("\n--- Scan this QR code with your Impacts X wallet ---\n");

      // Render QR code in terminal
      const qrString = await QRCode.toString(qrData.qrData, { type: "terminal", small: true });
      console.log(qrString);

      console.log(`Session hash: ${qrData.sessionHash ?? qrData.hash}`);
      console.log("Waiting for scan...\n");
    },
    // Progress callback - tracks each step
    (progress: VerificationProgress) => {
      const stepIcons: Record<string, string> = {
        initializing: "[1/7]",
        awaiting_login: "[2/7]",
        logged_in: "[3/7]",
        querying_entity: "[4/7]",
        composing_transaction: "[5/7]",
        awaiting_signature: "[6/7]",
        complete: "[7/7]",
        error: "[ERR]",
      };
      console.log(`${stepIcons[progress.step] ?? "[...]"} ${progress.message}`);
    }
  );

  console.log("\n=== Result ===\n");
  if (result.success) {
    console.log(`Entity verified successfully!`);
    console.log(`Transaction hash: ${result.transactionHash}`);
  } else {
    console.error(`Verification failed: ${result.error ?? `code ${result.code}`}`);
    process.exit(1);
  }
}

main();
