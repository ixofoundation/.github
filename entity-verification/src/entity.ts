import { createQueryClient, ixo } from "@ixo/impactxclient-sdk";
import { Registry } from "@cosmjs/proto-signing";
import { defaultRegistryTypes } from "@cosmjs/stargate";
import { GeneratedType } from "@cosmjs/proto-signing";

/**
 * Query the blockchain for an entity by DID and validate it exists.
 * Returns the entity record or throws if not found.
 */
export async function queryEntity(rpcEndpoint: string, entityDid: string) {
  const queryClient = await createQueryClient(rpcEndpoint);
  const entity = await queryClient.ixo.entity.v1beta1.entity({ id: entityDid });

  if (!entity || !entity.entity) {
    throw new Error(`Entity not found for DID: ${entityDid}`);
  }

  return entity.entity;
}

/**
 * Query the current verification status of an entity.
 */
export async function queryEntityVerified(
  rpcEndpoint: string,
  entityDid: string
): Promise<boolean> {
  const entity = await queryEntity(rpcEndpoint, entityDid);
  return entity.entityVerified ?? false;
}

/**
 * Compose the MsgUpdateEntityVerified message.
 *
 * Only the relayer node for the entity can submit this message.
 * The relayerNodeDid and relayerNodeAddress must match the entity's
 * registered relayer node.
 */
export function composeMsgUpdateEntityVerified(params: {
  entityDid: string;
  entityVerified: boolean;
  relayerNodeDid: string;
  relayerNodeAddress: string;
}) {
  return {
    typeUrl: "/ixo.entity.v1beta1.MsgUpdateEntityVerified",
    value: ixo.entity.v1beta1.MsgUpdateEntityVerified.fromPartial({
      id: params.entityDid,
      entityVerified: params.entityVerified,
      relayerNodeDid: params.relayerNodeDid,
      relayerNodeAddress: params.relayerNodeAddress,
    }),
  };
}

/**
 * Encode a message to a TxBody hex string for SignX transaction signing.
 * SignX expects the transaction body as a hex-encoded protobuf.
 */
export function encodeTxBodyHex(messages: { typeUrl: string; value: any }[]): string {
  const registry = new Registry([
    ...defaultRegistryTypes,
    [
      "/ixo.entity.v1beta1.MsgUpdateEntityVerified",
      ixo.entity.v1beta1.MsgUpdateEntityVerified as unknown as GeneratedType,
    ],
  ]);

  const txBody = {
    messages: messages.map((msg) => registry.encodeAsAny(msg.typeUrl, msg.value)),
    memo: "",
  };

  const { TxBody } = require("cosmjs-types/cosmos/tx/v1beta1/tx");
  const txBodyBytes = TxBody.encode(TxBody.fromPartial(txBody)).finish();
  return Buffer.from(txBodyBytes).toString("hex");
}
