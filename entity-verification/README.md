# Entity Verification with QR Code Signing

Verify entities on the ixo blockchain using the `@ixo/impactxclient-sdk` for transaction composition and `@ixo/signx-sdk` for mobile QR code signing via the Impacts X wallet.

## How It Works

```
┌──────────────────────────────────────────────────────────────────┐
│                     Entity Verification Flow                     │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. Initialize SignX client with relayer endpoint                │
│                    │                                             │
│                    ▼                                             │
│  2. Display LOGIN QR code ──► User scans with Impacts X wallet  │
│                    │                                             │
│                    ▼                                             │
│  3. Receive wallet credentials (address, DID, pubKey)            │
│                    │                                             │
│                    ▼                                             │
│  4. Query entity on-chain ──► Validate entity exists             │
│                    │          Validate relayerNodeDid matches     │
│                    ▼                                             │
│  5. Compose MsgUpdateEntityVerified                              │
│                    │                                             │
│                    ▼                                             │
│  6. Display SIGNING QR code ──► User reviews & signs on mobile   │
│                    │                                             │
│                    ▼                                             │
│  7. Mobile wallet broadcasts tx to blockchain                    │
│                    │                                             │
│                    ▼                                             │
│  8. Return verification result with transaction hash             │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

## Prerequisites

- Node.js 18+
- An entity registered on the ixo blockchain
- The Impacts X mobile wallet (for scanning QR codes)
- The signer's wallet must control the registered **relayer node entity**

## Installation

```bash
cd entity-verification
npm install
```

## Quick Start

### CLI Usage

```bash
npx ts-node src/example.ts <entityDid> <relayerNodeDid> <relayerEndpoint> [rpcEndpoint]
```

```bash
# Mainnet example
npx ts-node src/example.ts \
  "did:ixo:entity:706b8dc3e7c9a995dae97658845efd65" \
  "did:ixo:entity:47d9c64891e77cb8e588d33b83ab3042" \
  "https://signx.ixo.world" \
  "https://impacthub.ixo.world/rpc/"
```

### Programmatic Usage

```typescript
import { verifyEntity, VerificationConfig, QRCodeData } from "@ixo/entity-verification";

const config: VerificationConfig = {
  entityDid: "did:ixo:entity:706b8dc3e7c9a995dae97658845efd65",
  relayerNodeDid: "did:ixo:entity:47d9c64891e77cb8e588d33b83ab3042",
  relayerEndpoint: "https://signx.ixo.world",
  rpcEndpoint: "https://impacthub.ixo.world/rpc/",
  network: "mainnet",
  sitename: "My Verification App",
  entityVerified: true,
};

const result = await verifyEntity(
  config,
  // Called when user needs to scan a QR code
  (qrData: QRCodeData) => {
    // Render qrData.qrData as a QR code in your UI
    renderQRCode(qrData.qrData);
  },
  // Optional progress callback
  (progress) => {
    console.log(`[${progress.step}] ${progress.message}`);
  }
);

if (result.success) {
  console.log(`Verified! Tx: ${result.transactionHash}`);
} else {
  console.error(`Failed: ${result.error}`);
}
```

### Web / React Integration

```tsx
import { verifyEntity, QRCodeData, VerificationProgress } from "@ixo/entity-verification";
import QRCode from "qrcode.react";
import { useState } from "react";

function EntityVerifier({ entityDid }: { entityDid: string }) {
  const [qrValue, setQrValue] = useState<string | null>(null);
  const [status, setStatus] = useState("idle");

  async function handleVerify() {
    const result = await verifyEntity(
      {
        entityDid,
        relayerNodeDid: "did:ixo:entity:47d9c64891e77cb8e588d33b83ab3042",
        relayerEndpoint: "https://signx.ixo.world",
        rpcEndpoint: "https://impacthub.ixo.world/rpc/",
        network: "mainnet",
        sitename: "My dApp",
      },
      (qr: QRCodeData) => setQrValue(qr.qrData),
      (p: VerificationProgress) => setStatus(p.message)
    );

    setQrValue(null);
    setStatus(result.success ? `Verified! Tx: ${result.transactionHash}` : `Error: ${result.error}`);
  }

  return (
    <div>
      <button onClick={handleVerify}>Verify Entity</button>
      <p>{status}</p>
      {qrValue && <QRCode value={qrValue} size={256} />}
    </div>
  );
}
```

## API Reference

### `verifyEntity(config, onQRCode, onProgress?)`

Runs the full verification flow end-to-end.

| Parameter | Type | Description |
|-----------|------|-------------|
| `config` | `VerificationConfig` | Entity DID, endpoints, and network settings |
| `onQRCode` | `(qr: QRCodeData) => void` | Callback invoked when a QR code must be displayed |
| `onProgress` | `(p: VerificationProgress) => void` | Optional progress tracker |

**Returns:** `Promise<VerificationResult>`

### `VerificationConfig`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `entityDid` | `string` | Yes | DID of the entity to verify |
| `relayerNodeDid` | `string` | Yes | DID of the relayer node entity (must match on-chain) |
| `relayerEndpoint` | `string` | Yes | SignX message relayer URL |
| `rpcEndpoint` | `string` | Yes | ixo blockchain RPC endpoint |
| `network` | `"mainnet" \| "testnet" \| "devnet"` | Yes | Target network |
| `sitename` | `string` | Yes | App name shown in QR code |
| `entityVerified` | `boolean` | No | `true` to verify, `false` to unverify (default: `true`) |
| `pollingInterval` | `number` | No | SignX poll interval in ms (default: `2500`) |
| `timeout` | `number` | No | Session timeout in ms (default: `120000`) |

### `VerificationResult`

| Field | Type | Description |
|-------|------|-------------|
| `success` | `boolean` | Whether the transaction succeeded |
| `transactionHash` | `string?` | On-chain transaction hash |
| `code` | `number?` | Transaction result code (0 = success) |
| `entityDid` | `string` | The entity DID that was verified |
| `entityVerified` | `boolean` | The verification status that was set |
| `error` | `string?` | Error message if failed |

### Lower-Level Functions

For custom flows, you can use the building blocks directly:

```typescript
import {
  queryEntity,
  queryEntityVerified,
  composeMsgUpdateEntityVerified,
  createSignXClient,
  loginWithQR,
  signTransactionWithQR,
} from "@ixo/entity-verification";
```

## Key Concepts

### Relayer Node Authorization

Only the **relayer node** registered for an entity can update its verification status. When you create an entity with `MsgCreateEntity`, the `relayerNode` field is set to a relayer node entity DID. The `MsgUpdateEntityVerified` message must include this relayer node entity DID in the `relayerNodeDid` field, and the transaction must be signed by the account that controls that relayer node entity (the `relayerNodeAddress`).

### QR Code Signing (SignX)

The SignX protocol uses the ixo Message Relayer as a bridge between web applications and the Impacts X mobile wallet:

1. The web app creates a session on the relayer server
2. Session data is encoded into a QR code
3. The mobile wallet scans the QR code and fetches the transaction
4. The wallet signs the transaction locally and broadcasts it
5. The web app polls the relayer for the result

### Message Type

The verification message is `MsgUpdateEntityVerified` from the `ixo.entity.v1beta1` module:

```protobuf
message MsgUpdateEntityVerified {
  string id = 1;                    // Entity DID
  bool entity_verified = 2;         // Verification status
  string relayer_node_did = 3;      // Relayer's DID
  string relayer_node_address = 4;  // Relayer's cosmos address
}
```

## License

Apache-2.0
