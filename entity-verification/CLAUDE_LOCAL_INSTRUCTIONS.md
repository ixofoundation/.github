# Claude Code Local Instructions: Entity Verification with QR Signing

Copy everything below the line into your local Claude Code terminal.

---

## Prompt to paste into Claude Code:

```
Clone and run the ixo entity verification tool from the branch below. I need to verify an entity on ixo mainnet using QR code signing with my Impacts X mobile wallet.

## Setup

1. Clone the repo and checkout the branch:
   git clone https://github.com/ixofoundation/.github.git
   cd .github
   git checkout claude/entity-verification-qr-signing-viUDO
   cd entity-verification
   npm install

2. Build the project:
   npx tsc

## Run the verification

Run this command and walk me through each step:

npx ts-node src/example.ts \
  "did:ixo:entity:706b8dc3e7c9a995dae97658845efd65" \
  "did:ixo:entity:47d9c64891e77cb8e588d33b83ab3042" \
  "https://signx.ixo.world" \
  "https://impacthub.ixo.world/rpc/"

## What this does

This runs a 7-step entity verification flow:

1. Initializes a SignX client connected to the message relayer (signx.ixo.world)
2. Generates a LOGIN QR code - I will scan this with my Impacts X wallet to authenticate
3. Queries the entity (did:ixo:entity:706b8dc3e7c9a995dae97658845efd65) on-chain via RPC
4. Validates the relayer node DID (did:ixo:entity:47d9c64891e77cb8e588d33b83ab3042) matches the entity's on-chain relayer_node field
5. Composes a MsgUpdateEntityVerified transaction with:
   - id = the entity DID
   - entityVerified = true
   - relayerNodeDid = the relayer node entity DID (NOT my wallet DID)
   - relayerNodeAddress = my wallet address (from login, the account that controls the relayer node)
6. Encodes the tx to hex and generates a SIGNING QR code - I scan this to review and sign
7. My Impacts X wallet signs and broadcasts the tx, the tool polls for the result

## Important context

- The on-chain keeper enforces: msg.relayerNodeDid MUST equal entity.relayer_node. This is the relayer node entity DID, not a wallet DID.
- The relayerNodeAddress is the cosmos address of the account that controls/owns the relayer node entity. This comes from the Impacts X login.
- The SignX SDK (@ixo/signx-sdk) communicates with the ixo-message-relayer server. The QR code contains a session hash that the mobile app uses to fetch, sign, and broadcast the transaction.
- Two QR codes will appear: first for login, then for transaction signing.

## If something goes wrong

- If the relayer endpoint returns 403 or connection errors, the endpoint URL might be wrong. Try checking https://docs.ixo.world for the current SignX relayer URL.
- If the entity query fails, the RPC endpoint might be down. Alternative RPCs: https://impacthub-rpc.lavenderfive.com or https://ixo-rpc.ibs.team
- If the on-chain tx fails with "invalid relayer node did", the relayer node DID doesn't match what's stored on-chain for this entity. Query the entity first: use createQueryClient from @ixo/impactxclient-sdk to call queryClient.ixo.entity.v1beta1.entity({ id: "did:ixo:entity:706b8dc3e7c9a995dae97658845efd65" }) and check the relayerNode field.
- If the tx fails with unauthorized or signature errors, the wallet that scanned the QR must be the account that controls the relayer node entity.

## Source files reference

The code lives in entity-verification/src/:
- verify.ts - Main orchestrator (verifyEntity function)
- entity.ts - On-chain queries + MsgUpdateEntityVerified composition + TxBody hex encoding
- signing.ts - SignX client wrapper for QR login + QR transaction signing
- types.ts - All TypeScript interfaces (VerificationConfig, VerificationResult, etc.)
- example.ts - CLI entry point
```
