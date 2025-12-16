import { Connection, Client } from "@temporalio/client";
import { namespace } from "temporal-worker";

let client: Client | undefined;

export async function getClient() {
  if (client) {
    return client;
  }

  const connection = await Connection.connect({
    address: process.env.TEMPORAL_ADDRESS || "localhost:7233",
  });
  client = new Client({
    connection,
    namespace,
  });

  return client;
}
